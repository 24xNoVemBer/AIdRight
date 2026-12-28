"""Check the local HTTP surface and every precache URL without camera, CDN or database."""
from functools import partial
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer
import json
from pathlib import Path
import sys
from threading import Thread
from urllib.parse import urljoin, urlsplit

WEB = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(WEB))
from serve import NoCache


class QuietHandler(NoCache):
    def log_message(self, *args):
        pass


def check(port, path, marker=None):
    connection = HTTPConnection("127.0.0.1", port, timeout=5)
    try:
        connection.request("GET", path)
        response = connection.getresponse()
        data = response.read()
        if response.status != 200 or not data or response.getheader("Cache-Control") != "no-store":
            raise RuntimeError(f"{path}: HTTP {response.status}, {len(data)} bytes")
        if marker and marker not in data:
            raise RuntimeError(f"{path}: missing {marker!r}")
        if path.endswith(".js") and "javascript" not in response.getheader("Content-Type", ""):
            raise RuntimeError(f"{path}: invalid JavaScript MIME type")
        return data
    finally:
        connection.close()


def main():
    handler = partial(QuietHandler, directory=str(WEB))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            port = server.server_port
            for path, marker in {
                "/app/": b"./js/pwa.js",
                "/instructor/?api=fixtures": b"./js/main.js",
                "/vision/demo.html": b"./pose.js",
                "/vision/pose.js": b"createVision",
                "/vision/rate.js": b"RateMeter",
                "/vision/signal.js": b"rateFft",
                "/shared/api-config.js": b"getApiMode",
                "/app/sw.js": b"precache.json",
                "/instructor/js/main.js": b"import",
            }.items():
                check(port, path, marker)
            manifest = json.loads(check(port, "/app/precache.json"))
            if "./index.html" not in manifest["assets"]:
                raise RuntimeError("Missing ./index.html")
            for item in manifest["assets"]:
                path = urljoin("/app/", item)
                if urlsplit(path).netloc or not path.startswith("/app/"):
                    raise ValueError(f"Unexpected URL: {path}")
                check(port, path)
            print(f"OK: app, instructor, vision, shared | {len(manifest['assets'])} precache URLs | {manifest['version']}")
        finally:
            server.shutdown()
            worker.join()


if __name__ == "__main__":
    main()
