#!/usr/bin/env bash
set -euo pipefail
exec gunicorn config.wsgi:application --bind "0.0.0.0:${PORT:-8000}" \
  --workers "${TEAMSYNC_WEB_WORKERS:-2}" --error-logfile -
