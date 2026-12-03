/**
 * Màn A1.3 Cấp 3 — Tình huống (Figma: 76:451 · dọc 390×844).
 *
 * Hành vi:
 * - Chọn tình huống cụ thể (Đuối nước / Người lớn / Trẻ em) hoặc "Ngẫu nhiên".
 * - Hiển thị điểm cao nhất đã đạt và ngưỡng đạt (>= 80 điểm, không có lỗi nguy hiểm).
 * - Bấm "Bắt đầu tình huống" -> gọi b1-dao-cu kèm đầy đủ { module, cap: 3, variant, skill: null }.
 */

import { el, tnum } from "../../components/dom.js";
import { createButton } from "../../components/button.js";
import { createIcon } from "../../components/icons.js";
import { A1_MODULE_CONTENT, A1_3_CAP3_CONTENT } from "../../fixtures/goi2.js";
import {
  normalizeModuleId,
  normalizeVariantId,
  resolveGoi2StateSnapshot,
  evaluateVariantProgress,
  startPracticeFromGoi2,
} from "./progress-logic.js";
import { createBackNavButton } from "./shared.js";

const RANDOM_CPR_VARIANTS = ["duoi-nuoc", "nguoi-lon", "tre-em"];

function resolveBestScoreForOption(source, moduleId, optionId) {
  if (moduleId === "cam-mau") {
    return evaluateVariantProgress(source, "cam-mau", "mac-dinh").bestScore;
  }
  if (optionId === "ngau-nhien") {
    return RANDOM_CPR_VARIANTS.reduce((best, vKey) => {
      const s = evaluateVariantProgress(source, "cpr", vKey).bestScore;
      if (typeof s !== "number") {
        return best;
      }
      return best === null ? s : Math.max(best, s);
    }, null);
  }
  return evaluateVariantProgress(source, "cpr", optionId).bestScore;
}

export function render(ctx = {}) {
  const { params = {}, store, go } = ctx;
  const moduleId = normalizeModuleId(params.module || "cpr");
  const modSpec = A1_MODULE_CONTENT[moduleId];

  const { snapshot, fromFixture } = resolveGoi2StateSnapshot(
    "a1-3-cap-3",
    params,
    store
  );
  const source = fromFixture ? snapshot : store || snapshot;

  const options =
    moduleId === "cam-mau"
      ? A1_3_CAP3_CONTENT.camMauOptions
      : A1_3_CAP3_CONTENT.cprOptions;
  const validIds = new Set(options.map((o) => o.id));

  const fallbackVariant = normalizeVariantId(
    moduleId,
    params.variant ||
      (fromFixture
        ? snapshot.progress?.[moduleId]?.activeVariant
        : store?.getProgress?.(moduleId)?.activeVariant) ||
      modSpec.defaultVariant
  );

  let selectedOptionId =
    params.scenario && validIds.has(params.scenario)
      ? params.scenario
      : validIds.has(fallbackVariant)
        ? fallbackVariant
        : options[0].id;

  const navRow = el("div", { className: "goi2-nav-row" }, [
    createBackNavButton({
      label: modSpec.shortTitle,
      onClick: () => {
        if (typeof go === "function") {
          const backVar =
            selectedOptionId === "ngau-nhien" ? fallbackVariant : selectedOptionId;
          go("a1-module", {
            module: moduleId,
            variant: normalizeVariantId(moduleId, backVar),
          }, { back: true });
        }
      },
    }),
  ]);

  const listNode = el("div", {
    className: "goi2-scenario-list",
    role: "radiogroup",
    "aria-label": A1_3_CAP3_CONTENT.title,
  });

  const scoreNoteEl = el("p", { className: "goi2-note" });

  const rowRefs = options.map((opt, idx) => {
    const badgeEl = el("span", { className: "goi2-scenario-row__badge" }, [
      createIcon("dot", { size: 10 }),
      el("span", {}, A1_3_CAP3_CONTENT.selectedBadge),
    ]);

    const btnEl = el(
      "button",
      {
        type: "button",
        role: "radio",
        "aria-checked": "false",
        className: "goi2-scenario-row",
        dataset: { scenarioId: opt.id },
        onClick: () => {
          selectedOptionId = opt.id;
          syncSelection();
        },
        onKeydown: (ev) => {
          if (ev.key === "ArrowDown" || ev.key === "ArrowRight") {
            ev.preventDefault();
            const nextIdx = (idx + 1) % options.length;
            selectedOptionId = options[nextIdx].id;
            syncSelection();
            rowRefs[nextIdx].btnEl.focus?.();
          } else if (ev.key === "ArrowUp" || ev.key === "ArrowLeft") {
            ev.preventDefault();
            const prevIdx = (idx - 1 + options.length) % options.length;
            selectedOptionId = options[prevIdx].id;
            syncSelection();
            rowRefs[prevIdx].btnEl.focus?.();
          }
        },
      },
      [
        el("span", { className: "goi2-scenario-row__text" }, [
          el("span", { className: "goi2-scenario-row__title" }, opt.title),
          el("span", { className: "goi2-scenario-row__sub" }, opt.subtitle),
        ]),
        badgeEl,
      ]
    );

    listNode.appendChild(btnEl);
    return { opt, btnEl, badgeEl };
  });

  function syncSelection() {
    for (const { opt, btnEl, badgeEl } of rowRefs) {
      const isSelected = opt.id === selectedOptionId;
      btnEl.setAttribute("aria-checked", isSelected ? "true" : "false");
      btnEl.setAttribute(
        "class",
        isSelected
          ? "goi2-scenario-row goi2-scenario-row--selected"
          : "goi2-scenario-row"
      );
      if (isSelected) {
        badgeEl.removeAttribute("hidden");
      } else {
        badgeEl.setAttribute("hidden", "");
      }
    }

    const bestScore = resolveBestScoreForOption(
      source,
      moduleId,
      selectedOptionId
    );

    if (typeof bestScore === "number") {
      scoreNoteEl.replaceChildren(
        "Điểm cao nhất: ",
        tnum(`${bestScore}/100`),
        `. ${A1_3_CAP3_CONTENT.passRuleSuffix}`
      );
    } else {
      scoreNoteEl.replaceChildren(
        `${A1_3_CAP3_CONTENT.noScorePrefix} ${A1_3_CAP3_CONTENT.passRuleSuffix}`
      );
    }
  }

  syncSelection();

  const startBtn = createButton({
    label: A1_3_CAP3_CONTENT.ctaLabel,
    kind: "primary",
    size: "lg",
    onClick: async () => {
      let chosenVariant = selectedOptionId;
      if (moduleId === "cpr" && selectedOptionId === "ngau-nhien") {
        const eligible = RANDOM_CPR_VARIANTS.filter(
          (variant) => evaluateVariantProgress(store, "cpr", variant).levels[3].unlocked
        );
        if (eligible.length === 0) {
          return;
        }
        const customRng = store?.getRuntime?.("randomScenarioPicker", null);
        const pick = typeof customRng === "function"
          ? customRng([...eligible])
          : eligible[Math.floor(Math.random() * eligible.length)];
        chosenVariant = eligible.includes(pick) ? pick : eligible[0];
      }

      await startPracticeFromGoi2(ctx, {
        module: moduleId,
        cap: 3,
        variant: chosenVariant,
        skill: params.skillId || params.skill,
        scenario: chosenVariant,
      });
    },
  });

  return el(
    "section",
    {
      className: "app-frame goi2-portrait",
      dataset: {
        screen: "a1-3-cap-3",
        state: params.state || "mac-dinh",
        module: moduleId,
      },
      "aria-labelledby": "a1-3-cap3-heading",
    },
    [
      el("main", { className: "goi2-body", id: "main-content" }, [
        navRow,
        el("header", { className: "goi2-header" }, [
          el(
            "h1",
            { className: "goi2-title", id: "a1-3-cap3-heading" },
            A1_3_CAP3_CONTENT.title
          ),
          el("p", { className: "goi2-lead" }, A1_3_CAP3_CONTENT.lead),
        ]),
        listNode,
        scoreNoteEl,
        el("div", { className: "goi2-actions" }, [startBtn]),
      ]),
    ]
  );
}

export const a13Cap3Screen = {
  id: "a1-3-cap-3",
  orientation: "portrait",
  render,
};

export default a13Cap3Screen;
