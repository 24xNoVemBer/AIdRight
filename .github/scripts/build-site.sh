#!/usr/bin/env bash
# Gom các file cần phục vụ từ web/ vào một thư mục, bỏ test, tài liệu và công cụ.
# Dùng: build-site.sh [thư mục đích] [mã commit]
set -euo pipefail
cd "$(dirname "$0")/../.."

out="${1:-dist}"
if [ -e "$out" ]; then
  echo "Thư mục $out đã có sẵn, xoá hoặc chọn chỗ khác." >&2
  exit 1
fi

cp -R web "$out"
rm -rf "$out"/{app,instructor,vision}/{docs,test,tools} "$out/tools" "$out/serve.py" "$out/package.json"
# version.txt cho biết link đang chạy commit nào.
echo "${2:-$(git rev-parse HEAD)}" > "$out/version.txt"

for f in index.html app/index.html app/sw.js app/precache.json instructor/index.html vision/pose.js shared/api-config.js; do
  [ -s "$out/$f" ] || { echo "Thiếu $f trong $out" >&2; exit 1; }
done
echo "Đã gom $(find "$out" -type f | wc -l) file vào $out."
