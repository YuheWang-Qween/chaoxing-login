#!/bin/bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_DIR"

# 从 .preview 读取 expose_port，读取不到 fallback 5000
EXPOSE_PORT=$(awk -F '[ =]+' '/^expose_port/ {gsub(/[^0-9]/, "", $2); print $2; exit}' .preview 2>/dev/null || echo 5000)
export PORT="$EXPOSE_PORT"
export HOSTNAME="0.0.0.0"

# 超星回调地址必须与访问域名一致：预览固定注入 .env 里的预览域名，
# 否则 next.config 的线上域名字面量兜底会覆盖 .env，预览发起超星登录会报 10003。
CHAOXING_REDIRECT_URI_FROM_ENV=$(grep '^CHAOXING_REDIRECT_URI=' .env 2>/dev/null | head -1 | cut -d= -f2- || true)
if [ -n "$CHAOXING_REDIRECT_URI_FROM_ENV" ]; then
  export CHAOXING_REDIRECT_URI="$CHAOXING_REDIRECT_URI_FROM_ENV"
fi

# 清理残留（绝不碰 9000）
fuser -k "${EXPOSE_PORT}/tcp" 2>/dev/null || true
sleep 1

echo "Starting dev server on 0.0.0.0:${EXPOSE_PORT}..."
exec pnpm tsx watch src/server.ts
