/**
 * Bộ định tuyến hash (#/<id>?state=<state>) cho Web Giảng viên (Gói 7).
 */

import { instructorApi } from "./api.js";
import { getInstructorScreenEntry } from "./manifest.js";
import { buildInstructorHash } from "./shell.js";
import d0DangNhapScreen from "./screens/d0-dang-nhap.js";
import d2DanhSachLopScreen from "./screens/d2-danh-sach-lop.js";
import d21ChiTietLopScreen from "./screens/d2-1-chi-tiet-lop.js";
import d3TaoLopScreen from "./screens/d3-tao-lop.js";
import d4BuoiHocScreen from "./screens/d4-buoi-hoc.js";
import d5HocVienScreen from "./screens/d5-hoc-vien.js";
import d6XuatScreen from "./screens/d6-xuat.js";
import d8PhieuDongYScreen from "./screens/d8-phieu-dong-y.js";

const SCREEN_REGISTRY = new Map([
  ["d0-dang-nhap", d0DangNhapScreen],
  ["d2-danh-sach-lop", d2DanhSachLopScreen],
  ["d2-1-chi-tiet-lop", d21ChiTietLopScreen],
  ["d3-tao-lop", d3TaoLopScreen],
  ["d4-buoi-hoc", d4BuoiHocScreen],
  ["d5-hoc-vien", d5HocVienScreen],
  ["d6-xuat", d6XuatScreen],
  ["d8-phieu-dong-y", d8PhieuDongYScreen],
]);

export function parseInstructorHash(rawHash = "", fallbackSearch = "") {
  const params = {};

  if (fallbackSearch) {
    const pageSearch = new URLSearchParams(String(fallbackSearch).replace(/^\?/, ""));
    for (const [k, v] of pageSearch.entries()) {
      params[k] = v;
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

export function createInstructorRouter(options = {}) {
  const {
    root,
    api = instructorApi,
    doc = globalThis.document,
    win = typeof window !== "undefined" ? window : null,
    defaultRoute = "d0-dang-nhap",
    pollIntervalMs,
    onDownload,
    onRouteChange,
  } = options;

  if (!root) {
    throw new Error("createInstructorRouter yêu cầu truyền phần tử gốc root.");
  }

  let activeDestroy = null;
  let currentHash = "";
  let navSeq = 0;
  let started = false;
  let ignoreHashEvent = false;
  const historyStack = [];

  function cleanupActive() {
    if (typeof activeDestroy === "function") {
      const fn = activeDestroy;
      activeDestroy = null;
      try {
        fn();
      } catch {
        // Không làm gãy chuyển màn khi dọn dẹp
      }
    }
  }

  function updateBrowserHash(targetHash) {
    if (!win || !win.location) {
      return;
    }
    if (win.location.hash !== targetHash) {
      ignoreHashEvent = true;
      win.location.hash = targetHash;
    }
  }

  async function renderHash(rawHash, { pushHistory = true } = {}) {
    const seq = ++navSeq;
    const pageSearch = win?.location?.search || "";
    const parsed = parseInstructorHash(rawHash, pageSearch);
    const targetId = SCREEN_REGISTRY.has(parsed.id) ? parsed.id : defaultRoute;
    const entry = getInstructorScreenEntry(targetId);
    const defaultState = entry?.states?.[0] || "mac-dinh";
    const resolvedState = parsed.params.state || defaultState;
    const params = { ...parsed.params, state: resolvedState };
    const normalizedHash = buildInstructorHash(targetId, params);

    const screenDef = SCREEN_REGISTRY.get(targetId);
    const mountedEl = await screenDef.render({
      id: targetId,
      entry,
      params,
      api,
      go,
      back,
      pollIntervalMs,
      onDownload,
    });

    if (seq !== navSeq) {
      if (mountedEl && typeof mountedEl.destroy === "function") {
        mountedEl.destroy();
      }
      return null;
    }

    cleanupActive();

    if (pushHistory && currentHash && currentHash !== normalizedHash) {
      historyStack.push(currentHash);
    }
    currentHash = normalizedHash;

    activeDestroy =
      typeof mountedEl?.destroy === "function" ? () => mountedEl.destroy() : null;

    root.replaceChildren(mountedEl);
    root.setAttribute("data-screen-id", targetId);
    root.setAttribute("data-route-ready", `${targetId}:${resolvedState}`);

    if (doc && entry) {
      const label = entry.stateLabels?.[resolvedState] || entry.title;
      doc.title = `First AIde · Giảng viên — ${label}`;
    }

    const routeInfo = {
      id: targetId,
      params: { ...params },
      hash: normalizedHash,
      entry,
    };

    if (typeof onRouteChange === "function") {
      onRouteChange(routeInfo);
    }

    return routeInfo;
  }

  async function go(id, params = {}) {
    const nextHash = buildInstructorHash(id, params);
    updateBrowserHash(nextHash);
    return renderHash(nextHash, { pushHistory: true });
  }

  async function back() {
    if (historyStack.length > 0) {
      const prev = historyStack.pop();
      updateBrowserHash(prev);
      return renderHash(prev, { pushHistory: false });
    }
    const fallback = buildInstructorHash(defaultRoute);
    updateBrowserHash(fallback);
    return renderHash(fallback, { pushHistory: false });
  }

  function handleHashChange() {
    if (ignoreHashEvent) {
      ignoreHashEvent = false;
      return;
    }
    renderHash(win?.location?.hash || "", { pushHistory: true });
  }

  return {
    go,
    back,
    renderHash,
    getCurrentHash() {
      return currentHash;
    },
    async start(initialHash) {
      if (started && win && typeof win.removeEventListener === "function") {
        win.removeEventListener("hashchange", handleHashChange);
      }
      started = true;
      if (win && typeof win.addEventListener === "function") {
        win.addEventListener("hashchange", handleHashChange);
      }
      const startHash =
        initialHash !== undefined ? initialHash : win?.location?.hash || "";
      const effectiveHash = startHash || buildInstructorHash(defaultRoute);
      if (win && !win.location.hash) {
        updateBrowserHash(effectiveHash);
      }
      return renderHash(effectiveHash, { pushHistory: false });
    },
    stop() {
      if (win && typeof win.removeEventListener === "function") {
        win.removeEventListener("hashchange", handleHashChange);
      }
      cleanupActive();
      started = false;
    },
  };
}

export default createInstructorRouter;
