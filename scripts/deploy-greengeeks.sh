#!/usr/bin/env bash
# Publishes the site to gameeverstudio.com (GreenGeeks shared hosting) over SSH: `npm run deploy`.
# 1. Builds for the live domain (form → /contact.php, no noindex).
# 2. Uploads dist/ to ~/deploy-new on the server.
# 3. Swaps each of the site's own top-level paths in public_html (en/, es/, _astro/, index.html, .htaccess…) for the
#    new one. Nothing else in public_html is touched: games (AON*, thealienfactory*, taf_*, bottlegame), proposals,
#    magicshoplevels, app-ads.txt, the old WordPress firewall files, etc.
# Access: the dedicated key ~/.ssh/gameever_greengeeks (never a password).
set -euo pipefail
cd "$(dirname "$0")/.."

KEY="$HOME/.ssh/gameever_greengeeks"
HOST="gameever@96.127.129.50"
ssh_() { ssh -i "$KEY" -o IdentitiesOnly=yes "$HOST" "$@"; }

echo "== Build"
rm -rf dist
# MSYS_NO_PATHCONV: Git Bash on Windows would turn "/contact.php" into a Windows path.
MSYS_NO_PATHCONV=1 MSYS2_ENV_CONV_EXCL='*' PUBLIC_FORM_ENDPOINT=/contact.php npm run build
grep -q 'data-endpoint="/contact.php"' dist/es/index.html || { echo "Form endpoint missing in the build" >&2; exit 1; }

# The site's own top-level paths (the Cloudflare-style _redirects is not used here: .htaccess does that).
PATHS=$(cd dist && ls -A | grep -v '^_redirects$' | tr '\n' ' ')
echo "== Upload: $PATHS"
(cd dist && tar -cf - $PATHS) | ssh_ 'rm -rf ~/deploy-new ~/deploy-old && mkdir -p ~/deploy-new ~/deploy-old && tar -xf - -C ~/deploy-new'

echo "== Swap"
ssh_ "set -e
cd ~/deploy-new
find . -type d -exec chmod 755 {} + ; find . -type f -exec chmod 644 {} +
for p in $PATHS; do
  [ -e ~/public_html/\$p ] && mv ~/public_html/\$p ~/deploy-old/
  mv ~/deploy-new/\$p ~/public_html/
done
rm -rf ~/deploy-new ~/deploy-old
echo done"

echo "== Check"
for u in https://gameeverstudio.com/es/ https://gameeverstudio.com/en/work/; do
  printf '%s %s\n' "$(curl -s -o /dev/null -w '%{http_code}' "$u")" "$u"
done
curl -s https://gameeverstudio.com/es/ | grep -o 'data-version="[0-9.]*"' | head -1
