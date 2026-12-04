/**
 * Màn B1 — Chọn đạo cụ (Figma: 79:6 CPR · 79:29 Cầm máu · dọc 390×844).
 */

import { el } from "../../components/dom.js";
import { createButton } from "../../components/button.js";
import { createIcon } from "../../components/icons.js";
import { B1_DAO_CU_FIXTURES } from "../../fixtures/goi3.js";
import {
  createBackNavButton,
  isStaticStatePreview,
  pickSessionFlowParams,
} from "./shared.js";

const VALID_STATES = ["cpr", "cam-mau"];

export function render(ctx) {
  const { params = {}, store, go, back } = ctx;
  const isStatic = isStaticStatePreview(params, VALID_STATES);
  const variantKey =
    params.state === "cam-mau" || params.module === "cam-mau" ? "cam-mau" : "cpr";
  const spec = B1_DAO_CU_FIXTURES[variantKey];

  const savedLastProp = !isStatic
    ? store?.getProfile?.()?.lastProp?.[variantKey] || spec.lastProp
    : spec.lastProp;

  const validOptionIds = new Set(spec.options.map((o) => o.id));
  let selectedProp =
    params.prop && validOptionIds.has(params.prop)
      ? params.prop
      : savedLastProp && validOptionIds.has(savedLastProp)
        ? savedLastProp
        : spec.selectedProp;

  const listNode = el("div", {
    className: "goi3-prop-list",
    role: "radiogroup",
    "aria-label": spec.title,
  });

  const rowRefs = spec.options.map((opt, idx) => {
    const illu = el("img", {
      className: "goi3-prop-row__image",
      src: `./assets/illustrations/b1-${opt.id}.webp`,
      alt: "",
      width: 48,
      height: 48,
    });
    const badgeTextEl = el("span", {}, "");
    const badgeEl = el("span", { className: "goi3-prop-row__badge" }, [
      createIcon("dot", { size: 10 }),
      badgeTextEl,
    ]);

    const btnEl = el(
      "button",
      {
        type: "button",
        role: "radio",
        "aria-checked": "false",
        className: "goi3-prop-row",
        dataset: { propId: opt.id },
        onClick: () => {
          selectedProp = opt.id;
          syncOptionSelection();
        },
        onKeydown: (ev) => {
          if (ev.key === "ArrowDown" || ev.key === "ArrowRight") {
            ev.preventDefault();
            const nextIdx = (idx + 1) % spec.options.length;
            selectedProp = spec.options[nextIdx].id;
            syncOptionSelection();
            rowRefs[nextIdx].btnEl.focus?.();
          } else if (ev.key === "ArrowUp" || ev.key === "ArrowLeft") {
            ev.preventDefault();
            const prevIdx = (idx - 1 + spec.options.length) % spec.options.length;
            selectedProp = spec.options[prevIdx].id;
            syncOptionSelection();
            rowRefs[prevIdx].btnEl.focus?.();
          }
        },
      },
      [
        illu,
        el("span", { className: "goi3-prop-row__text" }, [
          el("span", { className: "goi3-prop-row__title" }, opt.title),
          el("span", { className: "goi3-prop-row__desc" }, opt.subtitle),
        ]),
        badgeEl,
      ]
    );

    return { opt, btnEl, badgeEl, badgeTextEl };
  });

  for (const ref of rowRefs) {
    listNode.appendChild(ref.btnEl);
  }

  function syncOptionSelection() {
    for (const { opt, btnEl, badgeEl, badgeTextEl } of rowRefs) {
      const isSelected = opt.id === selectedProp;
      btnEl.setAttribute("aria-checked", isSelected ? "true" : "false");
      btnEl.setAttribute(
        "class",
        isSelected ? "goi3-prop-row goi3-prop-row--selected" : "goi3-prop-row"
      );
      if (isSelected) {
        const badgeLabel =
          savedLastProp && opt.id === savedLastProp
            ? spec.lastSelectedBadge
            : spec.activeSelectedBadge;
        badgeTextEl.textContent = badgeLabel;
        badgeEl.removeAttribute("hidden");
      } else {
        badgeTextEl.textContent = "";
        badgeEl.setAttribute("hidden", "");
      }
    }
  }

  syncOptionSelection();

  const backLabel = params.backLabel || spec.backLabel;
  const level = Number(params.cap || params.level || 1);
  const parent = level === 3 ? "a1-3-cap-3" : level === 2 ? "a1-3-cap-2"
    : params.skill ? "a1-2-the-ky-nang" : "a1-module";
  const navRow = el("div", { className: "goi3-nav-row" }, [
    createBackNavButton({
      label: backLabel,
      onClick: () => back(parent, { module: variantKey, variant: params.variant, skill: params.skill }),
    }),
  ]);

  const infoCard = spec.card
    ? el(
        "section",
        {
          className: "clinical-panel goi3-card",
          "aria-labelledby": "b1-wound-card-heading",
        },
        [
          el(
            "h2",
            { className: "clinical-panel__heading", id: "b1-wound-card-heading" },
            spec.card.title
          ),
          el("p", { className: "goi3-card__body" }, spec.card.body),
        ]
      )
    : null;

  const safetyNote = spec.note
    ? el("p", { className: "goi3-note" }, spec.note)
    : null;

  const nextBtn = createButton({
    label: spec.ctaLabel,
    kind: "primary",
    size: "lg",
    onClick: async () => {
      if (store && typeof store.updateProfile === "function") {
        await store.updateProfile({
          lastProp: { [variantKey]: selectedProp },
        });
      }
      // Cầm máu không dùng camera, máy nằm ngửa trên bàn (plan mục 8): bỏ B2, B3, B4, sang thẳng B5.
      await go(
        variantKey === "cam-mau" ? "b5-muc-tieu" : "b2-dat-may",
        pickSessionFlowParams(params, {
          module: variantKey,
          prop: selectedProp,
        })
      );
    },
  });

  return el(
    "section",
    {
      className: "app-frame goi3-portrait",
      dataset: { screen: "b1-dao-cu", state: variantKey },
      "aria-labelledby": "b1-heading",
    },
    [
      el("main", { className: "goi3-body" }, [
        navRow,
        el("h1", { className: "goi3-title", id: "b1-heading" }, spec.title),
        listNode,
        infoCard,
        safetyNote,
        el("div", { className: "goi3-actions" }, [nextBtn]),
      ]),
    ]
  );
}

export default {
  id: "b1-dao-cu",
  orientation: "portrait",
  render,
};
