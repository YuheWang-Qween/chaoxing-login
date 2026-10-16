#!/bin/bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_DIR"

PORT="${DEPLOY_RUN_PORT:-5000}"
export PORT
export HOSTNAME="0.0.0.0"
export COZE_PROJECT_ENV=PROD

echo "Starting HTTP service on port ${PORT} for deploy..."
exec node dist/server.js
