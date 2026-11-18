// B7 Tóm tắt kết quả ngang (844 × 390 · Figma 92:992 đạt, 92:1012 chưa đạt)

import {
  el,
  createButton,
  createSessionTopBar,
  createSessionStatusBand,
} from "../../components/index.js";
import {
  formatMmSs,
  formatModuleShort,
  buildB7SummaryHeadline,
  resolveSessionResult,
} from "./helpers.js";

function resolveDetailRouteParams(ctx, result, fromStore) {
  if (ctx?.params?.id) {
    return { id: ctx.params.id };
  }
  if (fromStore && result?.id) {
    return { id: result.id };
  }
  if (result?.outcome === "interrupted") {
    return { state: "gian-doan" };
  }
  if (result?.module === "cam-mau") {
    return { state: "cam-mau" };
  }
  return { state: result?.outcome === "pass" ? "dat" : "chua-dat" };
}

export function render(ctx) {
  const { result, fromStore } = resolveSessionResult(ctx, "dat");
  const detailParams = resolveDetailRouteParams(ctx, result, fromStore);

  let navigated = false;
  let rotateTimer = null;
  const cleanupFns = [];

  function goToDetail() {
    if (navigated) {
      return;
    }
    navigated = true;
    cleanupListeners();
    ctx.go("b7-ket-qua", detailParams);
  }

  function schedulePortraitTransition() {
    if (navigated || rotateTimer !== null) {
      return;
    }
    rotateTimer = setTimeout(() => {
      rotateTimer = null;
      if (navigated) {
        return;
      }
      if (typeof window !== "undefined" && window.location) {
        const curHash = String(window.location.hash || "");
        if (curHash && !curHash.startsWith("#/b7-tom-tat")) {
          return;
        }
      }
      if (
        typeof window !== "undefined" &&
        typeof window.innerHeight === "number" &&
        typeof window.innerWidth === "number" &&
        window.innerHeight <= window.innerWidth
      ) {
        return;
      }
      goToDetail();
    }, 120);
  }

  function cleanupListeners() {
    if (rotateTimer !== null) {
      clearTimeout(rotateTimer);
      rotateTimer = null;
    }
    while (cleanupFns.length > 0) {
      const fn = cleanupFns.pop();
      try {
        fn();
      } catch {
        // Bỏ qua lỗi dọn dẹp listener
      }
    }
  }

  // Khi người tập cầm máy xoay dọc -> tự chuyển sang B7 chi tiết dọc
  if (typeof window !== "undefined") {
    const checkPortrait = () => {
      if (
        typeof window.innerHeight === "number" &&
        typeof window.innerWidth === "number" &&
        window.innerHeight > window.innerWidth
      ) {
        schedulePortraitTransition();
      }
    };

    if (typeof window.addEventListener === "function") {
      window.addEventListener("resize", checkPortrait);
      cleanupFns.push(() => window.removeEventListener("resize", checkPortrait));
    }

    if (typeof window.matchMedia === "function") {
      const mql = window.matchMedia("(orientation: portrait)");
      if (mql) {
        const onMediaChange = (ev) => {
          if (ev && ev.matches) {
            schedulePortraitTransition();
          }
        };
        if (typeof mql.addEventListener === "function") {
          mql.addEventListener("change", onMediaChange);
          cleanupFns.push(() => mql.removeEventListener("change", onMediaChange));
        }
      }
    }

    const scrOrientation = window.screen?.orientation;
    if (scrOrientation && typeof scrOrientation.addEventListener === "function") {
      const onScreenRotate = () => {
        if (String(scrOrientation.type || "").startsWith("portrait")) {
          schedulePortraitTransition();
        }
      };
      scrOrientation.addEventListener("change", onScreenRotate);
      cleanupFns.push(() => scrOrientation.removeEventListener("change", onScreenRotate));
    }
  }

  const backdrop = el("div", { className: "session-camera", "aria-hidden": "true" }, [
    el("img", {
      className: "session-camera__scene",
      src: "./assets/scene/camera-room-neutral.svg",
      width: "844",
      height: "390",
      alt: "",
    }),
    el("div", { className: "session-camera__scrim" }),
  ]);

  const contextText = `${formatModuleShort(result.module)} · Cấp ${result.level} · Xong`;
  const timerVal = formatMmSs(result.durationSec);
  const minsPart = Math.floor(Math.max(0, result.durationSec) / 60);
  const secsPart = Math.round(Math.max(0, result.durationSec)) % 60;

  const topBar = createSessionTopBar({
    contextText,
    timerPrefix: "Đã tập",
    timerValue: timerVal,
    timerAriaLabel: `Thời gian đã tập ${minsPart} phút ${secsPart} giây`,
    pauseLabel: "Xem chi tiết kết quả",
    onPause: () => goToDetail(),
  });

  const detailBtn = createButton({
    label: "Xem chi tiết",
    kind: "primary",
    size: "lg",
    fullWidth: false,
    onClick: (ev) => {
      if (ev && typeof ev.stopPropagation === "function") {
        ev.stopPropagation();
      }
      goToDetail();
    },
  });

  const stage = el(
    "main",
    {
      className: "b7-summary__stage",
      id: "main-content",
      onClick: () => goToDetail(),
    },
    [
      el("p", { className: "b7-summary__label" }, "Kết quả"),
      el("p", { className: "b7-summary__headline" }, buildB7SummaryHeadline(result)),
      el("p", { className: "b7-summary__hint" }, "Cầm máy lên để xem chi tiết."),
      el("div", { className: "b7-summary__actions" }, [detailBtn]),
    ]
  );

  const bandState =
    result.outcome === "pass"
      ? "ok"
      : result.outcome === "interrupted"
        ? "paused"
        : "warn";
  const bandLabel =
    result.outcome === "pass"
      ? "ĐẠT"
      : result.outcome === "interrupted"
        ? "GIÁN ĐOẠN"
        : "CHƯA ĐẠT";

  const statusBand = createSessionStatusBand({
    state: bandState,
    label: bandLabel,
    allowNonWarn: true,
  });

  const rootNode = el(
    "div",
    {
      className: "session-frame b7-summary",
      dataset: {
        outcome: result.outcome,
        resultId: result.id,
      },
    },
    [backdrop, topBar, stage, statusBand]
  );

  rootNode.destroy = cleanupListeners;
  return rootNode;
}

export default {
  id: "b7-tom-tat",
  orientation: "landscape",
  render,
};
