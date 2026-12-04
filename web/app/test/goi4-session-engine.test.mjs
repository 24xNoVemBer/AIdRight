import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { createStore } from "../js/core/store.js";
import {
  FAKE_SCENARIO_NAMES,
  createFakeVision,
  createSessionAudio,
  createSessionEngine,
} from "../js/session/index.js";
import { RateMeter } from "../../vision/rate.js";
import { armSignal, dollLifted } from "../../vision/pose.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VISION_TEST_DIR = path.resolve(__dirname, "../../vision/test");

const FORBIDDEN_STATE_KEYS = new Set([
  "count",
  "compressionCount",
  "rawCount",
  "cycleCompressionCount",
  "breathCount",
  "breaths",
]);

function assertNoCompressionOrBreathLeak(viewState, contextLabel = "") {
  const visit = (obj, trail) => {
    if (!obj || typeof obj !== "object") {
      return;
    }
    if (Array.isArray(obj)) {
      obj.forEach((item, i) => visit(item, `${trail}[${i}]`));
      return;
    }
    for (const [k, v] of Object.entries(obj)) {
      assert.equal(
        FORBIDDEN_STATE_KEYS.has(k),
        false,
        `${contextLabel}: Phát hiện trường bị cấm "${k}" tại ${trail}.${k}`
      );
      if (typeof v === "string") {
        assert.equal(
          v.includes("lần ép"),
          false,
          `${contextLabel}: Chuỗi "${v}" tại ${trail}.${k} chứa "lần ép"`
        );
        assert.equal(
          v.includes("hơi thổi"),
          false,
          `${contextLabel}: Chuỗi "${v}" tại ${trail}.${k} chứa "hơi thổi"`
        );
        assert.equal(
          /\/\s*30\b/.test(v),
          false,
          `${contextLabel}: Chuỗi "${v}" tại ${trail}.${k} chứa mẫu số "/ 30"`
        );
      } else {
        visit(v, `${trail}.${k}`);
      }
    }
  };
  visit(viewState, "state");

  // Lời nhắc chính luôn là một chuỗi đơn nhất không rỗng
  assert.equal(typeof viewState.prompt, "string");
  assert.ok(viewState.prompt.length > 0, `${contextLabel}: prompt không được rỗng`);
  assert.equal(Array.isArray(viewState.progress?.segments), true);
  assert.equal(viewState.progress.segments.length, 5);
}

function runFakeScenario(scenario, { durationSec = 25, fullProtocol = false } = {}) {
  let fake = null;
  const states = [];

  const isBleed = scenario === "dang-giu" || scenario === "nhac-tay";
  const engine = createSessionEngine({
    module: isBleed ? "cam-mau" : "cpr",
    variant: isBleed ? "mac-dinh" : "duoi-nuoc",
    level: isBleed ? 1 : 2,
    initialStepIndex: fullProtocol ? 0 : isBleed ? 2 : 4,
    previousResult: { metrics: { inTargetPct: 71 } },
    onResetCycleCount: () => fake?.meter.resetCount(),
    onResetMeter: () => fake?.meter.reset(),
  });

  fake = createFakeVision({
    scenario,
    onFrame: (msg) => {
      const st = engine.onFrame(msg);
      assertNoCompressionOrBreathLeak(st, scenario);
      states.push(st);
    },
    onInterrupt: (reason) => {
      const st = engine.interrupt(reason);
      assertNoCompressionOrBreathLeak(st, `${scenario}:interrupt`);
      states.push(st);
    },
  });

  fake.runForSeconds(durationSec);
  return { engine, states, result: engine.getResult() };
}

test("Bộ máy phiên tập chạy thuần Node khi không có DOM (document === undefined)", () => {
  assert.equal(typeof globalThis.document, "undefined");
  assert.ok(FAKE_SCENARIO_NAMES.length >= 7);
});

test("Kịch bản đúng nhịp: hoàn tất 5 chu kỳ, tiến độ CHỈ nhảy khi xong chu kỳ và sinh SessionResult Đạt", async () => {
  const { states, result } = runFakeScenario("dung-nhip", { durationSec: 120 });

  assert.ok(result, "Phải sinh SessionResult khi hoàn thành 5 chu kỳ");
  assert.equal(result.outcome, "pass");
  assert.equal(result.metrics.depth, "chưa đo");
  assert.equal(result.metrics.meanRateBpm, 112);
  assert.equal(result.metrics.inTargetPct, 100);
  assert.equal(result.metrics.handsOffCount, 0);
  assert.equal(result.unlockedLevel, 3);
  assert.equal(result.comparisonText, "Nhịp đều hơn: 100% so với 71%.");
  assert.equal(result.steps.length, 5);
  assert.equal(result.steps[0].status, "unscored");
  assert.equal(result.steps[3].status, "unscored");
  assert.equal(result.steps[4].status, "ok");

  // Kiểm tra chuỗi trạng thái đi qua: đang đo -> đúng nhịp -> thổi hơi -> chu kỳ tiếp theo
  const uniqueKeys = [];
  for (const s of states) {
    if (uniqueKeys[uniqueKeys.length - 1] !== s.stateKey) {
      uniqueKeys.push(s.stateKey);
    }
  }
  assert.equal(uniqueKeys[0], "dang-do");
  assert.equal(uniqueKeys.includes("dung-nhip"), true);
  assert.equal(uniqueKeys.includes("thoi-hoi"), true);

  // Kiểm tra viền tiến độ 5 đoạn: số đoạn "done" chỉ tăng từng nấc 0 -> 1 -> 2 -> 3 -> 4 -> 5 ngay sau pha thổi hơi
  let prevDoneCount = 0;
  for (let i = 0; i < states.length; i += 1) {
    const doneCount = states[i].progress.segments.filter((x) => x === "done").length;
    assert.ok(
      doneCount >= prevDoneCount,
      "Số đoạn tiến độ đã xong không bao giờ được lùi"
    );
    if (doneCount > prevDoneCount && doneCount < 5) {
      // Thời điểm nhảy tiến độ bắt buộc phải là ngay lúc kết thúc pha thổi hơi của chu kỳ trước
      assert.equal(doneCount - prevDoneCount, 1);
      assert.equal(states[i - 1].stateKey, "thoi-hoi");
    }
    prevDoneCount = doneCount;
  }
  assert.equal(prevDoneCount, 5);

  const store = createStore();
  const saved = await store.addSessionResult(result);
  assert.equal(saved.outcome, "pass");
  assert.equal(store.getProgress("cpr", "duoi-nuoc", 3).state, "current");
});

test("Mọi kịch bản cảnh báo (chậm, nhanh, tay rời ngực, máy nóng) ẩn ngay khi sửa xong, TUYỆT ĐỐI không có 'đã sửa'", () => {
  // 1. Nhịp chậm
  const slowRun = runFakeScenario("cham", { durationSec: 14 });
  assert.equal(
    slowRun.states.some(
      (s) =>
        s.stateKey === "cham" &&
        s.warning?.label === "NHỊP CHẬM" &&
        s.prompt === "Ép nhanh hơn"
    ),
    true
  );
  assert.equal(
    slowRun.states.some((s) => s.stateKey === "da-sua" || s.status === "resolved"),
    false,
    "Cảnh báo chậm không được có trạng thái đã sửa"
  );

  // 2. Nhịp nhanh (Han chốt 18/11: "Ép chậm hơn" + dải "NHANH")
  const fastRun = runFakeScenario("nhanh", { durationSec: 14 });
  assert.equal(
    fastRun.states.some(
      (s) =>
        s.stateKey === "nhanh" &&
        s.warning?.label === "NHANH" &&
        s.prompt === "Ép chậm hơn"
    ),
    true
  );
  assert.equal(
    fastRun.states.some((s) => s.stateKey === "da-sua" || s.status === "resolved"),
    false,
    "Cảnh báo nhanh không được có trạng thái đã sửa"
  );

  // 3. Tay rời ngực
  const handsRun = runFakeScenario("tay-roi-nguc", { durationSec: 13 });
  const handsWarnIdx = handsRun.states.findIndex((s) => s.stateKey === "tay-roi-nguc");
  assert.ok(handsWarnIdx > 0);
  assert.equal(handsRun.states[handsWarnIdx].warning?.label, "TAY RỜI NGỰC");
  assert.equal(handsRun.states[handsWarnIdx].prompt, "Giữ tay trên ngực");

  const afterHandsFixed = handsRun.states
    .slice(handsWarnIdx)
    .find((s) => s.stateKey !== "tay-roi-nguc");
  assert.ok(afterHandsFixed);
  assert.equal(afterHandsFixed.stateKey, "dung-nhip");
  assert.equal(afterHandsFixed.warning, null);
  assert.equal(
    handsRun.states.some((s) => s.stateKey === "da-sua" || s.status === "resolved"),
    false,
    "Cảnh báo tay rời ngực không được có trạng thái đã sửa"
  );

  // 4. Máy nóng (tụt tốc độ khung hình kéo dài -> MÁY ĐANG NÓNG -> hồi phục ngay không qua đã sửa)
  const thermalRun = runFakeScenario("may-nong", { durationSec: 15 });
  assert.equal(
    thermalRun.states.some(
      (s) =>
        s.stateKey === "may-nong" &&
        s.warning?.label === "MÁY ĐANG NÓNG" &&
        s.prompt === "Tạm dừng một chút"
    ),
    true
  );
  assert.equal(
    thermalRun.states.some((s) => s.stateKey === "da-sua" || s.status === "resolved"),
    false,
    "Cảnh báo máy nóng không được có trạng thái đã sửa"
  );
  const finishedThermal = thermalRun.engine.finishNow();
  assert.equal(finishedThermal.fps.throttled, true);
});

test("Lỗi nguy hiểm (nhấc nạn nhân, bỏ qua ép tim, dừng ép > 10s; Cầm máu không còn) dừng phiên, qua 'đã sửa' 1,5s và kết quả Chưa đạt", () => {
  // 1. Nhấc nạn nhân trên CPR
  const liftRun = runFakeScenario("nhac-nan-nhan", { durationSec: 130 });
  const dangerIdx = liftRun.states.findIndex((s) => s.stateKey === "loi-nguy-hiem");
  assert.ok(dangerIdx > 0);
  assert.equal(liftRun.states[dangerIdx].status, "danger");
  assert.equal(
    liftRun.states[dangerIdx].danger?.command,
    "Đặt nạn nhân nằm xuống!"
  );
  assert.equal(
    liftRun.states[dangerIdx].danger?.reason,
    "",
    "Biến thể duoi-nuoc: ẩn lời 'Bé …' (V1) cho đến khi MED-01 duyệt"
  );

  // Ngay sau khi hạ nạn nhân đủ 1 giây -> bắt buộc sang "đã sửa" ("Tốt. Tiếp tục ép tim")
  const resolvedIdx = liftRun.states.findIndex(
    (s, i) => i > dangerIdx && s.stateKey === "da-sua"
  );
  assert.ok(resolvedIdx > dangerIdx, "Sau lỗi nguy hiểm phải hiện trạng thái đã sửa");
  assert.equal(liftRun.states[resolvedIdx].status, "resolved");
  assert.equal(liftRun.states[resolvedIdx].prompt, "Tốt. Tiếp tục ép tim");

  // Sau 1,5 giây đã sửa thì quay lại ép tim
  const resumedIdx = liftRun.states.findIndex(
    (s, i) => i > resolvedIdx && s.stateKey === "dung-nhip"
  );
  assert.ok(resumedIdx > resolvedIdx);

  // Dù hoàn tất cả 5 chu kỳ sau khi sửa, có lỗi nguy hiểm thì kết quả bắt buộc là "fail"
  assert.ok(liftRun.result);
  assert.equal(liftRun.result.outcome, "fail");
  assert.equal(liftRun.result.dangerErrors.length, 1);
  assert.equal(liftRun.result.dangerErrors[0].code, "doll_lifted");
  assert.ok(liftRun.result.dangerErrors[0].resolvedAfterSec >= 3);

  // 2. Bỏ qua ép tim (> 10s không bắt đầu ép)
  const skipRun = runFakeScenario("bo-qua-ep-tim", { durationSec: 18 });
  assert.equal(
    skipRun.states.some(
      (s) =>
        s.status === "danger" && s.danger?.code === "skipped_compressions"
    ),
    true
  );
  assert.equal(
    skipRun.states.some((s) => s.stateKey === "da-sua"),
    true
  );

  // 3. Dừng ép quá 10 giây ngoài lúc thổi
  const pauseDangerRun = runFakeScenario("dung-ep-lau", { durationSec: 20 });
  assert.equal(
    pauseDangerRun.states.some(
      (s) => s.status === "danger" && s.danger?.code === "long_pause"
    ),
    true
  );
  assert.equal(
    pauseDangerRun.states.some((s) => s.stateKey === "da-sua"),
    true
  );

  // 4. Cầm máu không dùng AI (Owner duyệt 04/12): tín hiệu "nhấc tay" kiểu camera không còn gây lỗi
  //    nguy hiểm; không có tín hiệu cảm ứng thì chạy theo đồng hồ và tự kết thúc, nhấc tay "chưa đo"
  //    (plan mục 8; chi tiết: cam-mau-khong-ai.test.mjs).
  const bleedLiftRun = runFakeScenario("nhac-tay", { durationSec: 90 });
  assert.equal(bleedLiftRun.states.some((s) => s.status === "danger"), false);
  assert.equal(bleedLiftRun.states.some((s) => s.stateKey === "tu-danh-gia"), false);
  assert.ok(bleedLiftRun.result, "phiên phải tự kết thúc, không treo");
  assert.equal(bleedLiftRun.result.metrics.liftCount, null);
});

test("Quy trình đầy đủ bước 1–4 tự xác nhận (10s -> chưa chấm), mất khung (> 2s / > 30s) và gián đoạn (không tính chưa đạt)", async () => {
  // 1. Quy trình đầy đủ Cấp 2 Đuối nước: 4 bước tự xác nhận × 10 giây -> Bước 5 ép tim
  const fullRun = runFakeScenario("quy-trinh", {
    durationSec: 45,
    fullProtocol: true,
  });
  const seenStepIds = [];
  for (const s of fullRun.states) {
    if (seenStepIds[seenStepIds.length - 1] !== s.step.id) {
      seenStepIds.push(s.step.id);
    }
  }
  assert.deepEqual(seenStepIds.slice(0, 5), [
    "kiem-tra-phan-ung",
    "goi-115",
    "ngua-dau-nang-cam",
    "5-hoi-thoi-dau",
    "ep-tim-30-2",
  ]);

  // 2. Mất khung > 2 giây tạm dừng, quay lại trước 30 giây thì tự tiếp tục
  const outRun = runFakeScenario("mat-khung", { durationSec: 14 });
  const pausedIdx = outRun.states.findIndex((s) => s.stateKey === "mat-khung");
  assert.ok(pausedIdx > 0);
  assert.equal(outRun.states[pausedIdx].paused, true);
  assert.equal(outRun.states[pausedIdx].prompt, "Tôi không thấy bạn");
  const backIdx = outRun.states.findIndex(
    (s, i) => i > pausedIdx && s.stateKey === "dung-nhip"
  );
  assert.ok(backIdx > pausedIdx);

  // 3. Mất người > 30 giây sang "Phiên đã dừng", bấm "Tập tiếp" chạy lại
  const stopRun = runFakeScenario("da-dung", { durationSec: 36 });
  const lastStopState = stopRun.states[stopRun.states.length - 1];
  assert.equal(lastStopState.stateKey, "da-dung");
  assert.equal(lastStopState.stopped, true);
  assert.equal(lastStopState.prompt, "Phiên đã dừng");
  assert.equal(lastStopState.actions.length, 2);
  const resumedState = stopRun.engine.resumeFromStopped();
  assert.equal(resumedState.stopped, false);

  // 4. Phiên bị gián đoạn -> outcome === "interrupted", không tính là chưa đạt
  const intRun = runFakeScenario("gian-doan", { durationSec: 10 });
  assert.ok(intRun.result);
  assert.equal(intRun.result.outcome, "interrupted");
  assert.equal(intRun.result.interruptionReason, "Có cuộc gọi đến");

  const store = createStore();
  await store.setProgress("cpr", "duoi-nuoc", 2, { pct: 60, state: "current" });
  await store.addSessionResult(intRun.result);
  assert.equal(store.getProgress("cpr", "duoi-nuoc", 2).pct, 60);
  assert.equal(
    store.getResults({ includeInterrupted: false }).length,
    0,
    "Phiên gián đoạn không được lọc vào danh sách đạt/chưa đạt"
  );
});

test("Đối chiếu trực tiếp dữ liệu thật từ web/vision/test/*.json (chỉ đọc) qua RateMeter & dollLifted vào bộ máy phiên tập", () => {
  const fx = JSON.parse(
    fs.readFileSync(path.join(VISION_TEST_DIR, "fixtures.json"), "utf8")
  );
  const clip09 = JSON.parse(
    fs.readFileSync(path.join(VISION_TEST_DIR, "clip09.json"), "utf8")
  );
  const liftFx = JSON.parse(
    fs.readFileSync(path.join(VISION_TEST_DIR, "lift.json"), "utf8")
  );

  function feedWristSeries(tArr, yArr, t0 = -Infinity, t1 = Infinity) {
    const meter = new RateMeter();
    const eng = createSessionEngine({
      module: "cpr",
      variant: "duoi-nuoc",
      level: 1,
      skillId: "ep-dung-nhip",
      onResetCycleCount: () => meter.resetCount(),
    });
    const keys = new Set();
    for (let i = 0; i < tArr.length; i += 1) {
      if (tArr[i] < t0 || tArr[i] > t1) {
        continue;
      }
      const c = meter.push(tArr[i], yArr[i], false);
      const st = eng.onFrame({
        t: tArr[i],
        person_found: yArr[i] !== null,
        signals: { doll_lifted: false, hands_on_chest: true },
        compression: c,
      });
      assertNoCompressionOrBreathLeak(st, "vision-fixture");
      keys.add(st.stateKey);
    }
    return { keys, finalMeter: meter.finish() };
  }

  // Clip 09 (~110 bpm): phải nhận diện đúng nhịp
  const run09 = feedWristSeries(clip09.t, clip09.y);
  assert.equal(run09.keys.has("dung-nhip"), true);

  // Clip 03 (~89 bpm): phải bật cảnh báo chậm
  const clip03 = fx.clips.find((c) => c.clip === "03.mp4");
  const run03 = feedWristSeries(clip03.t, clip03.y, clip03.t0, clip03.t1);
  assert.equal(run03.keys.has("cham"), true);

  // Clip 08 (~146 bpm): phải bật cảnh báo nhanh
  const clip08 = fx.clips.find((c) => c.clip === "08.mp4");
  const run08 = feedWristSeries(clip08.t, clip08.y, clip08.t0, clip08.t1);
  assert.equal(run08.keys.has("nhanh"), true);

  // Dữ liệu khớp xương nhấc gối (lift.json): đoạn "nhac" phải bắt lỗi nguy hiểm, đoạn "khong" 0 báo nhầm
  function feedLiftRows(rows) {
    const arm = {
      axis: 0,
      dirs: [],
      hist: [],
      offSince: null,
      liftSince: null,
      hips: [],
    };
    const eng = createSessionEngine({
      module: "cpr",
      variant: "duoi-nuoc",
      level: 2,
      initialStepIndex: 0,
    });
    let sawDanger = false;
    for (const [t, v] of rows) {
      if (!v) {
        if (arm.liftSince != null && t - arm.liftSince < 0.4) {
          arm.liftSince = null;
        }
        continue;
      }
      const lm = [];
      liftFx.idx.forEach((idx, k) => {
        lm[idx] = {
          x: v[3 * k],
          y: v[3 * k + 1],
          visibility: v[3 * k + 2],
        };
      });
      armSignal(t, lm, arm, liftFx.aspect);
      const lifted = dollLifted(t, lm, arm, liftFx.aspect) === true;
      const st = eng.onFrame({
        t,
        person_found: true,
        signals: { doll_lifted: lifted, hands_on_chest: true },
        compression: { active: false, rate_bpm: null, count: 0, zone: null },
      });
      if (st.status === "danger" && st.danger?.code === "doll_lifted") {
        sawDanger = true;
      }
    }
    return sawDanger;
  }

  assert.equal(feedLiftRows(liftFx.nhac), true);
  assert.equal(feedLiftRows(liftFx.khong), false);
});

test("Bộ điều phối âm thanh: bíp 110 lần/phút qua WebAudio (nhỏ lại khi đọc lời nhắc) và chọn giọng vi-VN cho speechSynthesis", () => {
  const createdGains = [];
  const createdOscs = [];

  class MockAudioContext {
    constructor() {
      this.state = "running";
      this.currentTime = 1.0;
      this.destination = {};
    }
    createOscillator() {
      const osc = {
        type: "sine",
        frequency: { value: 0, setValueAtTime(v) { this.value = v; } },
        connect() {},
        start() { this.started = true; },
        stop() { this.stopped = true; },
      };
      createdOscs.push(osc);
      return osc;
    }
    createGain() {
      const g = {
        peak: 0,
        gain: {
          setValueAtTime() {},
          linearRampToValueAtTime(v) { g.peak = v; },
          exponentialRampToValueAtTime() {},
        },
        connect() {},
      };
      createdGains.push(g);
      return g;
    }
    close() {
      return Promise.resolve();
    }
  }

  const spokenUtterances = [];
  let cancelCalls = 0;
  const mockSynth = {
    getVoices() {
      return [
        { name: "English", lang: "en-US" },
        { name: "Vietnamese", lang: "vi-VN" },
      ];
    },
    cancel() {
      cancelCalls += 1;
    },
    speak(u) {
      spokenUtterances.push(u);
      if (u.onstart) {
        u.onstart();
      }
    },
  };

  class MockUtterance {
    constructor(text) {
      this.text = text;
    }
  }

  let intervalTick = null;
  let intervalDelay = 0;
  const speakingChanges = [];

  const audio = createSessionAudio({
    metronomeEnabled: true,
    voiceVolume: 80,
    rateWarnDelayMs: 3000,
    repeatCooldownMs: 10000,
    AudioContextClass: MockAudioContext,
    speechSynth: mockSynth,
    SpeechUtteranceClass: MockUtterance,
    setIntervalFn: (fn, ms) => {
      intervalTick = fn;
      intervalDelay = ms;
      return 1;
    },
    clearIntervalFn: () => {
      intervalTick = null;
    },
    onSpeakingChange: (sp) => speakingChanges.push(sp),
  });

  assert.equal(audio.bpm, 110);
  assert.equal(audio.intervalMs, Math.round(60000 / 110));

  // 1. Trạng thái đúng nhịp: bật bíp 110 bpm và đọc đúng chữ "Tốt, giữ nhịp" bằng giọng vi-VN
  audio.syncState(
    {
      stateKey: "dung-nhip",
      status: "ok",
      step: { id: "ep-tim-30-2" },
      metronomeActive: true,
      speechText: "Tốt, giữ nhịp",
    },
    1000
  );
  assert.equal(audio.isMetronomeRunning(), true);
  assert.equal(intervalDelay, Math.round(60000 / 110));
  assert.equal(createdOscs[0].frequency.value, 880);
  assert.equal(spokenUtterances.length, 1);
  assert.equal(spokenUtterances[0].text, "Tốt, giữ nhịp");
  assert.equal(spokenUtterances[0].lang, "vi-VN");
  assert.equal(spokenUtterances[0].voice?.lang, "vi-VN");
  assert.equal(audio.isSpeaking(), true);

  // Đang đọc lời nhắc thì tiếng bíp kế tiếp phải được giảm nhỏ xuống 25%
  const normalPeak = createdGains[0].peak;
  intervalTick();
  const duckedPeak = createdGains[1].peak;
  assert.ok(duckedPeak < normalPeak * 0.3);

  // Kết thúc câu đọc -> gain về mức bình thường
  spokenUtterances[0].onend();
  assert.equal(audio.isSpeaking(), false);

  // 2. Cảnh báo nhịp chậm: dưới 3 giây chưa đọc, đủ 3 giây mới đọc "Ép nhanh hơn"
  audio.syncState(
    {
      stateKey: "cham",
      status: "warn",
      warning: { code: "slow", label: "NHỊP CHẬM" },
      step: { id: "ep-tim-30-2" },
      metronomeActive: true,
      speechText: "Ép nhanh hơn",
    },
    2000
  );
  assert.equal(spokenUtterances.length, 1);

  audio.syncState(
    {
      stateKey: "cham",
      status: "warn",
      warning: { code: "slow", label: "NHỊP CHẬM" },
      step: { id: "ep-tim-30-2" },
      metronomeActive: true,
      speechText: "Ép nhanh hơn",
    },
    5200
  );
  assert.equal(spokenUtterances.length, 2);
  assert.equal(spokenUtterances[1].text, "Ép nhanh hơn");

  // 3. Lỗi nguy hiểm: tắt tiếng bíp ngay, ngắt câu cũ (cancel) và đọc ngay mệnh lệnh khẩn
  audio.syncState(
    {
      stateKey: "loi-nguy-hiem",
      status: "danger",
      danger: { code: "doll_lifted" },
      step: { id: "ep-tim-30-2" },
      metronomeActive: false,
      speechText: "Đặt nạn nhân nằm xuống!",
    },
    5500
  );
  assert.equal(audio.isMetronomeRunning(), false);
  assert.ok(cancelCalls >= 1);
  assert.equal(spokenUtterances[2].text, "Đặt nạn nhân nằm xuống!");

  audio.destroy();
  assert.deepEqual(speakingChanges.includes(true), true);
  assert.equal(audio.isSpeaking(), false);
});
