#!/bin/bash
set -euo pipefail
umask 077
export PATH=/usr/local/bin:/usr/bin:/bin
BASE="$HOME/nizamlar-shop-deploy"
PUBLIC="$HOME/nizamlar-shop-public"
PREVIEW="$PUBLIC/preview"
STATE="$BASE/state"
SITE=https://shop.nizamlarbaski.com
REV="${1:-}"
[[ "$REV" =~ ^[0-9a-f]{40}$ ]] || { echo "Invalid frontend revision"; exit 2; }
[[ -d "$PUBLIC" && ! -L "$PUBLIC" && -d "$BASE/releases" && -d "$STATE" ]] || exit 2
exec 9>"$STATE/frontend-deploy.lock"
flock -n 9 || exit 1
WORK=$(mktemp -d "$BASE/releases/frontend.XXXXXXXX")
trap 'rm -rf -- "$WORK"' EXIT
cd "$WORK"
ASSETS="https://github.com/fethiaksit/nizamlar-shop/releases/download/cpanel-frontend-$REV"
for f in nizamlar-shop-frontend.tar.gz nizamlar-shop-frontend.tar.gz.sha256; do
  curl --proto '=https' --proto-redir '=https' -fsSL --max-time 90 --max-filesize 20971520 "$ASSETS/$f" -o "$f"
done
read -r HASH NAME < nizamlar-shop-frontend.tar.gz.sha256
[[ "$HASH" =~ ^[0-9a-f]{64}$ && "$NAME" == nizamlar-shop-frontend.tar.gz ]] || exit 1
printf '%s  %s\n' "$HASH" "$NAME" | sha256sum -c -
tar -tzf "$NAME" > members
[[ $(wc -l < members) -le 200 ]] || exit 1
if grep -Ev '^(index\.html|REVISION|assets/[a-zA-Z0-9_-]+(\.[a-zA-Z0-9_-]+)*\.(js|css))$' members; then
  echo "Unexpected archive member"; exit 1
fi
[[ $(sort members | uniq -d | wc -l) -eq 0 ]] || exit 1
grep -qx index.html members
grep -qx REVISION members
grep -Eq '^assets/.*\.js$' members
tar -tvzf "$NAME" | awk 'substr($1,1,1)!="-" {bad=1} {sum+=$3} END {exit (bad || sum>52428800)}'
mkdir payload
tar -xzf "$NAME" --no-same-owner --no-same-permissions -C payload
[[ "$(cat payload/REVISION)" == "$REV" ]] || exit 1
grep -q noindex payload/index.html
grep -q './assets/' payload/index.html
# Do not overwrite an unrelated existing preview folder.
if [[ -e "$PREVIEW" && ( ! -d "$PREVIEW" || -L "$PREVIEW" || ! -f "$STATE/frontend-managed" ) ]]; then
  echo "Existing preview path is not managed by this installer"; exit 1
fi
if [[ ! -e "$PREVIEW" ]]; then
  mkdir -m 755 "$PREVIEW"
  printf '%s\n' managed > "$STATE/frontend-managed"
fi
[[ ! -L "$PREVIEW/releases" ]] || exit 1
mkdir -p "$PREVIEW/releases"
chmod 755 "$PREVIEW/releases"
DEST="$PREVIEW/releases/$REV"
[[ ! -L "$DEST" ]] || exit 1
if [[ ! -e "$DEST" ]]; then
  find payload -type d -exec chmod 755 {} +
  find payload -type f -exec chmod 644 {} +
  mv payload "$DEST"
else
  # Only reuse an identical immutable release.
  diff -qr payload "$DEST"
fi
# Verify the exact staged files via HTTPS before switching the preview entrypoint.
while IFS= read -r f; do
  curl -fsS --max-time 30 "$SITE/preview/releases/$REV/$f" -o http-file
  cmp "$DEST/$f" http-file
done < members
curl -fsS --max-time 20 "$SITE/health.php" | /opt/cpanel/ea-php84/root/usr/bin/php -r '$d=json_decode(stream_get_contents(STDIN),true); exit(($d["status"]??"")==="ok" && ($d["database"]??"")==="ok" ? 0 : 1);'
ENTRY="$PREVIEW/index.html"
[[ ! -L "$ENTRY" ]] || exit 1
if [[ -f "$ENTRY" ]]; then
  cp -p "$ENTRY" "$STATE/frontend-previous-index.html"
else
  rm -f "$STATE/frontend-previous-index.html"
fi
printf '<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta http-equiv="refresh" content="0;url=./releases/%s/"><title>Nizamlar Shop</title></head><body><a href="./releases/%s/">Mağaza önizlemesini aç</a></body></html>\n' "$REV" "$REV" > entry.html
publish() {
  local tmp
  tmp=$(mktemp "$PREVIEW/.index.XXXXXXXX") || return 1
  if ! install -m 644 "$1" "$tmp" || ! mv -f "$tmp" "$ENTRY"; then
    rm -f "$tmp"; return 1
  fi
}
publish entry.html
if ! curl -fsS --max-time 20 "$SITE/preview/index.html?rev=$REV" -o entry-http || ! cmp entry.html entry-http; then
  if [[ -f "$STATE/frontend-previous-index.html" ]]; then
    publish "$STATE/frontend-previous-index.html" || echo "ROLLBACK FAILED" >&2
  else
    rm -f "$ENTRY"
  fi
  exit 1
fi
printf '%s\n' "$REV" > "$STATE/frontend-installed-revision.tmp"
mv "$STATE/frontend-installed-revision.tmp" "$STATE/frontend-installed-revision"
echo "FRONTEND DEPLOYMENT OK: $REV"
echo "PREVIEW: $SITE/preview/"
