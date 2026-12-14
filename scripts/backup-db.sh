#!/usr/bin/env bash
# ==============================================================================
# Nirav Platform - PostgreSQL Database Automated Backup Strategy
# ==============================================================================
set -e

BACKUP_DIR="${BACKUP_DIR:-./backups/postgres}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/nirav_print_db_${TIMESTAMP}.sql.gz"
RETENTION_DAYS=30

mkdir -p "${BACKUP_DIR}"

# Extract DB connection string from backend/.env if available
if [ -f "backend/.env" ]; then
  export $(grep -v '^#' backend/.env | xargs)
fi

DB_URL="${DATABASE_URL:-postgresql://postgres:postgres@localhost:5432/nirav_print_db}"
# Strip Prisma ?schema=public parameter for standard libpq/pg_dump compatibility
DB_URL="${DB_URL%%\?*}"

echo "=========================================================="
echo " Starting PostgreSQL Database Backup"
echo " Time: $(date)"
echo " Target: ${BACKUP_FILE}"
echo "=========================================================="

# Add Postgresql 18 Homebrew path if present to match server version
if [ -d "/opt/homebrew/opt/postgresql@18/bin" ]; then
  export PATH="/opt/homebrew/opt/postgresql@18/bin:$PATH"
elif [ -d "/opt/homebrew/Cellar/postgresql@18/18.6/bin" ]; then
  export PATH="/opt/homebrew/Cellar/postgresql@18/18.6/bin:$PATH"
fi

if ! command -v pg_dump &> /dev/null; then
  echo "❌ Error: pg_dump utility is not installed or not in PATH."
  exit 1
fi

# Run pg_dump with compression
pg_dump "${DB_URL}" --clean --if-exists --no-owner --no-privileges | gzip > "${BACKUP_FILE}"

# Verify backup file was created and is non-empty
if [ -s "${BACKUP_FILE}" ]; then
  FILE_SIZE=$(du -h "${BACKUP_FILE}" | cut -f1)
  echo "✅ Backup completed successfully!"
  echo "📦 File Size: ${FILE_SIZE}"
  echo "📁 Location: ${BACKUP_FILE}"
else
  echo "❌ Backup failed or produced empty archive."
  rm -f "${BACKUP_FILE}"
  exit 1
fi

# Prune backups older than RETENTION_DAYS
echo "🧹 Pruning backups older than ${RETENTION_DAYS} days..."
find "${BACKUP_DIR}" -type f -name "nirav_print_db_*.sql.gz" -mtime +${RETENTION_DAYS} -exec rm -f {} \;
echo "✨ Backup routine finished."
