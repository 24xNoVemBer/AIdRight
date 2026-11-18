// A3.1 Cài đặt phiên tập (390 × 844 · Figma 77:335)
// Chỉ làm 5 mục Đợt 1; bỏ mục "Nhắc ôn" (thuộc Đ2 theo ghi chú Figma 77:376 & Spec mục A3.1).

import { el, tnum, uid, createIcon } from "../../components/index.js";
import { SAMPLE_SETTINGS_FIGMA } from "../../fixtures/goi5.js";
import { createBackNav } from "./helpers.js";

function isDefaultUntouchedSettings(settings, store) {
  if (!settings) {
    return true;
  }
  if (store && typeof store.getRuntime === "function" && store.getRuntime("goi5SettingsModified")) {
    return false;
  }
  return (
    settings.voiceVolume === 80 &&
    settings.metronomeEnabled === true &&
    settings.skeletonEnabled === false &&
    settings.dominantHand === "right" &&
    settings.modelCached === false
  );
}

function resolveInitialSettings(ctx) {
  const storeSettings =
    ctx?.store && typeof ctx.store.getSettings === "function"
      ? ctx.store.getSettings()
      : { ...SAMPLE_SETTINGS_FIGMA };

  if (ctx?.params?.state === "mac-dinh" && isDefaultUntouchedSettings(storeSettings, ctx.store)) {
    return { ...SAMPLE_SETTINGS_FIGMA };
  }
  return storeSettings;
}

export function render(ctx) {
  let current = resolveInitialSettings(ctx);

  async function savePatch(patch) {
    current = { ...current, ...patch };
    if (ctx?.store && typeof ctx.store.setRuntime === "function") {
      ctx.store.setRuntime("goi5SettingsModified", true);
    }
    if (ctx?.store && typeof ctx.store.updateSettings === "function") {
      current = await ctx.store.updateSettings(patch);
    }
  }

  // 1. Âm lượng lời nhắc (77:339)
  const volumeId = uid("voice-volume");
  const volumeValueNode = tnum(`${current.voiceVolume}%`, "goi5-slider-card__value");

  const handleVolumeEvent = (ev) => {
    const rawVal =
      ev?.target?.value !== undefined
        ? ev.target.value
        : ev?.target?.getAttribute?.("value");
    const nextVol = Math.max(0, Math.min(100, Math.round(Number(rawVal || 0))));
    volumeValueNode.textContent = `${nextVol}%`;
    rangeInput.setAttribute("aria-valuetext", `${nextVol}%`);
    savePatch({ voiceVolume: nextVol });
  };

  const rangeInput = el("input", {
    id: volumeId,
    name: "voiceVolume",
    type: "range",
    min: "0",
    max: "100",
    step: "5",
    value: String(current.voiceVolume),
    className: "goi5-range-input",
    "aria-valuetext": `${current.voiceVolume}%`,
    onInput: handleVolumeEvent,
    onChange: handleVolumeEvent,
  });

  const volumeCard = el("div", { className: "goi5-slider-card" }, [
    el("div", { className: "goi5-slider-card__header" }, [
      el("label", { className: "goi5-slider-card__label", for: volumeId }, "Âm lượng lời nhắc"),
      volumeValueNode,
    ]),
    rangeInput,
  ]);

  // 2. Tiếng bíp giữ nhịp (77:343)
  const metronomeSub = el(
    "span",
    { className: "goi5-row-btn__subtitle" },
    current.metronomeEnabled ? "Đang bật" : "Đang tắt"
  );
  const metronomeBtn = el(
    "button",
    {
      type: "button",
      role: "switch",
      className: "goi5-row-btn goi5-row-btn--tall",
      "aria-checked": current.metronomeEnabled ? "true" : "false",
      dataset: { setting: "metronomeEnabled" },
      onClick: () => {
        const next = !current.metronomeEnabled;
        metronomeBtn.setAttribute("aria-checked", next ? "true" : "false");
        metronomeSub.textContent = next ? "Đang bật" : "Đang tắt";
        savePatch({ metronomeEnabled: next });
      },
    },
    [
      el("span", { className: "goi5-row-btn__body" }, [
        el("span", { className: "goi5-row-btn__title" }, "Tiếng bíp giữ nhịp"),
        metronomeSub,
      ]),
      el("span", { className: "goi5-switch-pill", "aria-hidden": "true" }, [
        el("span", { className: "goi5-switch-pill__thumb" }),
      ]),
    ]
  );

  // 3. Hiện khung xương trên camera (77:349)
  const skeletonSub = el(
    "span",
    { className: "goi5-row-btn__subtitle" },
    current.skeletonEnabled ? "Đang bật" : "Đang tắt"
  );
  const skeletonBtn = el(
    "button",
    {
      type: "button",
      role: "switch",
      className: "goi5-row-btn goi5-row-btn--tall",
      "aria-checked": current.skeletonEnabled ? "true" : "false",
      dataset: { setting: "skeletonEnabled" },
      onClick: () => {
        const next = !current.skeletonEnabled;
        skeletonBtn.setAttribute("aria-checked", next ? "true" : "false");
        skeletonSub.textContent = next ? "Đang bật" : "Đang tắt";
        savePatch({ skeletonEnabled: next });
      },
    },
    [
      el("span", { className: "goi5-row-btn__body" }, [
        el("span", { className: "goi5-row-btn__title" }, "Hiện khung xương trên camera"),
        skeletonSub,
      ]),
      el("span", { className: "goi5-switch-pill", "aria-hidden": "true" }, [
        el("span", { className: "goi5-switch-pill__thumb" }),
      ]),
    ]
  );

  // 4. Tay thuận (77:355)
  const handValueLabel = el(
    "span",
    {},
    current.dominantHand === "left" ? "Trái" : "Phải"
  );
  const handBtn = el(
    "button",
    {
      type: "button",
      className: "goi5-row-btn goi5-row-btn--tall",
      dataset: { setting: "dominantHand" },
      onClick: () => {
        const next = current.dominantHand === "right" ? "left" : "right";
        handValueLabel.textContent = next === "left" ? "Trái" : "Phải";
        savePatch({ dominantHand: next });
      },
    },
    [
      el("span", { className: "goi5-row-btn__body" }, [
        el("span", { className: "goi5-row-btn__title" }, "Tay thuận"),
        el(
          "span",
          { className: "goi5-row-btn__subtitle" },
          "Để hướng dẫn đặt máy bên trái hay phải"
        ),
      ]),
      el("span", { className: "goi5-row-btn__end" }, [
        handValueLabel,
        createIcon("chevron-right", { size: 18, className: "goi5-row-btn__chevron" }),
      ]),
    ]
  );

  // 5. Tải sẵn để tập không cần mạng (77:360)
  const modelStatusLabel = el(
    "span",
    { className: "goi5-row-btn__end" },
    current.modelCached ? "Đã tải · 9 MB" : "Chưa tải · 9 MB"
  );
  const modelBtn = el(
    "button",
    {
      type: "button",
      className: "goi5-row-btn goi5-row-btn--tall",
      dataset: { setting: "modelCached" },
      onClick: () => {
        if (!current.modelCached) {
          modelStatusLabel.textContent = "Đã tải · 9 MB";
          savePatch({ modelCached: true });
        }
      },
    },
    [
      el("span", { className: "goi5-row-btn__body" }, [
        el("span", { className: "goi5-row-btn__title" }, "Tải sẵn để tập không cần mạng"),
        el("span", { className: "goi5-row-btn__subtitle" }, "Phần nhận diện tư thế"),
      ]),
      modelStatusLabel,
    ]
  );

  const mainEl = el("main", { className: "goi5-subscreen", id: "main-content" }, [
    createBackNav("Cá nhân", () => ctx.go("a3-ca-nhan")),
    el("h1", { className: "goi5-page-title" }, "Cài đặt phiên tập"),
    volumeCard,
    metronomeBtn,
    skeletonBtn,
    handBtn,
    modelBtn,
  ]);

  return el("div", { className: "app-frame--scroll", dataset: { state: "mac-dinh" } }, [
    mainEl,
  ]);
}

export default {
  id: "a3-1-cai-dat",
  orientation: "portrait",
  render,
};
