"""Server tĩnh để thử bản web, luôn bắt trình duyệt tải bản mới nhất (không lưu đệm).

Dùng: python web/serve.py [cổng] [thư mục]   (mặc định 8123 và thư mục gốc repo)
Rồi mở http://localhost:8123/web/vision/demo.html
"""
import functools
import http.server
import json
import os
import re
import sys
import urllib.parse


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # python -m http.server không gửi Cache-Control, trình duyệt có thể giữ file JS cũ
        # hàng giờ và chạy code cũ dù đã sửa (đã gặp 12/11).
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_POST(self):
        # Nút "Lưu tín hiệu" trên trang thử gửi chuỗi cổ tay về đây, lưu vào thư mục logs/ ở gốc repo.
        url = urllib.parse.urlparse(self.path)
        if not url.path.endswith("/save-log"):
            self.send_error(404)
            return
        size = int(self.headers.get("Content-Length", 0))
        if size > 5_000_000:
            self.send_error(413)
            return
        body = self.rfile.read(size)
        try:
            json.loads(body)
        except ValueError:
            self.send_error(400)
            return
        name = urllib.parse.parse_qs(url.query).get("name", ["tin-hieu.json"])[0]
        name = re.sub(r"[^\w.-]", "_", os.path.basename(name))[:100] or "tin-hieu.json"
        os.makedirs(LOGS, exist_ok=True)
        with open(os.path.join(LOGS, name), "wb") as f:
            f.write(body)
        print("Đã lưu", os.path.join(LOGS, name))
        self.send_response(200)
        self.end_headers()


REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
LOGS = os.path.join(REPO, "logs")

if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # console Windows không in được tiếng Việt
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8123
    root = sys.argv[2] if len(sys.argv) > 2 else REPO
    handler = functools.partial(NoCache, directory=root)
    print(f"Phục vụ {os.path.abspath(root)} tại http://localhost:{port}")
    http.server.ThreadingHTTPServer(("127.0.0.1", port), handler).serve_forever()
