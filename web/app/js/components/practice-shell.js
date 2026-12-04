import { createButton } from "./button.js";
import { el, svgEl } from "./dom.js";
import { renderPracticeBand } from "./practice-band.js";
import { renderPracticeChecklist } from "./practice-checklist.js";
import { renderPracticeHeader } from "./practice-header.js";
import { renderPracticeRing } from "./practice-ring.js";
import { createSessionDangerOverlay } from "./session-danger-overlay.js";
import { renderPracticeProgress } from "./session-progress.js";

export function createPracticeShell(root, handlers = {}) {
  const doc = root.ownerDocument;
  const node = (tag, className, children) => el(tag, { className }, children, doc);
  const header = node("header", "practice__top");
  const overlaySlot = el("div", { className: "practice__camera-overlay", "aria-hidden": "true" }, null, doc);
  const cameraSlot = node("section", "practice__camera", overlaySlot);
  cameraSlot.setAttribute("aria-hidden", "true");

  const step = node("h2", "practice__step");
  const ring = node("div", "practice__ring-slot");
  ring.hidden = true;
  const align = svgEl("svg", {
    className: "practice__align-icon", viewBox: "0 0 96 96", fill: "none",
    "stroke-width": 2.5, "stroke-linecap": "round", "stroke-linejoin": "round",
    "aria-hidden": "true",
  }, [
    svgEl("circle", { cx: 48, cy: 48, r: 44, fill: "var(--v2-bg-surface)", stroke: "var(--v2-border-default)" }, null, doc),
    svgEl("path", { d: "M26 38v-8a4 4 0 0 1 4-4h8M70 38v-8a4 4 0 0 0-4-4h-8M26 58v8a4 4 0 0 0 4 4h8M70 58v8a4 4 0 0 1-4 4h-8M14 42l5 6-5 6M82 42l-5 6 5 6", stroke: "currentColor" }, null, doc),
    svgEl("circle", { cx: 48, cy: 40, r: 6, fill: "var(--v2-border-default)", stroke: "currentColor" }, null, doc),
    svgEl("path", { d: "M37 62a11 11 0 0 1 22 0z", fill: "var(--v2-border-default)", stroke: "currentColor" }, null, doc),
  ], doc);
  const signalLost = el("div", {
    className: "practice__signal-lost", "aria-hidden": "true", hidden: true,
  }, svgEl("svg", {
    width: 44, height: 44, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
    "stroke-width": 1.8, "stroke-linecap": "round", "stroke-linejoin": "round",
  }, [
    svgEl("path", { d: "M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z M4 4l16 16" }, null, doc),
    svgEl("circle", { cx: 12, cy: 12, r: 2.6 }, null, doc),
  ], doc), doc);
  const prompt = el("p", { className: "practice__prompt", role: "status", "aria-atomic": "true" }, null, doc);
  const caption = node("p", "practice__caption");
  const center = node("div", "practice__center", [ring, signalLost, align, prompt, caption]);
  const checklist = node("ul", "practice__checklist");
  const actions = node("div", "practice__actions");
  const band = node("div", "practice-band");
  const bandSlot = node("div", "practice__band-slot", band);
  const coach = node("aside", "practice__coach", [step, center, checklist, actions, bandSlot]);
  const progress = node("div", "practice__progress");
  const fatal = node("div", "practice__fatal");
  fatal.hidden = true;

  const panes = [header, cameraSlot, coach, progress];
  root.classList.add("practice");
  root.setAttribute("data-v2-mode", "practice");
  root.replaceChildren(...panes, fatal);

  const signatures = new Map();
  function renderChanged(target, value, render) {
    const signature = JSON.stringify(value);
    if (signatures.get(target) !== signature) {
      render();
      signatures.set(target, signature);
    }
  }

  function update(vm) {
    root.setAttribute("data-state", vm.state);
    root.setAttribute("data-level", vm.level ?? "");
    root.setAttribute("data-module", vm.module ?? "");
    const { state, level, title, chip, streak, timerText, timerAriaLabel, notice, hidePause } = vm;
    signalLost.hidden = state !== "lost";
    const headerVM = { state, level, title, chip, streak, timerText, timerAriaLabel, notice, hidePause };
    renderChanged(header, headerVM, () => {
      const pauseButton = header.querySelector(".practice__pause-btn");
      const pauseFocused = pauseButton && doc.activeElement === pauseButton;
      renderPracticeHeader(header, headerVM, handlers);
      if (pauseFocused) {
        header.querySelector(".practice__pause-btn")?.focus({ preventScroll: true });
      }
    });

    renderChanged(step, vm.stepLabel ?? null, () => {
      step.hidden = !vm.stepLabel;
      step.textContent = vm.stepLabel || "";
    });
    const ringVM = state === "paused" ? null : vm.ring;
    renderChanged(ring, ringVM ?? null, () => {
      if (ringVM?.visible || !ring.hidden) {
        renderPracticeRing(ring, ringVM);
      }
    });
    renderChanged(prompt, [state, vm.prompt, vm.audioPlaying], () => {
      const primary = vm.prompt;
      prompt.hidden = !primary?.text;
      const length = (primary?.text.length || 0) + (primary?.glyph ? 2 : 0);
      const useMedium = primary?.size === "s" && (length > 10 || state === "measuring" || state === "paused");
      const size = length > 17 ? "l" : useMedium ? "m" : primary?.size || "m";
      prompt.setAttribute("class", `practice__prompt p-${size}`);
      prompt.setAttribute("aria-live", vm.audioPlaying ? "off" : "polite");
      const glyph = primary?.glyph === "check" ? "✓" : primary?.glyph === "pause" ? "‖" : "";
      prompt.replaceChildren(...(primary?.text ? [
        ...(glyph ? [el("span", {
          className: "practice__prompt-glyph",
          "data-glyph": primary.glyph,
          "aria-hidden": "true",
        }, `${glyph} `, doc)] : []),
        doc.createTextNode(primary.text),
      ] : []));
    });
    renderChanged(caption, [state === "hold", vm.caption], () => {
      caption.hidden = !vm.caption;
      const isHoldTimer = state === "hold" && Boolean(vm.caption);
      caption.setAttribute("class", isHoldTimer ? "practice__caption tnum" : "practice__caption");
      if (isHoldTimer) {
        caption.setAttribute("role", "timer");
        caption.setAttribute("aria-live", "off");
      } else {
        caption.removeAttribute("role");
        caption.removeAttribute("aria-live");
      }
      caption.textContent = vm.caption || "";
    });
    renderChanged(checklist, vm.checklist ?? null, () => {
      renderPracticeChecklist(checklist, vm.checklist ?? [], handlers.onCheckToggle);
    });
    renderChanged(actions, [state, vm.actions], () => {
      actions.hidden = !vm.actions?.length;
      actions.replaceChildren(...(vm.actions || []).map(({ id, label, primary }) => {
        const resume = id === "resume-manual" || (id === "resume" && state === "paused");
        const handler = resume ? handlers.onResume : id === "end" ? handlers.onEnd : null;
        const button = createButton({
          label,
          kind: primary ? "primary" : "secondary",
          onClick: () => {
            if (fatal.hidden) {
              if (handler) handler();
              else handlers.onAction?.(id);
            }
          },
        });
        button.setAttribute("data-action", id);
        return button;
      }));
    });
    renderChanged(band, [vm.band, vm.band && vm.audioPlaying], () => {
      renderPracticeBand(band, vm.band && { ...vm.band, audioPlaying: vm.audioPlaying });
    });
    renderChanged(progress, [level === 3, vm.progress, vm.progressValueText], () => {
      renderPracticeProgress(progress, vm.progress, {
        neutral: level === 3,
        staticPosition: true,
        valueText: vm.progressValueText,
      });
    });
    renderChanged(fatal, [vm.fatal, vm.fatalReason, vm.fatal && vm.audioPlaying], () => {
      fatal.hidden = !vm.fatal;
      for (const pane of panes) {
        if (vm.fatal) pane.setAttribute("inert", "");
        else pane.removeAttribute("inert");
      }
      fatal.replaceChildren(...(vm.fatal ? [createSessionDangerOverlay({
        badgeLabel: vm.fatal.chipLabel?.replace(/^✕\s*/, ""),
        command: vm.fatal.command,
        reason: vm.fatalReason,
        note: vm.fatal.note,
        audioPlaying: vm.audioPlaying,
      })] : []));
    });
  }

  return { update, cameraSlot, overlaySlot, destroy: () => root.replaceChildren() };
}
