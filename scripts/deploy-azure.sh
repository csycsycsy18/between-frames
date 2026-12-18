#!/usr/bin/env bash
# ==============================================================================
# Between Frames — Local Build, Package & Atomic Azure Release Script
# ==============================================================================
# Safety Guarantees:
# 1. All TypeScript compilation and Vite bundling run strictly in local WSL2
#    (never on the 836 MiB RAM Azure VM).
# 2. Never modifies, stops, or restarts `sing-box` (TCP 9443).
# 3. Never overwrites or deletes existing release directories
#    (preserves `batch-d-05b8b4e`, `hotfix-1d18475`, and all historical releases).
# 4. Uses an exclusive file lock (`flock`) + same-directory temporary symlink +
#    `mv -Tf` for true POSIX atomic `current` symlink replacement (never `ln -sfn`).
# 5. Automatically rolls back to the previous `current` target if post-deploy
#    verification (HTML, JS/CSS assets, or `sing-box` status) fails.
# ==============================================================================

set -euo pipefail

export PATH="/home/csy/.nvm/versions/node/v24.22.2/bin:$PATH"

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd -P)"
SSH_KEY="${SSH_KEY:-$HOME/.ssh/azure-vps-key}"
REMOTE_USER="${REMOTE_USER:-azureuser}"
REMOTE_HOST="${REMOTE_HOST:-20.78.103.30}"
REMOTE_WEB_ROOT="/var/www/between-frames"
REMOTE_RELEASES_DIR="${REMOTE_WEB_ROOT}/releases"
REMOTE_CURRENT_LINK="${REMOTE_WEB_ROOT}/current"
SWITCH_SCRIPT="$(cd "$(dirname "$0")" && pwd -P)/azure-switch.sh"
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
[[ "$RELEASE_STAGE" =~ ^[a-zA-Z0-9._-]+$ && "$APPROVAL_STATUS" =~ ^[a-zA-Z0-9._-]+$ ]]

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

if [[ ! "$RELEASE_ID" =~ ^[a-zA-Z0-9][a-zA-Z0-9._-]*$ ]]; then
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

TARBALL_LOCAL=$(mktemp /tmp/between-frames.XXXXXXXXXX)
trap 'rm -f "$TARBALL_LOCAL"' EXIT
tar -czf "$TARBALL_LOCAL" -C dist .
TARBALL_SHA256="$(sha256sum "$TARBALL_LOCAL" | awk '{print $1}')"
echo "  Local archive : ${TARBALL_LOCAL} (sha256: ${TARBALL_SHA256})"

SSH_OPTS=(-i "$SSH_KEY" -o BatchMode=yes -o ConnectTimeout=8)

echo "[3/6] Running remote read-only pre-flight check on ${REMOTE_USER}@${REMOTE_HOST}..."
HOST="${REMOTE_USER}@${REMOTE_HOST}"
PID=$(ssh "${SSH_OPTS[@]}" "$HOST" bash -s -- probe "$RELEASE_ID" probe < "$SWITCH_SCRIPT")
[[ "$PID" =~ ^[1-9][0-9]*$ ]]
ssh "${SSH_OPTS[@]}" "$HOST" "
  test -d '$REMOTE_RELEASES_DIR/batch-d-05b8b4e' &&
  test -d '$REMOTE_RELEASES_DIR/hotfix-1d18475' &&
  test ! -e '$REMOTE_RELEASES_DIR/$RELEASE_ID'
"
if [[ "$DRY_RUN" == true ]]; then
  echo "[DRY-RUN] Pre-flight succeeded."
  exit 0
fi

remote_archive=$(ssh "${SSH_OPTS[@]}" "$HOST" 'mktemp /tmp/between-frames.XXXXXXXXXX')
[[ "$remote_archive" =~ ^/tmp/between-frames[.][A-Za-z0-9]{10}$ ]]
scp "${SSH_OPTS[@]}" "$TARBALL_LOCAL" "$HOST:$remote_archive"
ssh "${SSH_OPTS[@]}" "$HOST" bash -s -- deploy "$RELEASE_ID" "$PID" \
  "$remote_archive" "$TARBALL_SHA256" "$RELEASE_STAGE" "$HEAD_COMMIT_SHA" "$CODE_COMMIT_SHA" < "$SWITCH_SCRIPT"
