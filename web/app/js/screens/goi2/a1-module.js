/**
 * Màn A1 — Chi tiết module CPR (76:233) & Cầm máu (76:277) · dọc 390×844.
 *
 * Hành vi:
 * - Trang chủ (Gói 1) mở `a1-module?state=<module>`, B7 (Gói 5) về `a1-module`.
 * - Đọc tiến độ trực tiếp từ store (`getProgress`), tính mở khoá Cấp 2 & Cấp 3 theo từng biến thể.
 * - Chọn biến thể CPR (Người lớn / Trẻ em / Đuối nước) cập nhật ngay lộ trình 3 cấp và lưu vào store.
 */

import { el, tnum } from "../../components/dom.js";
import { createButton } from "../../components/button.js";
import { createLevelPath } from "../../components/level-step.js";
import {
  A1_MODULE_CONTENT,
  CPR_VARIANT_PILLS,
} from "../../fixtures/goi2.js";
import {
  normalizeModuleId,
  normalizeVariantId,
  resolveGoi2StateSnapshot,
  evaluateVariantProgress,
  buildCprVariantSummaries,
} from "./progress-logic.js";
import { createBackNavButton, createBulletList } from "./shared.js";

export function render(ctx = {}) {
  const { params = {}, store, go } = ctx;
  const moduleId = normalizeModuleId(params.module || params.state || "cpr");
  const modSpec = A1_MODULE_CONTENT[moduleId];

  const { snapshot, fromFixture } = resolveGoi2StateSnapshot(
    "a1-module",
    params,
    store,
    ctx.fixturePreview
  );

  let currentSource = fromFixture ? snapshot : store || snapshot;
  let selectedVariant = normalizeVariantId(
    moduleId,
    params.variant ||
      (fromFixture
        ? snapshot.progress?.[moduleId]?.activeVariant
        : store?.getProgress?.(moduleId)?.activeVariant) ||
      modSpec.defaultVariant
  );

  const navRow = el("div", { className: "goi2-nav-row" }, [
    createBackNavButton({
      label: modSpec.backLabel,
      onClick: () => {
        if (typeof go === "function") {
          go("home", {}, { back: true });
        }
      },
    }),
  ]);

  const variantSectionHost = modSpec.hasVariants
    ? el("div", { className: "goi2-variant-block" })
    : null;
  const levelCardHost = el("section", {
    className: "clinical-panel goi2-card goi2-card--levels",
    "aria-label": "Lộ trình 3 cấp",
  });
  const ctaHost = el("div", { className: "goi2-cta-wrap" });

  function navigateToLevelScreen(targetScreen) {
    if (typeof go !== "function") {
      return;
    }
    go(targetScreen, {
      module: moduleId,
      variant: selectedVariant,
    });
  }

  function syncDynamicView() {
    const vm = evaluateVariantProgress(currentSource, moduleId, selectedVariant);
    const allDone = vm.levelSteps.every((step) => step.state === "done");

    if (variantSectionHost && modSpec.hasVariants) {
      const pillButtons = [];
      CPR_VARIANT_PILLS.forEach((pill, idx) => {
        const isSelected = pill.id === selectedVariant;
        const btn = el(
          "button",
          {
            type: "button",
            role: "radio",
            "aria-checked": isSelected ? "true" : "false",
            className: isSelected
              ? "goi2-pill goi2-pill--active"
              : "goi2-pill",
            dataset: { variant: pill.id },
            onClick: async () => {
              if (selectedVariant === pill.id) {
                return;
              }
              selectedVariant = pill.id;
              if (!fromFixture && store && typeof store.setProgress === "function") {
                await store.setProgress("cpr", pill.id, null, {
                  activeVariant: pill.id,
                });
                currentSource = store;
              }
              syncDynamicView();
            },
            onKeydown: async (ev) => {
              let nextIdx = -1;
              if (ev.key === "ArrowRight" || ev.key === "ArrowDown") {
                ev.preventDefault();
                nextIdx = (idx + 1) % CPR_VARIANT_PILLS.length;
              } else if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") {
                ev.preventDefault();
                nextIdx =
                  (idx - 1 + CPR_VARIANT_PILLS.length) % CPR_VARIANT_PILLS.length;
              }
              if (nextIdx >= 0) {
                const nextPill = CPR_VARIANT_PILLS[nextIdx];
                selectedVariant = nextPill.id;
                if (!fromFixture && store && typeof store.setProgress === "function") {
                  await store.setProgress("cpr", nextPill.id, null, {
                    activeVariant: nextPill.id,
                  });
                  currentSource = store;
                }
                syncDynamicView();
                const allBtns = variantSectionHost.querySelectorAll(".goi2-pill");
                allBtns[nextIdx]?.focus?.();
              }
            },
          },
          pill.label
        );
        pillButtons.push(btn);
      });

      const summaries = buildCprVariantSummaries(currentSource);
      const summaryChildren = [];
      summaries.forEach((item, idx) => {
        if (idx > 0) {
          summaryChildren.push(" · ");
        }
        summaryChildren.push(`${item.label} `);
        summaryChildren.push(tnum(`${item.pct}%`));
      });

      variantSectionHost.replaceChildren(
        el(
          "div",
          {
            className: "goi2-pills",
            role: "radiogroup",
            "aria-label": "Biến thể CPR",
          },
          pillButtons
        ),
        el("p", { className: "goi2-variant-summary" }, summaryChildren)
      );
    }

    const levelPathNode = createLevelPath({
      ariaLabel: `Lộ trình 3 cấp ${modSpec.shortTitle}`,
      steps: vm.levelSteps.map((step) => ({
        level: step.level,
        state: step.state,
        title: step.title,
        statusText: step.statusText,
        onClick: () => navigateToLevelScreen(step.targetScreen),
      })),
    });
    levelCardHost.replaceChildren(levelPathNode);

    const primaryCta = createButton({
      label: allDone ? "Tập lại" : vm.ctaLabel,
      kind: "primary",
      size: "lg",
      onClick: () => navigateToLevelScreen(vm.ctaTarget),
    });
    ctaHost.replaceChildren(primaryCta);
  }

  syncDynamicView();

  const mistakesCard = el(
    "section",
    {
      className: "clinical-panel goi2-card",
      "aria-labelledby": "a1-mistakes-heading",
    },
    [
      el(
        "h2",
        { className: "clinical-panel__heading", id: "a1-mistakes-heading" },
        modSpec.mistakesHeading
      ),
      createBulletList(modSpec.mistakes),
    ]
  );

  const propsCard = el(
    "section",
    {
      className: "clinical-panel goi2-card",
      "aria-labelledby": "a1-props-heading",
    },
    [
      el(
        "h2",
        { className: "clinical-panel__heading", id: "a1-props-heading" },
        modSpec.propsHeading
      ),
      el("p", { className: "goi2-card__body" }, modSpec.propsBody),
    ]
  );

  return el(
    "section",
    {
      className: "app-frame goi2-portrait",
      dataset: {
        screen: "a1-module",
        state: moduleId,
        variant: selectedVariant,
      },
      "aria-labelledby": "a1-heading",
    },
    [
      el("main", { className: "goi2-body", id: "main-content" }, [
        navRow,
        el("header", { className: "goi2-header" }, [
          el("h1", { className: "goi2-title", id: "a1-heading" }, modSpec.title),
          el("p", { className: "goi2-lead" }, modSpec.whenToUse),
          ctx.fixturePreview ? el("p", { className: "goi2-meta" }, "Mẫu") : null,
        ]),
        variantSectionHost,
        levelCardHost,
        ctaHost,
        mistakesCard,
        propsCard,
        el("p", { className: "goi2-source" }, modSpec.sourceNote),
      ]),
    ]
  );
}

export const a1ModuleScreen = {
  id: "a1-module",
  orientation: "portrait",
  render,
};

export default a1ModuleScreen;
