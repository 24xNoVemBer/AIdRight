import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const APP_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function readCss(relativePath) {
  return fs.readFileSync(path.join(APP_DIR, relativePath), "utf8");
}

function cssRule(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = css.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, "s"));
  assert.ok(match, `Missing CSS rule: ${selector}`);
  return match[1];
}

test("FAC-SA: portrait shell, tabs, FAB and B7 honor overridable safe-area insets", () => {
  const shell = readCss("css/shell.css");
  const components = readCss("css/components.css");
  const goi5 = readCss("css/screens/goi5.css");

  for (const [side, property] of Object.entries({
    top: "safe-area-inset-top",
    right: "safe-area-inset-right",
    bottom: "safe-area-inset-bottom",
    left: "safe-area-inset-left",
  })) {
    assert.match(shell, new RegExp(`--app-safe-area-${side}:\\s*env\\(${property},\\s*0px\\)`));
  }

  const portraitFrame = cssRule(shell, '#app-root[data-orientation="portrait"] > .app-frame,\n#app-root[data-orientation="portrait"] > .app-frame--scroll');
  assert.match(portraitFrame, /padding-top:\s*var\(--app-safe-area-top\)/);
  assert.match(portraitFrame, /padding-right:\s*var\(--app-safe-area-right\)/);
  assert.match(portraitFrame, /padding-left:\s*var\(--app-safe-area-left\)/);
  assert.match(shell, /#app-root\[data-orientation="portrait"\]\s*>\s*\.app-frame--scroll\s*\{[^}]*padding-bottom:\s*var\(--app-safe-area-bottom\)/s);

  const tabBar = cssRule(components, '.tab-bar');
  assert.match(tabBar, /height:\s*calc\(64px\s*\+\s*var\(--app-safe-area-bottom,\s*0px\)\)/);
  assert.match(tabBar, /padding-bottom:\s*var\(--app-safe-area-bottom,\s*0px\)/);
  const fab = cssRule(components, '.fab-115');
  assert.match(fab, /right:\s*calc\(var\(--space-16\)\s*\+\s*var\(--app-safe-area-right,\s*0px\)\)/);
  assert.match(fab, /bottom:\s*calc\(80px\s*\+\s*var\(--app-safe-area-bottom,\s*0px\)\)/);

  assert.match(cssRule(goi5, '.b7-summary .session-topbar'), /--app-safe-area-left/);
  assert.match(cssRule(goi5, '.b7-summary__stage'), /--app-safe-area-right/);
});

test("B5 giữ tiêu đề và nút Tạm dừng trong inset ngang", () => {
  const goi3 = readCss("css/screens/goi3.css");
  const b5 = cssRule(goi3, '.session-frame.goi3-session[data-v2-mode="practice"] .session-topbar');
  assert.match(b5, /padding-inline:[^;]*--app-safe-area-left[^;]*--app-safe-area-right/s);
});
