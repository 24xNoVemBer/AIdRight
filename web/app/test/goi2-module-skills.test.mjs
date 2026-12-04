import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { installDomShim } from "./dom-shim.js";
import { resetUidForTests } from "../js/components/index.js";
import { expandManifestStates, SCREEN_MANIFEST } from "../js/screens/manifest.js";
import { createRouter } from "../js/core/router.js";
import { createStorage } from "../js/core/storage.js";
import { createStore } from "../js/core/store.js";
import { VARIANT_LABELS } from "../js/session/steps.js";
import {
  evaluateVariantProgress,
  confirmSelfSkillInStore,
  getVariantSkillDefs,
} from "../js/screens/goi2/progress-logic.js";
import a1ModuleScreen from "../js/screens/goi2/a1-module.js";
import a11KyNangScreen from "../js/screens/goi2/a1-1-ky-nang.js";
import a12TheKyNangScreen from "../js/screens/goi2/a1-2-the-ky-nang.js";
import a13Cap2Screen from "../js/screens/goi2/a1-3-cap-2.js";
import a13Cap3Screen from "../js/screens/goi2/a1-3-cap-3.js";
import homeScreen from "../js/screens/goi1/home.js";
import b1DaoCuScreen from "../js/screens/goi3/b1-dao-cu.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.resolve(__dirname, "..");

const TEST_MODULES = {
  home: homeScreen,
  "a1-module": a1ModuleScreen,
  "a1-1-ky-nang": a11KyNangScreen,
  "a1-2-the-ky-nang": a12TheKyNangScreen,
  "a1-3-cap-2": a13Cap2Screen,
  "a1-3-cap-3": a13Cap3Screen,
  "b1-dao-cu": b1DaoCuScreen,
};

function createMemoryLocalStorage() {
  const map = new Map();
  return {
    get length() {
      return map.size;
    },
    key(idx) {
      return [...map.keys()][idx] || null;
    },
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(String(k), String(v));
    },
    removeItem(k) {
      map.delete(String(k));
    },
    clear() {
      map.clear();
    },
  };
}

function createGoi2Harness({ initialState } = {}) {
  const doc = installDomShim();
  resetUidForTests();

  const root = doc.createElement("div");
  root.id = "app-root";
  doc.body.replaceChildren(root);

  const storage = createStorage({
    indexedDB: null,
    localStorage: createMemoryLocalStorage(),
  });
  const store = createStore({ storage, initialState });

  const fakeWin = {
    location: { search: "", hash: "" },
    innerWidth: 390,
    innerHeight: 844,
    _handlers: new Map(),
    addEventListener(type, fn) {
      this._handlers.set(type, fn);
    },
    removeEventListener(type) {
      this._handlers.delete(type);
    },
  };

  const navLog = [];
  const router = createRouter({
    root,
    store,
    doc,
    win: fakeWin,
    manifest: SCREEN_MANIFEST,
    onRouteChange: (info) => {
      navLog.push(info);
    },
    moduleLoader: async (_modulePath, entry) => {
      if (TEST_MODULES[entry.id]) {
        return TEST_MODULES[entry.id];
      }
      return null;
    },
  });

  return { doc, root, store, storage, router, fakeWin, navLog };
}

function findButtonByText(container, label) {
  const buttons = container.querySelectorAll("button, a");
  return buttons.find((b) => b.textContent.trim() === label) || null;
}

function assertUniqueIds(container, contextLabel) {
  const withId = container.querySelectorAll("[id]");
  const seen = new Set();
  for (const node of withId) {
    const idVal = node.getAttribute("id");
    assert.equal(seen.has(idVal), false, `Trùng id="${idVal}" trên ${contextLabel}`);
    seen.add(idVal);
  }
}

test("Gói 2 · Toàn bộ 15 trạng thái (id × state) của A1, A1.1, A1.2, A1.3 render đúng chữ nguyên văn Figma, trợ năng đầy đủ và tuân thủ cấm glyph/emoji/FAB 115", async () => {
  const { root, store, router } = createGoi2Harness();
  await store.init();

  const goi2States = expandManifestStates({ goi: 2 });
  assert.equal(goi2States.length, 15);

  const expectedTexts = {
    "a1-module:cpr": [
      "Hồi sinh tim phổi (CPR)",
      "Dùng khi một người bất tỉnh và không thở bình thường.",
      "Đuối nước 60% · Người lớn 0% · Trẻ em 0%",
      "Cấp 1 · Từng kỹ năng",
      "Đã xong",
      "Cấp 2 · Quy trình có nhắc",
      "Đang tập",
      "Khoá · Mở khi đạt cấp 2 một lần",
      "Tập tiếp cấp 2",
      "Lỗi người Việt hay mắc",
      "Búp bê tập CPR. Không có thì dùng gối hoặc thú bông.",
      "Nguồn quy trình: AHA/ILCOR 2025.",
    ],
    "a1-module:cam-mau": [
      "Cầm máu bằng ép trực tiếp",
      "Dùng khi vết thương chảy máu nhiều.",
      "Khoá · Mở khi đạt hết kỹ năng cấp 1",
      "Bắt đầu cấp 1",
      "Lỗi hay mắc",
      "Một cái khăn sạch và một mẩu băng dính dán lên cẳng tay làm dấu vết thương.",
    ],
    "a1-1-ky-nang:cpr-duoi-nuoc": [
      "Cấp 1 · Từng kỹ năng",
      "CPR · Đuối nước",
      "Kiểm tra phản ứng và nhịp thở",
      "Đã xác nhận",
      "Đặt tay đúng chỗ",
      "Đạt",
      "Ép đúng nhịp",
      "Camera chấm · đang tập",
      "2/3",
      "5 hơi thổi đầu",
      "Chưa xem",
      "Cấp 2 mở khi đạt hết các kỹ năng ở trên.",
    ],
    "a1-1-ky-nang:cam-mau": [
      "Cấp 1 · Từng kỹ năng",
      "Cầm máu bằng ép trực tiếp",
      "Đặt khăn đúng lên vết thương",
      "1/3",
      "Ép bằng cả lòng bàn tay",
      "Giữ ép liên tục 60 giây",
      "Khoá",
      "Khăn thấm thì đặt thêm khăn",
    ],
    "a1-2-the-ky-nang:ep-dung-nhip": [
      "Ép đúng nhịp",
      "Nghe lời hướng dẫn",
      "3 điểm chính",
      "Lỗi hay gặp",
      "Một lần đạt: 30 lần ép, ít nhất 80% đúng nhịp, tay không rời ngực. Cần 3 lần đạt liên tiếp.",
      "Tập kỹ năng này",
    ],
    "a1-2-the-ky-nang:ngua-dau-nang-cam": [
      "Ngửa đầu nâng cằm",
      "Camera chưa chấm được kỹ năng này. Hãy xem mẫu, tự làm thử, rồi xác nhận.",
      "Tôi đã làm được",
      "Xem lại mẫu",
    ],
    "a1-2-the-ky-nang:dat-tay": [
      "Đặt tay đúng chỗ",
      "Giữa ngực, trên nửa dưới xương ức",
      "Một lần đạt: giữ đúng vị trí 10 giây. Cần 3 lần đạt liên tiếp.",
      "Tập kỹ năng này",
    ],
    "a1-2-the-ky-nang:dat-khan": [
      "Đặt khăn đúng lên vết thương",
      "Một lần đạt: khăn che dấu vết thương, giữ 5 giây. Cần 3 lần đạt liên tiếp.",
      "Tập kỹ năng này",
    ],
    "a1-2-the-ky-nang:kiem-tra-phan-ung": [
      "Kiểm tra phản ứng và nhịp thở",
      "Không đáp, không thở bình thường: gọi 115",
      "Tôi đã làm được",
    ],
    "a1-2-the-ky-nang:goi-115": [
      "Gọi 115",
      "Đặt máy cạnh đầu, bắt đầu ép tim ngay",
      "Tôi đã làm được",
    ],
    "a1-2-the-ky-nang:thoi-2-hoi": [
      "Thổi 2 hơi",
      "Thấy ngực phồng lên là đủ một hơi",
      "Tôi đã làm được",
    ],
    "a1-2-the-ky-nang:dat-them-khan": [
      "Cầm máu",
      "Khăn thấm thì đặt thêm khăn",
      "Không bỏ khăn cũ ra",
      "Tôi đã làm được",
    ],
    "a1-2-the-ky-nang:5-hoi-thoi-dau": [
      "5 hơi thổi đầu",
      "Thổi 5 hơi, mỗi hơi khoảng 1 giây",
      "Tôi đã làm được",
    ],
    "a1-3-cap-2:mac-dinh": [
      "Cấp 2 · Quy trình có nhắc",
      "CPR · Đuối nước · khoảng 6 phút",
      "App nhắc từng bước. Làm sai thì app dừng lại, giải thích, rồi cho làm lại bước đó.",
      "Kiểm tra phản ứng",
      "30 lần ép : 2 hơi thổi, 5 chu kỳ",
      "Bắt đầu cấp 2",
    ],
    "a1-3-cap-3:mac-dinh": [
      "Cấp 3 · Tình huống",
      "Không có lời nhắc. Có chấm điểm. Lỗi nguy hiểm vẫn dừng phiên ngay.",
      "Bé vừa được vớt lên ở hồ bơi",
      "Đồng nghiệp gục xuống ở văn phòng",
      "Bé 6 tuổi bất tỉnh ở nhà",
      "Ngẫu nhiên",
      "Điểm cao nhất: 85/100. Đạt khi từ 80 điểm và không có lỗi nguy hiểm nào.",
      "Bắt đầu tình huống",
    ],
  };

  const expectedAlts = {
    "ep-dung-nhip": "Hai tay chồng lên nhau ở giữa ngực, tay thẳng. Nhịp mẫu: 110 lần/phút",
    "ngua-dau-nang-cam": "Một tay đặt lên trán, hai ngón tay nâng cằm",
    "dat-tay": "Gót bàn tay đặt giữa ngực, tay kia chồng lên",
    "dat-khan": "Khăn che kín dấu vết thương, lòng bàn tay ép thẳng xuống",
    "kiem-tra-phan-ung": "Vỗ hai vai, nhìn ngực xem có thở không",
    "goi-115": "Bật loa ngoài, đặt máy cạnh đầu nạn nhân",
    "thoi-2-hoi": "Bịt mũi, ngậm kín miệng, thổi tới khi ngực phồng",
    "dat-them-khan": "Đặt khăn mới chồng lên khăn cũ rồi ép tiếp",
    "5-hoi-thoi-dau": "Đuối nước: thổi 5 hơi trước rồi mới ép tim",
  };

  for (const row of goi2States) {
    const info = await router.go(row.id, { state: row.state });
    assert.equal(info.implemented, true, `Màn ${row.id}?state=${row.state} chưa được dựng`);
    assert.equal(info.orientation, "portrait");

    const text = root.textContent;
    const key = `${row.id}:${row.state}`;
    assertUniqueIds(root, key);

    if (row.id === "a1-2-the-ky-nang" && ["ngua-dau-nang-cam", "thoi-2-hoi", "5-hoi-thoi-dau"].includes(row.state)) {
      // MED-01 / POL-01: không hiện hình, chỉ giữ chú thích.
      assert.equal(root.querySelector(".goi2-figure-box img"), null);
      assert.equal(root.querySelector(".goi2-figure-box figcaption")?.textContent, expectedAlts[row.state]);
    } else if (row.id === "a1-2-the-ky-nang") {
      const image = root.querySelector(".goi2-figure-box img");
      assert.equal(image?.getAttribute("src"), `./assets/illustrations/a1-2-${row.state}.webp`);
      assert.equal(image?.getAttribute("alt"), expectedAlts[row.state]);
      assert.equal(root.querySelector(".goi2-figure-box figcaption"), null);
    }

    for (const snippet of expectedTexts[key] || []) {
      assert.equal(
        text.includes(snippet),
        true,
        `Thiếu chuỗi Figma "${snippet}" trên ${key}`
      );
    }

    // Không được có từ "manikin", không có lịch ôn Đ2, không có nút 115 nổi ngoài Trang chủ, không dùng glyph thay icon
    assert.equal(text.toLowerCase().includes("manikin"), false, `Cấm từ "manikin" ở ${key}`);
    assert.equal(text.toLowerCase().includes("đến hạn ôn"), false, `Cấm nhãn Đ2 ở ${key}`);
    assert.equal(root.querySelector(".fab-115"), null, `Cấm đặt FAB 115 ở ${key}`);

    for (const glyph of ["‹", "●", "○", "▲", "✗", "•"]) {
      assert.equal(text.includes(glyph), false, `Phát hiện glyph "${glyph}" thay icon ở ${key}`);
    }

    for (const btn of root.querySelectorAll("button")) {
      const accessibleName = (
        btn.getAttribute("aria-label") ||
        btn.textContent ||
        ""
      ).trim();
      assert.ok(accessibleName.length > 0, `Nút bấm thiếu nhãn trợ năng ở ${key}`);
    }
  }

  // Kiểm tra tệp CSS của Gói 2 chỉ dùng biến từ tokens.css, không mã màu cứng
  const goi2Css = fs.readFileSync(path.join(APP_DIR, "css", "screens", "goi2.css"), "utf8");
  const strippedCss = goi2Css.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.deepEqual(strippedCss.match(/#[0-9a-fA-F]{3,8}\b/g) || [], []);
  assert.deepEqual(strippedCss.match(/\b(?:rgba?|hsla?)\s*\(/g) || [], []);

  router.stop();
});

test("Gói 2 · Điều kiện mở khoá Cấp 2 và Cấp 3 tính riêng theo từng biến thể đúng Spec", async () => {
  const { root, store, router } = createGoi2Harness();
  await store.init();
  await store.updateProfile({ onboarded: true });

  // 1. Người mới: Cấp 2 và Cấp 3 của cả 3 biến thể CPR và Cầm máu đều khoá
  for (const vKey of ["duoi-nuoc", "nguoi-lon", "tre-em"]) {
    const vm0 = evaluateVariantProgress(store, "cpr", vKey);
    assert.equal(vm0.levels[1].state, "current");
    assert.equal(vm0.levels[2].state, "locked");
    assert.equal(vm0.levels[3].state, "locked");
  }

  // 2. Đặt camera streak = 2 (chưa đủ 3 lần liên tiếp) dù đã xác nhận hết kỹ năng tự xác nhận -> Cấp 2 VẪN KHOÁ
  const duoiNuocDefs = getVariantSkillDefs("cpr", "duoi-nuoc");
  assert.equal(duoiNuocDefs.length, 7);

  const almostSkills = {};
  for (const def of duoiNuocDefs) {
    if (def.kind === "self-confirm") {
      almostSkills[def.id] = { streak: 0, confirmed: true, done: true };
    } else {
      almostSkills[def.id] = { streak: 2, confirmed: false, done: false };
    }
  }
  await store.setProgress("cpr", "duoi-nuoc", 1, { skills: almostSkills });

  let vmDuoiNuoc = evaluateVariantProgress(store, "cpr", "duoi-nuoc");
  assert.equal(vmDuoiNuoc.levels[1].done, false);
  assert.equal(vmDuoiNuoc.levels[2].unlocked, false);
  assert.equal(vmDuoiNuoc.levels[2].state, "locked");

  // 3. Camera đạt 3 lần liên tiếp nhưng thiếu "5 hơi thổi đầu" ở đuối nước -> Cấp 2 VẪN KHOÁ
  const missingOneSelfConfirm = {
    ...almostSkills,
    "dat-tay": { streak: 3, confirmed: false, done: true },
    "ep-dung-nhip": { streak: 3, confirmed: false, done: true },
    "5-hoi-thoi-dau": { streak: 0, confirmed: false, done: false },
  };
  await store.setProgress("cpr", "duoi-nuoc", 1, { skills: missingOneSelfConfirm });

  vmDuoiNuoc = evaluateVariantProgress(store, "cpr", "duoi-nuoc");
  assert.equal(vmDuoiNuoc.levels[2].unlocked, false);
  assert.equal(vmDuoiNuoc.levels[2].state, "locked");

  // 4. Xác nhận nốt "5 hơi thổi đầu" -> Cấp 2 của Đuối nước MỞ KHOÁ, nhưng Người lớn & Trẻ em VẪN KHOÁ ("cùng biến thể")
  await confirmSelfSkillInStore(store, {
    moduleId: "cpr",
    variantId: "duoi-nuoc",
    skillId: "5-hoi-thoi-dau",
  });

  vmDuoiNuoc = evaluateVariantProgress(store, "cpr", "duoi-nuoc");
  assert.equal(vmDuoiNuoc.levels[1].state, "done");
  assert.equal(vmDuoiNuoc.levels[2].unlocked, true);
  assert.equal(vmDuoiNuoc.levels[2].state, "current");
  assert.equal(vmDuoiNuoc.levels[3].state, "locked");

  assert.equal(evaluateVariantProgress(store, "cpr", "nguoi-lon").levels[2].state, "locked");
  assert.equal(evaluateVariantProgress(store, "cpr", "tre-em").levels[2].state, "locked");

  // Kiểm tra trên giao diện A1 CPR: Đuối nước hiện "Bắt đầu cấp 2", bấm sang pill "Người lớn" đổi thành "Bắt đầu cấp 1" và khoá cấp 2
  await router.go("a1-module", { state: "cpr" });
  assert.notEqual(findButtonByText(root, "Bắt đầu cấp 2"), null);

  findButtonByText(root, "Người lớn").click();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(store.getProgress("cpr").activeVariant, "nguoi-lon");
  assert.notEqual(findButtonByText(root, "Bắt đầu cấp 1"), null);
  assert.equal(
    root.textContent.includes("Khoá · Mở khi đạt hết kỹ năng cấp 1"),
    true
  );

  // 5. Điều kiện mở Cấp 3: Cấp 2 chưa đạt (fail hoặc gián đoạn) -> Cấp 3 vẫn khoá; đạt Cấp 2 một lần -> Cấp 3 mở!
  await store.addSessionResult({
    module: "cpr",
    variant: "duoi-nuoc",
    level: 2,
    outcome: "fail",
    durationSec: 200,
  });
  assert.equal(evaluateVariantProgress(store, "cpr", "duoi-nuoc").levels[3].state, "locked");

  await store.addSessionResult({
    module: "cpr",
    variant: "duoi-nuoc",
    level: 2,
    outcome: "interrupted",
    interruptionReason: "Có cuộc gọi đến",
    durationSec: 60,
  });
  assert.equal(evaluateVariantProgress(store, "cpr", "duoi-nuoc").levels[3].state, "locked");

  await store.addSessionResult({
    module: "cpr",
    variant: "duoi-nuoc",
    level: 2,
    outcome: "pass",
    durationSec: 350,
  });
  vmDuoiNuoc = evaluateVariantProgress(store, "cpr", "duoi-nuoc");
  assert.equal(vmDuoiNuoc.levels[2].state, "done");
  assert.equal(vmDuoiNuoc.levels[3].unlocked, true);
  assert.equal(vmDuoiNuoc.levels[3].state, "current");
  // Biến thể Người lớn vẫn giữ nguyên khoá Cấp 3
  assert.equal(evaluateVariantProgress(store, "cpr", "nguoi-lon").levels[3].state, "locked");

  router.stop();
});

test("Gói 2 · Kỹ năng tự xác nhận ở A1.2 lưu vào store qua setProgress, không mở camera và quay về danh sách A1.1", async () => {
  const { root, store, router } = createGoi2Harness();
  await store.init();
  await store.updateProfile({ onboarded: true });

  let cameraCalled = false;
  const prevNav = globalThis.navigator;
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: {
      mediaDevices: {
        async getUserMedia() {
          cameraCalled = true;
          throw new Error("Không được mở camera khi tự xác nhận");
        },
      },
    },
  });

  try {
    // Đi từ A1.1 CPR Người lớn -> bấm "Ngửa đầu nâng cằm" -> bấm "Tôi đã làm được"
    await router.go("a1-1-ky-nang", { module: "cpr", variant: "nguoi-lon" });
    assert.equal(root.textContent.includes("CPR · Người lớn"), true);
    // Biến thể Người lớn không có kỹ năng "5 hơi thổi đầu"
    assert.equal(root.textContent.includes("5 hơi thổi đầu"), false);

    const skillBtn = root.querySelector('[data-skill-id="ngua-dau-nang-cam"]');
    assert.notEqual(skillBtn, null);
    skillBtn.click();
    await new Promise((r) => setTimeout(r, 10));

    assert.equal(root.querySelector("h1").textContent, "Ngửa đầu nâng cằm");
    const confirmBtn = findButtonByText(root, "Tôi đã làm được");
    assert.notEqual(confirmBtn, null);

    confirmBtn.click();
    await new Promise((r) => setTimeout(r, 15));

    assert.equal(cameraCalled, false, "Nút Tôi đã làm được tuyệt đối không mở camera");
    const savedLvl1 = store.getProgress("cpr", "nguoi-lon", 1);
    assert.equal(savedLvl1.skills["ngua-dau-nang-cam"].confirmed, true);
    assert.equal(savedLvl1.skills["ngua-dau-nang-cam"].done, true);

    // Đã quay về A1.1 của đúng biến thể Người lớn và hiện "Đã xác nhận"
    assert.equal(router.getCurrentHash().startsWith("#/a1-1-ky-nang"), true);
    const updatedRow = root.querySelector('[data-skill-id="ngua-dau-nang-cam"]');
    assert.equal(updatedRow.textContent.includes("Đã xác nhận"), true);
  } finally {
    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: prevNav,
    });
    router.stop();
  }
});

test("Gói 2 · Bắt đầu tập từ A1.2, A1.3 Cấp 2 và A1.3 Cấp 3 truyền đúng { module, cap, variant, skill } sang b1-dao-cu", async () => {
  const { root, store, router } = createGoi2Harness();
  await store.init();
  await store.updateProfile({ onboarded: true });

  // 1. A1.2 CPR biến thể Trẻ em · Đặt tay đúng chỗ -> b1-dao-cu nhận variant="tre-em", skill="dat-tay", cap=1
  await router.go("a1-2-the-ky-nang", {
    module: "cpr",
    variant: "tre-em",
    skill: "dat-tay",
  });
  findButtonByText(root, "Tập kỹ năng này").click();
  await new Promise((r) => setTimeout(r, 15));

  assert.equal(
    router.getCurrentHash(),
    "#/b1-dao-cu?module=cpr&cap=1&variant=tre-em&skill=dat-tay"
  );
  assert.deepEqual(store.getRuntime("sessionConfig"), {
    module: "cpr",
    variant: "tre-em",
    level: 1,
    skillId: "dat-tay",
  });

  // 2. A1.2 Cầm máu · Đặt khăn đúng lên vết thương -> variant="mac-dinh", skill="dat-khan", cap=1
  await router.go("a1-2-the-ky-nang", {
    state: "dat-khan",
  });
  findButtonByText(root, "Tập kỹ năng này").click();
  await new Promise((r) => setTimeout(r, 15));

  assert.equal(
    router.getCurrentHash(),
    "#/b1-dao-cu?module=cam-mau&cap=1&variant=mac-dinh&skill=dat-khan"
  );

  // 3. A1.3 Cấp 2 CPR biến thể Người lớn -> b1-dao-cu nhận module="cpr", cap=2, variant="nguoi-lon"
  await store.setProgress("cpr", "nguoi-lon", 1, { state: "done", pct: 100 }); // seed: đạt Cấp 1 -> mở Cấp 2
  await router.go("a1-3-cap-2", {
    module: "cpr",
    variant: "nguoi-lon",
  });
  assert.equal(root.textContent.includes("CPR · Người lớn · khoảng 6 phút"), true);
  assert.equal(root.textContent.includes("5 hơi thổi đầu"), false);

  findButtonByText(root, "Bắt đầu cấp 2").click();
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(
    router.getCurrentHash(),
    "#/b1-dao-cu?module=cpr&cap=2&variant=nguoi-lon"
  );
  assert.deepEqual(store.getRuntime("sessionConfig"), {
    module: "cpr",
    variant: "nguoi-lon",
    level: 2,
    skillId: null,
  });

  // 4. A1.3 Cấp 3 chọn tình huống "Đồng nghiệp gục xuống ở văn phòng" -> variant="nguoi-lon", cap=3
  await store.addSessionResult({ module: "cpr", variant: "nguoi-lon", level: 2, outcome: "pass" });
  await router.go("a1-3-cap-3", { module: "cpr", variant: "duoi-nuoc" });
  const adultScenarioBtn = root.querySelector('[data-scenario-id="nguoi-lon"]');
  adultScenarioBtn.click();
  findButtonByText(root, "Bắt đầu tình huống").click();
  await new Promise((r) => setTimeout(r, 15));

  assert.equal(
    router.getCurrentHash(),
    "#/b1-dao-cu?module=cpr&cap=3&variant=nguoi-lon&scenario=nguoi-lon"
  );

  // 5. A1.3 Cấp 3 chọn "Ngẫu nhiên" -> chọn một biến thể hợp lệ trong steps.js (VARIANT_LABELS)
  await store.addSessionResult({ module: "cpr", variant: "tre-em", level: 2, outcome: "pass" });
  store.setRuntime("randomScenarioPicker", () => "tre-em");
  await router.go("a1-3-cap-3", { module: "cpr" });
  root.querySelector('[data-scenario-id="ngau-nhien"]').click();
  findButtonByText(root, "Bắt đầu tình huống").click();
  await new Promise((r) => setTimeout(r, 15));

  assert.equal(
    router.getCurrentHash(),
    "#/b1-dao-cu?module=cpr&cap=3&variant=tre-em&scenario=tre-em"
  );
  assert.equal("tre-em" in VARIANT_LABELS, true);

  router.stop();
});
