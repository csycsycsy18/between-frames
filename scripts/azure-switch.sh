#!/usr/bin/env bash
# Sent to bash over SSH by the two release entry points.
set -euo pipefail
action=$1
release=$2
expected_pid=$3
root=/var/www/between-frames
current=$root/current
target=$root/releases/$release

check_proxy() {
  local pid
  pid=$(systemctl show -p MainPID --value sing-box)
  [[ "$pid" =~ ^[1-9][0-9]*$ ]] || return 1
  [[ "$expected_pid" == probe || "$pid" == "$expected_pid" ]] || return 1
  systemctl is-active --quiet sing-box || return 1
  sudo ss -H -ltnp 'sport = :9443' | grep -F "(\"sing-box\",pid=$pid," >/dev/null || return 1
  printf '%s\n' "$pid"
}

if [[ "$action" == probe ]]; then
  systemctl is-active --quiet nginx
  check_proxy
  exit
fi

exec 9>/var/lock/between-frames-deploy.lock
flock -n 9 || exit 10
previous=$(readlink -e "$current")
[[ -L "$current" && "$previous" == "$root/releases/"* && -s "$previous/index.html" ]]
check_proxy >/dev/null

if [[ "$action" == deploy ]]; then
  archive=$4
  [[ "$(sha256sum "$archive" | cut -d' ' -f1)" == "$5" ]]
  sudo mkdir "$target"
  sudo tar --no-same-owner -xzf "$archive" -C "$target"
  sudo chmod -R u=rwX,go=rX "$target"
  (cd "$target"; sha256sum -c SHA256SUMS >/dev/null)
  rm -f "$archive"
  details="release=$release stage=$6 head=$7 code=$8"
else
  [[ "$action" == rollback ]]
  if [[ -f "$target/SHA256SUMS" ]]; then
    (cd "$target"; sha256sum -c SHA256SUMS >/dev/null)
  fi
  details="target=$release"
fi
[[ ! -L "$target" && -s "$target/index.html" ]]
sudo nginx -t
switch_link() {
  local tmp="$root/.current.tmp.$$"
  sudo ln -s "$1" "$tmp"
  sudo mv -Tf "$tmp" "$current"
}

verify_release() {
  [[ "$(readlink -e "$current")" == "$target" ]] || return 1
  sudo systemctl reload nginx || return 1
  local url status assets
  assets=$(grep -oE '/assets/[a-zA-Z0-9_.-]+' "$target/index.html" | sort -u) || return 1
  for url in https://csyverse.dev/ https://www.csyverse.dev/ ${assets//\/assets\//https:\/\/csyverse.dev\/assets\/}; do
    status=$(curl -sS --max-time 10 -o /dev/null -w '%{http_code}' "$url") || return 1
    [[ "$status" == 200 ]] || return 1
  done
  check_proxy >/dev/null
}

switch_link "$target"
if ! verify_release; then
  echo "Verification failed, restoring $previous" >&2
  switch_link "$previous"
  sudo nginx -t && sudo systemctl reload nginx
  exit 20
fi
echo "$(date -u +%FT%TZ) | action=$action | $details | prev=$previous | current=$target" |
  sudo tee -a "$root/deploy-history.log"
