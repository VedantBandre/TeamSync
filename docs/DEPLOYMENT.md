# Deployment foundation

This milestone supplies validated configuration and database checks. Hosting,
live email delivery, backups, and public release require provider setup.
See [the Vercel/Render/Resend guide](VERCEL_RENDER.md) for the prepared hosting configuration.

## Environment settings

Django reads process environment variables. It does **not** automatically read
`.env`. `backend/.env.example` is a reference; configure values through your hosting
provider or a private shell environment. Keep private files out of Git.

Local development needs no environment file: DEBUG is enabled, SQLite uses the
existing `backend/db.sqlite3`, and CORS allows the two localhost Vite origins.
The browser test database remains separate.

Production requires:

| Variable | Value |
| --- | --- |
| `DJANGO_ENV` | `production` |
| `DJANGO_SECRET_KEY` | A privately generated random key, at least 50 characters |
| `DJANGO_ALLOWED_HOSTS` | Comma-separated explicit backend host names; on Render its assigned hostname is added automatically |
| `DB_ENGINE` | `postgresql` by default in production. Set `sqlite` for the Render demo |
| `DB_SQLITE_PATH` | Absolute SQLite file path, required when using SQLite in production |
| `TEAMSYNC_WEB_WORKERS` | `1` for the SQLite demo. Defaults to `2` for other deployments |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST` | Required for PostgreSQL |
| `DB_PORT` | Optional for PostgreSQL, defaults to `5432` |
| `DB_SSLMODE` | PostgreSQL TLS mode. Defaults to `require`, with `verify-ca` and `verify-full` also supported |
| `DJANGO_CORS_ALLOWED_ORIGINS` | HTTPS frontend origins if frontend/API origins differ |
| `DJANGO_CSRF_TRUSTED_ORIGINS` | Explicit HTTPS origins for cross-origin session/admin forms, if needed |
| `FRONTEND_ORIGIN` | One exact HTTPS frontend origin for recovery links |
| `EMAIL_DELIVERY` | `disabled` for deployment without email, or `resend` to enable recovery |
| `DEFAULT_FROM_EMAIL` | Verified Resend sending address, required in Resend mode |
| `RESEND_API_KEY` | Private sending key, required in Resend mode, entered in Render |
| `DJANGO_TRUST_PROXY` | `true` only for a trusted proxy that strips/replaces incoming `X-Forwarded-Proto` |

`DJANGO_DEBUG` defaults to false in production and cannot be enabled there. Unsafe
or incomplete configuration stops startup. The Render demo sets
`DB_ENGINE=sqlite`, `DB_SQLITE_PATH=/tmp/teamsync.sqlite3`, and
`TEAMSYNC_WEB_WORKERS=1`. Use a file in a writable directory on a persistent disk
if you need that SQLite database to survive restarts. On Render Free, local
files reset whenever the service spins down, restarts, or redeploys.
[Render filesystem limits](https://render.com/docs/free#local-files-lost-on-redeploy).

For local PostgreSQL testing, set `DB_ENGINE=postgresql` and the credentials
above. Use `DB_SSLMODE=disable` only for the local test database. Changing
`DB_ENGINE` starts the app against the selected database. Transferring existing
records requires a separate data migration.

Generate a secret privately with Django's `get_random_secret_key()`. For
PostgreSQL, `require` encrypts the database connection. Use `verify-full` and your
provider's CA configuration when certificate and host verification is required.

Production redirects HTTP to HTTPS, enables secure session/CSRF cookies, HSTS,
content-type protection, and a no-referrer policy. HTTPS must be configured on the
fronting proxy. HSTS applies to subdomains and is preload-capable, so ensure the
chosen domain and its subdomains support HTTPS before deployment.

## Build and run

Install the pinned requirements, then with production variables configured:

```sh
backend/venv/bin/python backend/manage.py check --deploy --fail-level WARNING
backend/venv/bin/python backend/manage.py migrate --noinput
backend/venv/bin/python backend/manage.py collectstatic --noinput
npm --prefix frontend ci
npm --prefix frontend run build
backend/venv/bin/gunicorn --chdir backend config.wsgi:application \
  --bind 127.0.0.1:8000 --workers "${TEAMSYNC_WEB_WORKERS:-2}" --error-logfile -
```

Serve `frontend/dist` with SPA fallback to `index.html`, forward `/api/` and
`/admin/` to Gunicorn, and serve Django's collected files at `/static/` from
`backend/staticfiles`. Restrict Gunicorn/database access to the proxy/application.
The Vite proxy and Django runserver are development tools. If API/frontend use
different origins, build with `VITE_API_BASE_URL` and configure exact CORS origins.

The demo runs SQLite with immediate write transactions, a 10-second busy
timeout, and one synchronous Gunicorn worker. The default worker count is two.
Gunicorn access logging is intentionally disabled. Configure
proxy/application monitoring without recording invitation query tokens, passwords,
authorization headers, or request bodies.

## Validation and rollout

CI runs backend tests on SQLite and PostgreSQL 17 and checks the production
configuration for both. The PostgreSQL job also applies migrations to a fresh
database. Verify provider TLS, backups, reverse proxies, and concurrent workloads
on the deployed service.

Before public launch, complete the next roadmap milestones: live email delivery,
staging checks on the actual database, backups with
a tested restore, and monitoring. Deploy database migrations once per release
before starting new application workers. Record a rollback/data recovery plan;
changing configuration alone is not a SQLite-to-PostgreSQL data migration.

[Django deployment checklist](https://docs.djangoproject.com/en/6.0/howto/deployment/checklist/) ·
[Django database backend documentation](https://docs.djangoproject.com/en/6.0/ref/databases/).
