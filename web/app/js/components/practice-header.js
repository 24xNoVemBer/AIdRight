import { el as createEl, svgEl, tnum } from "./dom.js";

const CHIP_KIND_MAP = Object.freeze({
  cal: "cal",
  calibrating: "cal",
  track: "track",
  measuring: "track",
  correct: "track",
  hold: "track",
  warn: "warn",
  warning: "warn",
  thermal: "warn",
  lost: "lost",
  stopped: "lost",
  unscored: "unscored",
  paused: "paused",
  l3: "l3",
  neutral: "l3",
  fatal: "fatal",
});

function normalizeChipKind(kind, state) {
  const raw = String(kind || state || "track").toLowerCase();
  return CHIP_KIND_MAP[raw] || "track";
}

function createChipIcon(kind) {
  const attrs = {
    className: "schip__icon",
    viewBox: "0 0 24 24",
    width: 16,
    height: 16,
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true",
    focusable: "false",
  };

  switch (kind) {
    case "cal":
      return svgEl("svg", attrs, [
        svgEl("circle", {
          cx: "12",
          cy: "12",
          r: "8",
          "stroke-dasharray": "3.2 3",
        }),
      ]);
    case "warn":
      return svgEl("svg", attrs, [
        svgEl("path", { d: "M12 4L21 19H3z" }),
        svgEl("path", { d: "M12 10v4" }),
        svgEl("path", { d: "M12 16.6v.2" }),
      ]);
    case "lost":
      return svgEl("svg", attrs, [
        svgEl("path", { d: "M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z" }),
        svgEl("circle", { cx: "12", cy: "12", r: "2.6" }),
        svgEl("path", { d: "M4 4l16 16" }),
      ]);
    case "paused":
      return svgEl("svg", attrs, [
        svgEl("path", { d: "M9 5v14M15 5v14" }),
      ]);
    case "unscored":
      return svgEl("svg", attrs, [
        svgEl("circle", { cx: "12", cy: "12", r: "8" }),
        svgEl("path", { d: "M8.5 12h7" }),
      ]);
    case "fatal":
      return svgEl("svg", attrs, [
        svgEl("path", { d: "M8.5 3h7L21 8.5v7L15.5 21h-7L3 15.5v-7z" }),
        svgEl("path", { d: "M12 7.5v6" }),
        svgEl("path", { d: "M12 16.6v.2" }),
      ]);
    case "track":
    case "l3":
    default:
      return svgEl("svg", attrs, [
        svgEl("path", {
          d: "M3.5 8h3.2L8.3 5.5h7.4L17.3 8h3.2v11h-17z",
        }),
        svgEl("circle", { cx: "12", cy: "13.2", r: "3.2" }),
      ]);
  }
}

function createPauseButtonIcon(isPaused) {
  const attrs = {
    className: "practice__pause-icon",
    viewBox: "0 0 24 24",
    width: 18,
    height: 18,
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "2.2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true",
    focusable: "false",
  };
  if (isPaused) {
    return svgEl("svg", attrs, [svgEl("path", { d: "M8 5l11 7-11 7z" })]);
  }
  return svgEl("svg", attrs, [svgEl("path", { d: "M9 5v14M15 5v14" })]);
}

/**
 * Render thanh đầu màn phiên tập (practice__top) theo SPEC_DELTA §2 & §4.
 * Bao gồm: tiêu đề, chip trạng thái, bộ đếm n/3 (Cấp 1), thông báo (C10), đồng hồ (.tnum), nút Tạm dừng (>= 44px).
 * @param {HTMLElement} targetEl
 * @param {object} vm
 * @param {object} handlers
 * @returns {HTMLElement}
 */
export function renderPracticeHeader(targetEl, vm = {}, handlers = {}) {
  const host =
    targetEl || createEl("header", { className: "practice__top" });

  const state = vm?.state || "measuring";
  const level = Number(vm?.level) || null;
  const isL3 = level === 3 || state === "l3";
  const isPaused = state === "paused";
  const isFatal = state === "fatal";
  const isStopped = state === "stopped";

  const children = [];

  if (vm?.title) {
    children.push(
      createEl(
        vm.headingTag || "h1",
        { className: "practice__title", title: vm.title },
        vm.title
      )
    );
  }

  if (vm?.chip && vm.chip.label) {
    const chipKind = normalizeChipKind(vm.chip.kind, state);
    children.push(
      createEl(
        "span",
        {
          className: `schip schip--${chipKind}`,
          dataset: { chip: chipKind },
        },
        [
          createChipIcon(chipKind),
          createEl("span", { className: "schip__label" }, vm.chip.label),
        ]
      )
    );
  }

  if (!isL3 && vm?.streak && typeof vm.streak.n === "number") {
    const total = Number(vm.streak.of) > 0 ? Number(vm.streak.of) : 3;
    const n = Math.max(0, Math.min(total, vm.streak.n));
    children.push(
      createEl(
        "span",
        {
          className: "practice__streak",
          "aria-label": `Đạt liên tiếp ${n} trên ${total}`,
        },
        [
          createEl("span", { className: "practice__streak-prefix" }, "Đạt liên tiếp "),
          tnum(`${n}/${total}`, "practice__streak-ratio"),
        ]
      )
    );
  }

  const endChildren = [];

  if (vm?.notice && !isFatal) {
    endChildren.push(
      createEl(
        "span",
        {
          className: "practice__notice",
          role: "status",
          title: vm.notice,
        },
        vm.notice
      )
    );
  }

  if (vm?.timerText && !isFatal) {
    endChildren.push(
      createEl(
        "span",
        {
          className: "practice__timer tnum",
          "aria-label": vm.timerAriaLabel || null,
        },
        vm.timerText
      )
    );
  }

  const showPause = !isFatal && !isStopped && vm?.hidePause !== true;
  if (showPause) {
    const pauseLabel = isPaused ? "Tiếp tục" : "Tạm dừng";
    const onButtonClick = isPaused
      ? handlers?.onResume || handlers?.onPause || null
      : handlers?.onPause || null;

    endChildren.push(
      createEl(
        "button",
        {
          type: "button",
          className: "practice__pause-btn",
          "aria-label": pauseLabel,
          "aria-pressed": isPaused ? "true" : "false",
          onClick: onButtonClick,
        },
        [
          createPauseButtonIcon(isPaused),
          createEl("span", { className: "practice__pause-label" }, pauseLabel),
        ]
      )
    );
  }

  if (endChildren.length > 0) {
    children.push(
      createEl("div", { className: "practice__top-end" }, endChildren)
    );
  }

  host.classList.add("practice__top");
  host.replaceChildren(...children);
  return host;
}
