import sys, subprocess, json, time, os, urllib.request
from pathlib import Path
from http.server import HTTPServer, SimpleHTTPRequestHandler
import threading

sys.stdout.reconfigure(encoding='utf-8')
root = Path(__file__).resolve().parents[2]
web_dir = root / 'evidence/visual-recovery/vr06-r4-web'
port = 19008

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(web_dir), **kwargs)
    def log_message(self, format, *args):
        pass # silent

server = HTTPServer(('127.0.0.1', port), Handler)
server_thread = threading.Thread(target=server.serve_forever, daemon=True)
server_thread.start()

print(f"Started local HTTP server at http://127.0.0.1:{port}/ serving {web_dir}")

# Wait for server
for _ in range(50):
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/", timeout=1) as resp:
            if resp.status == 200:
                print("Server is responsive.")
                break
    except Exception:
        time.sleep(0.1)

cli = 'C:/Users/vinhle/AppData/Roaming/npm/playwright-cli.cmd'
session = 'vr06-r4-gemini'

try:
    # 1. Open browser session
    print("Opening playwright session...")
    open_res = subprocess.run([cli, f'-s={session}', 'open', f'http://127.0.0.1:{port}/'], capture_output=True, text=True, cwd=str(root))
    print(f"Open exit: {open_res.returncode}")

    # 2. Run code suite
    print("Executing vr06-r4-suite.js...")
    suite_file = 'evidence/visual-recovery/vr06-r4/vr06-r4-suite.js'
    run_res = subprocess.run([cli, f'-s={session}', 'run-code', f'--filename={suite_file}'], capture_output=True, text=True, cwd=str(root), encoding='utf-8', errors='replace')
    print(f"Run-code exit: {run_res.returncode}")

    (root / 'evidence/visual-recovery/vr06-r4/vr06-r4-cli.log').write_text(run_res.stdout + '\n' + run_res.stderr, encoding='utf-8')

    # Parse result
    try:
        raw = run_res.stdout.split('### Result', 1)[1].split('### Ran Playwright code', 1)[0].strip()
        result = json.loads(raw)
        out_json = root / 'evidence/visual-recovery/vr06-r4/vr06-r4-measurements.json'
        out_json.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
        print(f"Saved measurements to {out_json}")
        print("Suite passed:", result.get('passed'))
        if result.get('error'):
            print("Suite error:", result.get('error'))
        for c in result.get('cases', []):
            print(f"Viewport {c['width']}x{c['height']} scale {c['scale']}: checks={c.get('checks')}")
    except Exception as e:
        print("Failed to parse result:", e)
        print("Tail of stdout:")
        print(run_res.stdout[-1500:])

finally:
    # Close browser session
    print("Closing playwright session...")
    subprocess.run([cli, f'-s={session}', 'close'], capture_output=True, text=True, cwd=str(root))
    server.shutdown()
    print("Server stopped.")
