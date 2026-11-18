#!/usr/bin/env node
/**
 * Công cụ chụp ảnh màn hình tự động Gói 7 — Web Giảng viên (Desktop 1440×900).
 * Tái sử dụng hàm CDP thuần Node từ web/app/tools/shoot.mjs (không sửa file của app).
 *
 * Cách dùng:
 *   node web/instructor/tools/shoot.mjs
 *   node web/instructor/tools/shoot.mjs --id=d4-buoi-hoc
 *
 * Ảnh xuất ra: web/instructor/docs/<id>-<state>.png đúng kích thước 1440×900.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  findBrowserExecutable,
  startStaticServer,
  launchHeadlessCdp,
  readPngDimensions,
} from "../../app/tools/shoot.mjs";
import { expandInstructorStates } from "../js/manifest.js";
import { buildInstructorHash } from "../js/shell.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INSTRUCTOR_DIR = path.resolve(__dirname, "..");
const REPO_DIR = path.resolve(INSTRUCTOR_DIR, "..", "..");

function parseArgs(argv) {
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
    }
  }
  return { id, state, outDir };
}

export async function shootInstructorTargets({
  id = null,
  state = null,
  outDir = null,
} = {}) {
  const targets = expandInstructorStates({ id, state });
  if (targets.length === 0) {
    throw new Error("Không tìm thấy màn hình Gói 7 nào khớp bộ lọc.");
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

      const routeHash = buildInstructorHash(row.id, { state: row.state, pollMs: 0 });
      const url = `http://127.0.0.1:${server.port}/web/instructor/index.html${routeHash}`;
      const expectedReady = `${row.id}:${row.state}`;

      await cdp.send("Page.navigate", { url }, sessionId);

      const waitExpr = `
        (async () => {
          const deadline = Date.now() + 8000;
          while (Date.now() < deadline) {
            const root = document.getElementById("instructor-root");
            if (root && root.getAttribute("data-route-ready") === ${JSON.stringify(expectedReady)}) {
              break;
            }
            await new Promise((r) => setTimeout(r, 25));
          }
          if (document.fonts && document.fonts.ready) {
            await document.fonts.ready;
          }
          await new Promise((r) => setTimeout(r, 20));
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          const root = document.getElementById("instructor-root");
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

      const targetFolder = outDir || path.join(INSTRUCTOR_DIR, "docs");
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
  const opts = parseArgs(process.argv.slice(2));
  shootInstructorTargets(opts)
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
