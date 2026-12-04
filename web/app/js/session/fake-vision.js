/**
 * Bộ phát tín hiệu giả (fake vision) theo đúng hợp đồng JSON 15 Hz của web/vision.
 * Không phụ thuộc DOM; dùng chung cho cả kiểm thử tự động trên Node và chạy thời gian thực
 * trên trình duyệt qua tham số #/b6-cpr?fake=<kịch-bản>.
 */

export const FAKE_SCENARIO_NAMES = Object.freeze([
  "dung-nhip",
  "cham",
  "nhanh",
  "tay-roi-nguc",
  "nhac-nan-nhan",
  "mat-khung",
  "da-dung",
  "gian-doan",
  "may-nong",
  "bo-qua-ep-tim",
  "dung-ep-lau",
  "quy-trinh",
  "dang-giu",
  "nhac-tay",
]);

export function isFakeVisionRequested(value) {
  return String(value ?? "").trim() !== "" && value !== false && value !== "0" && value !== "false";
}

function makeVisionMessage(t, overrides = {}) {
  const personFound =
    overrides.person_found !== undefined ? Boolean(overrides.person_found) : true;
  const rawSignals = overrides.signals || {};
  const rawComp = overrides.compression || {};
  const rawDebug = overrides.debug || {};

  const wrists = personFound
    ? rawDebug.wrists || [
        { x: 0.49, y: 0.62 },
        { x: 0.52, y: 0.62 },
      ]
    : [];

  return {
    t: Math.round(t * 1000) / 1000,
    person_found: personFound,
    doll_found: overrides.doll_found ?? null,
    signals: {
      doll_lifted: personFound ? (rawSignals.doll_lifted ?? false) : (rawSignals.doll_lifted ?? null),
      hands_on_chest: personFound ? (rawSignals.hands_on_chest ?? true) : null,
      head_tilted: rawSignals.head_tilted ?? null,
      mouth_to_mouth: rawSignals.mouth_to_mouth ?? null,
      object_in_mouth: rawSignals.object_in_mouth ?? null,
      ...(rawSignals.hand_lifted !== undefined
        ? { hand_lifted: Boolean(rawSignals.hand_lifted) }
        : {}),
      ...(rawSignals.off_target !== undefined
        ? { off_target: Boolean(rawSignals.off_target) }
        : {}),
    },
    compression: {
      active: Boolean(rawComp.active),
      rate_bpm: rawComp.rate_bpm !== undefined ? rawComp.rate_bpm : null,
      count: typeof rawComp.count === "number" ? rawComp.count : 0,
      zone: rawComp.zone !== undefined ? rawComp.zone : null,
    },
    debug: {
      wrists,
      shoulders_visible: personFound ? (rawDebug.shoulders_visible ?? true) : false,
      raw_bpm:
        rawDebug.raw_bpm !== undefined
          ? rawDebug.raw_bpm
          : rawComp.rate_bpm ?? null,
    },
  };
}

/**
 * Chuẩn hoá tên kịch bản từ tham số URL ?fake=...
 * @param {string} rawName
 * @param {"cpr" | "cam-mau"} [defaultModule]
 */
export function resolveScenarioMeta(rawName = "dung-nhip", defaultModule = "cpr") {
  const key = String(rawName || "").trim().toLowerCase();
  const aliasMap = {
    "1": defaultModule === "cam-mau" ? "dang-giu" : "dung-nhip",
    ok: "dung-nhip",
    slow: "cham",
    fast: "nhanh",
    "hands-off": "tay-roi-nguc",
    lift: "nhac-nan-nhan",
    "loi-nguy-hiem": defaultModule === "cam-mau" ? "nhac-tay" : "nhac-nan-nhan",
    "out-of-frame": "mat-khung",
    stopped: "da-dung",
    interrupted: "gian-doan",
    thermal: "may-nong",
    "cam-mau-dang-giu": "dang-giu",
    "cam-mau-nhac-tay": "nhac-tay",
  };
  const scenario = aliasMap[key] || (FAKE_SCENARIO_NAMES.includes(key) ? key : "dung-nhip");
  const isBleed = scenario === "dang-giu" || scenario === "nhac-tay";

  // Mặc định các kịch bản tập trung thao tác ép bắt đầu ngay ở bước Ép tim (bước cuối)
  // để người mở #/b6-cpr?fake=... thấy phản hồi thời gian thực ngay lập tức.
  // Riêng kịch bản "quy-trinh" chạy trọn từ Bước 1 tự xác nhận -> Ép tim 5 chu kỳ.
  const startsAtCompression = !isBleed && scenario !== "quy-trinh";

  return {
    scenario,
    module: isBleed ? "cam-mau" : "cpr",
    level: isBleed ? 1 : 2,
    variant: isBleed ? "mac-dinh" : "duoi-nuoc",
    startsAtCompression,
  };
}

/**
 * Khởi tạo bộ phát tín hiệu giả có cùng giao diện điều khiển với createVision() của web/vision.
 * @param {{
 *   scenario?: string,
 *   fps?: number,
 *   speed?: number,
 *   maxDurationSec?: number,
 *   onFrame?: (msg: object) => void,
 *   onInterrupt?: (reason: string) => void,
 *   setIntervalFn?: typeof setInterval,
 *   clearIntervalFn?: typeof clearInterval
 * }} [options]
 */
export function createFakeVision(options = {}) {
  const meta = resolveScenarioMeta(options.scenario || "dung-nhip");
  const scenario = meta.scenario;
  const baseFps = options.fps && options.fps > 0 ? options.fps : 15;
  const speed = options.speed && options.speed > 0 ? options.speed : 1;
  const onFrame = typeof options.onFrame === "function" ? options.onFrame : () => {};
  const onInterrupt =
    typeof options.onInterrupt === "function" ? options.onInterrupt : null;
  const setTimer = options.setIntervalFn || globalThis.setInterval;
  const clearTimer = options.clearIntervalFn || globalThis.clearInterval;

  let simT = 0;
  let compressionAccum = 0;
  let compressionCount = 0;
  let breathUntilT = -Infinity;
  let interruptFired = false;
  let timerId = null;

  const meter = {
    resetCount() {
      if (compressionCount >= 30 && (scenario === "dung-nhip" || scenario === "quy-trinh")) {
        breathUntilT = simT + 6.0;
      }
      compressionCount = 0;
      compressionAccum = 0;
    },
    reset() {
      compressionAccum = 0;
    },
  };

  function advanceCompression(dt, bpm, active = true, handsOnChest = true) {
    if (!active || !handsOnChest || bpm <= 0) {
      return;
    }
    compressionAccum += (bpm / 60) * dt;
    while (compressionAccum >= 1) {
      compressionAccum -= 1;
      compressionCount += 1;
    }
  }

  function computeNextDt() {
    // Kịch bản máy nóng: từ giây 3 đến giây 10 tốc độ khung hình tụt xuống ~6 fps để kích hoạt cảnh báo FPS
    if (scenario === "may-nong" && simT >= 3 && simT < 10) {
      return 1 / 6;
    }
    return 1 / baseFps;
  }

  function buildFrameAt(t, dt) {
    // 1. Kịch bản Cầm máu: giữ ép liên tục
    if (scenario === "dang-giu") {
      return makeVisionMessage(t, {
        person_found: true,
        signals: {
          hands_on_chest: true,
          hand_lifted: false,
          off_target: false,
        },
        compression: { active: false, rate_bpm: null, count: 0, zone: null },
      });
    }

    // 2. Kịch bản Cầm máu: nhấc tay sớm ở giây 4..6,5 rồi ép lại liên tục >= 1 giây
    if (scenario === "nhac-tay") {
      const lifted = t >= 4.0 && t < 6.5;
      return makeVisionMessage(t, {
        person_found: true,
        signals: {
          hands_on_chest: !lifted,
          hand_lifted: lifted,
          off_target: false,
        },
        compression: { active: false, rate_bpm: null, count: 0, zone: null },
      });
    }

    // 3. Kịch bản Quy trình đầy đủ Cấp 2 Đuối nước (40 giây bước 1–4 + 5 chu kỳ ép tim 112 bpm)
    if (scenario === "quy-trinh") {
      if (t < 40.2) {
        return makeVisionMessage(t, {
          person_found: true,
          signals: { hands_on_chest: false, doll_lifted: false },
          compression: { active: false, rate_bpm: null, count: 0, zone: null },
        });
      }
      const inBreath = t < breathUntilT;
      if (!inBreath) {
        advanceCompression(dt, 112, true, true);
      }
      const measured = compressionCount >= 5;
      return makeVisionMessage(t, {
        person_found: true,
        signals: { hands_on_chest: !inBreath, doll_lifted: false },
        compression: {
          active: !inBreath,
          rate_bpm: !inBreath && measured ? 112 : null,
          count: compressionCount,
          zone: !inBreath && measured ? "ok" : null,
        },
      });
    }

    // 4. Kịch bản Đúng nhịp (5 chu kỳ chuẩn 112 bpm -> kết thúc Đạt)
    if (scenario === "dung-nhip") {
      const inBreath = t < breathUntilT;
      if (!inBreath) {
        advanceCompression(dt, 112, true, true);
      }
      const measured = compressionCount >= 5;
      return makeVisionMessage(t, {
        person_found: true,
        signals: { hands_on_chest: !inBreath, doll_lifted: false },
        compression: {
          active: !inBreath,
          rate_bpm: !inBreath && measured ? 112 : null,
          count: compressionCount,
          zone: !inBreath && measured ? "ok" : null,
        },
      });
    }

    // 5. Kịch bản Nhịp chậm (đang đo -> đúng nhịp 112 -> chậm 92 bpm -> về đúng nhịp 112, không qua "đã sửa")
    if (scenario === "cham") {
      let bpm = 112;
      let zone = "ok";
      if (t >= 5.0 && t < 11.0) {
        bpm = 92;
        zone = "slow";
      }
      advanceCompression(dt, bpm, true, true);
      const measured = compressionCount >= 5;
      return makeVisionMessage(t, {
        person_found: true,
        signals: { hands_on_chest: true, doll_lifted: false },
        compression: {
          active: true,
          rate_bpm: measured ? bpm : null,
          count: compressionCount,
          zone: measured ? zone : null,
        },
      });
    }

    // 6. Kịch bản Nhịp nhanh (đang đo -> đúng nhịp 112 -> nhanh 131 bpm -> về đúng nhịp 112, không qua "đã sửa")
    if (scenario === "nhanh") {
      let bpm = 112;
      let zone = "ok";
      if (t >= 5.0 && t < 11.0) {
        bpm = 131;
        zone = "fast";
      }
      advanceCompression(dt, bpm, true, true);
      const measured = compressionCount >= 5;
      return makeVisionMessage(t, {
        person_found: true,
        signals: { hands_on_chest: true, doll_lifted: false },
        compression: {
          active: true,
          rate_bpm: measured ? bpm : null,
          count: compressionCount,
          zone: measured ? zone : null,
        },
      });
    }

    // 7. Kịch bản Tay rời ngực (đúng nhịp -> rời tay ở 5..9s -> đặt tay lại ở 9s, ẩn cảnh báo ngay)
    if (scenario === "tay-roi-nguc") {
      const handsOff = t >= 5.0 && t < 9.0;
      advanceCompression(dt, 112, !handsOff, !handsOff);
      const measured = compressionCount >= 5 || t >= 3.0;
      return makeVisionMessage(t, {
        person_found: true,
        signals: { hands_on_chest: !handsOff, doll_lifted: false },
        compression: {
          active: !handsOff,
          rate_bpm: measured ? 112 : null,
          count: compressionCount,
          zone: measured ? "ok" : null,
        },
      });
    }

    // 8. Kịch bản Nhấc nạn nhân (lỗi nguy hiểm phủ đỏ ở 5..8s -> hạ xuống 1s -> "đã sửa" 1,5s -> ép tiếp)
    if (scenario === "nhac-nan-nhan") {
      const lifted = t >= 5.0 && t < 8.0;
      const settling = t >= 8.0 && t < 9.2;
      const canCompress = !lifted && !settling;
      if (canCompress) {
        advanceCompression(dt, 112, true, true);
      }
      const measured = compressionCount >= 5;
      return makeVisionMessage(t, {
        person_found: true,
        signals: {
          doll_lifted: lifted,
          hands_on_chest: !lifted,
        },
        compression: {
          active: canCompress,
          rate_bpm: canCompress && measured ? 112 : null,
          count: compressionCount,
          zone: canCompress && measured ? "ok" : null,
        },
      });
    }

    // 9. Kịch bản Mất khung (> 2s ở 4..9s tạm dừng "Tôi không thấy bạn" -> 9s quay lại chạy tiếp)
    if (scenario === "mat-khung") {
      const missing = t >= 4.0 && t < 9.0;
      if (!missing) {
        advanceCompression(dt, 112, true, true);
      }
      const measured = compressionCount >= 5;
      return makeVisionMessage(t, {
        person_found: !missing,
        signals: {
          doll_lifted: missing ? null : false,
          hands_on_chest: missing ? null : true,
        },
        compression: {
          active: !missing,
          rate_bpm: !missing && measured ? 112 : null,
          count: compressionCount,
          zone: !missing && measured ? "ok" : null,
        },
      });
    }

    // 10. Kịch bản Đã dừng (mất khung kéo dài > 30s -> chuyển sang "Phiên đã dừng")
    if (scenario === "da-dung") {
      const missing = t >= 3.5;
      if (!missing) {
        advanceCompression(dt, 112, true, true);
      }
      const measured = compressionCount >= 5;
      return makeVisionMessage(t, {
        person_found: !missing,
        signals: {
          doll_lifted: missing ? null : false,
          hands_on_chest: missing ? null : true,
        },
        compression: {
          active: !missing,
          rate_bpm: !missing && measured ? 112 : null,
          count: compressionCount,
          zone: !missing && measured ? "ok" : null,
        },
      });
    }

    // 11. Kịch bản Bỏ qua ép tim (> 10s không bắt đầu ép -> phủ đỏ lỗi nguy hiểm -> ép lại để sửa)
    if (scenario === "bo-qua-ep-tim") {
      const started = t >= 12.0;
      if (started) {
        advanceCompression(dt, 112, true, true);
      }
      const measured = compressionCount >= 5;
      return makeVisionMessage(t, {
        person_found: true,
        signals: { hands_on_chest: started, doll_lifted: false },
        compression: {
          active: started,
          rate_bpm: started && measured ? 112 : null,
          count: compressionCount,
          zone: started && measured ? "ok" : null,
        },
      });
    }

    // 12. Kịch bản Dừng ép quá 10 giây (ép 5s -> dừng 11s -> phủ đỏ -> ép lại để sửa)
    if (scenario === "dung-ep-lau") {
      const pausedTooLong = t >= 5.0 && t < 16.0;
      if (!pausedTooLong) {
        advanceCompression(dt, 112, true, true);
      }
      const measured = compressionCount >= 5;
      return makeVisionMessage(t, {
        person_found: true,
        signals: { hands_on_chest: !pausedTooLong, doll_lifted: false },
        compression: {
          active: !pausedTooLong,
          rate_bpm: !pausedTooLong && measured ? 112 : null,
          count: compressionCount,
          zone: !pausedTooLong && measured ? "ok" : null,
        },
      });
    }

    // 13. Kịch bản Gián đoạn (ép bình thường tới 5s thì có cuộc gọi đến)
    if (scenario === "gian-doan") {
      advanceCompression(dt, 112, true, true);
      const measured = compressionCount >= 5;
      return makeVisionMessage(t, {
        person_found: true,
        signals: { hands_on_chest: true, doll_lifted: false },
        compression: {
          active: true,
          rate_bpm: measured ? 112 : null,
          count: compressionCount,
          zone: measured ? "ok" : null,
        },
      });
    }

    // 14. Kịch bản Máy nóng (tốc độ khung hình giảm ở computeNextDt() trong đoạn 3..10s rồi hồi phục)
    advanceCompression(dt, 112, true, true);
    const measured = compressionCount >= 5;
    return makeVisionMessage(t, {
      person_found: true,
      signals: { hands_on_chest: true, doll_lifted: false },
      compression: {
        active: true,
        rate_bpm: measured ? 112 : null,
        count: compressionCount,
        zone: measured ? "ok" : null,
      },
    });
  }

  function step() {
    const dt = computeNextDt();
    const currentT = simT;
    const msg = buildFrameAt(currentT, dt);
    simT += dt;

    if (scenario === "gian-doan" && !interruptFired && currentT >= 5.0) {
      interruptFired = true;
      if (onInterrupt) {
        onInterrupt("Có cuộc gọi đến");
      }
      return msg;
    }

    onFrame(msg);
    return msg;
  }

  function runForSeconds(durationSec) {
    const targetEnd = simT + Math.max(0, Number(durationSec) || 0);
    const emitted = [];
    while (simT <= targetEnd + 1e-6) {
      emitted.push(step());
      if (interruptFired) {
        break;
      }
    }
    return emitted;
  }

  function start() {
    if (timerId !== null || typeof setTimer !== "function") {
      return;
    }
    const intervalMs = Math.max(16, Math.round(1000 / (baseFps * speed)));
    timerId = setTimer(() => {
      const dt = computeNextDt();
      // Khi kịch bản máy nóng đang ở đoạn FPS thấp, điều chỉnh nhịp phát thực tế tương ứng
      if (scenario === "may-nong" && dt > 1 / baseFps + 0.01) {
        step();
        return;
      }
      step();
    }, intervalMs);
  }

  function stop() {
    if (timerId !== null && typeof clearTimer === "function") {
      clearTimer(timerId);
      timerId = null;
    }
  }

  function close() {
    stop();
  }

  return {
    meta,
    meter,
    step,
    runForSeconds,
    start,
    stop,
    close,
    async attach() {
      start();
    },
    getCurrentTime() {
      return simT;
    },
  };
}

export default createFakeVision;
