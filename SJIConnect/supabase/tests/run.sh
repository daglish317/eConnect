#!/usr/bin/env bash
# Exécute les tests SQL (D1 → D4) sur une base PostgreSQL de test déjà migrée.
# Prérequis : PostgreSQL >= 15, migrations appliquées dans l'ordre, et les schémas/rôles Supabase
# (auth, storage, anon, authenticated, service_role) — fournis d'office par `supabase start`.
#   DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres bash supabase/tests/run.sh
set -euo pipefail
cd "$(dirname "$0")"
URL="${DATABASE_URL:-postgresql://postgres:postgres@127.0.0.1:54322/postgres}"
for f in 10_d1_comptes.sql 20_d2_referentiel.sql 30_d3_imports_notes.sql 40_d4_publications.sql 50_d4_fcm.sql; do
  echo "--- $f"
  psql "$URL" -q -v ON_ERROR_STOP=1 -f 00_helpers.sql -f "$f" 2>&1 | grep -E "OK|ERROR|FAIL" || true
done
