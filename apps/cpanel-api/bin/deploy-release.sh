#!/bin/bash
set -euo pipefail
umask 077
export PATH=/usr/local/bin:/usr/bin:/bin
BASE="$HOME/nizamlar-shop-deploy"
PUBLIC="$HOME/nizamlar-shop-public"
PHP=/opt/cpanel/ea-php84/root/usr/bin/php
URL=https://shop.nizamlarbaski.com
REPO=https://github.com/fethiaksit/nizamlar-shop
REV="${1:-}"
[[ "$REV" =~ ^[0-9a-f]{40}$ ]] || { echo "Provide approved 40-character release commit"; exit 2; }
[[ -d "$BASE/state" && -d "$BASE/releases" && -d "$PUBLIC" && ! -L "$PUBLIC" ]] || exit 2
exec 9>"$BASE/state/deploy.lock"
flock -n 9 || { echo "Deployment already running"; exit 1; }
WORK=$(mktemp -d "$BASE/releases/stage.XXXXXXXX")
trap 'rm -rf -- "$WORK"' EXIT
cd "$WORK"
ASSETS="$REPO/releases/download/cpanel-api-$REV"
for file in nizamlar-shop-api.tar.gz nizamlar-shop-api.tar.gz.sha256; do
  curl --proto '=https' --proto-redir '=https' -fsSL --max-time 60 --max-filesize 10485760 "$ASSETS/$file" -o "$file"
done
read -r HASH NAME < nizamlar-shop-api.tar.gz.sha256
[[ "$HASH" =~ ^[0-9a-f]{64}$ && "$NAME" == nizamlar-shop-api.tar.gz ]] || exit 1
printf '%s  %s\n' "$HASH" "$NAME" | sha256sum -c -
EXPECTED=$(printf '%s\n' REVISION cart.php health.php products.php | sort)
[[ "$(tar -tzf nizamlar-shop-api.tar.gz | sort)" == "$EXPECTED" ]] || { echo "Unexpected archive members"; exit 1; }
tar -tvzf nizamlar-shop-api.tar.gz | awk 'substr($1,1,1)!="-" {bad=1} END {exit bad}'
mkdir payload
tar -xzf nizamlar-shop-api.tar.gz --no-same-owner --no-same-permissions -C payload
[[ "$(cat payload/REVISION)" == "$REV" ]] || exit 1
FILES=(health.php products.php cart.php)
for file in "${FILES[@]}"; do
  "$PHP" -l "payload/$file"
  [[ -f "$PUBLIC/$file" && ! -L "$PUBLIC/$file" ]] || exit 1
done
check_health() {
  curl -fsS --max-time 20 "$URL/health.php" | "$PHP" -r '$d=json_decode(stream_get_contents(STDIN),true); exit(($d["status"]??"")==="ok" && ($d["database"]??"")==="ok" ? 0 : 1);'
  curl -fsS --max-time 30 "$URL/products.php" | "$PHP" -r '$d=json_decode(stream_get_contents(STDIN),true); exit(isset($d["products"]) && is_array($d["products"]) ? 0 : 1);'
}
check_health
BACKUP=$(mktemp -d "$HOME/nizamlar-shop-backups/api-$REV.XXXXXXXX")
for file in "${FILES[@]}"; do cp -p "$PUBLIC/$file" "$BACKUP/$file"; done
publish() {
  local source="$1" file="$2" temp
  temp=$(mktemp "$PUBLIC/.deploy.XXXXXXXX")
  if ! install -m 644 "$source" "$temp" || ! mv -f "$temp" "$PUBLIC/$file"; then
    rm -f -- "$temp"
    return 1
  fi
}
rollback() {
  local file failed=0
  for file in "${FILES[@]}"; do publish "$BACKUP/$file" "$file" || failed=1; done
  return "$failed"
}
for file in "${FILES[@]}"; do
  if ! publish "payload/$file" "$file"; then
    rollback || echo "ROLLBACK FAILED: $BACKUP" >&2
    exit 1
  fi
done
# Explicit checks: do not rely on errexit inside a conditional.
if ! (set -o pipefail; curl -fsS --max-time 20 "$URL/health.php" | "$PHP" -r '$d=json_decode(stream_get_contents(STDIN),true); exit(($d["status"]??"")==="ok" && ($d["database"]??"")==="ok" ? 0 : 1);') ||
   ! (set -o pipefail; curl -fsS --max-time 30 "$URL/products.php" | "$PHP" -r '$d=json_decode(stream_get_contents(STDIN),true); exit(isset($d["products"]) && is_array($d["products"]) ? 0 : 1);'); then
  rollback || echo "ROLLBACK FAILED: $BACKUP" >&2
  echo "Deployment health check failed; backup: $BACKUP"
  exit 1
fi
printf '%s\n' "$REV" > "$BASE/state/installed-revision.tmp"
mv "$BASE/state/installed-revision.tmp" "$BASE/state/installed-revision"
echo "DEPLOYMENT OK: $REV"
echo "BACKUP: $BACKUP"
