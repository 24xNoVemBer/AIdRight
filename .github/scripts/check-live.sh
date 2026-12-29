#!/usr/bin/env bash
# Chờ link live trả đúng precache.json của commit này, rồi kiểm tra hai trang chính mở được.
# precache.json đại diện cho web/app; thay đổi chỉ ở instructor/ hay vision/ thì bước này không phát hiện được.
# Dùng: check-live.sh [URL gốc] [file precache.json để so]
set -euo pipefail

base="${1:-https://floral-boat-0416.lqv15112007.workers.dev}"
expected="${2:-web/app/precache.json}"
attempts="${ATTEMPTS:-12}"

for ((i = 1; i <= attempts; i++)); do
  if curl -fsS --max-time 20 "$base/app/precache.json" | cmp -s - "$expected"; then
    curl -fsS --max-time 20 -o /dev/null "$base/app/"
    curl -fsS --max-time 20 -o /dev/null "$base/instructor/"
    echo "Link live đã khớp với commit này."
    exit 0
  fi
  if ((i < attempts)); then sleep 5; fi
done

echo "::error::$base chưa khớp với commit này sau $attempts lần thử."
exit 1
