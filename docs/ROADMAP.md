# TeamSync development roadmap

## Integrated into main

- Backend team/project/task workflow and permissions.
- Responsive frontend, project links, filters, priorities, and task moves.
- Task comments and activity history.
- Single-use team invitation links.
- Project archive and restore (PR #11).
- Environment-based deployment settings and PostgreSQL CI (PR #12).
- Green dark mode, My Account, profile photo, nickname, and status (PR #13).
- Invitation browser-test race fix.
- Server-owned login sessions, password changes, and verified email recovery.
- Free Render deployment support before email-provider setup.
- Responsive board column sizing and mobile layout improvements.
- Slow-server feedback, task paging and filters, background refresh notices,
  and confirmed account deletion that preserves shared work.

## Guest demo

`dev/guest-demo` adds an editable fictional workspace and switches the free
Render Blueprint to SQLite. Each guest gets a fresh copy. The demo recreates
its data after a service reset, and PostgreSQL remains supported.

## Current status: deployed demo

The Vercel frontend is connected to the Render Django API and PostgreSQL.
Live browser checks passed for registration/sign-in, teams, projects, tasks,
comments, profiles, password changes, logout, and mobile layouts. Invitation and
archive workflows remain covered by the repository's automated browser tests;
these were not part of the live smoke test.

Resend delivery is not configured, so live email verification/recovery is
disabled. Password changes remain available. See [deployment setup](VERCEL_RENDER.md).

## Next milestones, in order

1. **Deployment follow-through:** verify the guest flow after the SQLite
   deployment. Configure a verified Resend sender and test live recovery on a
   deployment with durable storage. Validate invitations, role protection, and
   archive and task writes on that deployment before relying on it for ongoing
   work.
2. **Larger workspaces:** extend paging/scoping to team/project/member lists if
   needed, and measure search performance on larger datasets.
3. **Collaboration follow-through:** persistent notification inboxes and instant
   push updates if usage warrants them.

Each milestone starts from updated main on a focused `dev/<topic>` branch. Use
`fix/<topic>` for isolated bug fixes. Run relevant checks, push the branch, and
review a pull request before merging. These are proposed priorities rather than
promises about release dates.
