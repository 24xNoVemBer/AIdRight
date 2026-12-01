import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import { createStore } from "../js/core/store.js";
import { createRouter } from "../js/core/router.js";
import { expandManifestStates } from "../js/screens/manifest.js";
import b6CprScreen from "../js/screens/goi4/b6-cpr.js";
import b6CamMauScreen from "../js/screens/goi4/b6-cam-mau.js";
import b6xScreen from "../js/screens/goi4/b6x.js";
import { createB6HudRenderer } from "../js/screens/goi4/session-view.js";
import { getGoi4Fixture } from "../js/fixtures/goi4.js";

const GOI4_MODULES = {
  "./js/screens/goi4/b6-cpr.js": b6CprScreen,
  "./js/screens/goi4/b6-cam-mau.js": b6CamMauScreen,
  "./js/screens/goi4/b6x.js": b6xScreen,
};

const EXPECTED_STATE_SPEC = {
  "b6-cpr:dang-do": {
    prompt: "Bắt đầu ép",
    badge: null,
    band: null,
    danger: false,
    ringText: "…",
  },
  "b6-cpr:dung-nhip": {
    prompt: "Tốt, giữ nhịp",
    badge: "ok",
    band: null,
    danger: false,
    ringText: "112",
  },
  "b6-cpr:cham": {
    prompt: "Ép nhanh hơn",
    badge: null,
    band: "NHỊP CHẬM",
    danger: false,
    ringText: "92",
  },
  "b6-cpr:nhanh": {
    prompt: "Ép chậm hơn",
    badge: null,
    band: "NHANH",
    danger: false,
    ringText: "131",
  },
  "b6-cpr:tay-roi-nguc": {
    prompt: "Giữ tay trên ngực",
    badge: null,
    band: "TAY RỜI NGỰC",
    danger: false,
    ringText: "112",
  },
  "b6-cpr:buoc-tu-xac-nhan": {
    prompt: "Ngửa đầu, nâng cằm",
    badge: null,
    band: null,
    danger: false,
    ringText: null,
  },
  "b6-cpr:thoi-hoi": {
    prompt: "Thổi 2 hơi",
    badge: null,
    band: null,
    danger: false,
    ringText: null,
  },
  "b6-cpr:loi-nguy-hiem": {
    prompt: "Đặt nạn nhân nằm xuống!",
    badge: null,
    band: null,
    danger: true,
    ringText: null,
  },
  "b6-cpr:da-sua": {
    prompt: "Tốt. Tiếp tục ép tim",
    badge: "ok", // IC-23r3 "Đã sửa" (glyph rỗng, data-glyph=resolved), không phải ✓
    band: null,
    danger: false,
    ringText: null,
  },
  "b6-cpr:mat-khung": {
    prompt: "Tôi không thấy bạn",
    badge: "paused",
    band: null,
    danger: false,
    ringText: null,
  },
  "b6-cpr:da-dung": {
    prompt: "Phiên đã dừng",
    badge: "paused",
    band: null,
    danger: false,
    ringText: null,
  },
  "b6-cam-mau:dang-giu": {
    prompt: "Giữ chặt, đừng mở khăn",
    badge: null, // V2: Cầm máu giữ ép không hiện ✓ (không màu "đạt", chỉ đồng hồ đếm lên trung tính)
    band: null,
    danger: false,
    ringText: "0:42",
  },
  "b6-cam-mau:nhac-tay": {
    prompt: "Ép lại ngay, đừng mở khăn!",
    badge: null,
    band: null,
    danger: true,
    ringText: null,
  },
  "b6x:gian-doan": {
    prompt: "Phiên bị gián đoạn",
    badge: "paused",
    band: null,
    danger: false,
    ringText: null,
  },
  "b6x:may-nong": {
    prompt: "Tạm dừng một chút",
    badge: null,
    band: "MÁY ĐANG NÓNG",
    danger: false,
    ringText: null,
  },
};

test("Toàn bộ 15 trạng thái của Gói 4 trong manifest.js render đúng chữ Figma, một lời nhắc duy nhất, không lộ số lần ép/hơi thổi", async () => {
  const doc = installDomShim();
  const root = doc.createElement("div");
  root.id = "app-root";
  doc.body.appendChild(root);

  const store = createStore();
  const router = createRouter({
    root,
    store,
    doc,
    moduleLoader: async (modulePath) => GOI4_MODULES[modulePath] || null,
  });

  const rows = expandManifestStates({ goi: 4 });
  assert.equal(rows.length, 15);

  for (const row of rows) {
    const key = `${row.id}:${row.state}`;
    const spec = EXPECTED_STATE_SPEC[key];
    assert.ok(spec, `Thiếu kỳ vọng test cho ${key}`);

    const info = await router.go(row.id, { state: row.state });
    assert.equal(info.implemented, true, `${key} phải được dựng thật, không phải placeholder`);
    assert.equal(info.orientation, "landscape");

    const frame = root.querySelector(".session-frame");
    assert.ok(frame, `${key} phải có .session-frame`);
    assert.equal(frame.getAttribute("data-placeholder"), null);

    // Thanh trên cố định với nút tạm dừng có nhãn trợ năng "Tạm dừng"
    const topBar = frame.querySelector(".session-topbar");
    assert.ok(topBar);
    const pauseBtn = topBar.querySelector(".session-pause-btn");
    assert.ok(pauseBtn);
    assert.equal(pauseBtn.getAttribute("aria-label"), "Tạm dừng");

    // Viền tiến độ 5 đoạn ở đáy không có bất kỳ chữ nào
    const progress = frame.querySelector(".session-progress");
    assert.ok(progress);
    assert.equal(progress.getAttribute("role"), "progressbar");
    assert.equal(progress.children.length, 5);
    assert.equal(progress.textContent, "");

    const promptNodes = frame.querySelectorAll(".session-prompt__text");
    const dangerOverlay = frame.querySelector(".session-danger-overlay");
    const warnBand = frame.querySelector(".session-warning-band");

    if (spec.danger) {
      assert.equal(promptNodes.length, 0, `${key}: khi phủ đỏ không hiện sân khấu giữa`);
      assert.equal(dangerOverlay.hidden, false);
      const cmdNodes = dangerOverlay.querySelectorAll(".session-danger-overlay__command");
      assert.equal(cmdNodes.length, 1, `${key}: đúng một mệnh lệnh chính trên lớp phủ đỏ`);
      assert.equal(cmdNodes[0].textContent, spec.prompt);
      assert.equal(warnBand.hidden, true, `${key}: phủ đỏ không được hiện dải hổ phách`);
    } else {
      assert.equal(dangerOverlay.hidden, true);
      assert.equal(
        promptNodes.length,
        1,
        `${key}: bắt buộc có đúng MỘT lời nhắc (.session-prompt__text)`
      );
      assert.equal(promptNodes[0].textContent, spec.prompt);

      const badge = frame.querySelector(".session-prompt__badge");
      if (spec.badge === null) {
        assert.equal(badge, null, `${key}: không được hiện biểu tượng ✓/‖ khi đang đo hoặc cảnh báo`);
      } else {
        assert.ok(badge, `${key}: phải hiện biểu tượng trạng thái ${spec.badge}`);
        assert.equal(badge.getAttribute("data-state"), spec.badge);
      }

      if (spec.band === null) {
        assert.equal(warnBand.hidden, true, `${key}: không được hiện dải cảnh báo đáy`);
      } else {
        assert.equal(warnBand.hidden, false, `${key}: phải hiện dải cảnh báo đáy`);
        assert.equal(warnBand.textContent, spec.band);
      }
    }

    const ringVal = frame.querySelector(".rate-gauge__value");
    if (spec.ringText === null) {
      assert.equal(ringVal, null);
    } else {
      assert.ok(ringVal);
      assert.equal(ringVal.textContent, spec.ringText);
    }

    // Tuyệt đối không có số đếm lần ép hay hơi thổi trên bất kỳ màn nào
    const allText = frame.textContent;
    assert.equal(allText.includes("lần ép"), false, `${key}: không được hiện "lần ép"`);
    assert.equal(allText.includes("hơi thổi"), false, `${key}: không được hiện "hơi thổi"`);
    assert.equal(/\/\s*30\b/.test(allText), false, `${key}: không được hiện "/ 30"`);
  }

  router.stop();
});

test("Màn B6 nhận đối tượng vision từ B5 qua store.getActiveVision(), cập nhật HUD trực tiếp, lưu SessionResult và chuyển sang B7", async () => {
  const doc = installDomShim();
  const root = doc.createElement("div");
  root.id = "app-root";
  doc.body.appendChild(root);

  const store = createStore();
  let frameHandler = null;
  let stopCalled = 0;

  const mockSharedVision = {
    video: doc.createElement("video"),
    meter: {
      resetCount() {},
      reset() {},
    },
    setFrameHandler(fn) {
      frameHandler = fn;
    },
    stop() {
      stopCalled += 1;
    },
  };

  store.setActiveVision(mockSharedVision);
  store.setRuntime("sessionConfig", {
    module: "cpr",
    variant: "duoi-nuoc",
    level: 1,
    skillId: "ep-dung-nhip",
    prop: "goi",
  });

  const visitedRoutes = [];
  const router = createRouter({
    root,
    store,
    doc,
    moduleLoader: async (modulePath) => GOI4_MODULES[modulePath] || null,
    onRouteChange: (info) => visitedRoutes.push(`${info.id}:${info.params.state || ""}`),
  });

  await router.go("b6-cpr", {});
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(typeof frameHandler, "function", "B6 phải gắn hàm nhận khung vào vision từ B5");

  // Phát luồng chuẩn 15 khung/giây đủ 30 lần ép 112 bpm -> kết thúc kỹ năng Cấp 1 -> lưu kết quả và sang b7-tom-tat?state=dat
  for (let frameIdx = 1; frameIdx <= 250; frameIdx += 1) {
    const tSec = frameIdx / 15;
    const compCount = Math.floor((112 / 60) * tSec);
    frameHandler({
      t: tSec,
      person_found: true,
      signals: { doll_lifted: false, hands_on_chest: true },
      compression: {
        active: true,
        rate_bpm: compCount >= 5 ? 112 : null,
        count: compCount,
        zone: compCount >= 5 ? "ok" : null,
      },
    });
    if (compCount >= 30) {
      break;
    }
  }

  await new Promise((r) => setTimeout(r, 25));

  const latest = store.getLatestResult();
  assert.ok(latest, "Phải lưu SessionResult vào store khi xong phiên");
  assert.equal(latest.outcome, "pass");
  assert.equal(latest.metrics.depth, "chưa đo");
  assert.equal(visitedRoutes.includes("b7-tom-tat:dat"), true);
  assert.ok(stopCalled >= 1, "Rời màn B6 phải gọi stop() để dọn dẹp vision");

  router.stop();
});

test("createB6HudRenderer giữ 'đã sửa' liên tiếp sau lỗi nguy hiểm mà không mồi danger, và không cho 'đã sửa' sau cảnh báo", () => {
  const doc = installDomShim();

  const warnFixture = getGoi4Fixture("b6-cpr", "tay-roi-nguc");
  const dangerFixture = getGoi4Fixture("b6-cpr", "loi-nguy-hiem");
  const resolvedFixture = getGoi4Fixture("b6-cpr", "da-sua");
  const okFixture = getGoi4Fixture("b6-cpr", "dung-nhip");

  const renderer = createB6HudRenderer(warnFixture, { doc });
  assert.equal(renderer.hud.getAttribute("data-status"), "warn");

  // Sau cảnh báo chuyển sang resolved -> không mồi danger nên SessionHud chuẩn hoá về "ok"
  renderer.applyState(resolvedFixture, false);
  assert.equal(renderer.hud.getAttribute("data-status"), "ok");

  // Sau lỗi nguy hiểm chuyển sang resolved nhiều nhịp liên tiếp (đổi đồng hồ / audioPlaying) -> giữ nguyên "resolved"
  renderer.applyState(dangerFixture, true);
  assert.equal(renderer.hud.getAttribute("data-status"), "danger");

  renderer.applyState({ ...resolvedFixture, timerValue: "1:24" }, true);
  assert.equal(renderer.hud.getAttribute("data-status"), "resolved");

  renderer.applyState({ ...resolvedFixture, timerValue: "1:25" }, true);
  assert.equal(renderer.hud.getAttribute("data-status"), "resolved");

  renderer.applyState({ ...resolvedFixture, timerValue: "1:25" }, false);
  assert.equal(renderer.hud.getAttribute("data-status"), "resolved");

  // Về lại nhịp thường rồi gặp cảnh báo -> không còn nhớ danger cũ
  renderer.applyState(okFixture, false);
  assert.equal(renderer.hud.getAttribute("data-status"), "ok");

  renderer.applyState(warnFixture, false);
  assert.equal(renderer.hud.getAttribute("data-status"), "warn");

  renderer.applyState({ ...resolvedFixture, timerValue: "1:26" }, false);
  assert.equal(renderer.hud.getAttribute("data-status"), "ok");
});
