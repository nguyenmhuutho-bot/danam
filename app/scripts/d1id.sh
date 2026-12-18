#!/usr/bin/env bash
# Tìm (hoặc tạo) D1 "dmx58250" rồi ghi ID vào wrangler.toml — chỉ chạy trong GitHub Actions.
set -euo pipefail
cd "$(dirname "$0")/.."
ID=$(npx wrangler d1 list --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const a=JSON.parse(s);const x=a.find(d=>d.name==="dmx58250");process.stdout.write(x?x.uuid:"")})')
if [ -z "$ID" ]; then
  npx wrangler d1 create dmx58250 >/dev/null
  ID=$(npx wrangler d1 list --json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const a=JSON.parse(s);process.stdout.write(a.find(d=>d.name==="dmx58250").uuid)})')
fi
sed -i "s/^database_id = .*/database_id = \"$ID\"/" wrangler.toml
echo "D1: $ID"
