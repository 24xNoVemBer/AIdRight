#!/usr/bin/env node
/**
 * Công cụ chụp ảnh màn hình tự động bằng Chrome / Edge Headless (CDP thuần Node).
 *
 * Cách dùng:
 *   node web/app/tools/shoot.mjs goi1        # chụp mọi id × state của Gói 1
 *   node web/app/tools/shoot.mjs             # chụp toàn bộ các gói màn app (Gói 1–5)
 *   node web/app/tools/shoot.mjs --id=home   # chụp riêng một màn để kiểm tra nhanh
 *
 * Ảnh xuất ra: web/app/docs/goi<N>/<id>-<state>.png đúng kích thước 390×844 hoặc 844×390.
 */

import fs from "node:fs";
import os from "node:os";
import http from "node:http";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expandManifestStates } from "../js/screens/manifest.js";
import { buildHash } from "../js/core/router.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.resolve(__dirname, "..");
const REPO_DIR = path.resolve(APP_DIR, "..", "..");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".woff2": "font/woff2",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
};

export function findBrowserExecutable() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }

  const candidates =
    process.platform === "win32"
      ? [
          path.join(process.env.ProgramFiles || "", "Google/Chrome/Application/chrome.exe"),
          path.join(process.env["ProgramFiles(x86)"] || "", "Google/Chrome/Application/chrome.exe"),
          path.join(process.env.LOCALAPPDATA || "", "Google/Chrome/Application/chrome.exe"),
          path.join(process.env.ProgramFiles || "", "Microsoft/Edge/Application/msedge.exe"),
          path.join(process.env["ProgramFiles(x86)"] || "", "Microsoft/Edge/Application/msedge.exe"),
        ]
      : process.platform === "darwin"
        ? [
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
          ]
        : [
            "/usr/bin/google-chrome",
            "/usr/bin/google-chrome-stable",
            "/usr/bin/chromium",
            "/usr/bin/chromium-browser",
            "/usr/bin/microsoft-edge",
          ];

  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error(
    "Không tìm thấy Google Chrome hoặc Microsoft Edge. Hãy đặt biến môi trường CHROME_PATH."
  );
}

export function startStaticServer(rootDir = REPO_DIR) {
  const resolvedRoot = path.resolve(rootDir);

  const server = http.createServer((req, res) => {
    try {
      const urlObj = new URL(req.url || "/", "http://127.0.0.1");
      const relPathname = decodeURIComponent(urlObj.pathname).replace(/^\/+/, "");
      const targetPath = path.resolve(resolvedRoot, relPathname);

      if (!targetPath.startsWith(resolvedRoot)) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
      }

      if (!fs.existsSync(targetPath)) {
        res.writeHead(404, { "Cache-Control": "no-store" });
        res.end("Not Found");
        return;
      }

      const stat = fs.statSync(targetPath);
      if (stat.isDirectory()) {
        if (!urlObj.pathname.endsWith("/")) {
          res.writeHead(302, { Location: `${urlObj.pathname}/` });
          res.end();
          return;
        }
        const entries = fs.readdirSync(targetPath, { withFileTypes: true });
        const links = entries
          .map((e) => {
            const suffix = e.isDirectory() ? "/" : "";
            const name = `${e.name}${suffix}`;
            return `<li><a href="${encodeURIComponent(e.name)}${suffix}">${name}</a></li>`;
          })
          .join("\n");
        res.writeHead(200, {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
        });
        res.end(`<!DOCTYPE html><html><body><ul>${links}</ul></body></html>`);
        return;
      }

      const ext = path.extname(targetPath).toLowerCase();
      const contentType = MIME_TYPES[ext] || "application/octet-stream";
      res.writeHead(200, {
        "Content-Type": contentType,
        "Cache-Control": "no-store",
      });
      fs.createReadStream(targetPath).pipe(res);
    } catch (err) {
      res.writeHead(500);
      res.end(String(err));
    }
  });

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({
        port: addr.port,
        close: () => new Promise((r) => server.close(() => r())),
      });
    });
  });
}

export async function launchHeadlessCdp(browserPath) {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "first-aide-shot-"));
  const args = [
    "--headless=new",
    "--remote-debugging-port=0",
    `--user-data-dir=${userDataDir}`,
    "--disable-gpu",
    "--hide-scrollbars",
    "--mute-audio",
    "--no-first-run",
    "--no-default-browser-check",
    "--no-proxy-server",
    "--disable-extensions",
    "--disable-background-networking",
    "about:blank",
  ];

  const proc = spawn(browserPath, args, { stdio: ["ignore", "pipe", "pipe"] });

  const wsEndpoint = await new Promise((resolve, reject) => {
    let stderrBuf = "";
    const timer = setTimeout(() => {
      reject(new Error(`Quá thời gian khởi động trình duyệt headless.\n${stderrBuf}`));
    }, 15000);

    const onData = (chunk) => {
      stderrBuf += chunk.toString("utf8");
      const m = stderrBuf.match(/DevTools listening on (ws:\/\/[^\r\n]+)/);
      if (m) {
        clearTimeout(timer);
        proc.stderr.off("data", onData);
        resolve(m[1].trim());
      }
    };

    proc.stderr.on("data", onData);
    proc.once("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Trình duyệt thoát sớm (mã ${code}).\n${stderrBuf}`));
    });
  });

  const ws = new WebSocket(wsEndpoint);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", () => resolve(), { once: true });
    ws.addEventListener("error", (e) => reject(e), { once: true });
  });

  let nextId = 0;
  const pending = new Map();
  const eventHandlers = new Set();

  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(String(ev.data));
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) {
        reject(new Error(msg.error.message || JSON.stringify(msg.error)));
      } else {
        resolve(msg.result);
      }
      return;
    }
    if (msg.method) {
      for (const fn of eventHandlers) {
        fn(msg);
      }
    }
  });

  function send(method, params = {}, sessionId = undefined) {
    nextId += 1;
    const id = nextId;
    const payload = sessionId ? { id, method, params, sessionId } : { id, method, params };
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify(payload));
    });
  }

  async function close() {
    try {
      ws.close();
    } catch {
      // ignore
    }
    if (!proc.killed) {
      proc.kill();
      await new Promise((r) => {
        const t = setTimeout(r, 1500);
        proc.once("exit", () => {
          clearTimeout(t);
          r();
        });
      });
    }
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // ignore
    }
  }

  return { send, onEvent: (fn) => eventHandlers.add(fn), close };
}

export function readPngDimensions(buffer) {
  if (buffer.length < 24 || buffer.readUInt32BE(0) !== 0x89504e47) {
    throw new Error("Tệp xuất ra không phải ảnh PNG hợp lệ.");
  }
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

function parseCliArgs(argv) {
  let goi = null;
  let id = null;
  let state = null;
  let outDir = null;

  for (const arg of argv) {
    if (arg.startsWith("--id=")) {
      id = arg.slice(5);
    } else if (arg.startsWith("--state=")) {
      state = arg.slice(8);
    } else if (arg.startsWith("--out=")) {
      outDir = path.resolve(arg.slice(6));
    } else if (!arg.startsWith("-")) {
      goi = arg;
    }
  }
  return { goi, id, state, outDir };
}

export async function shootTargets({ goi = null, id = null, state = null, outDir = null } = {}) {
  let targets = expandManifestStates(goi ? { goi } : {});
  if (!goi && !id) {
    // Mặc định chụp toàn bộ các gói màn trong web/app (Gói 1–5)
    targets = targets.filter((t) => t.goi >= 1 && t.goi <= 5);
  }
  if (id) {
    targets = targets.filter((t) => t.id === id);
  }
  if (state) {
    targets = targets.filter((t) => t.state === state);
  }

  if (targets.length === 0) {
    throw new Error("Không tìm thấy màn hình nào khớp bộ lọc để chụp.");
  }

  const browserPath = findBrowserExecutable();
  const server = await startStaticServer(REPO_DIR);
  const cdp = await launchHeadlessCdp(browserPath);

  const consoleErrors = [];
  const savedFiles = [];

  try {
    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await cdp.send("Target.attachToTarget", {
      targetId,
      flatten: true,
    });

    cdp.onEvent((msg) => {
      if (msg.sessionId !== sessionId) {
        return;
      }
      if (msg.method === "Runtime.exceptionThrown") {
        const desc =
          msg.params?.exceptionDetails?.exception?.description ||
          msg.params?.exceptionDetails?.text ||
          "Lỗi Runtime";
        consoleErrors.push(desc);
      } else if (msg.method === "Runtime.consoleAPICalled" && msg.params?.type === "error") {
        const text = (msg.params.args || [])
          .map((a) => a.value ?? a.description ?? "")
          .join(" ");
        consoleErrors.push(text);
      } else if (msg.method === "Log.entryAdded" && msg.params?.entry?.level === "error") {
        consoleErrors.push(`${msg.params.entry.text} (${msg.params.entry.url || ""})`);
      }
    });

    await cdp.send("Page.enable", {}, sessionId);
    await cdp.send("Runtime.enable", {}, sessionId);
    await cdp.send("Log.enable", {}, sessionId);

    for (const row of targets) {
      const { width, height } = row.viewport;
      await cdp.send(
        "Emulation.setDeviceMetricsOverride",
        {
          width,
          height,
          deviceScaleFactor: 1,
          mobile: false,
        },
        sessionId
      );

      const routeHash = buildHash(row.id, { state: row.state });
      const url = `http://127.0.0.1:${server.port}/web/app/index.html?frame=0${routeHash}`;
      const expectedReady = `${row.id}:${row.state}`;

      await cdp.send("Page.navigate", { url }, sessionId);

      const waitExpr = `
        (async () => {
          const deadline = Date.now() + 8000;
          while (Date.now() < deadline) {
            const root = document.getElementById("app-root");
            if (root && root.getAttribute("data-route-ready") === ${JSON.stringify(expectedReady)}) {
              break;
            }
            await new Promise((r) => setTimeout(r, 25));
          }
          if (document.fonts && document.fonts.ready) {
            await document.fonts.ready;
          }
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          const root = document.getElementById("app-root");
          return root ? root.getAttribute("data-route-ready") : null;
        })()
      `;

      const evalRes = await cdp.send(
        "Runtime.evaluate",
        {
          expression: waitExpr,
          awaitPromise: true,
          returnByValue: true,
        },
        sessionId
      );

      if (evalRes?.result?.value !== expectedReady) {
        throw new Error(
          `Màn ${row.id} (${row.state}) không báo sẵn sàng đúng hạn (nhận: ${evalRes?.result?.value}).`
        );
      }

      const shot = await cdp.send(
        "Page.captureScreenshot",
        {
          format: "png",
          captureBeyondViewport: false,
          clip: { x: 0, y: 0, width, height, scale: 1 },
        },
        sessionId
      );

      const pngBuffer = Buffer.from(shot.data, "base64");
      const dims = readPngDimensions(pngBuffer);
      if (dims.width !== width || dims.height !== height) {
        throw new Error(
          `Ảnh chụp ${row.id}-${row.state}.png sai kích thước: ${dims.width}×${dims.height} (cần ${width}×${height}).`
        );
      }

      const targetFolder = outDir || path.join(APP_DIR, "docs", `goi${row.goi}`);
      fs.mkdirSync(targetFolder, { recursive: true });
      const filePath = path.join(targetFolder, `${row.id}-${row.state}.png`);
      fs.writeFileSync(filePath, pngBuffer);
      savedFiles.push({ filePath, width: dims.width, height: dims.height, row });
    }
  } finally {
    await cdp.close();
    await server.close();
  }

  return { savedFiles, consoleErrors };
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const opts = parseCliArgs(process.argv.slice(2));
  shootTargets(opts)
    .then(({ savedFiles, consoleErrors }) => {
      for (const item of savedFiles) {
        console.log(
          `Đã chụp ${path.relative(process.cwd(), item.filePath)} (${item.width}×${item.height})`
        );
      }
      if (consoleErrors.length > 0) {
        console.error("Phát hiện lỗi console khi chụp:", consoleErrors);
        process.exitCode = 1;
      }
    })
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    });
}
