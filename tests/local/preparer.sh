#!/usr/bin/env bash
# Recrée la base de test à partir des migrations. PGHOST, PGPORT et PGUSER disent où est Postgres.
set -euo pipefail
ici="$(cd "$(dirname "$0")" && pwd)"; sql="$ici/../../supabase"; export PGHOST="${PGHOST:-localhost}" PGPORT="${PGPORT:-5499}" PGUSER="${PGUSER:-postgres}"
jouer() { psql -v ON_ERROR_STOP=1 -q -d "$1" -f "$2"; }
jouer postgres "$ici/base.sql"
jouer fang "$sql/migrations/0001_socle.sql"
jouer fang "$sql/migrations/0002_comptes_commandes_points.sql"
jouer fang "$sql/seed.sql"
for f in "$sql"/migrations/000[3-9]*.sql; do jouer fang "$f"; done
[ "${1:-}" = "site" ] && jouer fang "$ici/essai.sql" || true
