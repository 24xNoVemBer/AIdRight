/**
 * Bộ tải trước (preloader) các tệp nhận diện tư thế MediaPipe của web/vision/pose.js
 * vào Cache Storage để Service Worker (sw.js) phục vụ lại khi mất mạng.
 *
 * Tuyệt đối không sửa web/vision/pose.js:
 * - TASKS_VERSION = "0.10.14"
 * - CDN = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14"
 * - Model mặc định = pose_landmarker_full.task (~9 MB)
 */

export const VISION_CACHE_NAME = "first-aide-vision-v1";
export const MEDIAPIPE_TASKS_VERSION = "0.10.14";
export const MEDIAPIPE_CDN_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_TASKS_VERSION}`;
export const MEDIAPIPE_MODEL_URLS = Object.freeze({
  lite: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
  full: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task",
});

// Chuỗi byte kiểm tra SIMD WebAssembly tương đương hàm isSimdSupported() trong vision_bundle.mjs
const WASM_SIMD_PROBE = new Uint8Array([
  0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253,
  15, 253, 98, 11,
]);

// Kích thước giải nén thực tế (byte) để thanh tiến độ không nhảy tổng dung lượng giữa chừng
const ESTIMATED_BYTE_SIZES = Object.freeze({
  bundle: 136869,
  wasmLoader: 218400,
  wasmBinary: 9125000,
  modelFull: 9398198,
  modelLite: 5780000,
});

/**
 * Kiểm tra trình duyệt có hỗ trợ WebAssembly SIMD không để chọn đúng cặp tệp wasm như pose.js.
 * @param {typeof WebAssembly} [wasmApi]
 * @returns {Promise<boolean>}
 */
export async function detectWasmSimdSupport(wasmApi = globalThis.WebAssembly) {
  try {
    if (!wasmApi || typeof wasmApi.validate !== "function") {
      return true;
    }
    return Boolean(wasmApi.validate(WASM_SIMD_PROBE));
  } catch {
    return true;
  }
}

/**
 * Trả về danh sách URL đầy đủ mà `createVision({ model })` trong `web/vision/pose.js` sẽ tải.
 * @param {{ model?: "full" | "lite" | string, simd?: boolean }} [options]
 */
export function getVisionAssetDescriptors(options = {}) {
  const modelKey = options.model || "full";
  const simd = options.simd !== false;
  const wasmSuffix = simd ? "wasm_internal" : "wasm_nosimd_internal";
  const modelUrl = MEDIAPIPE_MODEL_URLS[modelKey] || modelKey;
  const estimatedModelBytes =
    modelKey === "lite" ? ESTIMATED_BYTE_SIZES.modelLite : ESTIMATED_BYTE_SIZES.modelFull;

  return [
    {
      id: "bundle",
      url: `${MEDIAPIPE_CDN_BASE}/vision_bundle.mjs`,
      estimatedBytes: ESTIMATED_BYTE_SIZES.bundle,
    },
    {
      id: "wasm-loader",
      url: `${MEDIAPIPE_CDN_BASE}/wasm/vision_${wasmSuffix}.js`,
      estimatedBytes: ESTIMATED_BYTE_SIZES.wasmLoader,
    },
    {
      id: "wasm-binary",
      url: `${MEDIAPIPE_CDN_BASE}/wasm/vision_${wasmSuffix}.wasm`,
      estimatedBytes: ESTIMATED_BYTE_SIZES.wasmBinary,
    },
    {
      id: "pose-model",
      url: modelUrl,
      estimatedBytes: estimatedModelBytes,
    },
  ];
}

/**
 * Định dạng số megabyte theo chuẩn dấu phẩy thập phân tiếng Việt (ví dụ: 4,5 hoặc 9).
 * @param {number} bytes
 * @param {{ decimals?: number, stripZeroDecimal?: boolean }} [opts]
 */
export function formatVietnameseMb(bytes, opts = {}) {
  const decimals = opts.decimals ?? 1;
  const stripZero = opts.stripZeroDecimal ?? false;
  const mb = Math.max(0, Number(bytes || 0)) / (1024 * 1024);
  const fixed = mb.toFixed(decimals).replace(".", ",");
  if (stripZero && fixed.endsWith(",0")) {
    return fixed.slice(0, -2);
  }
  return fixed;
}

/**
 * Kiểm tra toàn bộ URL của bộ nhận diện đã có sẵn trong Cache Storage chưa.
 * @param {{
 *   cachesApi?: CacheStorage | null,
 *   cacheName?: string,
 *   model?: "full" | "lite" | string,
 *   simd?: boolean
 * }} [options]
 * @returns {Promise<boolean>}
 */
export async function isVisionBundleCached(options = {}) {
  const cachesApi =
    options.cachesApi !== undefined ? options.cachesApi : globalThis.caches || null;
  if (!cachesApi || typeof cachesApi.open !== "function") {
    return false;
  }
  try {
    const simd =
      options.simd !== undefined ? options.simd : await detectWasmSimdSupport();
    const descriptors = getVisionAssetDescriptors({ model: options.model || "full", simd });
    const cache = await cachesApi.open(options.cacheName || VISION_CACHE_NAME);
    for (const item of descriptors) {
      const match = await cache.match(item.url, { ignoreSearch: true });
      if (!match) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

function buildCacheableResponse(chunks, sourceRes) {
  const headers = new Headers();
  if (sourceRes && sourceRes.headers && typeof sourceRes.headers.forEach === "function") {
    sourceRes.headers.forEach((value, key) => {
      const lower = String(key).toLowerCase();
      // Khi đọc qua getReader(), trình duyệt đã giải nén nội dung nên bỏ content-encoding cũ
      if (lower !== "content-encoding" && lower !== "content-length") {
        headers.set(key, value);
      }
    });
  }
  const totalByteLength = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  headers.set("content-length", String(totalByteLength));
  const contentType = headers.get("content-type") || "application/octet-stream";
  const blob = new Blob(chunks, { type: contentType });
  return new Response(blob, {
    status: sourceRes.status || 200,
    statusText: sourceRes.statusText || "OK",
    headers,
  });
}

/**
 * Tải trước toàn bộ thư viện MediaPipe + WASM + model nhận diện tư thế vào Cache Storage,
 * báo cáo tiến độ thật theo từng byte nhận được.
 *
 * @param {{
 *   fetchImpl?: typeof fetch,
 *   cachesApi?: CacheStorage | null,
 *   cacheName?: string,
 *   model?: "full" | "lite" | string,
 *   simd?: boolean,
 *   signal?: AbortSignal,
 *   onProgress?: (info: {
 *     loadedBytes: number,
 *     totalBytes: number,
 *     pct: number,
 *     loadedMbText: string,
 *     totalMbText: string,
 *     cachedCount: number,
 *     totalCount: number
 *   }) => void
 * }} [options]
 */
export async function preloadVisionAssets(options = {}) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const cachesApi =
    options.cachesApi !== undefined ? options.cachesApi : globalThis.caches || null;
  const cacheName = options.cacheName || VISION_CACHE_NAME;
  const onProgress = typeof options.onProgress === "function" ? options.onProgress : () => {};

  if (typeof fetchImpl !== "function") {
    throw new Error("Môi trường không hỗ trợ fetch để tải bộ nhận diện.");
  }

  const simd =
    options.simd !== undefined ? options.simd : await detectWasmSimdSupport();
  const descriptors = getVisionAssetDescriptors({ model: options.model || "full", simd });
  const cache =
    cachesApi && typeof cachesApi.open === "function"
      ? await cachesApi.open(cacheName)
      : null;

  const itemStates = descriptors.map((d) => ({
    ...d,
    expectedBytes: d.estimatedBytes,
    loadedBytes: 0,
    done: false,
  }));

  function emitProgress() {
    const loadedBytes = itemStates.reduce((sum, it) => sum + it.loadedBytes, 0);
    const rawTotal = itemStates.reduce(
      (sum, it) => sum + Math.max(it.expectedBytes, it.loadedBytes),
      0
    );
    const totalBytes = Math.max(1, rawTotal, loadedBytes);
    const allDone = itemStates.every((it) => it.done);
    const pct = allDone
      ? 100
      : Math.min(99, Math.max(0, Math.round((loadedBytes / totalBytes) * 100)));
    const cachedCount = itemStates.filter((it) => it.done).length;

    onProgress({
      loadedBytes,
      totalBytes,
      pct,
      loadedMbText: formatVietnameseMb(Math.min(loadedBytes, totalBytes), { decimals: 1 }),
      totalMbText: formatVietnameseMb(totalBytes, {
        decimals: 1,
        stripZeroDecimal: true,
      }),
      cachedCount,
      totalCount: itemStates.length,
    });
  }

  emitProgress();

  for (const item of itemStates) {
    if (options.signal?.aborted) {
      throw new DOMException("Đã huỷ tải bộ nhận diện.", "AbortError");
    }

    // Nếu tệp đã có trong Cache Storage từ lần thử trước thì tận dụng ngay, không tải lại
    if (cache) {
      const existing = await cache.match(item.url, { ignoreSearch: true });
      if (existing) {
        const headerLen = Number(existing.headers?.get?.("content-length") || 0);
        const resolvedSize = headerLen > 0 ? headerLen : item.estimatedBytes;
        item.expectedBytes = resolvedSize;
        item.loadedBytes = resolvedSize;
        item.done = true;
        emitProgress();
        continue;
      }
    }

    const res = await fetchImpl(item.url, {
      method: "GET",
      mode: "cors",
      credentials: "omit",
      signal: options.signal,
    });

    if (!res || !res.ok || res.status !== 200) {
      throw new Error(`Không tải được tệp nhận diện (${res?.status || "offline"}): ${item.url}`);
    }

    const contentLength = Number(res.headers?.get?.("content-length") || 0);
    const hasCompressionEncoding = Boolean(res.headers?.get?.("content-encoding"));
    if (contentLength > 0 && (!hasCompressionEncoding || contentLength > item.expectedBytes)) {
      item.expectedBytes = contentLength;
      emitProgress();
    }

    if (res.body && typeof res.body.getReader === "function") {
      const reader = res.body.getReader();
      const chunks = [];
      let received = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }
        if (value && value.byteLength > 0) {
          const bytes =
            value instanceof Uint8Array ? value : new Uint8Array(value);
          chunks.push(bytes);
          received += bytes.byteLength;
          item.loadedBytes = received;
          if (received > item.expectedBytes) {
            item.expectedBytes = received;
          }
          emitProgress();
        }
      }

      item.expectedBytes = Math.max(1, received);
      item.loadedBytes = item.expectedBytes;
      item.done = true;

      if (cache) {
        const responseForCache = buildCacheableResponse(chunks, res);
        await cache.put(item.url, responseForCache);
      }
      emitProgress();
    } else if (typeof res.arrayBuffer === "function") {
      const buf = await res.arrayBuffer();
      const bytes = new Uint8Array(buf);
      item.expectedBytes = Math.max(1, bytes.byteLength);
      item.loadedBytes = item.expectedBytes;
      item.done = true;

      if (cache) {
        const responseForCache = buildCacheableResponse([bytes], res);
        await cache.put(item.url, responseForCache);
      }
      emitProgress();
    } else {
      item.loadedBytes = item.expectedBytes;
      item.done = true;
      if (cache) {
        const cloned = typeof res.clone === "function" ? res.clone() : res;
        await cache.put(item.url, cloned);
      }
      emitProgress();
    }
  }

  const totalBytes = itemStates.reduce((sum, it) => sum + it.loadedBytes, 0);
  return {
    cached: true,
    cacheName,
    totalBytes,
    urls: itemStates.map((it) => it.url),
  };
}

/**
 * Mô phỏng luồng tải theo byte cho chế độ `?fake=1` (không cần mạng).
 * @param {{
 *   durationMs?: number,
 *   steps?: number,
 *   shouldFail?: boolean,
 *   signal?: AbortSignal,
 *   onProgress?: (info: object) => void
 * }} [options]
 */
export async function simulateFakeVisionPreload(options = {}) {
  const durationMs = options.durationMs ?? 240;
  const steps = Math.max(2, options.steps ?? 4);
  const totalBytes = 9 * 1024 * 1024;
  const onProgress = typeof options.onProgress === "function" ? options.onProgress : () => {};
  const stepDelay = Math.max(10, Math.round(durationMs / steps));

  for (let i = 1; i <= steps; i += 1) {
    if (options.signal?.aborted) {
      throw new DOMException("Đã huỷ tải giả lập.", "AbortError");
    }
    await new Promise((r) => setTimeout(r, stepDelay));
    if (options.shouldFail && i >= Math.ceil(steps / 2)) {
      throw new Error("Mất kết nối mạng giả lập");
    }
    const loadedBytes = Math.round((totalBytes * i) / steps);
    const pct = Math.round((i / steps) * 100);
    onProgress({
      loadedBytes,
      totalBytes,
      pct,
      loadedMbText: formatVietnameseMb(loadedBytes, { decimals: 1 }),
      totalMbText: "9",
      cachedCount: i === steps ? 4 : Math.min(3, i),
      totalCount: 4,
    });
  }

  return {
    cached: true,
    cacheName: VISION_CACHE_NAME,
    totalBytes,
    urls: getVisionAssetDescriptors().map((d) => d.url),
    fake: true,
  };
}
