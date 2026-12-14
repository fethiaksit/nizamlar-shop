#!/bin/bash
set -euo pipefail
umask 077
export PATH=/usr/local/bin:/usr/bin:/bin
BASE="$HOME/nizamlar-shop-deploy"
STATE="$BASE/state"
exec 8>"$STATE/poll.lock"
flock -n 8 || exit 0
REMOTE=https://github.com/fethiaksit/nizamlar-shop.git
BRANCH=refs/heads/feat/cpanel-shopify-migration
TIP=$(timeout 25 git ls-remote --exit-code "$REMOTE" "$BRANCH" | awk -v ref="$BRANCH" '$2==ref {print $1}')
[[ "$TIP" =~ ^[0-9a-f]{40}$ ]] || { echo "Cannot resolve current approval branch"; exit 1; }
URL="https://raw.githubusercontent.com/fethiaksit/nizamlar-shop/$TIP/apps/cpanel-api/deployment/approved-revision.txt"
REV=$(curl --proto '=https' --proto-redir '=https' -fsSL --max-time 20 --max-filesize 128 "$URL")
[[ "$REV" =~ ^[0-9a-f]{40}$ ]] || { echo "Invalid approval revision"; exit 1; }
INSTALLED=$(cat "$STATE/installed-revision" 2>/dev/null || true)
[[ "$REV" != "$INSTALLED" ]] || exit 0
FAILED=$(cat "$STATE/failed-revision" 2>/dev/null || true)
if [[ "$REV" == "$FAILED" ]]; then exit 0; fi
echo "$(date -Is) Installing approved revision $REV"
if /bin/bash "$BASE/scripts/deploy-release.sh" "$REV"; then
    rm -f "$STATE/failed-revision"
else
    printf '%s\n' "$REV" > "$STATE/failed-revision"
    echo "$(date -Is) Deployment failed; inspect logs before retry" >&2
    exit 1
fi
