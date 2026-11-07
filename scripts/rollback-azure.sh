#!/usr/bin/env bash
# ==============================================================================
# Between Frames — Atomic Azure Rollback & Release Inspection Script
# ==============================================================================
# Safety Guarantees:
# 1. Never deletes any release directory in /var/www/between-frames/releases/.
# 2. Never modifies, stops, or restarts `sing-box` (TCP 8443).
# 3. Uses `flock` + same-directory temporary symlink + `mv -Tf` for true atomic
#    `current` symlink switching (never `ln -sfn`).
# 4. Verifies `readlink -f`, HTTPS 200 on index.html and all referenced JS/CSS
#    assets, and `sing-box` 8443 status & PID after switching.
# ==============================================================================

set -euo pipefail

SSH_KEY="${SSH_KEY:-$HOME/.ssh/azure-vps-key}"
REMOTE_USER="${REMOTE_USER:-azureuser}"
REMOTE_HOST="${REMOTE_HOST:-20.78.103.30}"
REMOTE_WEB_ROOT="/var/www/between-frames"
REMOTE_RELEASES_DIR="${REMOTE_WEB_ROOT}/releases"
REMOTE_CURRENT_LINK="${REMOTE_WEB_ROOT}/current"
REMOTE_LOCK_FILE="/var/lock/between-frames-deploy.lock"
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
if [[ ! "$TARGET_RELEASE_ID" =~ ^[a-zA-Z0-9._-]+$ ]]; then
  echo "[ERROR] Invalid release ID: $TARGET_RELEASE_ID" >&2
  exit 1
fi

TARGET_DIR="${REMOTE_RELEASES_DIR}/${TARGET_RELEASE_ID}"

echo "=================================================================="
echo "Between Frames — Atomic Rollback / Release Switch"
echo "  Target Release   : ${TARGET_DIR}"
echo "=================================================================="

echo "[1/3] Checking remote state and sing-box health..."
PRE_OUT="$(ssh "${SSH_OPTS[@]}" "${REMOTE_USER}@${REMOTE_HOST}" "
  set -euo pipefail
  if [[ ! -d '${TARGET_DIR}' ]] || [[ ! -s '${TARGET_DIR}/index.html' ]]; then
    echo 'ERROR: Target release ${TARGET_DIR} does not exist or is missing index.html!' >&2
    exit 2
  fi
  SINGBOX_ACTIVE=\$(systemctl is-active sing-box)
  SINGBOX_PID=\$(systemctl show -p MainPID --value sing-box)
  SINGBOX_PORT=\$(sudo ss -tlnp | grep -E ':8443\b' || true)
  if [[ \"\$SINGBOX_ACTIVE\" != 'active' ]] || [[ -z \"\$SINGBOX_PORT\" ]]; then
    echo 'ERROR: sing-box is not active on port 8443!' >&2
    exit 3
  fi
  echo \"PREV_TARGET=\$(readlink -f '${REMOTE_CURRENT_LINK}')\"
  echo \"SINGBOX_PID=\${SINGBOX_PID}\"
")"

PREV_TARGET="$(echo "$PRE_OUT" | grep '^PREV_TARGET=' | cut -d= -f2)"
SINGBOX_PID_BEFORE="$(echo "$PRE_OUT" | grep '^SINGBOX_PID=' | cut -d= -f2)"

echo "  Previous current : ${PREV_TARGET}"
echo "  sing-box (8443)  : active (MainPID=${SINGBOX_PID_BEFORE})"

echo "[2/3] Performing atomic symlink switch via flock + mv -Tf..."
REMOTE_ASSETS="$(ssh "${SSH_OPTS[@]}" "${REMOTE_USER}@${REMOTE_HOST}" "
  set -euo pipefail
  exec 9>'${REMOTE_LOCK_FILE}'
  if ! flock -n 9; then
    echo '[ERROR] Another deployment or rollback is holding ${REMOTE_LOCK_FILE}' >&2
    exit 10
  fi

  TMP_LINK=\"${REMOTE_WEB_ROOT}/.current.tmp.\$\$\"
  sudo rm -f \"\$TMP_LINK\"
  sudo ln -s '${TARGET_DIR}' \"\$TMP_LINK\"
  sudo mv -Tf \"\$TMP_LINK\" '${REMOTE_CURRENT_LINK}'

  NEW_TARGET=\$(readlink -f '${REMOTE_CURRENT_LINK}')
  if [[ \"\$NEW_TARGET\" != '${TARGET_DIR}' ]]; then
    echo '[ERROR] Symlink verification failed!' >&2
    exit 11
  fi

  sudo nginx -t >/dev/null
  sudo systemctl reload nginx

  echo \"\$(date -u +'%Y-%m-%dT%H:%M:%SZ') | action=rollback-or-switch | target=${TARGET_RELEASE_ID} | prev=${PREV_TARGET} | current=\$NEW_TARGET\" | sudo tee -a '${REMOTE_WEB_ROOT}/deploy-history.log' >/dev/null

  grep -oE '/assets/[^\"'\'' >]+' '${TARGET_DIR}/index.html' | sort -u
")"

echo "[3/3] Verifying HTTPS homepage, referenced JS/CSS assets, current target, and sing-box 8443..."
HTTP_PRIMARY="$(curl -sS -o /dev/null -w "%{http_code}" --max-time 10 "${PRIMARY_DOMAIN}/" || echo "000")"
HTTP_SECONDARY="$(curl -sS -o /dev/null -w "%{http_code}" --max-time 10 "${SECONDARY_DOMAIN}/" || echo "000")"
if [[ "$HTTP_PRIMARY" != "200" ]] || [[ "$HTTP_SECONDARY" != "200" ]]; then
  echo "[ERROR] HTTPS check failed after switch (primary=${HTTP_PRIMARY}, secondary=${HTTP_SECONDARY})!" >&2
  exit 20
fi

for asset in $REMOTE_ASSETS; do
  STATUS="$(curl -sS -I -o /dev/null -w "%{http_code}" --max-time 10 "${PRIMARY_DOMAIN}${asset}" || echo "000")"
  if [[ "$STATUS" != "200" ]]; then
    echo "[ERROR] Asset verification failed for ${PRIMARY_DOMAIN}${asset} (HTTP ${STATUS})!" >&2
    exit 21
  fi
  echo "  Verified asset   : ${asset} -> HTTP ${STATUS}"
done

POST_OUT="$(ssh "${SSH_OPTS[@]}" "${REMOTE_USER}@${REMOTE_HOST}" "
  echo \"CURRENT_TARGET=\$(readlink -f '${REMOTE_CURRENT_LINK}')\"
  echo \"SINGBOX_ACTIVE=\$(systemctl is-active sing-box)\"
  echo \"SINGBOX_PID=\$(systemctl show -p MainPID --value sing-box)\"
  echo \"SINGBOX_PORT_OK=\$(sudo ss -tlnp | grep -c ':8443\b' || true)\"
")"

CURRENT_TARGET_AFTER="$(echo "$POST_OUT" | grep '^CURRENT_TARGET=' | cut -d= -f2)"
SINGBOX_ACTIVE_AFTER="$(echo "$POST_OUT" | grep '^SINGBOX_ACTIVE=' | cut -d= -f2)"
SINGBOX_PID_AFTER="$(echo "$POST_OUT" | grep '^SINGBOX_PID=' | cut -d= -f2)"
SINGBOX_PORT_OK="$(echo "$POST_OUT" | grep '^SINGBOX_PORT_OK=' | cut -d= -f2)"

if [[ "$CURRENT_TARGET_AFTER" != "$TARGET_DIR" ]]; then
  echo "[ERROR] readlink -f mismatch: expected ${TARGET_DIR}, got ${CURRENT_TARGET_AFTER}" >&2
  exit 22
fi

if [[ "$SINGBOX_ACTIVE_AFTER" != "active" ]] || [[ "$SINGBOX_PID_AFTER" != "$SINGBOX_PID_BEFORE" ]] || [[ "$SINGBOX_PORT_OK" -lt 1 ]]; then
  echo "[ERROR] sing-box health check failed after switch!" >&2
  exit 23
fi

echo "=================================================================="
echo "Switch / Rollback Verified!"
echo "  Previous Target  : ${PREV_TARGET} (preserved)"
echo "  Current Target   : ${CURRENT_TARGET_AFTER}"
echo "  HTTPS Status     : ${PRIMARY_DOMAIN} (${HTTP_PRIMARY}), ${SECONDARY_DOMAIN} (${HTTP_SECONDARY})"
echo "  sing-box (8443)  : active (MainPID=${SINGBOX_PID_AFTER}, unchanged)"
echo "=================================================================="
