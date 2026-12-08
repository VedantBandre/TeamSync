from datetime import timedelta

from django.contrib.auth.models import User
from django.db.models import F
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
    Profile.objects.bulk_create([
        Profile(user=maya, display_name="Maya Chen", status="Reviewing the signup flow"),
        Profile(user=theo, display_name="Theo Morgan", status="Planning event day"),
    ])

    studio = Organization.objects.create(name="Harborlight Studio", created_by=guest)
    Membership.objects.bulk_create([
        Membership(organization=studio, user=guest, role="ADMIN"),
        Membership(organization=studio, user=maya, role="MEMBER"),
        Membership(organization=studio, user=theo, role="MEMBER"),
    ])
    swap = Project.objects.create(
        organization=studio,
        name="Neighborhood Swap",
        description="Plan a community swap where neighbors can trade books, clothes, and tools.",
    )
    handbook = Project.objects.create(
        organization=studio,
        name="Studio Handbook",
        description="Give new volunteers a single place to find how the studio works.",
    )
    pop_up = Project.objects.create(
        organization=studio,
        name="Spring Pop-Up",
        description="A completed event with notes the team can use next time.",
        archived_at=now - timedelta(days=7),
    )

    tasks = Task.objects.bulk_create([
        Task(
            project=swap,
            title="Review the mobile signup flow",
            description="Check the form on a small screen and note anything that slows sign-up.",
            assigned_to=guest,
            status="IN_PROGRESS",
            priority="HIGH",
            due_date=now + timedelta(days=2),
        ),
        Task(
            project=swap,
            title="Draft the event-day checklist",
            description="Cover setup, the welcome table, and the final walk-through.",
            assigned_to=theo,
            priority="URGENT",
            due_date=now + timedelta(days=1),
        ),
        Task(
            project=swap,
            title="Make signs for the swap tables",
            description="Prepare signs for books, clothes, tools, and items looking for a new home.",
            priority="LOW",
        ),
        Task(
            project=swap,
            title="Confirm the volunteer briefing",
            description="Send the final schedule to the welcome and sorting teams.",
            assigned_to=theo,
            status="IN_PROGRESS",
            due_date=now - timedelta(days=1),
        ),
        Task(
            project=swap,
            title="Book the community hall",
            description="Reserve the main room and confirm step-free access.",
            assigned_to=maya,
            status="DONE",
        ),
        Task(
            project=swap,
            title="Publish the event announcement",
            description="Include the location, opening hours, and what neighbors can bring.",
            assigned_to=guest,
            status="DONE",
            priority="HIGH",
        ),
        Task(
            project=handbook,
            title="Outline the volunteer welcome guide",
            assigned_to=maya,
            status="IN_PROGRESS",
        ),
        Task(project=handbook, title="List the studio contacts", priority="LOW"),
        Task(project=pop_up, title="Collect feedback from visitors", status="DONE"),
    ])

    signup = tasks[0]
    comments = TaskComment.objects.bulk_create([
        TaskComment(
            task=signup,
            author=maya,
            author_name="Maya Chen",
            body="The confirmation step looks good. Can we check the form on a narrower screen?",
        ),
        TaskComment(
            task=signup,
            author=theo,
            author_name="Theo Morgan",
            body="I'll bring a phone to the volunteer briefing so we can test it together.",
        ),
    ])
    TaskComment.objects.filter(pk__in=[comment.pk for comment in comments]).update(
        updated_at=F("created_at"),
    )
    TaskActivity.objects.bulk_create([
        *[
            TaskActivity(task=task, actor=maya, actor_name="Maya Chen", kind="CREATED")
            for task in tasks
        ],
        TaskActivity(
            task=signup,
            actor=maya,
            actor_name="Maya Chen",
            kind="UPDATED",
            changes={"status": {"from": "TODO", "to": "IN_PROGRESS"}},
        ),
        TaskActivity(
            task=signup, actor=maya, actor_name="Maya Chen", kind="COMMENT_ADDED",
        ),
        TaskActivity(
            task=signup, actor=theo, actor_name="Theo Morgan", kind="COMMENT_ADDED",
        ),
    ])
    return maya, theo
