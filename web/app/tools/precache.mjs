#!/usr/bin/env node
/**
 * Quét thư mục web/app/ để sinh danh sách tệp chạy ngoại tuyến web/app/precache.json
 * kèm trường version (băm SHA-256 nội dung mọi tệp trong danh sách).
 * Chạy: node web/app/tools/precache.mjs
 */

import crypto from "node:crypto";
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
 * Sinh mảng đường dẫn tài nguyên precache chuẩn cho web/app/.
 * @param {string} [appDir]
 * @returns {string[]}
 */
export function buildPrecacheAssets(appDir = APP_DIR) {
  const scanned = walkRuntimeFiles(appDir);
  const set = new Set(["./", "./precache.json", ...scanned]);
  const [rootSlash, ...rest] = [...set];
  rest.sort((a, b) => a.localeCompare(b, "en"));
  return [rootSlash, ...rest];
}

/**
 * Băm nội dung mọi tệp trong danh sách precache để tạo version định danh bản phát hành.
 * @param {string} [appDir]
 * @param {string[]} [assets]
 * @returns {string}
 */
export function computePrecacheVersion(
  appDir = APP_DIR,
  assets = buildPrecacheAssets(appDir)
) {
  const hash = crypto.createHash("sha256");
  for (const rel of assets) {
    if (rel === "./" || rel === "./precache.json") {
      hash.update(`entry:${rel}\0`);
      continue;
    }
    const filePath = path.join(appDir, rel.replace(/^\.\//, ""));
    const content = fs.readFileSync(filePath);
    hash.update(`file:${rel}:${content.byteLength}\0`);
    hash.update(content);
    hash.update("\0");
  }
  return hash.digest("hex").slice(0, 12);
}

/**
 * Sinh cấu trúc precache.json gồm { version, assets } cho web/app/.
 * @param {string} [appDir]
 * @returns {{ version: string, assets: string[] }}
 */
export function buildPrecacheList(appDir = APP_DIR) {
  const assets = buildPrecacheAssets(appDir);
  const version = computePrecacheVersion(appDir, assets);
  return { version, assets };
}

export function writePrecacheFile(appDir = APP_DIR) {
  const outPath = path.join(appDir, "precache.json");
  const manifest = buildPrecacheList(appDir);
  fs.writeFileSync(outPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");
  return {
    outPath,
    version: manifest.version,
    count: manifest.assets.length,
    assets: manifest.assets,
  };
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const { outPath, count, version } = writePrecacheFile();
  console.log(
    `Đã cập nhật ${path.relative(process.cwd(), outPath)} (${count} mục, version ${version}).`
  );
}
