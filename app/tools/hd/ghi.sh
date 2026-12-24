#!/bin/bash
# Ghi lại dữ liệu ví dụ của hướng dẫn → app/public/hd-mau.json: ghi.sh <url máy thử 1> [url máy thử 2]
# Dựng máy thử bằng may-thu.sh trước (2 máy thì nhanh gấp đôi: máy 1 ghi Quản lý, máy 2 ghi Nhân viên, PG, Leader).
# Có bài nào không đạt thì KHÔNG ghi đè tệp mẫu. Bài có giờ riêng (gio) đổi giờ của máy thử nên chạy sau cùng.
cd "$(dirname "$0")" || exit 1; A=$1; B=${2:-$1}; T=$(mktemp -d)
ds() { node -e "global.window={};require('../../public/hd-bai.js');console.log(window.HD5BAI.filter(b=>b.v.includes('$1')&&!!b.gio===$2).map(b=>b.k).join(' '))"; }
nhom() { local v=$1 n=$2 u=$3 L=($(ds $1 false)) j x K; for ((j=0;j<n;j++)); do K=""; for ((x=j;x<${#L[@]};x+=n)); do K="$K,${L[x]}"; done; node chay.mjs "$u" --ghi "$T/$v$j.json" --vai $v --loc "${K:1}" > "$T/$v$j.txt" 2>&1 || touch "$T/hong" & done; wait; }
nhom ql 5 "$A" &
if [ "$A" = "$B" ]; then wait; fi
( nhom nv 3 "$B" & nhom pg 2 "$B" & nhom ld 1 "$B" & wait
  for v in nv pg ld; do K=$(ds $v true); [ -z "$K" ] || node chay.mjs "$B" --ghi "$T/${v}g.json" --vai $v --loc "${K// /,}" > "$T/${v}g.txt" 2>&1 || touch "$T/hong"; done ) &
wait
cat "$T"/*.txt | grep -v "✓\|^Đã ghi\|bài đạt"; if [ -e "$T/hong" ]; then echo "Còn bài lỗi, giữ nguyên tệp mẫu cũ."; rm -rf "$T"; exit 1; fi
node gop.mjs ../../public/hd-mau.json "$T"/*.json; rm -rf "$T"
