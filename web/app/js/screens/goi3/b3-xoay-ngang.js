/**
 * Màn B3 — Xoay ngang & tải bộ nhận diện ngoại tuyến
 * Figma: 79:113 (xoay ngang) · 79:122 (tải bộ nhận diện) · 79:131 (lỗi mạng) · dọc 390×844.
 */

import { el, tnum } from "../../components/dom.js";
import { createButton } from "../../components/button.js";
import { createProgressBar } from "../../components/progress-bar.js";
import { createStatusChip } from "../../components/status-chip.js";
import { B3_XOAY_NGANG_FIXTURES } from "../../fixtures/goi3.js";
import {
  createBackNavButton,
  isStaticStatePreview,
  isViewportLandscape,
  pickSessionFlowParams,
  tryLockLandscape,
} from "./shared.js";
import {
  isVisionBundleCached,
  preloadVisionAssets,
  simulateFakeVisionPreload,
} from "./vision-preloader.js";

const VALID_STATES = ["xoay-ngang", "tai-bo-nhan-dien", "loi-mang"];

export function render(ctx) {
  const { params = {}, store, go, back } = ctx;
  const isStatic = isStaticStatePreview(params, VALID_STATES);
  const isFake = params.fake === "1";
  // Cầm máu không dùng camera: chỉ nhắc xoay ngang, không tải bộ nhận diện, sang thẳng B5.
  const isBleed = params.module === "cam-mau";

  let activeState = VALID_STATES.includes(params.state) ? params.state : "xoay-ngang";
  let destroyed = false;
  let activeAbortCtrl = null;
  let cleanupOrientationListeners = null;

  const dlFixture = B3_XOAY_NGANG_FIXTURES["tai-bo-nhan-dien"];
  let progressPct = isStatic && activeState === "tai-bo-nhan-dien" ? dlFixture.pct : 0;
  let loadedMbText =
    isStatic && activeState === "tai-bo-nhan-dien" ? dlFixture.loadedMbText : "0,0";
  let totalMbText = dlFixture.totalMbText;

  let progressFillEl = null;
  let progressTrackEl = null;
  let loadedValueEl = null;
  let totalValueEl = null;

  const frame = el("section", {
    className: "app-frame goi3-portrait",
    dataset: { screen: "b3-xoay-ngang", state: activeState },
    "aria-labelledby": "b3-heading",
  });

  function clearOrientationWatchers() {
    if (typeof cleanupOrientationListeners === "function") {
      cleanupOrientationListeners();
      cleanupOrientationListeners = null;
    }
  }

  function advanceToAlignment() {
    if (destroyed) {
      return;
    }
    // Các bước tự chuyển B3–B6 giữ chung mục lịch sử được tạo khi đi tiếp từ B2.
    go("b4-can-chinh", pickSessionFlowParams(params), { replace: true });
  }

  function updateDownloadDom(info) {
    if (destroyed) {
      return;
    }
    progressPct = info.pct;
    loadedMbText = info.loadedMbText;
    totalMbText = info.totalMbText || dlFixture.totalMbText;

    if (progressFillEl) {
      progressFillEl.style.width = `${progressPct}%`;
    }
    if (progressTrackEl) {
      progressTrackEl.setAttribute("aria-valuenow", String(progressPct));
      progressTrackEl.setAttribute("data-pct", String(progressPct));
    }
    if (loadedValueEl) {
      loadedValueEl.textContent = loadedMbText;
    }
    if (totalValueEl) {
      totalValueEl.textContent = totalMbText;
    }
  }

  async function runPreloadFlow() {
    if (destroyed) {
      return;
    }
    if (isBleed) {
      go("b5-muc-tieu", pickSessionFlowParams(params), { replace: true });
      return;
    }

    if (activeAbortCtrl) {
      activeAbortCtrl.abort();
    }
    const abortCtrl = new AbortController();
    activeAbortCtrl = abortCtrl;

    try {
      if (isFake) {
        if (params.fakeOffline === "1") {
          activeState = "loi-mang";
          renderBody();
          return;
        }
        if (store?.getSettings?.()?.modelCached) {
          advanceToAlignment();
          return;
        }
        activeState = "tai-bo-nhan-dien";
        progressPct = 0;
        loadedMbText = "0,0";
        totalMbText = dlFixture.totalMbText;
        renderBody();

        await simulateFakeVisionPreload({
          signal: abortCtrl.signal,
          onProgress: updateDownloadDom,
        });
        if (destroyed || abortCtrl.signal.aborted) {
          return;
        }
        await store?.updateSettings?.({ modelCached: true });
        advanceToAlignment();
        return;
      }

      const alreadyCached = await isVisionBundleCached();
      if (destroyed || abortCtrl.signal.aborted) {
        return;
      }
      if (alreadyCached) {
        await store?.updateSettings?.({ modelCached: true });
        advanceToAlignment();
        return;
      }

      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        activeState = "loi-mang";
        renderBody();
        return;
      }

      activeState = "tai-bo-nhan-dien";
      progressPct = 0;
      loadedMbText = "0,0";
      totalMbText = dlFixture.totalMbText;
      renderBody();

      await preloadVisionAssets({
        signal: abortCtrl.signal,
        onProgress: updateDownloadDom,
      });

      if (destroyed || abortCtrl.signal.aborted) {
        return;
      }
      await store?.updateSettings?.({ modelCached: true });
      advanceToAlignment();
    } catch (err) {
      if (destroyed || abortCtrl.signal.aborted || err?.name === "AbortError") {
        return;
      }
      activeState = "loi-mang";
      renderBody();
    }
  }

  function watchForLandscapeThenDownload() {
    clearOrientationWatchers();
    if (typeof window === "undefined") {
      return;
    }

    const onCheck = () => {
      if (destroyed) {
        return;
      }
      if (isViewportLandscape(window)) {
        clearOrientationWatchers();
        runPreloadFlow();
      }
    };

    const mq =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(orientation: landscape)")
        : null;

    window.addEventListener("orientationchange", onCheck);
    window.addEventListener("resize", onCheck);
    window.screen?.orientation?.addEventListener?.("change", onCheck);
    mq?.addEventListener?.("change", onCheck);

    cleanupOrientationListeners = () => {
      window.removeEventListener("orientationchange", onCheck);
      window.removeEventListener("resize", onCheck);
      window.screen?.orientation?.removeEventListener?.("change", onCheck);
      mq?.removeEventListener?.("change", onCheck);
    };
  }

  function renderBody() {
    frame.setAttribute("data-state", activeState);
    progressFillEl = null;
    progressTrackEl = null;
    loadedValueEl = null;
    totalValueEl = null;

    if (activeState === "xoay-ngang") {
      const spec = B3_XOAY_NGANG_FIXTURES["xoay-ngang"];
      const figureBox = el("div", { className: "goi3-figure-box goi3-figure-box--hero" }, [
        el("img", {
          src: "./assets/illustrations/b3-xoay-ngang.webp",
          alt: spec.figureCaption,
          width: 358,
          height: 273,
        }),
      ]);

      frame.replaceChildren(
        el("main", { className: "goi3-body" }, [
          createBackNavButton({
            label: "Quay lại",
            onClick: () => back(isBleed ? "b1-dao-cu" : "b2-dat-may", pickSessionFlowParams(params)),
          }),
          figureBox,
          el("h1", { className: "goi3-title", id: "b3-heading" }, spec.title),
          el("p", { className: "goi3-lead" }, spec.body),
        ])
      );
      return;
    }

    if (activeState === "tai-bo-nhan-dien") {
      const spec = B3_XOAY_NGANG_FIXTURES["tai-bo-nhan-dien"];
      progressTrackEl = createProgressBar({
        value: progressPct,
        max: 100,
        label: spec.title,
        surface: "card",
      });
      progressFillEl = progressTrackEl.querySelector(".progress-track__fill");

      loadedValueEl = tnum(loadedMbText);
      totalValueEl = tnum(totalMbText);

      const byteLine = el(
        "p",
        { className: "goi3-note goi3-byte-status", "aria-live": "polite" },
        [
          `${spec.progressPrefix} `,
          loadedValueEl,
          " / ",
          totalValueEl,
          ` ${spec.progressUnit}`,
        ]
      );

      frame.replaceChildren(
        el("main", { className: "goi3-body" }, [
          el("h1", { className: "goi3-title", id: "b3-heading" }, spec.title),
          el("p", { className: "goi3-lead" }, spec.body),
          el("div", { className: "goi3-progress-wrap" }, [progressTrackEl, byteLine]),
        ])
      );
      return;
    }

    // Trạng thái lỗi mạng (79:131)
    const spec = B3_XOAY_NGANG_FIXTURES["loi-mang"];
    const offlineArt = el("div", { className: "goi3-offline-art", "aria-hidden": "true" }, [
      el("img", {
        src: "./assets/illustrations/mat-mang.webp",
        alt: "",
        width: 220,
        height: 165,
      }),
    ]);
    const card = el("section", { className: "clinical-panel goi3-card" }, [
      createStatusChip({ status: spec.chipStatus, label: spec.chipLabel }),
      el("p", { className: "goi3-card__body" }, spec.body),
    ]);

    const retryBtn = createButton({
      label: spec.retryLabel,
      kind: "primary",
      size: "lg",
      onClick: () => {
        runPreloadFlow();
      },
    });

    frame.replaceChildren(
      el("main", { className: "goi3-body" }, [
        el("h1", { className: "goi3-title", id: "b3-heading" }, spec.title),
        offlineArt,
        card,
        el("div", { className: "goi3-actions" }, [retryBtn]),
      ])
    );
  }

  renderBody();

  if (!isStatic) {
    queueMicrotask(async () => {
      if (destroyed) {
        return;
      }
      const locked = await tryLockLandscape();
      if (destroyed) {
        return;
      }
      if (locked || isFake || isViewportLandscape()) {
        await runPreloadFlow();
      } else {
        activeState = "xoay-ngang";
        renderBody();
        watchForLandscapeThenDownload();
      }
    });
  } else if (activeState === "xoay-ngang") {
    watchForLandscapeThenDownload();
  }

  frame.destroy = () => {
    destroyed = true;
    clearOrientationWatchers();
    if (activeAbortCtrl) {
      activeAbortCtrl.abort();
      activeAbortCtrl = null;
    }
  };

  return frame;
}

export default {
  id: "b3-xoay-ngang",
  orientation: "portrait",
  render,
};
