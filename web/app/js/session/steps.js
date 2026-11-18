/**
 * Cấu hình quy trình bước tập cho CPR và Cầm máu theo biến thể & cấp (Đợt 1).
 * Nguồn chữ nguyên văn: Figma 0R6q7yDNWMyeBdWrxbrrhP (80:187..80:411, 79:143..79:311, 149:741..151:753)
 * và docs/specs/2026-11-14-ui-ux-mvp-design.md (mục B6, B6x và Phụ lục).
 */

export const VARIANT_LABELS = Object.freeze({
  "duoi-nuoc": "Đuối nước",
  "nguoi-lon": "Người lớn",
  "tre-em": "Trẻ em",
  "mac-dinh": "",
});

export const MODULE_SHORT_LABELS = Object.freeze({
  cpr: "CPR",
  "cam-mau": "Cầm máu",
});

export const SESSION_COPY = Object.freeze({
  timerElapsedPrefix: "Đã tập",
  timerPausedPrefix: "Tạm dừng",
  timerStoppedText: "Đã dừng",
  timerInterruptedText: "Gián đoạn",
  timerThermalText: "Tạm dừng",

  cprMeasuringPrompt: "Bắt đầu ép",
  cprOkPrompt: "Tốt, giữ nhịp",
  cprSlowPrompt: "Ép nhanh hơn",
  cprSlowBand: "NHỊP CHẬM",
  cprFastPrompt: "Ép chậm hơn",
  cprFastBand: "NHANH",
  cprHandsOffPrompt: "Giữ tay trên ngực",
  cprHandsOffBand: "TAY RỜI NGỰC",
  cprPlaceHandsPrompt: "Đặt tay đúng chỗ",

  cprBreathPrompt: "Thổi 2 hơi",
  cprBreathNote: "Tiếng bíp tạm dừng khi thổi",

  bleedHoldPrompt: "Giữ chặt, đừng mở khăn",
  bleedPlaceClothPrompt: "Đặt khăn đúng lên vết thương",
  bleedPalmPressPrompt: "Ép bằng cả lòng bàn tay",
  bleedAddClothPrompt: "Khăn thấm thì đặt thêm khăn",

  level3SilentPrompt: "Thực hiện theo tình huống",

  dangerBadge: "LỖI NGUY HIỂM",
  dangerNote: "Phiên tạm dừng cho đến khi sửa xong",

  dangerLiftCommand: "Đặt nạn nhân nằm xuống!",
  dangerLiftReasonCompress: "Bé cần được ép tim ngay",
  dangerLiftReasonPreStep: "Bé cần được thổi ngạt ngay",
  dangerLiftResultLabel: "Nhấc nạn nhân lên khỏi sàn",
  dangerLiftShortLabel: "nhấc nạn nhân lên",
  dangerLiftTimelineLabel: "Nhấc nạn nhân lên",

  dangerLongPauseCommand: "Bắt đầu ép",
  dangerLongPauseReason: "Dừng ép quá 10 giây ngoài lúc thổi",
  dangerLongPauseResultLabel: "Dừng ép quá 10 giây ngoài lúc thổi",
  dangerLongPauseShortLabel: "dừng ép quá 10 giây",

  dangerSkippedCommand: "Bắt đầu ép",
  dangerSkippedReason: "Bé cần được ép tim ngay",
  dangerSkippedResultLabel: "Bỏ qua ép tim",
  dangerSkippedShortLabel: "bỏ qua ép tim",

  dangerBleedLiftCommand: "Ép lại ngay, đừng mở khăn!",
  dangerBleedLiftReason: "Máu chưa cầm thì chưa được buông tay",
  dangerBleedLiftResultLabel: "Nhấc tay trước khi hết giờ",
  dangerBleedLiftShortLabel: "nhấc tay sớm",

  dangerBleedOffTargetCommand: "Đặt khăn đúng lên vết thương",
  dangerBleedOffTargetReason: "Máu chưa cầm thì chưa được buông tay",
  dangerBleedOffTargetResultLabel: "Ép lệch chỗ quá 5 giây",
  dangerBleedOffTargetShortLabel: "ép lệch chỗ",

  resolvedNote: "Lỗi vẫn được ghi vào kết quả",

  outOfFramePrompt: "Tôi không thấy bạn",
  outOfFrameNote:
    "Quay lại trước máy để tập tiếp. Bước ra khỏi khung cũng là cách tạm dừng.",

  stoppedPrompt: "Phiên đã dừng",
  stoppedNote: "Không thấy người quá 30 giây",
  stoppedResumeLabel: "Tập tiếp",
  stoppedExitLabel: "Thoát",

  interruptedPrompt: "Phiên bị gián đoạn",
  interruptedDefaultReason: "Có cuộc gọi đến",
  interruptedNote: "Có cuộc gọi đến. Lần tập này không tính là chưa đạt.",
  interruptedRestartLabel: "Tập lại từ đầu",
  interruptedExitLabel: "Thoát",

  thermalPrompt: "Tạm dừng một chút",
  thermalNote:
    "Để máy nghỉ khoảng 1 phút. Khi máy nóng, kết quả đo nhịp có thể lệch.",
  thermalBand: "MÁY ĐANG NÓNG",
});

/**
 * Định dạng số giây không âm sang chuỗi đồng hồ M:SS (ví dụ 84 -> "1:24").
 * @param {number} totalSeconds
 * @returns {string}
 */
export function formatClockSec(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

/**
 * Định dạng nhãn trợ năng đọc rõ phút và giây cho đồng hồ phiên tập.
 * @param {string} prefix
 * @param {number} totalSeconds
 * @returns {string}
 */
export function formatTimerAria(prefix, totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  const base = prefix === "Tạm dừng" ? "Thời gian tạm dừng" : "Thời gian đã tập";
  if (mins > 0) {
    return `${base} ${mins} phút ${secs} giây`;
  }
  return `${base} ${secs} giây`;
}

/**
 * Dựng câu chú thích đếm ngược cho bước tự xác nhận (Figma 80:276).
 * @param {number} remainingSec
 * @returns {{ before: string, secText: string, after: string, fullText: string }}
 */
export function formatSelfConfirmCountdown(remainingSec) {
  const sec = Math.max(1, Math.ceil(Number(remainingSec) || 1));
  const secText = String(sec);
  const before = "Sang bước sau trong ";
  const after = " giây. Kết quả ghi “chưa chấm”.";
  return {
    before,
    secText,
    after,
    fullText: `${before}${secText}${after}`,
  };
}

function makeSelfConfirmStep(id, label, barLabel, prompt, resumeLabel, durationSec = 10) {
  return {
    id,
    kind: "self-confirm",
    label,
    barLabel,
    prompt,
    resumeLabel,
    durationSec,
  };
}

/**
 * Sinh danh sách bước chuẩn cho phiên tập theo module, biến thể, cấp và kỹ năng lẻ.
 * @param {{
 *   module?: "cpr" | "cam-mau",
 *   variant?: "duoi-nuoc" | "nguoi-lon" | "tre-em" | "mac-dinh",
 *   level?: 1 | 2 | 3,
 *   skillId?: string | null,
 *   selfConfirmSec?: number,
 *   breathDurationSec?: number
 * }} [config]
 */
export function buildSessionProtocol(config = {}) {
  const moduleId = config.module === "cam-mau" ? "cam-mau" : "cpr";
  const level = config.level === 3 ? 3 : config.level === 2 ? 2 : 1;
  const selfConfirmSec =
    typeof config.selfConfirmSec === "number" && config.selfConfirmSec > 0
      ? config.selfConfirmSec
      : 10;
  const breathDurationSec =
    typeof config.breathDurationSec === "number" && config.breathDurationSec > 0
      ? config.breathDurationSec
      : 6;

  if (moduleId === "cam-mau") {
    const variant = "mac-dinh";
    const skillId = config.skillId || (level === 1 ? "giu-ep-60-giay" : null);

    if (level === 1) {
      if (skillId === "dat-khan") {
        return {
          module: "cam-mau",
          variant,
          level: 1,
          skillId,
          silentPrompts: false,
          steps: [
            {
              id: "dat-khan",
              kind: "bleed-hold",
              label: "Đặt khăn đúng lên vết thương",
              barLabel: "Đặt khăn",
              prompt: SESSION_COPY.bleedPlaceClothPrompt,
              resumeLabel: "đặt khăn",
              targetHoldSec: 5,
            },
          ],
        };
      }
      if (skillId === "ep-long-ban-tay") {
        return {
          module: "cam-mau",
          variant,
          level: 1,
          skillId,
          silentPrompts: false,
          steps: [
            {
              id: "ep-long-ban-tay",
              kind: "bleed-hold",
              label: "Ép bằng cả lòng bàn tay",
              barLabel: "Giữ ép",
              prompt: SESSION_COPY.bleedPalmPressPrompt,
              resumeLabel: "giữ ép",
              targetHoldSec: 5,
            },
          ],
        };
      }
      // Mặc định Cấp 1 Cầm máu: khớp Figma 80:370 & 79:274 (3 bước, bước cuối giữ ép 60 giây)
      return {
        module: "cam-mau",
        variant,
        level: 1,
        skillId: "giu-ep-60-giay",
        silentPrompts: false,
        steps: [
          {
            id: "dat-khan",
            kind: "bleed-hold",
            label: "Đặt khăn đúng lên vết thương",
            barLabel: "Đặt khăn",
            prompt: SESSION_COPY.bleedPlaceClothPrompt,
            resumeLabel: "đặt khăn",
            targetHoldSec: 5,
          },
          {
            id: "ep-long-ban-tay",
            kind: "bleed-hold",
            label: "Ép bằng cả lòng bàn tay",
            barLabel: "Giữ ép",
            prompt: SESSION_COPY.bleedPalmPressPrompt,
            resumeLabel: "giữ ép",
            targetHoldSec: 5,
          },
          {
            id: "giu-ep-60-giay",
            kind: "bleed-hold",
            label: "Giữ ép 60 giây",
            barLabel: "Giữ ép",
            prompt: SESSION_COPY.bleedHoldPrompt,
            resumeLabel: "giữ ép",
            targetHoldSec: 60,
          },
        ],
      };
    }

    if (level === 2) {
      // Spec Phụ lục Cầm máu Cấp 2: Gọi 115 -> Đặt khăn -> Ép một lòng bàn tay -> Giữ 2 phút -> đặt thêm khăn -> giữ tiếp
      return {
        module: "cam-mau",
        variant,
        level: 2,
        skillId: null,
        silentPrompts: false,
        steps: [
          makeSelfConfirmStep(
            "goi-115",
            "Gọi 115",
            "Gọi 115",
            "Gọi 115",
            "gọi 115",
            selfConfirmSec
          ),
          {
            id: "dat-khan",
            kind: "bleed-hold",
            label: "Đặt khăn đúng lên vết thương",
            barLabel: "Đặt khăn",
            prompt: SESSION_COPY.bleedPlaceClothPrompt,
            resumeLabel: "đặt khăn",
            targetHoldSec: 5,
          },
          {
            id: "ep-long-ban-tay",
            kind: "bleed-hold",
            label: "Ép bằng cả lòng bàn tay",
            barLabel: "Giữ ép",
            prompt: SESSION_COPY.bleedPalmPressPrompt,
            resumeLabel: "giữ ép",
            targetHoldSec: 5,
          },
          {
            id: "giu-ep-2-phut",
            kind: "bleed-hold",
            label: "Giữ ép liên tục",
            barLabel: "Giữ ép",
            prompt: SESSION_COPY.bleedHoldPrompt,
            resumeLabel: "giữ ép",
            targetHoldSec: 120,
          },
          makeSelfConfirmStep(
            "dat-them-khan",
            "Khăn thấm thì đặt thêm khăn",
            "Đặt thêm khăn",
            SESSION_COPY.bleedAddClothPrompt,
            "giữ ép",
            selfConfirmSec
          ),
        ],
      };
    }

    // Cấp 3 Cầm máu: giữ 3 phút, không có lời nhắc, chỉ dừng khi gặp lỗi nguy hiểm
    return {
      module: "cam-mau",
      variant,
      level: 3,
      skillId: null,
      silentPrompts: true,
      steps: [
        {
          id: "giu-ep-3-phut",
          kind: "bleed-hold",
          label: "Giữ ép liên tục",
          barLabel: "Tình huống",
          prompt: SESSION_COPY.bleedHoldPrompt,
          resumeLabel: "giữ ép",
          targetHoldSec: 180,
        },
      ],
    };
  }

  // Module CPR
  const variant =
    config.variant === "nguoi-lon" || config.variant === "tre-em"
      ? config.variant
      : "duoi-nuoc";

  if (level === 1) {
    const skillId = config.skillId === "dat-tay" ? "dat-tay" : "ep-dung-nhip";
    if (skillId === "dat-tay") {
      return {
        module: "cpr",
        variant,
        level: 1,
        skillId,
        silentPrompts: false,
        steps: [
          {
            id: "dat-tay",
            kind: "cpr-place-hands",
            label: "Đặt tay đúng chỗ",
            barLabel: "Đặt tay đúng chỗ",
            prompt: SESSION_COPY.cprPlaceHandsPrompt,
            resumeLabel: "đặt tay",
            targetHoldSec: 10,
          },
        ],
      };
    }

    return {
      module: "cpr",
      variant,
      level: 1,
      skillId: "ep-dung-nhip",
      silentPrompts: false,
      steps: [
        {
          id: "ep-dung-nhip",
          kind: "cpr-compressions",
          label: "Ép đúng nhịp",
          barLabel: "Ép đúng nhịp",
          breathBarLabel: "Thổi hơi",
          resumeLabel: "ép tim",
          cycles: 1,
          compressionsPerCycle: 30,
          breathsPerCycle: 0,
          breathDurationSec: 0,
        },
      ],
    };
  }

  const preSteps =
    variant === "duoi-nuoc"
      ? [
          makeSelfConfirmStep(
            "kiem-tra-phan-ung",
            "Kiểm tra phản ứng",
            "Kiểm tra phản ứng",
            "Kiểm tra phản ứng và nhịp thở",
            "kiểm tra phản ứng",
            selfConfirmSec
          ),
          makeSelfConfirmStep(
            "goi-115",
            "Gọi 115",
            "Gọi 115",
            "Gọi 115",
            "gọi 115",
            selfConfirmSec
          ),
          makeSelfConfirmStep(
            "ngua-dau-nang-cam",
            "Ngửa đầu nâng cằm",
            "Ngửa đầu",
            "Ngửa đầu, nâng cằm",
            "ngửa đầu",
            selfConfirmSec
          ),
          makeSelfConfirmStep(
            "5-hoi-thoi-dau",
            "5 hơi thổi đầu",
            "Thổi hơi",
            "Thổi 5 hơi",
            "thổi hơi",
            selfConfirmSec
          ),
        ]
      : [
          makeSelfConfirmStep(
            "kiem-tra-phan-ung",
            "Kiểm tra phản ứng",
            "Kiểm tra phản ứng",
            "Kiểm tra phản ứng và nhịp thở",
            "kiểm tra phản ứng",
            selfConfirmSec
          ),
          makeSelfConfirmStep(
            "goi-115",
            "Gọi 115",
            "Gọi 115",
            "Gọi 115",
            "gọi 115",
            selfConfirmSec
          ),
        ];

  return {
    module: "cpr",
    variant,
    level,
    skillId: null,
    silentPrompts: level === 3,
    steps: [
      ...preSteps,
      {
        id: "ep-tim-30-2",
        kind: "cpr-compressions",
        label: "Ép tim 30 : 2, 5 chu kỳ",
        barLabel: "Ép tim",
        breathBarLabel: "Thổi hơi",
        resumeLabel: "ép tim",
        cycles: 5,
        compressionsPerCycle: 30,
        breathsPerCycle: 2,
        breathDurationSec,
      },
    ],
  };
}

/**
 * Dựng chuỗi tiêu đề trên thanh trên B6 (ví dụ: "CPR · Cấp 2 · Ép tim", "Cầm máu · Cấp 1 · Giữ ép").
 * @param {{ module: string, variant: string, level: number }} protocol
 * @param {string} stepBarLabel
 * @returns {string}
 */
export function buildTopBarContext(protocol, stepBarLabel) {
  const modLabel = MODULE_SHORT_LABELS[protocol.module] || "CPR";
  if (protocol.level === 3 && protocol.module === "cpr") {
    const varLabel = VARIANT_LABELS[protocol.variant] || "Đuối nước";
    return `${modLabel} · Cấp 3 · ${varLabel}`;
  }
  return `${modLabel} · Cấp ${protocol.level} · ${stepBarLabel}`;
}
