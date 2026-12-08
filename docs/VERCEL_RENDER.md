# Deploy TeamSync with Vercel, Render, and Resend

Vercel serves the frontend. The browser calls the Django API on Render over
HTTPS with bearer tokens. The Render Blueprint, `render.yaml`, defines one free
web service in Frankfurt with a local SQLite database. PostgreSQL remains
available for deployments that need separately hosted storage.

- The API spins down after 15 minutes of inactivity. Waking it can take about a
  minute.
- SQLite stores changes on the service's local filesystem. Render erases those
  files when the free instance spins down, restarts, or redeploys. The next
  **Try a demo** creates a fresh fictional workspace. Keep data you need long
  term in PostgreSQL or use SQLite on a persistent disk on a supported plan.
  [Render filesystem limits](https://render.com/docs/free#local-files-lost-on-redeploy).
- Free services have no pre-deploy command or dashboard/SSH shell.
- Free hours, bandwidth and build minutes are workspace-wide limits. Existing
  services share them. A free compute plan alone does not prevent usage charges
  when a payment method is on file: review billing/spend controls and stay within
  included usage. Do not add a payment method or enable paid overages for TeamSync.

## 1. Prepare email delivery

Email setup is optional for the first deployment. The Blueprint explicitly sets
`EMAIL_DELIVERY=disabled`, so no sender or Resend key is needed to start the API.
Sign-in, logout, profile editing and authenticated password changes still work.
My Account explains that email recovery is not configured. Recovery email requests
return a clear unavailable response, not a claim that a message was sent. Tokens
are not written to files or logs in this mode.

To enable email later, follow the steps below, set `DEFAULT_FROM_EMAIL` and
`RESEND_API_KEY` privately in Render, change `EMAIL_DELIVERY` to `resend` in the
Blueprint and service environment, then redeploy. Missing credentials in Resend
mode stop startup. The next `/api/me/` response enables the account recovery form.

Create a Resend account. Add a domain you control in its Domains screen and add
its required DNS records at your domain provider. Wait for Resend to verify the
sending domain. Create a sending API key and keep it in Render's private environment
settings. Set `DEFAULT_FROM_EMAIL` to an address at the verified domain, such as
`teamsync@example.com`. Keep click tracking disabled for authentication emails.

Without a domain, Resend's `onboarding@resend.dev` sender can be used only for
restricted testing to the email address associated with your Resend account.
That is enough to test your own recovery flow; it is not general email delivery.
Do not paste API keys into chat or commit them. The app sends mail through HTTPS,
so it does not depend on SMTP ports blocked by Render's free web services.

## 2. Reserve the frontend URL

Import `VedantBandre/TeamSync` in Vercel. Choose **Vite**, not **Services**.
Keep Root Directory at the repository root: root `vercel.json` explicitly installs
with `npm --prefix frontend ci`, builds with `npm --prefix frontend run build`,
and publishes `frontend/dist`. Set Node.js **24.x**. If the import suggestion says
multiple services, change the Framework Preset to Vite before deploying.
Alternatively, choosing **frontend** as Root Directory uses `frontend/vercel.json`
with `npm run build` and `dist`; both configurations deploy only the frontend.
Use a stable
production URL or custom domain. The first build can run before the backend is
available; set the real API URL and redeploy after step 3.

Both Vercel configurations provide SPA fallback and response security headers.
Recovery links use URL fragments so their secrets are not sent to Vercel in HTTP
requests. The app removes the fragment on opening, and requires explicit
confirmation before consuming a link. If you refresh that confirmation screen,
reopen the link from the email.

## 3. Configure the Render API

After merging the deployment configuration into `main`, sync the existing
Render Blueprint or create one for a new deployment. The Blueprint uses
`backend` as the root, WhiteNoise for Django static assets, and `/health/` for
health checks. It sets `DB_ENGINE=sqlite`,
`DB_SQLITE_PATH=/tmp/teamsync.sqlite3`, and `TEAMSYNC_WEB_WORKERS=1`. For an API
service managed directly in the Render dashboard, set those three variables on
its Environment page and use `bash bin/start-free.sh` as the start command.

The start command applies pending migrations and cleans up expired sessions
before Gunicorn starts. It runs on every startup, including after the database
file is erased. SQLite uses one synchronous worker to keep writes serialized.

Enter the prompted private configuration:

| Variable | Value |
| --- | --- |
| `DJANGO_SECRET_KEY` | Privately generated random Django key, at least 50 characters |

The Blueprint already sets `FRONTEND_ORIGIN` and `DJANGO_CORS_ALLOWED_ORIGINS`
to `https://team-sync-omega-ruby.vercel.app`. Update both if the frontend changes.
There is no initial `DJANGO_ALLOWED_HOSTS` prompt: Render automatically supplies
`RENDER_EXTERNAL_HOSTNAME` during builds and runtime, and Django adds that exact
hostname when `RENDER=true`. Wildcards and malformed provider hostnames are
rejected. If you add a custom API domain later, set its exact hostname in
`DJANGO_ALLOWED_HOSTS`; the original Render hostname remains allowed too.

When switching an existing PostgreSQL deployment, export any records you want
to keep while the old database is still reachable. The SQLite database starts
fresh. Render keeps the existing PostgreSQL resource when its definition is
removed from the Blueprint. The SQLite settings take precedence over old
PostgreSQL connection variables. [Render Blueprint resource lifecycle](https://render.com/docs/infrastructure-as-code#deleting-resources).

Use `DJANGO_TRUST_PROXY=true` behind Render's managed HTTPS proxy. For the Vercel
API URL, use the actual hostname displayed in the Render dashboard, including
any suffix. Keep secrets stable between releases.

The API rate limiter uses database counters and `REMOTE_ADDR`. Behind Render,
the address may group visitors by proxy, while account and email limits still
apply separately. The free instance resets its counters with the SQLite file.

## 4. Connect Vercel to the API

In Vercel's Production environment, set `VITE_API_BASE_URL` to
`https://<actual-render-host>/api` and redeploy. This value is public configuration,
not a secret. Keep Django secrets, database passwords, and the Resend key out of
Vercel frontend variables. API requests go directly to Render using bearer tokens;
frontend/API cross-origin cookies are not required. Preview deployments do not
have API access unless their exact origins are explicitly configured.

## 5. Verify the live application

Open the Vercel URL and choose **Try a demo**. Confirm that the sample board opens
without credentials. Move a task and reload to check that the change survives in
the current tab. Exit, reopen the demo, and check that the board starts fresh.
Guest sessions last up to two hours. If Render spins down sooner, reopening the
demo creates a new copy of the sample board.

Create an account to check sign-in, sign-out, profile editing,
and authenticated password change (which signs out every session). When email is
disabled, confirm My Account states recovery is not configured and no verification
form appears. After enabling Resend, request and verify a recovery email, then
request a password reset and sign in with the new password. Confirm logout and
reset reject old sessions. Check dark
mode, project links, invitations, task updates, and archive/restore on a phone.
Check `https://<render-host>/health/` returns `{"status":"ok"}` and `/admin/`
loads its static styles. Use the dashboard's deploy logs without enabling request
body, Authorization header, invitation-query, or authentication-link logging.

Enable Render failure notifications and record the deployed commit. If you use
PostgreSQL for durable workspaces, keep private database exports outside the
service and test restoring them into a separate database. A code rollback and
database restore are separate operations.

Expired sessions and old rate counters are cleaned on startup. The free service
has no Render shell or paid cron configured. Keep the app's `/admin/` credentials
private; account API rate limits do not cover Django's admin login.

## Optional PostgreSQL deployment

Set `DB_ENGINE=postgresql` in the Blueprint or service configuration and set
`TEAMSYNC_WEB_WORKERS=2` to use the standard worker count. Supply `DB_HOST`,
`DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD` privately. Leave
`DB_SSLMODE` at `require` or use stronger verification. Free Render PostgreSQL
expires after 30 days, so choose a database with suitable retention if you need
ongoing storage. Verify `/health/` and the guest flow after deploying.
[Render's free PostgreSQL limits](https://render.com/docs/free#free-postgres).

Sources: [Render Django deployment](https://render.com/docs/deploy-django),
[Blueprint reference](https://render.com/docs/blueprint-spec),
[Render free-instance limits](https://render.com/docs/free),
[Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite),
[Resend domains](https://resend.com/docs/dashboard/domains/introduction), and
[Resend test sender](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain).
