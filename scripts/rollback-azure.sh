#!/usr/bin/env bash
# ==============================================================================
# Between Frames — Atomic Azure Rollback & Release Inspection Script
# ==============================================================================
# Safety Guarantees:
# 1. Never deletes any release directory in /var/www/between-frames/releases/.
# 2. Never modifies, stops, or restarts `sing-box` (TCP 9443).
# 3. Uses `flock` + same-directory temporary symlink + `mv -Tf` for true atomic
#    `current` symlink switching (never `ln -sfn`).
# 4. Verifies `readlink -f`, HTTPS 200 on index.html and all referenced JS/CSS
#    assets, and `sing-box` 9443 status & PID after switching.
# ==============================================================================

set -euo pipefail

SSH_KEY="${SSH_KEY:-$HOME/.ssh/azure-vps-key}"
REMOTE_USER="${REMOTE_USER:-azureuser}"
REMOTE_HOST="${REMOTE_HOST:-20.78.103.30}"
REMOTE_WEB_ROOT="/var/www/between-frames"
REMOTE_RELEASES_DIR="${REMOTE_WEB_ROOT}/releases"
REMOTE_CURRENT_LINK="${REMOTE_WEB_ROOT}/current"
SWITCH_SCRIPT="$(cd "$(dirname "$0")" && pwd -P)/azure-switch.sh"
PRIMARY_DOMAIN="https://csyverse.dev"
SECONDARY_DOMAIN="https://www.csyverse.dev"

SSH_OPTS=(-i "$SSH_KEY" -o BatchMode=yes -o ConnectTimeout=8)

usage() {
  cat <<EOF
Usage:
  ./scripts/rollback-azure.sh --list
  ./scripts/rollback-azure.sh <target-release-id>

Examples:
  ./scripts/rollback-azure.sh --list
  ./scripts/rollback-azure.sh hotfix-1d18475
  ./scripts/rollback-azure.sh batch-d-05b8b4e
EOF
}

if [[ $# -lt 1 ]]; then
  usage
  exit 1
fi

case "$1" in
  -h|--help)
    usage
    exit 0
    ;;
  --list|-l)
    ssh "${SSH_OPTS[@]}" "${REMOTE_USER}@${REMOTE_HOST}" "
      echo '=== Active Symlink ==='
      echo \"current -> \$(readlink -f '${REMOTE_CURRENT_LINK}')\"
      echo ''
      echo '=== Available Releases in ${REMOTE_RELEASES_DIR} ==='
      ls -lt '${REMOTE_RELEASES_DIR}'
      echo ''
      echo '=== Recent Deployment / Rollback History ==='
      tail -n 10 '${REMOTE_WEB_ROOT}/deploy-history.log' 2>/dev/null || echo '(No deploy-history.log yet)'
    "
    exit 0
    ;;
esac

TARGET_RELEASE_ID="$1"
if [[ ! "$TARGET_RELEASE_ID" =~ ^[a-zA-Z0-9][a-zA-Z0-9._-]*$ ]]; then
  echo "[ERROR] Invalid release ID: $TARGET_RELEASE_ID" >&2
  exit 1
fi

TARGET_DIR="${REMOTE_RELEASES_DIR}/${TARGET_RELEASE_ID}"

echo "=================================================================="
echo "Between Frames — Atomic Rollback / Release Switch"
echo "  Target Release   : ${TARGET_DIR}"
echo "=================================================================="

echo "[1/3] Checking remote state and sing-box health..."
HOST="${REMOTE_USER}@${REMOTE_HOST}"
PID=$(ssh "${SSH_OPTS[@]}" "$HOST" bash -s -- probe "$TARGET_RELEASE_ID" probe < "$SWITCH_SCRIPT")
[[ "$PID" =~ ^[1-9][0-9]*$ ]]
ssh "${SSH_OPTS[@]}" "$HOST" bash -s -- rollback "$TARGET_RELEASE_ID" "$PID" < "$SWITCH_SCRIPT"
