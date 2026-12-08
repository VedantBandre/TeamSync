from datetime import timedelta

from django.contrib.auth.models import User
from django.utils import timezone

from accounts.models import Profile
from organizations.models import Membership, Organization
from projects.models import Project
from tasks.models import Task, TaskActivity, TaskComment


def seed_demo_workspace(guest):
    """Create the fictional workspace inside the guest provisioning transaction."""
    now = timezone.now()
    maya = User.objects.create_user(username=f"{guest.username}_maya")
    theo = User.objects.create_user(username=f"{guest.username}_theo")
    sam = User.objects.create_user(username=f"{guest.username}_sam")
    maya_profile, theo_profile, sam_profile = Profile.objects.bulk_create([
        Profile(user=maya, display_name="Maya Chen", status="Engineering · Reviewing portal changes"),
        Profile(user=theo, display_name="Theo Morgan", status="QA · Testing the release candidate"),
        Profile(user=sam, display_name="Sam Rivera", status="Product · Preparing the sprint review"),
    ])

    firm = Organization.objects.create(name="E-Corp", created_by=guest)
    Organization.objects.filter(pk=firm.pk).update(created_at=now - timedelta(days=60))
    Membership.objects.bulk_create([
        Membership(organization=firm, user=guest, role="ADMIN"),
        Membership(organization=firm, user=maya, role="MEMBER"),
        Membership(organization=firm, user=theo, role="MEMBER"),
        Membership(organization=firm, user=sam, role="MEMBER"),
    ])
    portal, reliability, v1_launch = Project.objects.bulk_create([
        Project(
            organization=firm,
            name="Client Portal v2",
            description="Release sprint for a self-service portal where clients submit and track support tickets.",
        ),
        Project(
            organization=firm,
            name="Platform Reliability",
            description="Improve staging monitoring and automate checks before the next release.",
        ),
        Project(
            organization=firm,
            name="Portal v1 Launch",
            description="Completed rollout with release checks and feedback from the support team.",
            archived_at=now - timedelta(days=7),
        ),
    ])
    portal.created_at = now - timedelta(days=14)
    reliability.created_at = now - timedelta(days=21)
    v1_launch.created_at = now - timedelta(days=30)
    Project.objects.bulk_update([portal, reliability, v1_launch], ["created_at"])

    queue_filters = Task(
        project=portal,
        title="Add filters to the support queue",
        description="Filter by status, priority, and assignee. Keep the selection when a user opens a ticket and returns to the queue.",
        assigned_to=guest,
        status="IN_PROGRESS",
        priority="HIGH",
        due_date=now + timedelta(days=2),
    )
    pagination = Task(
        project=portal,
        title="Add pagination to the ticket API",
        description="Return a stable sort and the next page link so clients can browse large support queues.",
        assigned_to=maya,
        status="DONE",
        priority="HIGH",
    )
    tasks = Task.objects.bulk_create([
        queue_filters,
        Task(
            project=portal,
            title="Handle expired sessions in the portal",
            description="Preserve the intended destination so users can return to their ticket after signing in again.",
            assigned_to=maya,
            status="IN_PROGRESS",
            priority="HIGH",
            due_date=now + timedelta(days=1),
        ),
        Task(
            project=portal,
            title="Test ticket creation on mobile",
            description="Check the ticket form and attachment picker on narrow screens in staging.",
            assigned_to=theo,
            status="IN_PROGRESS",
            due_date=now - timedelta(days=1),
        ),
        Task(
            project=portal,
            title="Fix duplicate ticket notifications",
            description="Send one confirmation when a client submits a ticket and the background job retries.",
            assigned_to=maya,
            priority="URGENT",
            due_date=now + timedelta(days=2),
        ),
        Task(
            project=portal,
            title="Review the release notes with support",
            description="Explain the new ticket queue and include steps for reproducing the most common support scenarios.",
            assigned_to=sam,
            due_date=now + timedelta(days=4),
        ),
        Task(
            project=portal,
            title="Add an empty state for ticket search",
            description="Explain when no tickets match and offer a way to clear the active filters.",
            priority="LOW",
        ),
        pagination,
        Task(
            project=portal,
            title="Build the ticket detail view",
            description="Show the ticket status, conversation history, and attachments in one place.",
            assigned_to=guest,
            status="DONE",
        ),
        Task(
            project=portal,
            title="Document the QA acceptance checklist",
            description="Record the staging checks for creating, assigning, and closing a support ticket.",
            assigned_to=theo,
            status="DONE",
        ),
        Task(
            project=reliability,
            title="Add an API latency dashboard",
            description="Show response times and error rates for the support endpoints in staging.",
            assigned_to=maya,
            status="IN_PROGRESS",
            due_date=now + timedelta(days=3),
        ),
        Task(
            project=reliability,
            title="Automate the staging smoke test",
            description="Check that a client can sign in, create a ticket, and see it in the queue after deployment.",
            assigned_to=theo,
            priority="HIGH",
        ),
        Task(
            project=v1_launch,
            title="Run the v1 release checklist",
            description="Verify sign-in, ticket creation, and the customer handoff before closing the rollout.",
            assigned_to=theo,
            status="DONE",
        ),
        Task(
            project=v1_launch,
            title="Capture feedback from the support team",
            description="Record the requests for ticket filters and search improvements for the next sprint.",
            assigned_to=sam,
            status="DONE",
        ),
    ])
    project_task_ages = {portal.pk: 5, reliability.pk: 8, v1_launch.pk: 18}
    for task in tasks:
        task.created_at = now - timedelta(days=project_task_ages[task.project_id])
    Task.objects.bulk_update(tasks, ["created_at"])

    discussion = [
        (
            maya_profile,
            now - timedelta(days=2),
            "The API filters are ready on staging. Can we keep the selected filters when someone returns from a ticket?",
        ),
        (
            theo_profile,
            now - timedelta(hours=5),
            "The queue works on desktop. I'll retest the filter panel on a narrow screen before we mark it ready.",
        ),
    ]
    comments = TaskComment.objects.bulk_create([
        TaskComment(
            task=queue_filters,
            author=profile.user,
            author_name=profile.display_name,
            body=body,
        )
        for profile, _, body in discussion
    ])
    for comment, (_, written_at, _) in zip(comments, discussion, strict=True):
        comment.created_at = comment.updated_at = written_at
    TaskComment.objects.bulk_update(comments, ["created_at", "updated_at"])

    history = [
        (
            task.created_at,
            TaskActivity(task=task, actor=sam, actor_name=sam_profile.display_name, kind="CREATED"),
        )
        for task in tasks
    ]
    history.extend([
        (
            now - timedelta(days=3),
            TaskActivity(
                task=queue_filters,
                actor=maya,
                actor_name=maya_profile.display_name,
                kind="UPDATED",
                changes={"status": {"from": "TODO", "to": "IN_PROGRESS"}},
            ),
        ),
        (
            now - timedelta(days=4),
            TaskActivity(
                task=pagination,
                actor=maya,
                actor_name=maya_profile.display_name,
                kind="UPDATED",
                changes={"status": {"from": "TODO", "to": "IN_PROGRESS"}},
            ),
        ),
        (
            now - timedelta(days=1),
            TaskActivity(
                task=pagination,
                actor=maya,
                actor_name=maya_profile.display_name,
                kind="UPDATED",
                changes={"status": {"from": "IN_PROGRESS", "to": "DONE"}},
            ),
        ),
    ])
    history.extend(
        (
            written_at,
            TaskActivity(
                task=queue_filters, actor=profile.user, actor_name=profile.display_name, kind="COMMENT_ADDED",
            ),
        )
        for profile, written_at, _ in discussion
    )
    events = TaskActivity.objects.bulk_create([event for _, event in history])
    for occurred_at, event in history:
        event.created_at = occurred_at
    TaskActivity.objects.bulk_update(events, ["created_at"])
    return maya, theo, sam
