#!/usr/bin/env bash
# Runs the row level security tests on a throwaway local Postgres (needs initdb/pg_ctl on PATH
# or in /usr/lib/postgresql/*/bin) and a non-root user. Usage: bash supabase/tests/run-rls-tests.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bin="$(dirname "$(command -v initdb 2>/dev/null || ls /usr/lib/postgresql/*/bin/initdb | tail -1)")"
tmp="$(mktemp -d)"
trap '"$bin/pg_ctl" -D "$tmp/data" stop -m immediate >/dev/null 2>&1 || true; rm -rf "$tmp"' EXIT
"$bin/initdb" -D "$tmp/data" -U postgres --auth=trust >/dev/null
"$bin/pg_ctl" -D "$tmp/data" -o "-k $tmp -p 54329 -c listen_addresses=''" -l "$tmp/log" start >/dev/null
export PGOPTIONS="-c client_min_messages=${RLS_MESSAGES:-warning}"
run() { psql -h "$tmp" -p 54329 -U postgres -d postgres -v ON_ERROR_STOP=1 -q "$@"; }
run -f "$here/supabase-stub.sql"
run -f "$here/../schema.sql"
run -f "$here/../schema.sql"   # must be safe to run twice
# What each item is worth: the newest generated item list (also safe to run twice).
points="$(ls "$here"/../migrations/*_item_points.sql | sort | tail -1)"
run -f "$points"
run -f "$points"
run -f "$here/rls-test.sql"
