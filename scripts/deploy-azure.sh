#!/usr/bin/env bash
# ==============================================================================
# Between Frames — Local Build, Package & Atomic Azure Release Script
# ==============================================================================
# Safety Guarantees:
# 1. All TypeScript compilation and Vite bundling run strictly in local WSL2
#    (never on the 836 MiB RAM Azure VM).
# 2. Never modifies, stops, or restarts `sing-box` (TCP 8443).
# 3. Never overwrites or deletes existing release directories
#    (preserves `batch-d-05b8b4e`, `hotfix-1d18475`, and all historical releases).
# 4. Uses an exclusive file lock (`flock`) + same-directory temporary symlink +
#    `mv -Tf` for true POSIX atomic `current` symlink replacement (never `ln -sfn`).
# 5. Automatically rolls back to the previous `current` target if post-deploy
#    verification (HTML, JS/CSS assets, or `sing-box` status) fails.
# ==============================================================================

set -euo pipefail

export PATH="/home/csy/.nvm/versions/node/v24.22.2/bin:$PATH"

PROJECT_ROOT="/home/csy/projects/personal_website"
SSH_KEY="${SSH_KEY:-$HOME/.ssh/azure-vps-key}"
REMOTE_USER="${REMOTE_USER:-azureuser}"
REMOTE_HOST="${REMOTE_HOST:-20.78.103.30}"
REMOTE_WEB_ROOT="/var/www/between-frames"
REMOTE_RELEASES_DIR="${REMOTE_WEB_ROOT}/releases"
REMOTE_CURRENT_LINK="${REMOTE_WEB_ROOT}/current"
REMOTE_LOCK_FILE="/var/lock/between-frames-deploy.lock"
PRIMARY_DOMAIN="https://csyverse.dev"
SECONDARY_DOMAIN="https://www.csyverse.dev"

RELEASE_ID=""
RELEASE_STAGE="batch-e-release-candidate"
APPROVAL_STATUS="pending-mobile-gyro-acceptance"
DRY_RUN="false"
ALLOW_DIRTY="false"

usage() {
  cat <<EOF
Usage: ./scripts/deploy-azure.sh [options]

Options:
  --release-id <id>        Explicit release directory name (e.g. batch-e-1a18c05)
  --stage <stage>          Release stage label (default: batch-e-release-candidate)
  --approval <status>      Approval status metadata (default: pending-mobile-gyro-acceptance)
  --allow-dirty            Allow building when git working tree has uncommitted changes
  --dry-run                Run local build, packaging, and remote read-only pre-flight only
  -h, --help               Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --release-id)
      RELEASE_ID="$2"
      shift 2
      ;;
    --stage)
      RELEASE_STAGE="$2"
      shift 2
      ;;
    --approval)
      APPROVAL_STATUS="$2"
      shift 2
      ;;
    --allow-dirty)
      ALLOW_DIRTY="true"
      shift
      ;;
    --dry-run)
      DRY_RUN="true"
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "[ERROR] Unknown argument: $1" >&2
      usage
      exit 1
      ;;
  esac
done

cd "$PROJECT_ROOT"

if [[ "$ALLOW_DIRTY" != "true" ]] && [[ -n "$(git status --porcelain)" ]]; then
  echo "[ERROR] Git working tree is not clean. Commit changes first or pass --allow-dirty." >&2
  git status -s >&2
  exit 1
fi

HEAD_COMMIT_SHA="$(git rev-parse HEAD)"
HEAD_SHORT_SHA="$(git rev-parse --short HEAD)"
CODE_COMMIT_SHA="$(git log -n 1 --format="%H" -- src/ index.html vite.config.ts package.json)"
CODE_SHORT_SHA="$(git log -n 1 --format="%h" -- src/ index.html vite.config.ts package.json)"
GIT_BRANCH="$(git rev-parse --abbrev-ref HEAD)"
BUILD_TIMESTAMP_UTC="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"

if [[ -z "$RELEASE_ID" ]]; then
  RELEASE_ID="rc-${CODE_SHORT_SHA}-$(date -u +%Y%m%d%H%M)"
fi

if [[ ! "$RELEASE_ID" =~ ^[a-zA-Z0-9._-]+$ ]]; then
  echo "[ERROR] Invalid RELEASE_ID '$RELEASE_ID'. Use only alphanumeric characters, dots, underscores, or hyphens." >&2
  exit 1
fi

echo "=================================================================="
echo "Between Frames — Deployment Pipeline"
echo "  Release ID       : ${RELEASE_ID}"
echo "  Release Stage    : ${RELEASE_STAGE}"
echo "  Approval Status  : ${APPROVAL_STATUS}"
echo "  Git Branch       : ${GIT_BRANCH}"
echo "  HEAD Commit SHA  : ${HEAD_COMMIT_SHA} (${HEAD_SHORT_SHA})"
echo "  Code Commit SHA  : ${CODE_COMMIT_SHA} (${CODE_SHORT_SHA})"
echo "  Dry Run          : ${DRY_RUN}"
echo "=================================================================="

echo "[1/6] Running mandatory local WSL2 checks (tsc, lint, build, audit)..."
npx tsc -b
npm run lint
npm run build
npm audit --omit=dev

echo "[2/6] Writing release metadata (.release-meta.json) and SHA256SUMS..."
cat > dist/.release-meta.json <<EOF
{
  "project": "Between Frames",
  "releaseId": "${RELEASE_ID}",
  "releaseStage": "${RELEASE_STAGE}",
  "approvalStatus": "${APPROVAL_STATUS}",
  "branch": "${GIT_BRANCH}",
  "headCommitSha": "${HEAD_COMMIT_SHA}",
  "headShortSha": "${HEAD_SHORT_SHA}",
  "codeCommitSha": "${CODE_COMMIT_SHA}",
  "codeShortSha": "${CODE_SHORT_SHA}",
  "builtAtUtc": "${BUILD_TIMESTAMP_UTC}",
  "builtIn": "WSL2-local"
}
EOF

(
  cd dist
  find . -type f ! -name "SHA256SUMS" -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS
)

TARBALL_LOCAL="/tmp/between-frames-${RELEASE_ID}.tar.gz"
tar -czf "$TARBALL_LOCAL" -C dist .
TARBALL_SHA256="$(sha256sum "$TARBALL_LOCAL" | awk '{print $1}')"
echo "  Local archive : ${TARBALL_LOCAL} (sha256: ${TARBALL_SHA256})"

SSH_OPTS=(-i "$SSH_KEY" -o BatchMode=yes -o ConnectTimeout=8)

echo "[3/6] Running remote read-only pre-flight check on ${REMOTE_USER}@${REMOTE_HOST}..."
PREFLIGHT_OUT="$(ssh "${SSH_OPTS[@]}" "${REMOTE_USER}@${REMOTE_HOST}" "
  set -euo pipefail
  SINGBOX_ACTIVE=\$(systemctl is-active sing-box)
  NGINX_ACTIVE=\$(systemctl is-active nginx)
  SINGBOX_PID=\$(systemctl show -p MainPID --value sing-box)
  SINGBOX_PORT=\$(sudo ss -tlnp | grep -E ':8443\b' || true)
  CURRENT_TARGET=\$(readlink -f '${REMOTE_CURRENT_LINK}')
  if [[ \"\$SINGBOX_ACTIVE\" != 'active' ]] || [[ -z \"\$SINGBOX_PORT\" ]]; then
    echo 'ERROR: sing-box is not active on port 8443!' >&2
    exit 2
  fi
  if [[ \"\$NGINX_ACTIVE\" != 'active' ]]; then
    echo 'ERROR: nginx is not active!' >&2
    exit 3
  fi
  if [[ ! -d '${REMOTE_RELEASES_DIR}/batch-d-05b8b4e' ]] || [[ ! -d '${REMOTE_RELEASES_DIR}/hotfix-1d18475' ]]; then
    echo 'ERROR: required historical releases (batch-d-05b8b4e or hotfix-1d18475) are missing!' >&2
    exit 4
  fi
  if [[ -e '${REMOTE_RELEASES_DIR}/${RELEASE_ID}' ]]; then
    echo 'ERROR: Release directory ${REMOTE_RELEASES_DIR}/${RELEASE_ID} already exists! Refusing to overwrite.' >&2
    exit 5
  fi
  echo \"SINGBOX_PID=\${SINGBOX_PID}\"
  echo \"PREV_TARGET=\${CURRENT_TARGET}\"
")"

SINGBOX_PID_BEFORE="$(echo "$PREFLIGHT_OUT" | grep '^SINGBOX_PID=' | cut -d= -f2)"
PREV_TARGET="$(echo "$PREFLIGHT_OUT" | grep '^PREV_TARGET=' | cut -d= -f2)"

echo "  Remote sing-box  : active on :8443 (MainPID=${SINGBOX_PID_BEFORE})"
echo "  Previous current : ${PREV_TARGET}"
echo "  Protected history: batch-d-05b8b4e & hotfix-1d18475 verified present"

if [[ "$DRY_RUN" == "true" ]]; then
  echo "[DRY-RUN] Pre-flight succeeded. Skipping upload and symlink switch."
  rm -f "$TARBALL_LOCAL"
  exit 0
fi

echo "[4/6] Uploading ${TARBALL_LOCAL} to ${REMOTE_HOST}:/tmp/..."
scp "${SSH_OPTS[@]}" "$TARBALL_LOCAL" "${REMOTE_USER}@${REMOTE_HOST}:/tmp/between-frames-${RELEASE_ID}.tar.gz"
rm -f "$TARBALL_LOCAL"

echo "[5/6] Extracting release, verifying SHA256SUMS, and atomically switching 'current' via mv -Tf..."
ssh "${SSH_OPTS[@]}" "${REMOTE_USER}@${REMOTE_HOST}" "
  set -euo pipefail
  exec 9>'${REMOTE_LOCK_FILE}'
  if ! flock -n 9; then
    echo '[ERROR] Another deployment or rollback is currently holding ${REMOTE_LOCK_FILE}' >&2
    exit 10
  fi

  ACTUAL_TAR_SHA=\$(sha256sum '/tmp/between-frames-${RELEASE_ID}.tar.gz' | awk '{print \$1}')
  if [[ \"\$ACTUAL_TAR_SHA\" != '${TARBALL_SHA256}' ]]; then
    echo '[ERROR] Tarball SHA256 mismatch on remote server!' >&2
    rm -f '/tmp/between-frames-${RELEASE_ID}.tar.gz'
    exit 11
  fi

  NEW_REL_DIR='${REMOTE_RELEASES_DIR}/${RELEASE_ID}'
  sudo mkdir -p \"\$NEW_REL_DIR\"
  sudo chown '${REMOTE_USER}:${REMOTE_USER}' \"\$NEW_REL_DIR\"
  tar -xzf '/tmp/between-frames-${RELEASE_ID}.tar.gz' -C \"\$NEW_REL_DIR\"
  rm -f '/tmp/between-frames-${RELEASE_ID}.tar.gz'

  (
    cd \"\$NEW_REL_DIR\"
    sha256sum -c SHA256SUMS >/dev/null
  )

  if [[ ! -s \"\$NEW_REL_DIR/index.html\" ]]; then
    echo '[ERROR] Extracted index.html is missing or empty!' >&2
    exit 12
  fi

  # Atomic symlink switch: create temp symlink in same parent dir, then mv -Tf
  TMP_LINK=\"${REMOTE_WEB_ROOT}/.current.tmp.\$\$\"
  sudo rm -f \"\$TMP_LINK\"
  sudo ln -s \"\$NEW_REL_DIR\" \"\$TMP_LINK\"
  sudo mv -Tf \"\$TMP_LINK\" '${REMOTE_CURRENT_LINK}'

  NEW_TARGET=\$(readlink -f '${REMOTE_CURRENT_LINK}')
  if [[ \"\$NEW_TARGET\" != \"\$NEW_REL_DIR\" ]]; then
    echo '[ERROR] Symlink target verification failed!' >&2
    exit 13
  fi

  if ! sudo nginx -t; then
    echo '[ERROR] nginx -t failed! Rolling back current symlink to ${PREV_TARGET}...' >&2
    RB_LINK=\"${REMOTE_WEB_ROOT}/.current.rb.\$\$\"
    sudo ln -s '${PREV_TARGET}' \"\$RB_LINK\"
    sudo mv -Tf \"\$RB_LINK\" '${REMOTE_CURRENT_LINK}'
    exit 14
  fi

  sudo systemctl reload nginx

  echo \"\$(date -u +'%Y-%m-%dT%H:%M:%SZ') | action=deploy | release=${RELEASE_ID} | stage=${RELEASE_STAGE} | head=${HEAD_COMMIT_SHA} | code=${CODE_COMMIT_SHA} | prev=${PREV_TARGET} | current=\$NEW_TARGET\" | sudo tee -a '${REMOTE_WEB_ROOT}/deploy-history.log' >/dev/null
"

echo "[6/6] Running post-deploy HTTPS, static asset, and sing-box verification..."
rollback_on_failure() {
  echo "[ROLLBACK] Post-deploy check failed! Atomically restoring current -> ${PREV_TARGET}..." >&2
  ssh "${SSH_OPTS[@]}" "${REMOTE_USER}@${REMOTE_HOST}" "
    set -euo pipefail
    exec 9>'${REMOTE_LOCK_FILE}'
    flock -w 10 9
    RB_LINK=\"${REMOTE_WEB_ROOT}/.current.rb.\$\$\"
    sudo rm -f \"\$RB_LINK\"
    sudo ln -s '${PREV_TARGET}' \"\$RB_LINK\"
    sudo mv -Tf \"\$RB_LINK\" '${REMOTE_CURRENT_LINK}'
    sudo nginx -t && sudo systemctl reload nginx
  "
  exit 20
}

# Verify primary & secondary domains return 200 OK
HTTP_STATUS_PRIMARY="$(curl -sS -o /dev/null -w "%{http_code}" --max-time 10 "${PRIMARY_DOMAIN}/" || echo "000")"
HTTP_STATUS_SECONDARY="$(curl -sS -o /dev/null -w "%{http_code}" --max-time 10 "${SECONDARY_DOMAIN}/" || echo "000")"
if [[ "$HTTP_STATUS_PRIMARY" != "200" ]] || [[ "$HTTP_STATUS_SECONDARY" != "200" ]]; then
  echo "[ERROR] HTTPS status check failed (primary=${HTTP_STATUS_PRIMARY}, secondary=${HTTP_STATUS_SECONDARY})" >&2
  rollback_on_failure
fi

# Verify every JS and CSS asset referenced in dist/index.html is reachable with HTTP 200
ASSET_PATHS="$(grep -oE '/assets/[^"'\'' >]+' dist/index.html | sort -u)"
for asset in $ASSET_PATHS; do
  STATUS="$(curl -sS -I -o /dev/null -w "%{http_code}" --max-time 10 "${PRIMARY_DOMAIN}${asset}" || echo "000")"
  if [[ "$STATUS" != "200" ]]; then
    echo "[ERROR] Asset check failed for ${PRIMARY_DOMAIN}${asset} (HTTP ${STATUS})" >&2
    rollback_on_failure
  fi
  echo "  Verified asset   : ${asset} -> HTTP ${STATUS}"
done

# Verify remote sing-box PID and current symlink
POST_OUT="$(ssh "${SSH_OPTS[@]}" "${REMOTE_USER}@${REMOTE_HOST}" "
  echo \"SINGBOX_PID=\$(systemctl show -p MainPID --value sing-box)\"
  echo \"SINGBOX_ACTIVE=\$(systemctl is-active sing-box)\"
  echo \"CURRENT_TARGET=\$(readlink -f '${REMOTE_CURRENT_LINK}')\"
")"
SINGBOX_PID_AFTER="$(echo "$POST_OUT" | grep '^SINGBOX_PID=' | cut -d= -f2)"
SINGBOX_ACTIVE_AFTER="$(echo "$POST_OUT" | grep '^SINGBOX_ACTIVE=' | cut -d= -f2)"
CURRENT_TARGET_AFTER="$(echo "$POST_OUT" | grep '^CURRENT_TARGET=' | cut -d= -f2)"

if [[ "$SINGBOX_ACTIVE_AFTER" != "active" ]] || [[ "$SINGBOX_PID_AFTER" != "$SINGBOX_PID_BEFORE" ]]; then
  echo "[ERROR] sing-box status/PID changed! Before=${SINGBOX_PID_BEFORE}, After=${SINGBOX_PID_AFTER}" >&2
  rollback_on_failure
fi

echo "=================================================================="
echo "Deployment Successful!"
echo "  Active Release   : ${CURRENT_TARGET_AFTER}"
echo "  Previous Release : ${PREV_TARGET} (preserved for instant rollback)"
echo "  Primary URL      : ${PRIMARY_DOMAIN} (HTTP ${HTTP_STATUS_PRIMARY})"
echo "  Secondary URL    : ${SECONDARY_DOMAIN} (HTTP ${HTTP_STATUS_SECONDARY})"
echo "  sing-box (8443)  : active (MainPID=${SINGBOX_PID_AFTER}, unchanged)"
echo "=================================================================="
