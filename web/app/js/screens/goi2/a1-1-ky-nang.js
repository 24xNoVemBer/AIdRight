/**
 * Màn A1.1 — Danh sách kỹ năng cấp 1 (Figma: 76:314 CPR – đuối nước · 76:357 Cầm máu · dọc 390×844).
 */

import { el, tnum } from "../../components/dom.js";
import { createIcon } from "../../components/icons.js";
import { VARIANT_LABELS } from "../../session/steps.js";
import { A1_MODULE_CONTENT, A1_1_COPY } from "../../fixtures/goi2.js";
import {
  normalizeModuleId,
  normalizeVariantId,
  resolveGoi2StateSnapshot,
  evaluateVariantProgress,
} from "./progress-logic.js";
import { createBackNavButton, createStreakDots } from "./shared.js";

function renderSkillRightStatus(row) {
  if (row.statusKind === "confirmed") {
    return el(
      "span",
      { className: "goi2-skill-row__status goi2-skill-row__status--done" },
      [
        createIcon("check", { size: 14 }),
        el("span", {}, row.statusText),
      ]
    );
  }

  if (row.statusKind === "camera-done") {
    return el(
      "span",
      { className: "goi2-skill-row__status goi2-skill-row__status--done" },
      [
        createStreakDots(3, 3, "done"),
        el("span", {}, row.statusText),
      ]
    );
  }

  if (row.statusKind === "camera-streak") {
    return el(
      "span",
      { className: "goi2-skill-row__status goi2-skill-row__status--active" },
      [
        createStreakDots(row.streak, 3, "active"),
        tnum(row.statusText),
      ]
    );
  }

  return el(
    "span",
    { className: "goi2-skill-row__status goi2-skill-row__status--muted" },
    row.statusText
  );
}

export function render(ctx = {}) {
  const { params = {}, store, go } = ctx;
  const moduleId = normalizeModuleId(
    params.module || (params.state === "cam-mau" ? "cam-mau" : "cpr")
  );
  const modSpec = A1_MODULE_CONTENT[moduleId];

  const { snapshot, fromFixture } = resolveGoi2StateSnapshot(
    "a1-1-ky-nang",
    params,
    store
  );

  const variantId =
    moduleId === "cam-mau"
      ? "mac-dinh"
      : params.state === "cpr-duoi-nuoc" && !params.variant
        ? "duoi-nuoc"
        : normalizeVariantId(
            "cpr",
            params.variant ||
              (fromFixture
                ? snapshot.progress?.cpr?.activeVariant
                : store?.getProgress?.("cpr")?.activeVariant) ||
              "duoi-nuoc"
          );

  const source = fromFixture ? snapshot : store || snapshot;
  const vm = evaluateVariantProgress(source, moduleId, variantId);

  const subtitleText =
    moduleId === "cam-mau"
      ? modSpec.title
      : `CPR · ${VARIANT_LABELS[variantId] || "Đuối nước"}`;

  const navRow = el("div", { className: "goi2-nav-row" }, [
    createBackNavButton({
      label: modSpec.shortTitle,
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

  const rowItems = vm.skills.rows.map((row) => {
    const isLocked = !row.unlocked;
    const rowClasses = ["goi2-skill-row"];
    if (row.statusKind === "camera-streak") {
      rowClasses.push("goi2-skill-row--current");
    }
    if (isLocked) {
      rowClasses.push("goi2-skill-row--locked");
    }

    const buttonNode = el(
      "button",
      {
        type: "button",
        className: rowClasses.join(" "),
        disabled: isLocked,
        dataset: {
          skillId: row.id,
          skillKind: row.kind,
          statusKind: row.statusKind,
        },
        onClick: () => {
          if (isLocked || typeof go !== "function") {
            return;
          }
          go("a1-2-the-ky-nang", {
            module: moduleId,
            variant: variantId,
            skill: row.id,
          });
        },
      },
      [
        el("span", { className: "goi2-skill-row__text" }, [
          el("span", { className: "goi2-skill-row__title" }, row.title),
          el("span", { className: "goi2-skill-row__sub" }, row.subtitle),
        ]),
        renderSkillRightStatus(row),
      ]
    );

    return el("li", { className: "goi2-skill-list__item" }, [buttonNode]);
  });

  const stateAttr =
    params.state || (moduleId === "cam-mau" ? "cam-mau" : "cpr-duoi-nuoc");

  return el(
    "section",
    {
      className: "app-frame goi2-portrait",
      dataset: {
        screen: "a1-1-ky-nang",
        state: stateAttr,
        module: moduleId,
        variant: variantId,
      },
      "aria-labelledby": "a1-1-heading",
    },
    [
      el("main", { className: "goi2-body goi2-body--compact", id: "main-content" }, [
        navRow,
        el("header", { className: "goi2-header goi2-header--tight" }, [
          el("h1", { className: "goi2-title", id: "a1-1-heading" }, A1_1_COPY.title),
          el("p", { className: "goi2-meta" }, subtitleText),
        ]),
        el(
          "ul",
          {
            className: "goi2-skill-list",
            "aria-label": `${A1_1_COPY.title} ${subtitleText}`,
          },
          rowItems
        ),
        el("p", { className: "goi2-note" }, A1_1_COPY.unlockNote),
      ]),
    ]
  );
}

export const a11KyNangScreen = {
  id: "a1-1-ky-nang",
  orientation: "portrait",
  render,
};

export default a11KyNangScreen;
