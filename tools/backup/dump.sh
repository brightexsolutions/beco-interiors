#!/usr/bin/env bash
# Dump the production database, check the dump, pack it, and encrypt it.
#
#   BACKUP_DB_URL=postgresql://... AGE_PUBLIC_KEY=age1... tools/backup/dump.sh <out-dir>
#
# Writes <out-dir>/backup.tar.gz.age and nothing else outside a temp dir.
# The plain dump never leaves the temp dir and is deleted on exit, so only
# the encrypted archive is ever uploaded.
#
# Two parts, because a restore goes into a fresh Supabase project that
# already has its own auth schema:
#   public.sql     every Beco table, with its data, policies and functions
#   auth-data.sql  data only for the auth schema: the dashboard's sign-ins
#
# PG_DUMP, AGE and VERIFY can be overridden, which is how the tests run this
# with stand-ins. See docs/DEPLOYMENT.md, Backups, for the restore.
set -euo pipefail

out_dir="${1:?usage: dump.sh <out-dir>}"
: "${BACKUP_DB_URL:?BACKUP_DB_URL is not set}"
: "${AGE_PUBLIC_KEY:?AGE_PUBLIC_KEY is not set}"
PG_DUMP="${PG_DUMP:-pg_dump}"
AGE="${AGE:-age}"
here="$(cd "$(dirname "$0")" && pwd)"
VERIFY="${VERIFY:-pnpm --silent --dir $here/../.. backup:verify}"

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/backup"

echo "Dumping public schema"
$PG_DUMP "$BACKUP_DB_URL" --no-owner --schema=public --file="$work/backup/public.sql"

echo "Dumping auth data"
$PG_DUMP "$BACKUP_DB_URL" --no-owner --data-only --schema=auth --file="$work/backup/auth-data.sql"

$VERIFY "$work/backup/public.sql" \
  public.products,public.categories,public.quotes,public.quote_items,public.customers,public.users,public.settings
$VERIFY "$work/backup/auth-data.sql" auth.users

{
  echo "taken_at=${BACKUP_TAKEN_AT:-$(date -u +%Y-%m-%dT%H:%M:%SZ)}"
  echo "pg_dump=$($PG_DUMP --version)"
  echo "restore=docs/DEPLOYMENT.md, Backups"
} > "$work/backup/MANIFEST"

tar -czf "$work/backup.tar.gz" -C "$work" backup
mkdir -p "$out_dir"
$AGE --encrypt --recipient "$AGE_PUBLIC_KEY" --output "$out_dir/backup.tar.gz.age" "$work/backup.tar.gz"
echo "Encrypted archive: $out_dir/backup.tar.gz.age ($(wc -c < "$out_dir/backup.tar.gz.age" | tr -d ' ') bytes)"
