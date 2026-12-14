#!/bin/bash
set -euo pipefail
umask 077
export PATH=/usr/local/bin:/usr/bin:/bin
BASE="$HOME/nizamlar-shop-deploy"
STATE="$BASE/state"
exec 8>"$STATE/frontend-poll.lock"
flock -n 8 || exit 0
REMOTE=https://github.com/fethiaksit/nizamlar-shop.git
BRANCH=refs/heads/feat/cpanel-shopify-migration
TIP=$(timeout 25 git ls-remote --exit-code "$REMOTE" "$BRANCH" | awk -v ref="$BRANCH" '$2==ref {print $1}')
[[ "$TIP" =~ ^[0-9a-f]{40}$ ]] || { echo "Cannot resolve current approval branch"; exit 1; }
URL="https://raw.githubusercontent.com/fethiaksit/nizamlar-shop/$TIP/apps/cpanel-api/deployment/approved-frontend-revision.txt"
REV=$(curl --proto '=https' --proto-redir '=https' -fsSL --max-time 20 --max-filesize 128 "$URL")
[[ "$REV" == disabled ]] && exit 0
[[ "$REV" =~ ^[0-9a-f]{40}$ ]] || { echo "Invalid frontend approval"; exit 1; }
[[ "$REV" != "$(cat "$STATE/frontend-installed-revision" 2>/dev/null || true)" ]] || exit 0
[[ "$REV" != "$(cat "$STATE/frontend-failed-revision" 2>/dev/null || true)" ]] || exit 0
echo "$(date -Is) Installing frontend $REV"
if /bin/bash "$BASE/scripts/deploy-frontend.sh" "$REV"; then
  rm -f "$STATE/frontend-failed-revision"
else
  printf '%s\n' "$REV" > "$STATE/frontend-failed-revision"
  echo "$(date -Is) Frontend deployment failed; manual retry required" >&2
  exit 1
fi
