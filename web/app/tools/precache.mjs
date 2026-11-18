#!/usr/bin/env node
/**
 * Quét thư mục web/app/ để sinh danh sách tệp chạy ngoại tuyến web/app/precache.json.
 * Chạy: node web/app/tools/precache.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const APP_DIR = path.resolve(__dirname, "..");
export const PRECACHE_OUTPUT_PATH = path.join(APP_DIR, "precache.json");

function walkRuntimeFiles(dir, baseDir = dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    const relPosix = "./" + path.relative(baseDir, fullPath).replace(/\\/g, "/");

    if (entry.isDirectory()) {
      if (
        relPosix === "./test" ||
        relPosix === "./docs" ||
        relPosix === "./tools"
      ) {
        continue;
      }
      results.push(...walkRuntimeFiles(fullPath, baseDir));
      continue;
    }

    if (
      relPosix === "./sw.js" ||
      relPosix === "./DESIGN.md" ||
      relPosix.endsWith(".task") ||
      relPosix.endsWith(".wasm")
    ) {
      continue;
    }

    results.push(relPosix);
  }
  return results;
}

/**
 * Sinh mảng đường dẫn precache chuẩn cho web/app/.
 * @param {string} [appDir]
 * @returns {string[]}
 */
export function buildPrecacheList(appDir = APP_DIR) {
  const scanned = walkRuntimeFiles(appDir);
  const set = new Set(["./", "./precache.json", ...scanned]);
  const [rootSlash, ...rest] = [...set];
  rest.sort((a, b) => a.localeCompare(b, "en"));
  return [rootSlash, ...rest];
}

export function writePrecacheFile(appDir = APP_DIR) {
  const outPath = path.join(appDir, "precache.json");
  const assets = buildPrecacheList(appDir);
  fs.writeFileSync(outPath, JSON.stringify(assets, null, 2) + "\n", "utf8");
  return { outPath, count: assets.length, assets };
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const { outPath, count } = writePrecacheFile();
  console.log(`Đã cập nhật ${path.relative(process.cwd(), outPath)} (${count} mục).`);
}
