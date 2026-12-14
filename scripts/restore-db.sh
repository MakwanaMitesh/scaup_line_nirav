#!/usr/bin/env bash
# ==============================================================================
# Nirav Platform - PostgreSQL Database Restore Utility
# ==============================================================================
set -e

BACKUP_FILE="$1"

if [ -z "${BACKUP_FILE}" ]; then
  echo "Usage: $0 <path_to_backup_file.sql.gz>"
  echo "Example: $0 ./backups/postgres/nirav_print_db_20261130_120000.sql.gz"
  exit 1
fi

if [ ! -f "${BACKUP_FILE}" ]; then
  echo "❌ Error: Backup file '${BACKUP_FILE}' not found."
  exit 1
fi

if [ -f "backend/.env" ]; then
  export $(grep -v '^#' backend/.env | xargs)
fi

DB_URL="${DATABASE_URL:-postgresql://postgres:postgres@localhost:5432/nirav_print_db}"
# Strip Prisma ?schema=public parameter for standard libpq/psql compatibility
DB_URL="${DB_URL%%\?*}"

echo "=========================================================="
echo " ⚠️ PostgreSQL Database Restore Warning"
echo " Target Database: ${DB_URL}"
echo " Source Backup:   ${BACKUP_FILE}"
echo " All current tables will be replaced by the backup snapshot!"
echo "=========================================================="

# Add Postgresql 18 Homebrew path if present to match server version
if [ -d "/opt/homebrew/opt/postgresql@18/bin" ]; then
  export PATH="/opt/homebrew/opt/postgresql@18/bin:$PATH"
elif [ -d "/opt/homebrew/Cellar/postgresql@18/18.6/bin" ]; then
  export PATH="/opt/homebrew/Cellar/postgresql@18/18.6/bin:$PATH"
fi

if ! command -v psql &> /dev/null; then
  echo "❌ Error: psql utility is not installed or not in PATH."
  exit 1
fi

echo "Restoring database from compressed backup..."
gunzip -c "${BACKUP_FILE}" | psql "${DB_URL}" --quiet

echo "✅ Database restored successfully from ${BACKUP_FILE}!"
