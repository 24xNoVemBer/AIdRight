/**
 * Màn A1.3 Cấp 2 — Quy trình có nhắc (Figma: 76:433 · dọc 390×844).
 */

import { el } from "../../components/dom.js";
import { createButton } from "../../components/button.js";
import { A1_3_CAP2_CONTENT } from "../../fixtures/goi2.js";
import {
  normalizeModuleId,
  normalizeVariantId,
  startPracticeFromGoi2,
} from "./progress-logic.js";
import { createBackNavButton } from "./shared.js";

export function render(ctx = {}) {
  const { params = {}, store, go } = ctx;
  const moduleId = normalizeModuleId(params.module || "cpr");
  const variantId = normalizeVariantId(
    moduleId,
    params.variant ||
      store?.getProgress?.(moduleId)?.activeVariant ||
      "duoi-nuoc"
  );

  const variantKey = `${moduleId}:${variantId}`;
  const variantSpec =
    A1_3_CAP2_CONTENT.byModuleVariant[variantKey] ||
    A1_3_CAP2_CONTENT.byModuleVariant["cpr:duoi-nuoc"];

  const navRow = el("div", { className: "goi2-nav-row" }, [
    createBackNavButton({
      label: variantSpec.backLabel,
      onClick: () => {
        if (typeof go === "function") {
          go("a1-module", {
            module: moduleId,
            variant: variantId,
          }, { back: true });
        }
      },
    }),
  ]);

  const stepItems = variantSpec.steps.map((stepText, idx) =>
    el("li", { className: "goi2-step-list__item" }, [
      el("span", { className: "goi2-step-list__num", "aria-hidden": "true" }, `${idx + 1}.`),
      el("span", { className: "goi2-step-list__text" }, stepText),
    ])
  );

  const stepsCard = el(
    "section",
    {
      className: "clinical-panel goi2-card",
      "aria-label": "Thứ tự các bước trong quy trình",
    },
    [el("ol", { className: "goi2-step-list" }, stepItems)]
  );

  const startBtn = createButton({
    label: A1_3_CAP2_CONTENT.ctaLabel,
    kind: "primary",
    size: "lg",
    onClick: async () => {
      await startPracticeFromGoi2(ctx, {
        module: moduleId,
        cap: 2,
        variant: variantId,
        skill: null,
      });
    },
  });

  return el(
    "section",
    {
      className: "app-frame goi2-portrait",
      dataset: {
        screen: "a1-3-cap-2",
        state: params.state || "mac-dinh",
        module: moduleId,
        variant: variantId,
      },
      "aria-labelledby": "a1-3-cap2-heading",
    },
    [
      el("main", { className: "goi2-body", id: "main-content" }, [
        navRow,
        el("header", { className: "goi2-header goi2-header--tight" }, [
          el(
            "h1",
            { className: "goi2-title", id: "a1-3-cap2-heading" },
            A1_3_CAP2_CONTENT.title
          ),
          el("p", { className: "goi2-meta" }, variantSpec.meta),
        ]),
        el("p", { className: "goi2-lead" }, A1_3_CAP2_CONTENT.lead),
        stepsCard,
        el("div", { className: "goi2-actions" }, [startBtn]),
      ]),
    ]
  );
}

export const a13Cap2Screen = {
  id: "a1-3-cap-2",
  orientation: "portrait",
  render,
};

export default a13Cap2Screen;
