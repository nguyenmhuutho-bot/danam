#!/usr/bin/env bash
# Triển khai thẳng (không qua GitHub Actions), gói luôn thư mục public/ vào Worker
# để khỏi phải tải "assets" riêng. Dùng khi mã Cloudflare trong GitHub bị lỗi.
# Cách chạy: CLOUDFLARE_API_TOKEN=... ./scripts/deploy_tructiep.sh <D1_ID> [thư_mục_tạm]
set -euo pipefail
cd "$(dirname "$0")/.."
D1="${1:?Thiếu D1 database_id}"
# Nhiều phiên cùng sửa app: code đang có phải chứa đủ main mới nhất, không thì app thật bị lùi bản (đã xảy ra 23/12).
git fetch -q origin main
if ! git merge-base --is-ancestor origin/main HEAD; then
  echo "DỪNG: main đã có bản mới hơn. Chạy: git merge origin/main, tăng VERSION, rồi triển khai lại." >&2
  exit 1
fi
OUT="${2:-$(mktemp -d)}"
rm -rf "$OUT" && mkdir -p "$OUT"
cp ../pg/gas/Index.html public/pgs-page.html
cp -r src migrations "$OUT/"
mkdir -p "$OUT/src/static"
cp public/* "$OUT/src/static/"

node - "$OUT" <<'EOF'
const fs = require('fs'), path = require('path');
const out = process.argv[2], dir = path.join(out, 'src/static');
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', webmanifest: 'application/manifest+json', json: 'application/json', png: 'image/png', webp: 'image/webp', ico: 'image/x-icon', svg: 'image/svg+xml', css: 'text/css', ttf: 'font/ttf' };
const files = fs.readdirSync(dir);
let imp = '', map = '';
files.forEach((f, i) => {
  // .json: wrangler tự đổi thành đối tượng, trả ra máy thành "[object Object]" → đổi đuôi .txt để gói nguyên chữ
  let g = f; if (/\.json$/.test(f)) { g = f + '.txt'; fs.renameSync(path.join(dir, f), path.join(dir, g)); }
  imp += `import f${i} from './static/${g}';\n`;
  map += `  '/${f}': [f${i}, '${types[f.split('.').pop()] || 'application/octet-stream'}'],\n`;
});
fs.writeFileSync(path.join(out, 'src/entry.js'), `${imp}
import app from './index.js';
const FILES = {
${map}};
const ASSETS = {
  async fetch(req) {
    const u = new URL(req.url);
    let p = u.pathname === '/' ? '/index.html' : u.pathname;
    let f = FILES[p] || (FILES[p + '.html']);
    if (!f) f = FILES['/index.html'];
    const cache = /\\.(png|webp|ico|ttf)$/.test(p) ? 'public, max-age=86400' : 'no-cache';
    return new Response(f[0], { headers: { 'content-type': f[1], 'cache-control': cache } });
  }
};
export default {
  fetch: (req, env, ctx) => app.fetch(req, { ...env, ASSETS }, ctx),
  scheduled: (ev, env, ctx) => app.scheduled(ev, { ...env, ASSETS }, ctx),
};
`);
EOF

sed -e 's#^main = .*#main = "src/entry.js"#' \
    -e "s/^database_id = .*/database_id = \"$D1\"/" \
    -e '/^\[assets\]/,/^$/d' wrangler.toml > "$OUT/wrangler.toml"
cat >> "$OUT/wrangler.toml" <<'EOF'

[[rules]]
type = "Text"
globs = ["**/*.html", "**/static/*.js", "**/*.webmanifest", "**/static/*.txt"]
fallthrough = true

[[rules]]
type = "Data"
globs = ["**/*.png", "**/*.webp", "**/*.ico", "**/*.ttf"]
fallthrough = true
EOF
cd "$OUT" && ${WRANGLER:-npx wrangler} deploy
