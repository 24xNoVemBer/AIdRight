"""Server tĩnh để thử bản web, luôn bắt trình duyệt tải bản mới nhất (không lưu đệm).

Dùng: python web/serve.py [cổng] [thư mục]   (mặc định 8123 và thư mục gốc repo)
Rồi mở http://localhost:8123/web/vision/demo.html
"""
import functools
import http.server
import os
import sys


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # python -m http.server không gửi Cache-Control, trình duyệt có thể giữ file JS cũ
        # hàng giờ và chạy code cũ dù đã sửa (đã gặp 12/11).
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8123
    root = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
    handler = functools.partial(NoCache, directory=root)
    print(f"Phục vụ {os.path.abspath(root)} tại http://localhost:{port}")
    http.server.ThreadingHTTPServer(("127.0.0.1", port), handler).serve_forever()
