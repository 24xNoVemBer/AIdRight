import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.resolve(__dirname, "..");

function readCss(relPath) {
  return fs.readFileSync(path.join(APP_DIR, relPath), "utf8");
}

test("UI-04F2 #1: .level-path và .level-path > li chứa phần bù hover --space-6 mà không tràn ngang", () => {
  const componentsCss = readCss("css/components.css");
  const goi2Css = readCss("css/screens/goi2.css");

  assert.match(
    goi2Css,
    /\.goi2-card--levels\s+\.level-step:not\(:disabled\)\s*\{[^}]*margin:\s*0\s+calc\(-1\s*\*\s*var\(--space-6\)\);[^}]*width:\s*calc\(100%\s*\+\s*var\(--space-12\)\)/s
  );
  assert.match(
    componentsCss,
    /\.level-path\s*\{[^}]*margin:\s*0\s+calc\(-1\s*\*\s*var\(--space-6\)\);[^}]*padding:\s*0;/s
  );
  assert.match(
    componentsCss,
    /\.level-path\s*>\s*li\s*\{[^}]*padding:\s*0\s+var\(--space-6\);/s
  );
});

test("UI-04F2 #2: .b7-summary chứa .session-camera không tràn 1.04× nhưng giữ hiệu ứng mờ qua scrim", () => {
  const goi5Css = readCss("css/screens/goi5.css");

  assert.match(goi5Css, /\.b7-summary\s+\.session-camera\s*\{[^}]*overflow:\s*clip;/s);
  assert.match(
    goi5Css,
    /\.b7-summary\s+\.session-camera__scene\s*\{[^}]*filter:\s*none;[^}]*transform:\s*none;/s
  );
  assert.match(
    goi5Css,
    /\.b7-summary\s+\.session-camera__scrim\s*\{[^}]*backdrop-filter:\s*blur\(5px\);/s
  );
});
