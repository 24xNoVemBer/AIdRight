import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { installDomShim } from "./dom-shim.js";
import { resetUidForTests } from "../js/components/index.js";
import { homeScreen } from "../js/screens/goi1/home.js";
import { createCommonFixtureState, SAMPLE_RESULT_PASS } from "../js/fixtures/common.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.resolve(__dirname, "..");

function readCss(relPath) {
  return fs.readFileSync(path.join(APP_DIR, relPath), "utf8");
}

function parsePxToken(tokensCss, name) {
  const match = tokensCss.match(new RegExp(`${name}:\\s*(\\d+)px\\s*;`));
  assert.ok(match, `Missing px token ${name}`);
  return Number(match[1]);
}

test("UI-04F3: goi1.css chừa đáy cho phần tử cuộn thật #main-content.app-scroll >= đỉnh FAB 115 + 8px", () => {
  const tokensCss = readCss("css/tokens.css");
  const componentsCss = readCss("css/components.css");
  const shellCss = readCss("css/shell.css");
  const goi1Css = readCss("css/screens/goi1.css");

  const space88 = parsePxToken(tokensCss, "--space-88");
  const space16 = parsePxToken(tokensCss, "--space-16");

  // Xác nhận .fab-115 đặt cách đáy .app-frame 80px (64px tab-bar + 16px) và cao 64px,
  // nên đỉnh FAB nằm cao hơn đáy .app-scroll đúng 80px.
  assert.match(componentsCss, /\.tab-bar\s*\{[^}]*height:\s*calc\(64px\s*\+\s*var\(--app-safe-area-bottom,\s*0px\)\);/s);
  assert.match(componentsCss, /\.fab-115\s*\{[^}]*bottom:\s*calc\(80px\s*\+\s*var\(--app-safe-area-bottom,\s*0px\)\);[^}]*height:\s*64px;/s);
  assert.match(componentsCss, /\.app-frame\s*\{[^}]*flex-direction:\s*column;[^}]*overflow:\s*hidden;/s);
  assert.match(componentsCss, /\.app-scroll\s*\{[^}]*flex:\s*1;[^}]*overflow-y:\s*auto;/s);

  // shell.css giữ .app-frame khớp viewport ngắn (360×780) để .app-scroll là vùng cuộn thật
  assert.match(
    shellCss,
    /@media\s*\(max-width:\s*479px\)\s+and\s+\(max-height:\s*843px\)[\s\S]*?>\s*\.app-frame\s*\{[^}]*height:\s*100dvh;/s
  );

  // goi1.css giữ khoảng đệm >= 8px phía trên đỉnh FAB khi cuộn hết .app-scroll
  assert.match(
    goi1Css,
    /\[data-screen="home"\]\s*>\s*\.app-scroll\.app-scroll--with-fab\s*\{[^}]*padding-bottom:\s*calc\(var\(--space-88\)\s*\+\s*var\(--space-16\)\);/s
  );

  const fabTopAboveScrollBottom = 80;
  const scrollPaddingBottom = space88 + space16;
  assert.ok(
    scrollPaddingBottom - fabTopAboveScrollBottom >= 8,
    `Khoảng hở trên FAB (${scrollPaddingBottom - fabTopAboveScrollBottom}px) phải >= 8px`
  );
});

test("UI-04F3: Trang chủ ở cả 3 trạng thái (người mới, đang học, đã xong) không còn Sắp có, đặt Module trong #main-content.app-scroll và FAB + bóng thoại ngoài vùng cuộn", () => {
  installDomShim();

  const doneState = createCommonFixtureState("dang-hoc");
  for (const mod of ["cpr", "cam-mau"]) {
    for (const variantObj of Object.values(doneState.progress[mod].variants)) {
      for (const lvl of ["1", "2", "3"]) {
        variantObj.levels[lvl].state = "done";
        variantObj.levels[lvl].pct = 100;
      }
    }
  }
  doneState.results = [SAMPLE_RESULT_PASS];

  const cases = [
    { name: "new-user", ctx: { params: { state: "nguoi-moi" } } },
    { name: "in-progress", ctx: { params: { state: "dang-hoc" } } },
    { name: "done", ctx: { params: {}, store: { getState: () => doneState } } },
  ];

  for (const c of cases) {
    resetUidForTests();
    const frame = homeScreen.render(c.ctx);
    assert.equal(frame.getAttribute("data-screen"), "home", c.name);
    const scroller = frame.querySelector("#main-content.app-scroll.app-scroll--with-fab");
    assert.ok(scroller, `Thiếu phần tử cuộn thật ở trạng thái ${c.name}`);

    const fab = frame.querySelector(".fab-115");
    assert.ok(fab, `Thiếu FAB 115 ở trạng thái ${c.name}`);
    assert.equal(scroller.querySelector(".fab-115"), null, `FAB không được nằm trong .app-scroll (${c.name})`);

    assert.equal(scroller.querySelector(".module-upcoming"), null, `Không còn thẻ Sắp có ở trạng thái ${c.name}`);
    assert.equal(scroller.querySelector(".fab-115-bubble"), null, `Bóng thoại 115 không được nằm trong .app-scroll (${c.name})`);
    const fabBubble = frame.querySelector(".fab-115-bubble");
    assert.ok(fabBubble, `Thiếu bóng thoại Gọi 115 ở trạng thái ${c.name}`);
    assert.equal(fabBubble.textContent, "Gọi 115", `Nội dung bóng thoại phải là Gọi 115 (${c.name})`);

    const lastSection = scroller.children[scroller.children.length - 1];
    assert.ok(lastSection, `Thiếu section cuối trên Trang chủ (${c.name})`);
    assert.equal(
      lastSection.querySelectorAll(".module-item").length,
      2,
      `Section cuối phải chứa đủ 2 thẻ Module (${c.name})`
    );
  }
});
