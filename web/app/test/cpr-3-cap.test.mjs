import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import { createRouter } from "../js/core/router.js";
import { createStorage } from "../js/core/storage.js";
import { createStore } from "../js/core/store.js";
import { createSessionEngine } from "../js/session/index.js";
import { evaluateVariantProgress } from "../js/screens/goi2/progress-logic.js";

const FPS = 15;
const noComp = { active: false, rate_bpm: null, count: 0, zone: null };
const handsOk = () => ({ hands_on_chest: true, doll_lifted: false });
const liftOnce = (t) => ({ hands_on_chest: true, doll_lifted: t > 2 && t < 3 });

async function setup(t) {
  const doc = installDomShim();
  const root = doc.createElement("div");
  const local = new Map();
  const store = createStore({
    storage: createStorage({
      indexedDB: null,
      localStorage: { getItem: (k) => local.get(k) ?? null, setItem: (k, v) => local.set(k, v) },
    }),
  });
  await store.updateProfile({ onboarded: true });
  await store.updateSettings({ voiceVolume: 0, metronomeEnabled: false });
  const router = createRouter({ root, store, doc, win: { location: { search: "", hash: "" } } });
  t.after(() => router.stop());

  /** Mở một phiên Đặt tay thật (camera chung từ B4/B5), trả về hàm phát khung hình. */
  async function openPlaceHands(variant = "nguoi-lon") {
    let emit;
    store.setActiveVision({
      video: doc.createElement("video"),
      setFrameHandler(handler) { emit = handler; },
      stop() {},
    });
    await router.go("b6-cpr", { module: "cpr", variant, cap: 1, skill: "dat-tay" });
    return (at, signals) => emit({ t: at, person_found: true, signals, compression: noComp });
  }
  async function runPlaceHands(signalsAt, variant) {
    const before = store.getResults().length;
    const emit = await openPlaceHands(variant);
    for (let i = 0; i <= 20 * FPS; i += 1) emit(i / FPS, signalsAt(i / FPS));
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(store.getResults().length, before + 1);
    return store.getLatestResult();
  }
  const skillRow = (id) => root.querySelector(`[data-skill-id="${id}"]`);
  return { doc, root, store, router, openPlaceHands, runPlaceHands, skillRow };
}

const confirmed = { streak: 0, confirmed: true, done: true };
const LEVEL1_DONE = {
  "kiem-tra-phan-ung": confirmed,
  "goi-115": confirmed,
  "ngua-dau-nang-cam": confirmed,
  "thoi-2-hoi": confirmed,
  "dat-tay": { streak: 3, confirmed: false, done: true },
  "ep-dung-nhip": { streak: 3, confirmed: false, done: true },
};

test("Cấp 1: đạt Đặt tay 3 lần liên tiếp thì mở Ép đúng nhịp, tập lại bị trượt cũng không khoá lại", async (t) => {
  const { router, runPlaceHands, skillRow } = await setup(t);
  const openList = () => router.go("a1-1-ky-nang", { module: "cpr", variant: "nguoi-lon" });

  for (let i = 0; i < 2; i += 1) assert.equal((await runPlaceHands(handsOk)).outcome, "pass");
  await openList();
  assert.equal(skillRow("ep-dung-nhip").getAttribute("data-status-kind"), "locked");

  assert.equal((await runPlaceHands(handsOk)).outcome, "pass");
  await openList();
  assert.equal(skillRow("ep-dung-nhip").getAttribute("data-status-kind"), "camera-streak");

  assert.equal((await runPlaceHands(liftOnce)).outcome, "fail");
  await openList();
  assert.equal(skillRow("dat-tay").getAttribute("data-status-kind"), "camera-done");
  assert.equal(skillRow("ep-dung-nhip").getAttribute("data-status-kind"), "camera-streak");
});

test("Cấp 2, Cấp 3 đã mở thì trượt một bài cấp 1 không khoá lại", async (t) => {
  const { store, runPlaceHands } = await setup(t);
  await store.setProgress("cpr", "nguoi-lon", 1, { skills: LEVEL1_DONE });
  assert.equal(evaluateVariantProgress(store, "cpr", "nguoi-lon").levels[2].unlocked, true);

  await runPlaceHands(liftOnce);
  const after = evaluateVariantProgress(store, "cpr", "nguoi-lon");
  assert.equal(after.levels[1].done, true);
  assert.equal(after.levels[2].unlocked, true);
});

test("Trượt giữa chừng khi chưa đủ 3 lần thì chuỗi về 0 và Ép đúng nhịp vẫn khoá", async (t) => {
  const { store, router, runPlaceHands, skillRow } = await setup(t);
  await runPlaceHands(handsOk);
  await runPlaceHands(handsOk);
  await runPlaceHands(liftOnce);
  assert.equal(store.getProgress("cpr", "nguoi-lon", 1).skills["dat-tay"].streak, 0);
  await router.go("a1-1-ky-nang", { module: "cpr", variant: "nguoi-lon" });
  assert.equal(skillRow("ep-dung-nhip").getAttribute("data-status-kind"), "locked");
});

test("Màn Đặt tay chỉ hiện lời nhắc đặt tay, không có vòng nhịp; chưa đo thì chưa báo đúng", async (t) => {
  const { root, openPlaceHands } = await setup(t);
  const emit = await openPlaceHands();
  const ringShown = () => {
    const ring = root.querySelector(".practice-ring");
    return Boolean(ring && !ring.hidden);
  };
  const glyph = () => root.querySelector(".practice__prompt-glyph");
  const prompt = () => root.querySelector(".practice__prompt").textContent;

  assert.equal(ringShown(), false);
  assert.equal(glyph(), null, "chưa có khung hình nào thì không được hiện ✓");
  assert.match(prompt(), /Đặt tay đúng chỗ/);

  emit(0, handsOk());
  emit(0.1, handsOk());
  assert.equal(ringShown(), false);
  assert.equal(glyph()?.getAttribute("data-glyph"), "check");
  assert.doesNotMatch(root.textContent, /lần\/phút/);

  emit(0.2, { hands_on_chest: false, doll_lifted: false });
  assert.equal(ringShown(), false);
  assert.match(prompt(), /Giữ tay trên ngực/);
});

test("Kết quả Đặt tay không nói về nhịp và gợi ý tập lại đúng bài", async (t) => {
  const { root, router, runPlaceHands } = await setup(t);
  await runPlaceHands(handsOk);
  assert.doesNotMatch(root.textContent, /[Nn]hịp/);

  const failed = await runPlaceHands(liftOnce);
  assert.equal(failed.recommendedSkill.skillId, "dat-tay");
  await router.go("b7-ket-qua", { id: failed.id });
  const metrics = root.querySelector('[data-section="metrics"]').textContent;
  assert.match(metrics, /Tay rời ngực/);
  assert.doesNotMatch(metrics, /Nhịp|lần\/phút|Khoảng dừng|Độ sâu/);
  assert.equal(root.querySelectorAll("button").some((b) => b.textContent === "Tập lại kỹ năng này"), false);
});

test("B5 cấp 1 ghi đúng bài và đúng chuỗi đang có, chỉ hứa mở bài sau khi thật sự mở", async (t) => {
  const { root, store, router } = await setup(t);
  const open = (skill) => router.go("b5-muc-tieu", { module: "cpr", variant: "nguoi-lon", cap: 1, skill });
  const setStreak = (skill, streak) => store.setProgress("cpr", "nguoi-lon", 1, {
    skills: { [skill]: { streak, confirmed: false, done: streak >= 3 } },
  });

  await open("dat-tay");
  assert.match(root.textContent, /CPR · Cấp 1 · Đặt tay đúng chỗ/);
  assert.match(root.textContent, /Giữ đúng vị trí 10 giây/);
  assert.match(root.textContent, /0\/3/);
  assert.doesNotMatch(root.textContent, /Ép 30 lần|lần\/phút|mở kỹ năng tiếp theo/);

  await setStreak("dat-tay", 2);
  await open("dat-tay");
  assert.match(root.textContent, /2\/3\. Đạt lần này là mở kỹ năng tiếp theo\./);

  await setStreak("dat-tay", 3);
  await open("dat-tay");
  assert.match(root.textContent, /3\/3/);
  assert.doesNotMatch(root.textContent, /mở kỹ năng tiếp theo/);

  await open("ep-dung-nhip");
  assert.match(root.textContent, /CPR · Cấp 1 · Ép đúng nhịp/);
  assert.match(root.textContent, /Ép 30 lần, 100–120 lần\/phút/);
  assert.match(root.textContent, /0\/3/);
});

test("B5 cấp 3 kể đúng tình huống của biến thể đang tập", async (t) => {
  const { root, store, router } = await setup(t);
  for (const [variant, story, label] of [
    ["nguoi-lon", /Đồng nghiệp gục xuống ở văn phòng/, /Cấp 3 · Người lớn/],
    ["tre-em", /Bé 6 tuổi bất tỉnh ở nhà/, /Cấp 3 · Trẻ em/],
    ["duoi-nuoc", /Bé vừa được vớt lên ở hồ bơi\. Bé không cử động\./, /Cấp 3 · Đuối nước/],
  ]) {
    await store.setProgress("cpr", variant, 3, { state: "current" });
    await router.go("b5-muc-tieu", { module: "cpr", variant, cap: 3, scenario: variant });
    assert.match(root.textContent, story);
    assert.match(root.textContent, label);
    if (variant !== "duoi-nuoc") assert.doesNotMatch(root.textContent, /hồ bơi/);
  }
});

test("Hết 6 phút mà chưa đủ 5 chu kỳ thì chưa đạt và không mở cấp 3", () => {
  const engine = createSessionEngine({ module: "cpr", variant: "nguoi-lon", level: 2 });
  for (let i = 0; i <= 400 * FPS && !engine.getResult(); i += 1) {
    // Nhịp đúng nhưng bộ đếm đứng ở 5 lần: chu kỳ đầu không bao giờ xong.
    engine.onFrame({
      t: i / FPS, person_found: true, signals: handsOk(),
      compression: { active: true, rate_bpm: 110, count: 5, zone: "ok" },
    });
  }
  const result = engine.getResult();
  assert.equal(result.outcome, "fail");
  assert.equal(result.unlockedLevel, null);
  assert.equal(result.steps.at(-1).status, "fail");
});

test("So với lần trước chỉ so cùng cấp và cùng bài", async (t) => {
  const { root, store, router } = await setup(t);
  const metrics = (inTargetPct) => ({ meanRateBpm: 110, inTargetPct, longestPauseSec: 0, handsOffCount: 0 });
  const base = { module: "cpr", variant: "nguoi-lon", outcome: "pass" };
  await store.addSessionResult({ ...base, id: "ep-truoc", level: 1, skillId: "ep-dung-nhip", metrics: metrics(82) });
  await store.addSessionResult({ ...base, id: "cap-2", level: 2, metrics: metrics(76) });
  await store.addSessionResult({ ...base, id: "tay", level: 1, skillId: "dat-tay", metrics: metrics(null) });
  await store.addSessionResult({ ...base, id: "ep-nay", level: 1, skillId: "ep-dung-nhip", metrics: metrics(90) });
  await router.go("b7-ket-qua", { id: "ep-nay" });
  assert.match(root.querySelector('[data-section="comparison"]').textContent, /90% so với 82%/);
});
