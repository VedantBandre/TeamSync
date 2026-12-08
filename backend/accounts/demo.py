from datetime import timedelta
import uuid

from django.contrib.auth.models import User
from django.db import transaction
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .authentication import issue_session_tokens
from .demo_data import seed_demo_workspace
from .models import DemoIdentity, Profile
from .throttling import DemoStartThrottle


def cleanup_expired_demos(now):
    expired = DemoIdentity.objects.filter(expires_at__lte=now).order_by("expires_at", "user_id")
    # A launch sweeps only a small batch. Release cleanup can drain the backlog.
    user_ids = list(expired.values_list("user_id", flat=True)[:30])
    _, removed = User.objects.filter(pk__in=user_ids).delete()
    return removed.get(User._meta.label, 0)


@transaction.atomic
def create_demo_session(expires_at):
    guest = User.objects.create_user(username=f"demo_{uuid.uuid4().hex}")
    Profile.objects.create(user=guest, display_name="Demo Guest")
    teammates = seed_demo_workspace(guest)
    DemoIdentity.objects.bulk_create([
        DemoIdentity(user=user, expires_at=expires_at) for user in (guest, *teammates)
    ])
    return issue_session_tokens(guest, expires_at=expires_at)


class DemoView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [DemoStartThrottle]
    auth_scope = "demo"

    def post(self, request):
        now = timezone.now()
        cleanup_expired_demos(now)
        expires_at = now.replace(microsecond=0) + timedelta(hours=2)
        tokens = create_demo_session(expires_at)
        return Response(
            {**tokens, "expires_at": expires_at},
            status=status.HTTP_201_CREATED,
            headers={"Cache-Control": "no-store"},
        )
