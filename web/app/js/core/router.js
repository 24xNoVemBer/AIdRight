/**
 * Bộ định tuyến hash (#/<id>?state=<trạng thái>) cho vỏ ứng dụng AIdRight (Gói 0b).
 * Tự nạp CSS theo gói (css/screens/goi1..5.css), quản lý vòng đời render/destroy,
 * và hiển thị màn chờ "Chưa làm: <id>" an toàn khi tệp màn hình chưa được dựng.
 */

import { el } from "../components/dom.js";
import { createButton } from "../components/button.js";
import { SCREEN_MANIFEST, getScreenEntry } from "../screens/manifest.js";
import { isFakeVisionRequested, resolveScenarioMeta } from "../session/fake-vision.js";
import { createStorage } from "./storage.js";
import { createStore } from "./store.js";
import {
  evaluateVariantProgress,
  normalizeModuleId,
  normalizeVariantId,
} from "../screens/goi2/progress-logic.js";

const PRACTICE_FLOW_IDS = new Set([
  "b1-dao-cu",
  "b2-dat-may",
  "b3-xoay-ngang",
  "b4-can-chinh",
  "b5-muc-tieu",
  "b6-cpr",
  "b6-cam-mau",
]);
const SESSION_RESULT_ROUTES = new Set(["b7-tom-tat", "b7-ket-qua"]);
const PRACTICE_SESSION_IDS = new Set(["b6-cpr", "b6-cam-mau", "b6x"]);

/**
 * Tách chuỗi hash dạng `#/<id>?state=...` thành `{ id, params }`.
 * @param {string} rawHash
 * @param {string} [fallbackSearch]
 * @returns {{ id: string, params: Record<string, string> }}
 */
export function parseHash(rawHash = "", fallbackSearch = "") {
  const params = {};

  if (fallbackSearch) {
    const pageSearch = new URLSearchParams(fallbackSearch.replace(/^\?/, ""));
    for (const [k, v] of pageSearch.entries()) {
      if (k !== "frame") {
        params[k] = v;
      }
    }
  }

  const trimmed = String(rawHash || "").replace(/^#+/, "").trim();
  if (!trimmed || trimmed === "/") {
    return { id: "", params };
  }

  const qIdx = trimmed.indexOf("?");
  const rawPath = qIdx >= 0 ? trimmed.slice(0, qIdx) : trimmed;
  const rawQuery = qIdx >= 0 ? trimmed.slice(qIdx + 1) : "";

  const id = rawPath.replace(/^\/+|\/+$/g, "").trim();
  if (rawQuery) {
    const hashSearch = new URLSearchParams(rawQuery);
    for (const [k, v] of hashSearch.entries()) {
      params[k] = v;
    }
  }

  return { id, params };
}

/**
 * Tạo chuỗi hash chuẩn `#/<id>?...` từ `id` và `params`.
 * @param {string} id
 * @param {Record<string, string | number | boolean | null | undefined>} [params]
 * @returns {string}
 */
export function buildHash(id, params = {}) {
  const cleanId = String(id || "").replace(/^#?\/+/, "").trim();
  const usp = new URLSearchParams();
  if (params && typeof params === "object") {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== "") {
        usp.set(k, String(v));
      }
    }
  }
  const query = usp.toString();
  return query ? `#/${cleanId}?${query}` : `#/${cleanId}`;
}

/**
 * Kiểm tra tham số ?frame=0 trên URL trang hoặc trong hash.
 * @param {Location | { search?: string, hash?: string } | null} [loc]
 * @returns {boolean} true nếu bật khung điện thoại trên màn rộng
 */
export function isDesktopFrameEnabled(loc) {
  if (!loc) {
    return true;
  }
  try {
    const searchParams = new URLSearchParams(String(loc.search || "").replace(/^\?/, ""));
    if (searchParams.get("frame") === "0") {
      return false;
    }
    const hashStr = String(loc.hash || "");
    const qIdx = hashStr.indexOf("?");
    if (qIdx >= 0) {
      const hashParams = new URLSearchParams(hashStr.slice(qIdx + 1));
      if (hashParams.get("frame") === "0") {
        return false;
      }
    }
  } catch {
    return true;
  }
  return true;
}

/**
 * Bộ dò tệp màn hình tránh lỗi 404 trên console trình duyệt khi màn chưa dựng:
 * 1. Đọc precache.json (nếu có tệp trong danh sách -> có thật).
 * 2. Trên máy chủ dev (serve.py / shoot.mjs), đọc mục lục thư mục ./js/screens/ (200 OK)
 *    để nhận diện ngay cả tệp mới thêm khi chưa chạy lại precache.mjs.
 */
function createBrowserModuleProbe() {
  let precacheSetPromise = null;
  let rootDirsPromise = null;
  const folderFilesCache = new Map();

  function parseDirLinks(html) {
    const items = new Set();
    const re = /href=["']([^"'?#]+)["']/gi;
    let m;
    while ((m = re.exec(html)) !== null) {
      const href = decodeURIComponent(m[1]).replace(/^\.\//, "");
      if (href && !href.startsWith("..") && !href.startsWith("/")) {
        items.add(href);
      }
    }
    return items;
  }

  async function getPrecacheSet() {
    if (!precacheSetPromise) {
      precacheSetPromise = (async () => {
        try {
          if (typeof fetch !== "function") {
            return null;
          }
          const url = new URL("../../precache.json", import.meta.url);
          const res = await fetch(url, { cache: "no-store" });
          if (!res || !res.ok || typeof res.json !== "function") {
            return null;
          }
          const data = await res.json();
          const list = Array.isArray(data) ? data : data.assets || [];
          return new Set(list.map((p) => String(p).replace(/^\.\//, "")));
        } catch {
          return null;
        }
      })();
    }
    return precacheSetPromise;
  }

  async function getScreenSubdirs() {
    if (!rootDirsPromise) {
      rootDirsPromise = (async () => {
        try {
          if (typeof fetch !== "function") {
            return null;
          }
          const url = new URL("../screens/", import.meta.url);
          const res = await fetch(url, { cache: "no-store" });
          if (!res || !res.ok || typeof res.text !== "function") {
            return null;
          }
          const text = await res.text();
          if (!text.includes("<a ") && !text.includes("<A ")) {
            return null;
          }
          return parseDirLinks(text);
        } catch {
          return null;
        }
      })();
    }
    return rootDirsPromise;
  }

  async function getFolderFiles(folderName) {
    if (!folderFilesCache.has(folderName)) {
      folderFilesCache.set(
        folderName,
        (async () => {
          try {
            const url = new URL(`../screens/${folderName}/`, import.meta.url);
            const res = await fetch(url, { cache: "no-store" });
            if (!res || !res.ok || typeof res.text !== "function") {
              return null;
            }
            const text = await res.text();
            if (!text.includes("<a ") && !text.includes("<A ")) {
              return null;
            }
            return parseDirLinks(text);
          } catch {
            return null;
          }
        })()
      );
    }
    return folderFilesCache.get(folderName);
  }

  return async function canImportModule(relModulePath) {
    if (!relModulePath) {
      return false;
    }
    // Trong môi trường Node test không có trình duyệt, để import() tự xử lý trực tiếp
    if (typeof window === "undefined") {
      return true;
    }

    const cleanRel = String(relModulePath).replace(/^\.\//, "");
    const precacheSet = await getPrecacheSet();
    if (precacheSet && precacheSet.has(cleanRel)) {
      return true;
    }

    const match = cleanRel.match(/^js\/screens\/([^/]+)\/([^/]+)$/);
    if (match) {
      const [, subDir, fileName] = match;
      const dirs = await getScreenSubdirs();
      if (dirs) {
        if (!dirs.has(`${subDir}/`) && !dirs.has(subDir)) {
          return false;
        }
        const files = await getFolderFiles(subDir);
        if (files) {
          return files.has(fileName);
        }
      }
    }

    // Nếu máy chủ tĩnh tắt liệt kê thư mục và đã có precache.json thì tin theo precache.json
    if (precacheSet) {
      return false;
    }
    return true;
  };
}

/**
 * Nạp thẻ <link rel="stylesheet"> cho gói màn hình (goi1 .. goi5).
 */
async function ensurePackageStylesheet(doc, goiNumber) {
  if (!doc || !goiNumber || goiNumber < 1 || goiNumber > 5) {
    return;
  }
  const goiTag = `goi${goiNumber}`;
  const host = doc.head || doc.body;
  if (!host) {
    return;
  }
  const existing = host.querySelector(`[data-goi-css="${goiTag}"]`);
  if (existing) {
    return;
  }

  const link = el(
    "link",
    {
      rel: "stylesheet",
      href: `./css/screens/${goiTag}.css`,
      dataset: { goiCss: goiTag },
    },
    null,
    doc
  );

  const shouldAwaitLoad =
    typeof window !== "undefined" &&
    doc.head &&
    typeof HTMLLinkElement !== "undefined" &&
    link instanceof HTMLLinkElement;

  if (!shouldAwaitLoad) {
    host.appendChild(link);
    return;
  }

  await new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    };
    link.addEventListener("load", finish);
    link.addEventListener("error", finish);
    setTimeout(finish, 300);
    host.appendChild(link);
  });
}

/**
 * Dựng màn chờ chuẩn cho các màn chưa có tệp thực thi.
 */
export function renderPlaceholderScreen({ id, params, entry, go, doc }) {
  const orientation = entry?.orientation || "portrait";
  const stateVal = params?.state || "";
  const figmaVal =
    (stateVal && entry?.figmaByState?.[stateVal]) || entry?.figma || "chưa khai báo";
  const goiLabel = entry?.goi ? `Gói ${entry.goi}` : "Ngoài danh mục";

  if (orientation === "landscape") {
    return el(
      "section",
      {
        className: "session-frame placeholder-screen placeholder-screen--landscape",
        dataset: {
          placeholder: "true",
          screenId: id,
          orientation: "landscape",
        },
        "aria-labelledby": "placeholder-heading",
      },
      [
        el("div", { className: "placeholder-screen__card placeholder-screen__card--dark" }, [
          el(
            "h1",
            { className: "placeholder-screen__title", id: "placeholder-heading" },
            `Chưa làm: ${id}`
          ),
          el(
            "p",
            { className: "placeholder-screen__meta" },
            `${goiLabel} · Figma ${figmaVal}${stateVal ? ` · state=${stateVal}` : ""}`
          ),
          el(
            "p",
            { className: "placeholder-screen__desc" },
            entry?.title
              ? `${entry.title} đang ở trạng thái màn chờ trong vỏ ứng dụng.`
              : "Mã màn hình này chưa có tệp thực thi."
          ),
          el("div", { className: "placeholder-screen__actions" }, [
            createButton({
              label: "Mở danh mục màn",
              kind: "inverse",
              href: "./dev.html",
              fullWidth: false,
            }),
          ]),
        ]),
      ],
      doc
    );
  }

  return el(
    "section",
    {
      className: "app-frame placeholder-screen placeholder-screen--portrait",
      dataset: {
        placeholder: "true",
        screenId: id,
        orientation: "portrait",
      },
      "aria-labelledby": "placeholder-heading",
    },
    [
      el("div", { className: "placeholder-screen__body" }, [
        el(
          "h1",
          { className: "placeholder-screen__title", id: "placeholder-heading" },
          `Chưa làm: ${id}`
        ),
        el(
          "p",
          { className: "placeholder-screen__meta" },
          `${goiLabel} · Figma ${figmaVal}${stateVal ? ` · state=${stateVal}` : ""}`
        ),
        el(
          "p",
          { className: "placeholder-screen__desc" },
          entry?.title
            ? `${entry.title} đang ở trạng thái màn chờ trong vỏ ứng dụng.`
            : "Mã màn hình này chưa có tệp thực thi."
        ),
        el("div", { className: "placeholder-screen__actions" }, [
          createButton({
            label: "Mở danh mục màn",
            kind: "secondary",
            href: "./dev.html",
            doc,
          }),
          ...(id !== "home"
            ? [
                createButton({
                  label: "Về Trang chủ",
                  kind: "text",
                  onClick: () => go("home"),
                  doc,
                }),
              ]
            : []),
        ]),
      ]),
    ],
    doc
  );
}

/**
 * Chặn deep link vào Cấp 2/3 còn khoá. Trả về hash màn module để chuyển tới, hoặc null nếu được đi tiếp.
 * Thứ tự suy ra module / biến thể / cấp bám theo B6 (goi4/session-view.js).
 */
function lockedLevelRedirect(id, params, store, session) {
  const rawLevel = params.cap || params.level;
  if (!PRACTICE_FLOW_IDS.has(id) || !rawLevel || Number(rawLevel) === 1) {
    return null;
  }
  const level = Number(rawLevel) === 3 ? 3 : 2;
  const inSession = id === "b6-cpr" || id === "b6-cam-mau";
  const defaultModule = id === "b6-cam-mau" ? "cam-mau" : "cpr";
  const fakeMeta = isFakeVisionRequested(params.fake) && inSession
    ? resolveScenarioMeta(params.fake, defaultModule)
    : null;
  const module = normalizeModuleId(
    fakeMeta?.module || (params.state === "cam-mau" && !inSession
      ? "cam-mau"
      : params.module || session?.module || defaultModule)
  );
  const rawVariant =
    params.variant || fakeMeta?.variant || session?.variant || store?.getProgress?.(module)?.activeVariant;
  const variant = normalizeVariantId(module, rawVariant);
  if (evaluateVariantProgress(store, module, variant).levels[level].unlocked) {
    return null;
  }
  return buildHash("a1-module", { module, variant });
}

function normalizeLoadedModule(mod) {
  if (!mod || typeof mod !== "object") {
    return null;
  }
  const candidate = mod.default && typeof mod.default === "object" ? mod.default : mod;
  if (typeof candidate.render !== "function") {
    return null;
  }
  return candidate;
}

/**
 * Khởi tạo router cho ứng dụng.
 * @param {{
 *   root: HTMLElement,
 *   store: object,
 *   manifest?: readonly import("../screens/manifest.js").ScreenManifestEntry[],
 *   doc?: Document,
 *   win?: Window,
 *   defaultRoute?: string | ((store: object) => string),
 *   moduleLoader?: (modulePath: string, entry: object) => Promise<any>,
 *   onRouteChange?: (info: object) => void
 * }} options
 */
export function createRouter(options) {
  const {
    root,
    store,
    manifest = SCREEN_MANIFEST,
    doc = globalThis.document,
    win = typeof window !== "undefined" ? window : null,
    defaultRoute,
    moduleLoader,
    onRouteChange,
  } = options || {};

  if (!root) {
    throw new Error("createRouter cần phần tử gốc root.");
  }

  const probeModuleExists = createBrowserModuleProbe();
  const browserHistory = win?.history?.back && win.history.replaceState ? win.history : null;
  const historyStack = [];
  const browserEntries = [];
  const sampleResultStores = new Map();
  let activeInstance = null;
  let activeSampleStore = null;
  let currentHash = "";
  let navSeq = 0;
  let browserHash;
  let browserIndex = 0;
  let pendingBack = null;

  function resolveDefaultId() {
    if (typeof defaultRoute === "function") {
      return defaultRoute(store) || "home";
    }
    if (typeof defaultRoute === "string" && defaultRoute) {
      return defaultRoute;
    }
    if (store && typeof store.isOnboarded === "function") {
      return store.isOnboarded() ? "home" : "a0-chao-1";
    }
    return "home";
  }

  async function loadScreenModule(entry) {
    if (!entry || !entry.module) {
      return null;
    }
    try {
      if (typeof moduleLoader === "function") {
        const loaded = await moduleLoader(entry.module, entry);
        return normalizeLoadedModule(loaded);
      }
      const exists = await probeModuleExists(entry.module);
      if (!exists) {
        return null;
      }
      const cleanRel = String(entry.module).replace(/^\.\//, "");
      const moduleUrl = new URL(`../../${cleanRel}`, import.meta.url).href;
      const imported = await import(moduleUrl);
      return normalizeLoadedModule(imported);
    } catch {
      return null;
    }
  }

  function cleanupActiveScreen() {
    if (!activeInstance) {
      return;
    }
    const prev = activeInstance;
    activeInstance = null;
    if (typeof prev.destroy === "function") {
      try {
        prev.destroy();
      } catch {
        // Không để lỗi dọn dẹp làm gãy chuyển màn
      }
    }
  }

  function syncDocumentFrame(orientation, id, params, entry) {
    if (!doc || !doc.body) {
      return;
    }
    const framed = isDesktopFrameEnabled(win ? win.location : null);
    doc.body.setAttribute("data-orientation", orientation);
    doc.body.setAttribute("data-framed", framed ? "true" : "false");
    doc.body.setAttribute("data-screen-id", id);

    if (entry?.area) {
      doc.body.setAttribute("data-area", entry.area);
    } else {
      doc.body.removeAttribute("data-area");
    }

    if (orientation === "landscape" && !framed) {
      doc.body.classList.add("session-body");
    } else {
      doc.body.classList.remove("session-body");
    }

    root.setAttribute("data-orientation", orientation);
    root.setAttribute("data-route-ready", `${id}:${params.state || ""}`);
  }

  async function renderHash(rawHash, { pushHistory = true, backParams } = {}) {
    const seq = ++navSeq;
    const pageSearch = win?.location?.search || "";
    const parsed = parseHash(rawHash, pageSearch);
    const id = parsed.id || resolveDefaultId();
    const params = parsed.params;
    const normalizedHash = buildHash(id, params);

    const fixturePreview = new URLSearchParams(pageSearch).get("preview") === "fixtures";
    const fakeRequested = isFakeVisionRequested(params.fake);
    const entry = getScreenEntry(id, manifest);
    const sampleResultStore = SESSION_RESULT_ROUTES.has(id) ? sampleResultStores.get(params.id) : null;
    const isSample = fixturePreview || fakeRequested || Boolean(sampleResultStore);
    // Seed each sample flow from the current learner snapshot; writes stay in memory.
    const screenStore = isSample ? sampleResultStore || activeSampleStore || createStore({
      initialState: store?.getState?.(),
      storage: createStorage({ indexedDB: null, localStorage: null }),
    }) : store;
    const session = !fixturePreview && PRACTICE_FLOW_IDS.has(id)
      ? screenStore?.getRuntime?.("sessionConfig", null)
      : null;
    const runtimeLevel = Number(session?.level);
    const screenParams =
      !params.cap && !params.level && (runtimeLevel === 2 || runtimeLevel === 3)
        ? { module: session.module, variant: session.variant, ...params, cap: String(runtimeLevel) }
        : params;
    // Station screens have their own sync storage. Do not enter them from a sample URL.
    let redirectHash = null;
    if (isSample && entry?.goi === 6) {
      redirectHash = buildHash("home");
    } else if (!fixturePreview || fakeRequested) {
      redirectHash = lockedLevelRedirect(id, screenParams, screenStore, session);
    }
    if (redirectHash) {
      // Thay mục lịch sử trình duyệt để nút Back không quay lại link bị khoá.
      updateBrowserHash(redirectHash, { replace: true });
      return renderHash(redirectHash, { pushHistory, backParams });
    }

    if (entry?.goi) {
      await ensurePackageStylesheet(doc, entry.goi);
    }

    const screenDef = await loadScreenModule(entry);
    if (seq !== navSeq) {
      return null;
    }

    cleanupActiveScreen();
    activeSampleStore = isSample ? screenStore : null;

    if (!browserHistory && pushHistory && currentHash && currentHash !== normalizedHash) {
      const caller = parseHash(currentHash);
      historyStack.push(backParams
        ? buildHash(caller.id, { ...caller.params, ...backParams })
        : currentHash);
    }
    currentHash = normalizedHash;

    const orientation =
      screenDef?.orientation === "landscape" || screenDef?.orientation === "portrait"
        ? screenDef.orientation
        : entry?.orientation || "portrait";

    const ctx = {
      id,
      entry,
      params: { ...screenParams },
      fixturePreview,
      sampleResult: Boolean(sampleResultStore),
      store: screenStore,
      go: isSample && PRACTICE_SESSION_IDS.has(id) ? (target, next, options) => {
        if (SESSION_RESULT_ROUTES.has(target) && next?.id) {
          sampleResultStores.set(next.id, screenStore);
        }
        return go(target, next, options);
      } : go,
      back,
    };

    let mountedEl = null;
    let implemented = false;

    if (screenDef) {
      try {
        mountedEl = await screenDef.render(ctx);
        implemented = Boolean(mountedEl);
      } catch {
        mountedEl = null;
        implemented = false;
      }
    }

    if (seq !== navSeq) {
      return null;
    }

    if (!mountedEl) {
      mountedEl = renderPlaceholderScreen({ id, params, entry, go, doc });
      activeInstance = null;
    } else {
      const destroyFn =
        typeof mountedEl.destroy === "function"
          ? () => mountedEl.destroy()
          : typeof screenDef.destroy === "function"
            ? () => screenDef.destroy()
            : null;
      const onBrowserBack = mountedEl.onBrowserBack;
      if (onBrowserBack && browserHistory?.pushState && browserIndex === 0) {
        // Link thẳng đến B6 cần một mục cùng trang để Back có thể được xử lý.
        updateBrowserHash(buildHash(resolveDefaultId()), { replace: true });
        pushSessionHistory(normalizedHash);
      }
      activeInstance = { destroy: destroyFn, onBrowserBack, browserHash };
    }

    root.replaceChildren(mountedEl);
    syncDocumentFrame(orientation, id, params, entry);

    const routeInfo = {
      id,
      params: { ...params },
      hash: normalizedHash,
      orientation,
      entry,
      implemented,
    };

    if (typeof onRouteChange === "function") {
      try {
        onRouteChange(routeInfo);
      } catch {
        // Bỏ qua lỗi callback ngoài
      }
    }

    return routeInfo;
  }

  function updateBrowserHash(targetHash, { replace = false } = {}) {
    if (!win || !win.location) {
      return;
    }
    const changed = win.location.hash !== targetHash;
    browserHash = targetHash;
    if (changed && (!browserHistory || !replace)) {
      if (browserHistory) {
        browserIndex += 1;
        browserEntries.length = browserIndex;
      }
      win.location.hash = targetHash;
    }
    if (browserHistory && (changed || replace)) {
      browserHistory.replaceState({
        ...browserHistory.state,
        aidrightRouteIndex: browserIndex,
        aidrightPreviousHash: browserEntries[browserIndex - 1],
      }, "", targetHash);
    }
    if (browserHistory) browserEntries[browserIndex] = targetHash;
  }

  function pushSessionHistory(hash) {
    browserHistory.pushState({
      aidrightRouteIndex: browserIndex + 1,
      aidrightPreviousHash: win.location.hash,
    }, "", hash);
    browserIndex += 1;
    browserHash = hash;
    browserEntries.length = browserIndex;
    browserEntries[browserIndex] = hash;
  }

  /**
   * Điều hướng sang màn hình `id` với tham số `params`.
   * @param {string} id
   * @param {Record<string, any>} [params]
   */
  async function go(id, params = {}, { backParams, replace = false, back: returnToParent = false } = {}) {
    if (returnToParent) return back(id, params);
    const nextHash = buildHash(id, params);
    if (browserHistory && !replace && backParams && nextHash !== win.location.hash) {
      const caller = parseHash(win.location.hash || currentHash);
      updateBrowserHash(buildHash(caller.id, { ...caller.params, ...backParams }), { replace: true });
    }
    updateBrowserHash(nextHash, { replace });
    return renderHash(nextHash, { pushHistory: !replace, backParams });
  }

  function matchesBackTarget(hash, target) {
    if (!hash) return false;
    const entry = parseHash(hash, win?.location?.search);
    if (entry.id !== target.id) return false;
    if (entry.id === "a1-module") {
      const moduleOf = ({ params }) => normalizeModuleId(params.module || params.state);
      return moduleOf(entry) === moduleOf(target) &&
        (!entry.params.variant || !target.params.variant || entry.params.variant === target.params.variant);
    }
    return Object.entries(target.params).every(([key, value]) => entry.params[key] === value);
  }

  /** Quay về màn nghiệp vụ chỉ định. Không truyền đích thì lùi theo lịch sử. */
  async function back(id, params = {}) {
    if (pendingBack) return pendingBack.promise;
    const targetHash = buildHash(id || resolveDefaultId(), params);
    const target = id ? parseHash(targetHash) : null;
    if (browserHistory && browserIndex > 0) {
      const previous = target
        ? browserEntries.findLastIndex((hash, index) => index < browserIndex && matchesBackTarget(hash, target))
        : browserIndex - 1;
      const offset = previous - browserIndex;
      if (previous >= 0 && (offset === -1 || typeof browserHistory.go === "function")) {
        let resolve;
        const promise = new Promise((done) => { resolve = done; });
        pendingBack = { promise, resolve };
        if (offset === -1) browserHistory.back();
        else browserHistory.go(offset);
        return promise;
      }
    }
    if (!browserHistory && historyStack.length) {
      const previous = target
        ? historyStack.findLastIndex((hash) => matchesBackTarget(hash, target))
        : historyStack.length - 1;
      if (previous >= 0) {
        const prevHash = historyStack[previous];
        historyStack.length = previous;
        updateBrowserHash(prevHash);
        return renderHash(prevHash, { pushHistory: false });
      }
    }
    updateBrowserHash(targetHash, { replace: true });
    return renderHash(targetHash, { pushHistory: false });
  }

  function handleHashChange() {
    const raw = win?.location?.hash || "";
    const index = browserHistory?.state?.aidrightRouteIndex;
    if (raw === browserHash && (index === undefined || index === browserIndex)) return;
    if (!pendingBack && browserHistory?.pushState && index === browserIndex - 1 &&
        activeInstance?.browserHash === browserHash && activeInstance?.onBrowserBack?.()) {
      // Back vừa lùi một mục. Khôi phục B6 tại vị trí cũ và giữ nguyên instance.
      browserIndex = index;
      pushSessionHistory(browserHash);
      return;
    }
    if (browserHistory && index === undefined) {
      // Trình duyệt tạo mục mới khi người dùng đổi fragment bên ngoài router.
      browserIndex += 1;
      browserEntries.length = browserIndex;
      updateBrowserHash(raw || buildHash(resolveDefaultId()), { replace: true });
    } else {
      if (browserHistory) browserIndex = index;
      browserHash = raw;
      if (browserHistory) browserEntries[browserIndex] = raw;
    }
    // Hủy callback tự chuyển màn của bước chuẩn bị trước khi tải màn đích.
    cleanupActiveScreen();
    const completion = pendingBack;
    pendingBack = null;
    const rendering = renderHash(raw, { pushHistory: !browserHistory });
    completion?.resolve(rendering);
  }

  return {
    go,
    back,
    renderHash,
    getCurrentHash() {
      return currentHash;
    },
    async start(initialHash) {
      win?.addEventListener?.("hashchange", handleHashChange);
      win?.addEventListener?.("popstate", handleHashChange);
      const startHash =
        initialHash !== undefined ? initialHash : win?.location?.hash || "";
      const effectiveHash = startHash || buildHash(resolveDefaultId());
      if (browserHistory) {
        browserIndex = browserHistory.state?.aidrightRouteIndex ?? 0;
        const previousHash = browserHistory.state?.aidrightPreviousHash;
        if (browserIndex > 0 && typeof previousHash === "string") {
          browserEntries[browserIndex - 1] = previousHash;
        }
        updateBrowserHash(effectiveHash, { replace: true });
      } else if (win && !win.location.hash) {
        updateBrowserHash(effectiveHash);
      }
      return renderHash(effectiveHash, { pushHistory: false });
    },
    stop() {
      win?.removeEventListener?.("hashchange", handleHashChange);
      win?.removeEventListener?.("popstate", handleHashChange);
      pendingBack?.resolve(null);
      pendingBack = null;
      browserEntries.length = 0;
      cleanupActiveScreen();
      activeSampleStore = null;
      sampleResultStores.clear();
    },
  };
}

export default createRouter;
