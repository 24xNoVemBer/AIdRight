/**
 * Màn A1.2 — Thẻ kỹ năng (9 trạng thái Figma · dọc 390×844):
 * - Camera chấm: ep-dung-nhip (76:390), dat-tay (111:818), dat-khan (111:905)
 *   (+ ep-long-ban-tay, giu-ep-60-giay khi mở động từ A1.1 Cầm máu)
 * - Tự xác nhận: ngua-dau-nang-cam (76:413), kiem-tra-phan-ung (149:741), goi-115 (149:763),
 *   thoi-2-hoi (149:785), dat-them-khan (149:807), 5-hoi-thoi-dau (151:753)
 *
 * Hành vi bắt buộc:
 * - Kỹ năng camera chấm: nút "Tập kỹ năng này" gọi startPracticeFromGoi2 -> b1-dao-cu kèm { module, cap: 1, variant, skill }.
 * - Kỹ năng tự xác nhận: nút "Tôi đã làm được" lưu vào store qua setProgress, KHÔNG mở camera.
 */

import { el } from "../../components/dom.js";
import { createButton } from "../../components/button.js";
import { A1_2_SKILL_CARDS } from "../../fixtures/goi2.js";
import {
  normalizeModuleId,
  normalizeVariantId,
  confirmSelfSkillInStore,
  startPracticeFromGoi2,
} from "./progress-logic.js";
import {
  createBackNavButton,
  createSpeakerIcon,
  createBulletList,
  speakGuidanceText,
  stopGuidanceSpeech,
} from "./shared.js";
import { createSkillIllustrationStage } from "./skill-illustrations.js";

export function render(ctx = {}) {
  const { params = {}, store, go } = ctx;
  const requestedKey = params.skill || params.state || "ep-dung-nhip";
  const spec =
    A1_2_SKILL_CARDS[requestedKey] || A1_2_SKILL_CARDS["ep-dung-nhip"];

  const moduleId = normalizeModuleId(params.module || spec.defaultModule);
  const variantId = normalizeVariantId(
    moduleId,
    params.variant ||
      store?.getProgress?.(moduleId)?.activeVariant ||
      spec.defaultVariant
  );

  const settings = store?.getSettings?.() || { voiceVolume: 80 };
  let destroyed = false;
  let demoTimer = null;
  let currentPhase = "lên";

  const figureHost = el("div", { className: "goi2-figure-host" });

  function renderFigureStage() {
    const stageNode = createSkillIllustrationStage({
      illustrationKind: spec.illustrationKind,
      phase: currentPhase,
      captions: spec.captions,
    });
    figureHost.replaceChildren(stageNode);
  }

  function stopDemoAnimation() {
    if (demoTimer !== null) {
      clearInterval(demoTimer);
      demoTimer = null;
    }
  }

  function playSampleDemo() {
    const spokenLines = [
      spec.title,
      ...spec.keyPoints,
      spec.footerNote,
    ].join(". ");
    speakGuidanceText(spokenLines, { volumePct: settings.voiceVolume });

    // Nếu là thẻ Ép đúng nhịp (H1 có 2 pha lên/xuống nhịp 110 lần/phút ~ 275ms mỗi nửa chu kỳ)
    if (spec.illustrationKind === "ép tim") {
      stopDemoAnimation();
      let ticks = 0;
      demoTimer = setInterval(() => {
        if (destroyed) {
          stopDemoAnimation();
          return;
        }
        ticks += 1;
        currentPhase = currentPhase === "lên" ? "xuống" : "lên";
        renderFigureStage();
        if (ticks >= 8) {
          currentPhase = "lên";
          renderFigureStage();
          stopDemoAnimation();
        }
      }, 275);
    }
  }

  renderFigureStage();

  const backLabel = params.backLabel || spec.backLabel;
  const navRow = el("div", { className: "goi2-nav-row" }, [
    createBackNavButton({
      label: backLabel,
      onClick: () => {
        if (typeof go === "function") {
          go("a1-1-ky-nang", {
            module: moduleId,
            variant: variantId,
          });
        }
      },
    }),
  ]);

  const listenBtn = createButton({
    label: spec.listenLabel,
    kind: "secondary",
    size: "md",
    fullWidth: false,
    icon: createSpeakerIcon(18),
    iconPosition: "start",
    onClick: () => {
      playSampleDemo();
    },
  });

  const keyPointsCard = el(
    "section",
    {
      className: "clinical-panel goi2-card",
      "aria-labelledby": "a1-2-keypoints-heading",
    },
    [
      el(
        "h2",
        { className: "clinical-panel__heading", id: "a1-2-keypoints-heading" },
        spec.keyPointsHeading
      ),
      createBulletList(spec.keyPoints),
    ]
  );

  const mistakesCard =
    spec.mistakesHeading && spec.mistakes.length > 0
      ? el(
          "section",
          {
            className: "clinical-panel goi2-card",
            "aria-labelledby": "a1-2-mistakes-heading",
          },
          [
            el(
              "h2",
              {
                className: "clinical-panel__heading",
                id: "a1-2-mistakes-heading",
              },
              spec.mistakesHeading
            ),
            createBulletList(spec.mistakes),
          ]
        )
      : null;

  const actionNodes = [];

  if (spec.kind === "camera") {
    actionNodes.push(
      createButton({
        label: spec.ctaLabel,
        kind: "primary",
        size: "lg",
        onClick: async () => {
          await startPracticeFromGoi2(ctx, {
            module: moduleId,
            cap: 1,
            variant: variantId,
            skill: spec.skillId,
          });
        },
      })
    );
  } else {
    actionNodes.push(
      createButton({
        label: spec.ctaLabel,
        kind: "primary",
        size: "lg",
        onClick: async () => {
          await confirmSelfSkillInStore(store, {
            moduleId,
            variantId,
            skillId: spec.skillId,
          });
          if (typeof go === "function") {
            await go("a1-1-ky-nang", {
              module: moduleId,
              variant: variantId,
            });
          }
        },
      })
    );

    if (spec.replayLabel) {
      actionNodes.push(
        createButton({
          label: spec.replayLabel,
          kind: "text",
          size: "md",
          onClick: () => {
            figureHost.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
            playSampleDemo();
          },
        })
      );
    }
  }

  const frame = el(
    "section",
    {
      className: "app-frame goi2-portrait",
      dataset: {
        screen: "a1-2-the-ky-nang",
        state: spec.key,
        skillKind: spec.kind,
        module: moduleId,
        variant: variantId,
      },
      "aria-labelledby": "a1-2-heading",
    },
    [
      el("main", { className: "goi2-body goi2-body--compact", id: "main-content" }, [
        navRow,
        el("h1", { className: "goi2-title", id: "a1-2-heading" }, spec.title),
        figureHost,
        el("div", { className: "goi2-listen-row" }, [listenBtn]),
        keyPointsCard,
        mistakesCard,
        el("p", { className: "goi2-note" }, spec.footerNote),
        el("div", { className: "goi2-actions" }, actionNodes),
      ]),
    ]
  );

  frame.destroy = () => {
    destroyed = true;
    stopDemoAnimation();
    stopGuidanceSpeech();
  };

  return frame;
}

export const a12TheKyNangScreen = {
  id: "a1-2-the-ky-nang",
  orientation: "portrait",
  render,
};

export default a12TheKyNangScreen;
