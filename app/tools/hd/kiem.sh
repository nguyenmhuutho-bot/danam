#!/bin/bash
# Kiểm mọi bài hướng dẫn với dữ liệu ví dụ đã ghi (đúng như người dùng xem): kiem.sh "<url 1> [url 2]" [cờ của chay.mjs: --lui --cheo --toi --rong 360 --anh thư mục…]
# VAI="nv pg" để chỉ kiểm vài vai. Báo lỗi khi không thấy ô, bong bóng đè ô / tràn màn, thiếu mẫu, có gọi máy chủ, bộ nhớ máy bị đổi.
cd "$(dirname "$0")" || exit 1; U=($1); shift; T=$(mktemp -d); i=0
for v in ${VAI:-ql nv pg ld}; do case $v in ql) n=${N:-4};; nv) n=3;; pg) n=2;; *) n=1;; esac
  L=($(node -e "global.window={};require('../../public/hd-bai.js');console.log(window.HD5BAI.filter(b=>b.v.includes('$v')).map(b=>b.k).join(' '))"))
  for ((j=0;j<n;j++)); do K=""; for ((x=j;x<${#L[@]};x+=n)); do K="$K,${L[x]}"; done; node chay.mjs "${U[i % ${#U[@]}]}" --vai $v --loc "${K:1}" "$@" > "$T/$v$j.txt" 2>&1 & i=$((i+1)); done; done; wait
cat "$T"/*.txt | grep -v "✓\|bài đạt"; cat "$T"/*.txt | grep "bài đạt" | awk -F'[/ ]' '{a+=$1;b+=$2} END {print a "/" b " bài đạt"; exit a!=b}'; r=$?; rm -rf "$T"; exit $r
