/**
 * Màn B2 — Đặt máy + thử loa
 * Figma: 79:50 (CPR) · 79:67 (Cầm máu) · 79:83 (loa đang tắt) · 79:98 (pin yếu) · dọc 390×844.
 */

import { el } from "../../components/dom.js";
import { createButton } from "../../components/button.js";
import { createIllustration } from "../../components/illustration.js";
import { createPictogram } from "../../components/pictogram.js";
import { createStatusChip } from "../../components/status-chip.js";
import { B2_DAT_MAY_FIXTURES } from "../../fixtures/goi3.js";
import {
  createBackNavButton,
  isStaticStatePreview,
  pickSessionFlowParams,
  playSpeakerTestBeep,
  readBatteryStatus,
} from "./shared.js";

const VALID_STATES = ["cpr", "cam-mau", "loa-dang-tat", "pin-yeu"];

export function render(ctx) {
  const { params = {}, store, go } = ctx;
  const isStatic = isStaticStatePreview(params, VALID_STATES);
  const moduleKey =
    params.module === "cam-mau" || params.state === "cam-mau" ? "cam-mau" : "cpr";

  let activeState = VALID_STATES.includes(params.state) ? params.state : moduleKey;
  let detectedBatteryPct = B2_DAT_MAY_FIXTURES["pin-yeu"].batteryPct;
  let batteryChecked = false;

  const settings = store?.getSettings?.() || {
    voiceVolume: 80,
    dominantHand: "right",
  };
  const dominantHand = isStatic ? "right" : settings.dominantHand || "right";

  const frame = el("section", {
    className: "app-frame goi3-portrait",
    dataset: { screen: "b2-dat-may", state: activeState },
    "aria-labelledby": "b2-heading",
  });

  function proceedNext() {
    return go(
      "b3-xoay-ngang",
      pickSessionFlowParams(params, {
        module: moduleKey,
      })
    );
  }

  async function checkBatteryThenProceed() {
    if (!batteryChecked) {
      batteryChecked = true;
      if (params.fakeLowBattery) {
        detectedBatteryPct = Math.max(1, Math.min(29, Number(params.fakeLowBattery) || 24));
        activeState = "pin-yeu";
        renderBody();
        return;
      }
      const bat = await readBatteryStatus();
      if (bat.supported && !bat.charging && bat.pct !== null && bat.pct < 30) {
        detectedBatteryPct = bat.pct;
        activeState = "pin-yeu";
        renderBody();
        return;
      }
    }
    await proceedNext();
  }

  async function handleSpeakerTest() {
    const currentSettings = store?.getSettings?.() || settings;
    const res = await playSpeakerTestBeep({ volumePct: currentSettings.voiceVolume });
    if (params.fakeMuted === "1" || res.mutedBySetting) {
      activeState = "loa-dang-tat";
      renderBody();
      return;
    }
    await checkBatteryThenProceed();
  }

  function renderBody() {
    frame.setAttribute("data-state", activeState);
    const spec = B2_DAT_MAY_FIXTURES[activeState] || B2_DAT_MAY_FIXTURES.cpr;

    const navRow = el("div", { className: "goi3-nav-row" }, [
      createBackNavButton({
        label: spec.backLabel,
        onClick: () =>
          go(
            "b1-dao-cu",
            pickSessionFlowParams(params, {
              module: moduleKey,
            })
          ),
      }),
    ]);

    const heading = el("h1", { className: "goi3-title", id: "b2-heading" }, spec.title);

    if (spec.mode === "muted") {
      const card = el("section", { className: "clinical-panel goi3-card" }, [
        createStatusChip({ status: spec.chipStatus, label: spec.chipLabel }),
        el("p", { className: "goi3-card__body" }, spec.body),
      ]);

      const retryBtn = createButton({
        label: spec.primaryLabel,
        kind: "primary",
        size: "lg",
        onClick: async () => {
          await playSpeakerTestBeep({ volumePct: 85 });
        },
      });

      const confirmHeardBtn = createButton({
        label: spec.secondaryLabel,
        kind: spec.secondaryKind,
        size: "lg",
        onClick: () => checkBatteryThenProceed(),
      });

      frame.replaceChildren(
        el("main", { className: "goi3-body" }, [
          navRow,
          heading,
          card,
          el("div", { className: "goi3-actions" }, [retryBtn, confirmHeardBtn]),
        ])
      );
      return;
    }

    if (spec.mode === "battery") {
      const chipText = `${spec.chipPrefix} ${detectedBatteryPct}%`;
      const card = el("section", { className: "clinical-panel goi3-card" }, [
        createStatusChip({ status: spec.chipStatus, label: chipText }),
        el("p", { className: "goi3-card__body" }, spec.body),
      ]);

      const pluggedBtn = createButton({
        label: spec.primaryLabel,
        kind: "primary",
        size: "lg",
        onClick: () => proceedNext(),
      });

      const continueAnywayBtn = createButton({
        label: spec.secondaryLabel,
        kind: spec.secondaryKind,
        size: "lg",
        onClick: () => proceedNext(),
      });

      frame.replaceChildren(
        el("main", { className: "goi3-body" }, [
          navRow,
          heading,
          card,
          el("div", { className: "goi3-actions" }, [pluggedBtn, continueAnywayBtn]),
        ])
      );
      return;
    }

    // Chế độ hướng dẫn đặt máy (CPR 79:50 hoặc Cầm máu 79:67)
    const isLeftHand = spec.module === "cpr" && dominantHand === "left";
    const captionText =
      isLeftHand && spec.figureCaptionLeft ? spec.figureCaptionLeft : spec.figureCaption;

    let graphicNode;
    if (spec.illustrationType) {
      graphicNode = createIllustration({
        type: spec.illustrationType,
        label: "",
      });
      if (isLeftHand) {
        graphicNode.classList.add("goi3-figure-box__mirror");
      }
    } else {
      graphicNode = el("div", { className: "goi3-figure-box__picto-stage", "aria-hidden": "true" }, [
        createPictogram({ kind: spec.pictogramKind || "đặt máy", size: "lg" }),
      ]);
    }

    const figureBox = el("div", { className: "goi3-figure-box" }, [
      graphicNode,
      el("p", { className: "goi3-figure-box__caption" }, captionText),
    ]);

    const bulletList = el(
      "ul",
      { className: "goi3-bullet-list" },
      spec.bullets.map((line) => el("li", { className: "goi3-bullet-list__item" }, line))
    );

    const handNoteText = isLeftHand ? spec.noteLeft : spec.noteRight;
    const handNote = handNoteText
      ? el("p", { className: "goi3-note" }, handNoteText)
      : null;

    const ctaBtn = createButton({
      label: spec.ctaLabel,
      kind: "primary",
      size: "lg",
      onClick: () => handleSpeakerTest(),
    });

    frame.replaceChildren(
      el("main", { className: "goi3-body" }, [
        navRow,
        heading,
        figureBox,
        bulletList,
        handNote,
        el("div", { className: "goi3-actions" }, [ctaBtn]),
      ])
    );
  }

  renderBody();
  return frame;
}

export default {
  id: "b2-dat-may",
  orientation: "portrait",
  render,
};
