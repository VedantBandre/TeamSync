from datetime import timedelta
from io import StringIO
from unittest.mock import patch

from django.contrib.auth.models import User
from django.core.management import call_command
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APIClient, APITestCase
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken
from rest_framework_simplejwt.utils import datetime_to_epoch

from organizations.models import Membership, Organization
from projects.models import Project
from tasks.models import Task

from .demo import create_demo_session
from .models import DemoIdentity, LoginSession


class DemoTests(APITestCase):
    def start_demo(self):
        response = self.client.post("/api/demo/")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response["Cache-Control"], "no-store")
        return response.data

    def authenticate(self, tokens):
        self.client.credentials(HTTP_AUTHORIZATION="Bearer " + tokens["access"])

    def test_seeded_workspace_is_private_and_writable(self):
        first, second = self.start_demo(), self.start_demo()
        self.authenticate(first)
        me = self.client.get("/api/me/").data
        self.assertTrue(me["is_demo"])
        self.assertFalse(me["email_recovery_available"])
        self.assertFalse(User.objects.get(pk=me["id"]).has_usable_password())
        teams = self.client.get("/api/organizations/").data
        self.assertEqual(len(teams), 1)
        projects = self.client.get("/api/projects/").data
        active_projects = [project for project in projects if not project["archived_at"]]
        self.assertTrue(active_projects)
        self.assertTrue(any(project["archived_at"] for project in projects))
        created = self.client.post("/api/tasks/", {"project": active_projects[0]["id"], "title": "Try the board"})
        self.assertEqual(created.status_code, 201)
        original_team = teams[0]["id"]
        self.authenticate(second)
        self.assertNotEqual(self.client.get("/api/me/").data["id"], me["id"])
        self.assertEqual(self.client.get(f"/api/organizations/{original_team}/").status_code, 404)
        self.assertEqual(self.client.get(f"/api/tasks/{created.data['id']}/").status_code, 404)

    def test_membership_and_account_boundaries_block_both_directions(self):
        regular_user = User.objects.create_user(username="regular")
        real_team = Organization.objects.create(name="Real team", created_by=regular_user)
        Membership.objects.create(user=regular_user, organization=real_team, role="ADMIN")
        regular = APIClient()
        regular.force_authenticate(regular_user)
        invitation = regular.post("/api/invitations/", {"organization": real_team.pk}).data
        tokens = self.start_demo()
        self.authenticate(tokens)
        guest_id = self.client.get("/api/me/").data["id"]
        guest_team = self.client.get("/api/organizations/").data[0]["id"]

        denied_posts = {
            "/api/memberships/": {"user": regular_user.pk, "organization": guest_team},
            "/api/invitations/": {"organization": guest_team},
            "/api/invitations/preview/": {"token": invitation["token"]},
            "/api/invitations/accept/": {"token": invitation["token"]},
            "/api/password/change/": {},
            "/api/email/verify/request/": {},
            "/api/account/deletion/": {},
        }
        for path, body in denied_posts.items():
            with self.subTest(path=path):
                self.assertEqual(self.client.post(path, body).status_code, 403)
        self.assertEqual(self.client.patch("/api/me/", {"display_name": "Changed"}).status_code, 403)
        self.assertEqual(self.client.get(f"/api/organizations/{real_team.pk}/").status_code, 404)
        self.assertFalse(regular.get("/api/me/").data["is_demo"])
        for demo_user_id in DemoIdentity.objects.values_list("user_id", flat=True):
            response = regular.post("/api/memberships/", {"user": demo_user_id, "organization": real_team.pk})
            self.assertEqual(response.status_code, 400)
        self.assertFalse(Membership.objects.filter(user_id=guest_id, organization=real_team).exists())
        self.assertEqual(regular.get(f"/api/organizations/{guest_team}/").status_code, 404)

    def test_refresh_expiry_and_logout(self):
        expires_at = timezone.now().replace(microsecond=0) + timedelta(seconds=45)
        tokens = create_demo_session(expires_at)
        self.assertEqual(RefreshToken(tokens["refresh"])["exp"], datetime_to_epoch(expires_at))
        self.assertEqual(AccessToken(tokens["access"])["exp"], datetime_to_epoch(expires_at))
        refreshed = self.client.post("/api/token/refresh/", {"refresh": tokens["refresh"]})
        self.assertEqual(refreshed.status_code, 200)
        self.assertEqual(AccessToken(refreshed.data["access"])["exp"], datetime_to_epoch(expires_at))
        self.authenticate(tokens)
        self.assertEqual(self.client.post("/api/logout/").status_code, 204)
        self.assertEqual(self.client.get("/api/me/").status_code, 401)
        self.client.credentials()
        self.assertEqual(self.client.post("/api/token/refresh/", {"refresh": tokens["refresh"]}).status_code, 401)

    def test_expired_demo_is_cascaded_and_active_workspaces_remain(self):
        expired = self.start_demo()
        expired_users = list(DemoIdentity.objects.values_list("user_id", flat=True))
        expired_projects = list(Project.objects.values_list("id", flat=True))
        past = timezone.now() - timedelta(seconds=1)
        DemoIdentity.objects.update(expires_at=past)
        LoginSession.objects.update(expires_at=past)
        regular_user = User.objects.create_user(username="regular")
        self.authenticate(expired)
        self.assertEqual(self.client.get("/api/me/").status_code, 401)
        self.client.credentials()
        self.assertEqual(self.client.post("/api/token/refresh/", {"refresh": expired["refresh"]}).status_code, 401)

        current = self.start_demo()
        self.assertFalse(User.objects.filter(pk__in=expired_users).exists())
        self.assertFalse(Project.objects.filter(pk__in=expired_projects).exists())
        self.assertFalse(Task.objects.filter(project_id__in=expired_projects).exists())
        self.assertTrue(User.objects.filter(pk=regular_user.pk).exists())
        call_command("cleanup_auth", stdout=StringIO())
        self.authenticate(current)
        self.assertEqual(self.client.get("/api/me/").status_code, 200)

    def test_seed_failure_rolls_back_provisioning(self):
        with patch("accounts.demo.seed_demo_workspace", side_effect=RuntimeError("fixture failure")):
            with self.assertRaises(RuntimeError):
                self.client.post("/api/demo/")
        self.assertFalse(User.objects.exists())
        self.assertFalse(LoginSession.objects.exists())

    @override_settings(AUTH_RATE_LIMITS={"demo_ip": (1, 60), "demo_global": (2, 3600), "demo_write": (1, 7200)})
    def test_launch_and_guest_edits_have_bounded_usage(self):
        first = self.start_demo()
        self.assertEqual(self.client.post("/api/demo/", REMOTE_ADDR="127.0.0.1", HTTP_X_FORWARDED_FOR="5.6.7.8").status_code, 429)
        self.assertEqual(self.client.post("/api/demo/", REMOTE_ADDR="10.0.0.2").status_code, 201)
        self.assertEqual(self.client.post("/api/demo/", REMOTE_ADDR="10.0.0.3").status_code, 429)
        self.authenticate(first)
        large_request = self.client.post("/api/organizations/", {"name": "x" * (9 * 1024)}, format="json")
        self.assertEqual(large_request.status_code, 413)
        self.assertEqual(self.client.post("/api/organizations/", {"name": "New demo team"}).status_code, 201)
        self.assertEqual(self.client.post("/api/organizations/", {"name": "One more team"}).status_code, 429)
        self.assertEqual(self.client.get("/api/organizations/").status_code, 200)
