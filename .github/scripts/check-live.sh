#!/usr/bin/env bash
# Chờ link live trả đúng mã commit trong version.txt.
# Dùng: check-live.sh <URL gốc> <mã commit>
set -euo pipefail

base="$1"
expected="$2"
attempts="${ATTEMPTS:-12}"

for ((i = 1; i <= attempts; i++)); do
  live="$(curl -fsS --max-time 20 "$base/version.txt" || true)"
  if [ "$live" = "$expected" ]; then
    echo "$base đang chạy commit $expected."
    exit 0
  fi
  if ((i < attempts)); then sleep 5; fi
done

echo "::error::$base chưa chạy commit $expected sau $attempts lần thử."
exit 1
