import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.resolve(__dirname, "..");
const REPO_DIR = path.resolve(APP_DIR, "..", "..");

function parseCssVariables(cssText) {
  const vars = new Map();
  const re = /(--[a-z0-9-]+)\s*:\s*([^;]+);/gi;
  let m;
  while ((m = re.exec(cssText)) !== null) {
    vars.set(m[1], m[2].trim());
  }
  return vars;
}

function listFilesRecursive(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...listFilesRecursive(full));
    } else {
      out.push(full);
    }
  }
  return out;
}

test("tokens.css khớp 100% biến màu, chữ, khoảng cách, bo góc với bản hi-fi chốt", () => {
  const hifiTokensPath = path.join(
    REPO_DIR,
    "design",
    "hifi",
    "final",
    "assets",
    "tokens.css"
  );
  const appTokensPath = path.join(APP_DIR, "css", "tokens.css");

  const hifiVars = parseCssVariables(fs.readFileSync(hifiTokensPath, "utf8"));
  const appVars = parseCssVariables(fs.readFileSync(appTokensPath, "utf8"));

  // M23: khối --v2-* (AIdRight V2) là phần bổ sung; các biến cũ vẫn phải khớp 1:1.
  const legacyApp = [...appVars.keys()].filter((k) => !k.startsWith("--v2-"));
  assert.equal(legacyApp.length, hifiVars.size);
  for (const [k, v] of hifiVars.entries()) {
    assert.equal(appVars.get(k), v, `Lệch giá trị biến ${k}`);
  }
});

test("components.css và js/**/*.js không chứa mã màu gán cứng ngoài tokens.css, không màu tím, không emoji", () => {
  const targets = [
    path.join(APP_DIR, "css", "components.css"),
    ...listFilesRecursive(path.join(APP_DIR, "js")).filter((f) => f.endsWith(".js")),
  ];

  const hexColorRe = /#[0-9a-fA-F]{3,8}\b/g;
  const funcColorRe = /\b(?:rgba?|hsla?)\s*\(/g;
  const emojiRe = /[\u{1F300}-\u{1FAFF}]/u;

  for (const file of targets) {
    const raw = fs.readFileSync(file, "utf8");
    // Bỏ qua chú thích trước khi quét mã màu cứng
    const noComments = raw
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^\s*\/\/.*$/gm, "");

    // Bỏ các liên kết neo hợp lệ dạng href="#cpr" hoặc querySelector("#id")
    const withoutHashAnchors = noComments.replace(/(?:href\s*:\s*|querySelector\s*\(\s*)["'`]#[^"'`]+["'`]/g, "");

    const hexMatches = withoutHashAnchors.match(hexColorRe) || [];
    const funcMatches = withoutHashAnchors.match(funcColorRe) || [];

    assert.deepEqual(
      hexMatches,
      [],
      `Phát hiện mã màu hex cứng trong ${path.relative(APP_DIR, file)}: ${hexMatches.join(", ")}`
    );
    assert.deepEqual(
      funcMatches,
      [],
      `Phát hiện rgb/hsl cứng trong ${path.relative(APP_DIR, file)}: ${funcMatches.join(", ")}`
    );
    assert.equal(
      emojiRe.test(raw),
      false,
      `Phát hiện ký tự emoji trong ${path.relative(APP_DIR, file)}`
    );
  }
});

test("Service Worker lưu sẵn toàn bộ file của web/app (cache-first), không lưu model 9 MB, chạy không lỗi cú pháp", async () => {
  const swPath = path.join(APP_DIR, "sw.js");
  const swCode = fs.readFileSync(swPath, "utf8");

  const storedCache = new Map();
  const listeners = new Map();

  const sandbox = {
    URL,
    Promise,
    caches: {
      async open() {
        return {
          async addAll(urls) {
            for (const u of urls) {
              storedCache.set(u, `cached:${u}`);
            }
          },
          async put(req, res) {
            storedCache.set(req.url, res);
          },
        };
      },
      async keys() {
        return ["first-aide-app-v1", "old-cache"];
      },
      async delete() {
        return true;
      },
      async match(req) {
        const u = new URL(req.url);
        const rel = "." + u.pathname.replace(/^\/web\/app/, "");
        return storedCache.get(rel) || null;
      },
    },
    fetch: async (req) => {
      const reqUrl = typeof req === "string" ? req : req.url;
      if (reqUrl === "./precache.json" || String(reqUrl).endsWith("/precache.json")) {
        const precacheJson = JSON.parse(
          fs.readFileSync(path.join(APP_DIR, "precache.json"), "utf8")
        );
        return {
          ok: true,
          status: 200,
          url: reqUrl,
          async json() {
            return precacheJson;
          },
          clone() {
            return this;
          },
        };
      }
      return {
        ok: true,
        status: 200,
        url: reqUrl,
        clone() {
          return this;
        },
      };
    },
    self: {
      location: { origin: "http://localhost:8123" },
      skipWaiting: () => {},
      clients: { claim: () => {} },
      addEventListener(type, fn) {
        listeners.set(type, fn);
      },
    },
  };

  vm.runInNewContext(swCode, sandbox, { filename: "sw.js" });

  // Giả lập sự kiện install (đọc precache.json và nạp Cache Storage)
  let installPromise;
  listeners.get("install")({
    waitUntil(p) {
      installPromise = p;
    },
  });
  await installPromise;

  const assets = sandbox.self.__APP_SHELL_ASSETS;
  assert.ok(Array.isArray(assets) && assets.length > 0);

  // Không được cache model 9 MB (.task) ở Gói 0 / 0b
  for (const item of assets) {
    assert.equal(item.endsWith(".task"), false);
    if (item !== "./") {
      const diskPath = path.join(APP_DIR, item.replace(/^\.\//, ""));
      assert.equal(
        fs.existsSync(diskPath),
        true,
        `Tệp khai báo trong precache.json không tồn tại: ${item}`
      );
    }
  }

  // Mọi file runtime trong web/app (trừ test/, docs/, tools/, sw.js, DESIGN.md) đều phải nằm trong precache.json
  const allAppFiles = listFilesRecursive(APP_DIR)
    .map((f) => "./" + path.relative(APP_DIR, f).replace(/\\/g, "/"))
    .filter(
      (rel) =>
        !rel.startsWith("./test/") &&
        !rel.startsWith("./docs/") &&
        !rel.startsWith("./tools/") &&
        rel !== "./sw.js" &&
        rel !== "./DESIGN.md"
    );

  const assetSet = new Set(assets);
  for (const rel of allAppFiles) {
    assert.equal(
      assetSet.has(rel),
      true,
      `Tệp runtime ${rel} chưa được đưa vào precache.json (chạy node web/app/tools/precache.mjs)`
    );
  }

  assert.equal(storedCache.get("./gallery.html"), "cached:./gallery.html");

  let fetchResultPromise;
  listeners.get("fetch")({
    request: { method: "GET", url: "http://localhost:8123/web/app/gallery.html" },
    respondWith(p) {
      fetchResultPromise = p;
    },
  });
  const cachedRes = await fetchResultPromise;
  assert.equal(cachedRes, "cached:./gallery.html");
});
