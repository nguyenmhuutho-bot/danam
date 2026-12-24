#!/usr/bin/env bash
# Dựng máy thử cho hướng dẫn: bash app/tools/hd/may-thu.sh <thư mục tạm> [cổng]. Cần wrangler (biến WR, mặc định npx wrangler@4).
# Chép app vào thư mục tạm, tạo D1 trống tại máy, chạy ở http://localhost:<cổng>, nạp dữ liệu giả (dulieu.mjs). Mã tiến trình ghi ở <thư mục tạm>/pid.
set -e
W=${1:?thiếu thư mục tạm}; P=${2:-8799}; H=$(cd "$(dirname "$0")" && pwd); A=$(cd "$H/../.." && pwd); WR=${WR:-npx --yes wrangler@4}
mkdir -p "$W/app"; W=$(cd "$W" && pwd)
[ -f "$W/pid" ] && kill "$(cat "$W/pid")" 2>/dev/null || true
rm -rf "$W/app"; mkdir -p "$W/app"; (cd "$A" && tar cf - --exclude=.wrangler --exclude=node_modules .) | tar xf - -C "$W/app"
cp "$A/../pg/gas/Index.html" "$W/app/public/pgs-page.html"; cp "$H/gio.js" "$W/app/src/gio.js"; cp "$H/main.js" "$W/app/src/main.js"
sed -i 's#^main *=.*#main = "src/main.js"#' "$W/app/wrangler.toml"
sed -i 's#^run_worker_first = \[#&"/__gio", #' "$W/app/wrangler.toml"
cd "$W/app"; rm -rf .wrangler/state
node "$H/dulieu.mjs" sql > "$W/nen.sql"; for f in migrations/*.sql; do cat "$f"; echo; done > "$W/bang.sql"
$WR d1 execute dmx58250 --local --file "$W/bang.sql" >/dev/null; $WR d1 execute dmx58250 --local --file "$W/nen.sql" >/dev/null
node "$H/../toroi-bando.mjs" > "$W/bando.sql"; $WR d1 execute dmx58250 --local --file "$W/bando.sql" >/dev/null
nohup $WR dev --local --port "$P" --inspector-port $((P + 1000)) --test-scheduled > "$W/dev.log" 2>&1 & echo $! > "$W/pid"
for i in $(seq 60); do curl -s -o /dev/null "localhost:$P/api/boot" && break; sleep 0.5; done
node "$H/dulieu.mjs" api "http://localhost:$P"
