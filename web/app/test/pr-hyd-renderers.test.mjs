import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { installDomShim } from "./dom-shim.js";
import { renderPracticeHeader } from "../js/components/practice-header.js";
import { renderPracticeRing } from "../js/components/practice-ring.js";
import { renderPracticeBand } from "../js/components/practice-band.js";
import {
  createSessionProgress,
  renderPracticeProgress,
} from "../js/components/session-progress.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.resolve(__dirname, "..");
const THEME_CSS = fs.readFileSync(
  path.join(APP_DIR, "css", "practice-theme.css"),
  "utf8"
);

test("practice-header: renders title, chip, L1 streak n/3, timer (.tnum), notice, Pause >= 44px", () => {
  const doc = installDomShim();
  const header = doc.createElement("header");
  let pauseClicks = 0;
  let resumeClicks = 0;

  renderPracticeHeader(
    header,
    {
      state: "correct",
      level: 1,
      title: "CPR · Cấp 1 · Ép tim",
      chip: { kind: "track", label: "Đang đo" },
      streak: { n: 2, of: 3 },
      timerText: "1:24",
      notice: "Không phát được lời nhắc",
    },
    {
      onPause: () => {
        pauseClicks += 1;
      },
      onResume: () => {
        resumeClicks += 1;
      },
    }
  );

  assert.equal(header.querySelector(".practice__title").textContent, "CPR · Cấp 1 · Ép tim");
  const chip = header.querySelector(".schip");
  assert.ok(chip.classList.contains("schip--track"));
  assert.equal(chip.textContent, "Đang đo");

  const streak = header.querySelector(".practice__streak");
  assert.ok(streak);
  assert.ok(streak.textContent.includes("2/3"));
  assert.ok(streak.querySelector(".tnum"));

  const timer = header.querySelector(".practice__timer");
  assert.ok(timer.classList.contains("tnum"));
  assert.equal(timer.textContent, "1:24");

  const notice = header.querySelector(".practice__notice");
  assert.equal(notice.textContent, "Không phát được lời nhắc");
  assert.equal(notice.getAttribute("role"), "status");

  const pauseBtn = header.querySelector(".practice__pause-btn");
  assert.ok(pauseBtn);
  assert.equal(pauseBtn.getAttribute("aria-label"), "Tạm dừng");
  assert.equal(pauseBtn.getAttribute("aria-pressed"), "false");
  assert.ok(pauseBtn.querySelector("svg"));
  assert.equal(pauseBtn.querySelector(".practice__pause-label").textContent, "Tạm dừng");
  pauseBtn.click();
  assert.equal(pauseClicks, 1);

  // Paused state switches button to Tiếp tục & aria-pressed="true"
  renderPracticeHeader(
    header,
    {
      state: "paused",
      level: 1,
      title: "CPR · Cấp 1 · Ép tim",
      chip: { kind: "paused", label: "Đã tạm dừng" },
      timerText: "1:24",
    },
    {
      onPause: () => {
        pauseClicks += 1;
      },
      onResume: () => {
        resumeClicks += 1;
      },
    }
  );
  const resumeBtn = header.querySelector(".practice__pause-btn");
  assert.equal(resumeBtn.getAttribute("aria-label"), "Tiếp tục");
  assert.equal(resumeBtn.getAttribute("aria-pressed"), "true");
  resumeBtn.click();
  assert.equal(resumeClicks, 1);

  // L3 hides streak even if passed; supports kind: "neutral" or "l3"; fatal hides pause button
  renderPracticeHeader(header, {
    state: "l3",
    level: 3,
    title: "CPR · Cấp 3",
    chip: { kind: "neutral", label: "Đang đo" },
    streak: { n: 2, of: 3 },
  });
  assert.equal(header.querySelector(".practice__streak"), null);
  assert.ok(header.querySelector(".schip--l3"));

  renderPracticeHeader(header, {
    state: "fatal",
    level: 2,
    title: "CPR · Cấp 2",
    chip: { kind: "fatal", label: "✕ LỖI NGUY HIỂM" },
  });
  assert.equal(header.querySelector(".practice__pause-btn"), null);

  // CSS touch target >= 44px and icon-only below 640px
  assert.match(THEME_CSS, /\.practice__pause-btn[\s\S]*min-width:\s*var\(--v2-size-touch-min,\s*44px\)/);
  assert.match(THEME_CSS, /\.practice__pause-btn[\s\S]*min-height:\s*var\(--v2-size-touch-min,\s*44px\)/);
  assert.match(THEME_CSS, /@media\s*\(max-width:\s*639\.98px\)[\s\S]*\.practice__pause-label/);
});

test("practice-ring: SVG small ring, never contains digits, sets --tempo, supports still/grey/reduced-motion", () => {
  const doc = installDomShim();
  const ringEl = doc.createElement("div");

  // Active tempo (plain dom-shim style object)
  renderPracticeRing(ringEl, { visible: true, still: false, tempoMs: 545.4 });
  assert.equal(ringEl.hidden, false);
  assert.equal(ringEl.getAttribute("data-tempo"), "engine");
  assert.equal(ringEl.classList.contains("practice-ring--still"), false);
  assert.equal(ringEl.style["--tempo"], "545ms");

  // Active tempo (real CSSStyleDeclaration-like setProperty/removeProperty)
  const props = new Map();
  ringEl.style = {
    setProperty: (k, v) => props.set(k, v),
    removeProperty: (k) => props.delete(k),
  };
  renderPracticeRing(ringEl, { visible: true, still: false, tempoMs: 545.4, bpm: 112, count: 19 });
  assert.equal(props.get("--tempo"), "545ms");
  assert.equal(ringEl.textContent, "", "Ring DOM must contain zero text/digits");
  assert.equal(/\d/.test(ringEl.textContent), false);
  assert.ok(ringEl.querySelector("svg"));
  assert.equal(ringEl.querySelector("text"), null);

  // Still & grey (L3)
  renderPracticeRing(ringEl, { visible: true, still: true, grey: true, tempoMs: 545 });
  assert.equal(ringEl.getAttribute("data-tempo"), "off");
  assert.equal(ringEl.classList.contains("practice-ring--still"), true);
  assert.equal(ringEl.classList.contains("practice-ring--grey"), true);
  assert.equal(props.has("--tempo"), false);
  assert.equal(/\d/.test(ringEl.textContent), false);

  // Hidden
  renderPracticeRing(ringEl, null);
  assert.equal(ringEl.hidden, true);
  assert.equal(ringEl.children.length, 0);

  // Reduced motion CSS rule
  assert.match(THEME_CSS, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*\.practice-ring__svg\s*\{[\s\S]*animation:\s*none\s*!important/);
});

test("practice-band: text strictly equals band.label, uppercase CSS, hides immediately when null", () => {
  const doc = installDomShim();
  const bandEl = doc.createElement("div");

  renderPracticeBand(bandEl, { label: "NHỊP CHẬM" });
  assert.equal(bandEl.hidden, false);
  assert.equal(bandEl.textContent, "NHỊP CHẬM");
  assert.equal(bandEl.getAttribute("role"), "alert");
  assert.equal(bandEl.getAttribute("aria-live"), "polite");
  assert.equal(bandEl.classList.contains("practice-band--active"), true);
  assert.ok(bandEl.querySelector("svg"));

  renderPracticeBand(bandEl, null);
  assert.equal(bandEl.hidden, true);
  assert.equal(bandEl.classList.contains("practice-band--active"), false);
  assert.equal(bandEl.textContent, "");
  assert.equal(bandEl.getAttribute("aria-hidden"), "true");

  assert.match(THEME_CSS, /\.practice-band__label[\s\S]*text-transform:\s*uppercase/);
  assert.match(THEME_CSS, /\.practice-band--active\s*\{[\s\S]*background-color:\s*var\(--v2-status-warning-bg\)/);
  assert.match(THEME_CSS, /\.practice-band__label[\s\S]*color:\s*var\(--v2-status-warning-ink\)/);
});

test("session-progress: supports done/doing/todo, L3 neutral, and fixes CSS cascade order bug", () => {
  const doc = installDomShim();
  const slot = doc.createElement("div");

  renderPracticeProgress(slot, ["done", "done", "doing", "todo", "todo"]);
  assert.equal(slot.getAttribute("role"), "progressbar");
  assert.equal(slot.getAttribute("aria-valuenow"), "3");
  assert.equal(slot.textContent, "");
  assert.equal(slot.children.length, 5);
  assert.equal(slot.querySelectorAll(".session-progress__seg--done").length, 2);
  assert.equal(slot.querySelectorAll(".session-progress__seg--active").length, 1);
  assert.equal(slot.querySelectorAll(".session-progress__seg--doing").length, 1);

  // Neutral L3
  renderPracticeProgress(slot, ["done", "doing", "todo", "todo", "todo"], { neutral: true });
  assert.equal(slot.getAttribute("aria-hidden"), "true");
  assert.equal(slot.getAttribute("role"), null);
  assert.equal(slot.querySelectorAll(".session-progress__seg--done").length, 0);
  assert.equal(slot.querySelectorAll(".session-progress__seg--doing").length, 0);

  // Legacy createSessionProgress still works with 'doing' too
  const legacy = createSessionProgress({ segments: ["done", "doing", "todo", "todo", "todo"] });
  assert.equal(legacy.querySelectorAll(".session-progress__seg--active").length, 1);

  // CSS cascade order: base .session-progress__seg MUST appear BEFORE --done and --active/--doing
  const baseIdx = THEME_CSS.indexOf(".practice .session-progress__seg,");
  const doneIdx = THEME_CSS.indexOf(".practice .session-progress__seg--done,");
  const activeIdx = THEME_CSS.indexOf(".practice .session-progress__seg--active,");
  assert.ok(baseIdx > 0 && doneIdx > baseIdx && activeIdx > baseIdx);
});

test("practice-theme.css stays presentation-only (no grid layout geometry) and never ellipsizes prompt", () => {
  assert.equal(/grid-template-/.test(THEME_CSS), false);
  assert.equal(/--coach-w\s*:/.test(THEME_CSS), false);
  assert.equal(/-webkit-line-clamp/.test(THEME_CSS), false);
});

test("PR-HYD-3 polish rules: notice wraps, prompt balances, paused hides header pause only, plain streak, thermal p-l, paused glyph clamp", () => {
  // P1-2: C10 notice must never ellipsize and wraps at narrow breakpoint
  const noticeBlock = THEME_CSS.match(/\.practice__notice\s*\{[^}]*\}/)?.[0] || "";
  assert.match(noticeBlock, /white-space:\s*normal/);
  assert.equal(/text-overflow:\s*ellipsis/.test(noticeBlock), false);
  assert.match(THEME_CSS, /@media\s*\(max-width:\s*639\.98px\)[\s\S]*\.practice__notice\s*\{[^}]*font-size:\s*11px/);

  // P2-3: prompt text-wrap: balance
  assert.match(THEME_CSS, /\.practice__prompt\s*\{[^}]*text-wrap:\s*balance/);

  // P2-4: paused hides header pause button (visibility: hidden); lost is NOT hidden
  assert.match(THEME_CSS, /\.practice\[data-state="paused"\]\s+\.practice__pause-btn\s*\{[^}]*visibility:\s*hidden/);
  assert.equal(/\.practice\[data-state="lost"\]\s+\.practice__pause-btn\s*\{[^}]*visibility:\s*hidden/.test(THEME_CSS), false);

  // P2-5: streak is plain 600 13px/20px mint text, not a pill
  const streakBlock = THEME_CSS.match(/\.practice__streak\s*\{[^}]*\}/)?.[0] || "";
  assert.match(streakBlock, /font:\s*600\s+13px\/20px/);
  assert.match(streakBlock, /color:\s*var\(--v2-status-success-ink\)/);
  assert.equal(/background-color|border:|border-radius|padding:/.test(streakBlock), false);

  // P2-7b: thermal prompt drops to p-l clamp and caption stays >= 12px
  assert.match(THEME_CSS, /\.practice\[data-state="thermal"\]\s+\.practice__prompt\s*\{[^}]*font-size:\s*clamp\(16px,\s*11\.2cqw,\s*25px\)/);
  assert.match(THEME_CSS, /\.practice\[data-state="thermal"\]\s+\.practice__caption\s*\{[^}]*12px/);

  // P2-8: paused prompt with glyph uses clamp(22px, 17cqw, 44px)
  assert.match(THEME_CSS, /\.practice\[data-state="paused"\]\s+\.practice__prompt\.p-m:has\([^)]+\)[\s\S]*font-size:\s*clamp\(22px,\s*17cqw,\s*44px\)/);
});
