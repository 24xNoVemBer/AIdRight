/**
 * Dữ liệu mẫu chuẩn cho Gói 6 — Chế độ Trạm tại Lớp học (C1–C6, 19 tổ hợp id × state).
 * Đối chiếu nguyên văn từ Figma 0R6q7yDNWMyeBdWrxbrrhP (trang MVP – App, khu C: 82:6..92:955)
 * và docs/specs/2026-11-14-ui-ux-mvp-design.md (mục C, D3, D4, D8).
 *
 * Quy tắc bảo mật dữ liệu bắt buộc:
 * - Lớp có học viên dưới 18 tuổi (THPT-A2) tuyệt đối KHÔNG có trường tên thật, chỉ lưu mã số HS-01..HS-09.
 * - Màn C5t (lượt kiểm tra) tuyệt đối KHÔNG có điểm số, kết luận đạt/chưa đạt hay chỉ số đo.
 */

import { SESSION_COPY } from "../session/steps.js";

export const DEFAULT_INSTRUCTOR_PIN = "2468";

/**
 * Cấu hình tiếng bíp riêng theo số thứ tự trạm 1..6 (âm lượng mặc định thấp để các trạm cạnh nhau không lẫn tiếng).
 */
export const STATION_BEEPS = Object.freeze({
  1: Object.freeze({ stationNumber: 1, letter: "A", label: "Bíp A", frequencyHz: 660, defaultVolumePct: 45 }),
  2: Object.freeze({ stationNumber: 2, letter: "B", label: "Bíp B", frequencyHz: 740, defaultVolumePct: 45 }),
  3: Object.freeze({ stationNumber: 3, letter: "C", label: "Bíp C", frequencyHz: 830, defaultVolumePct: 45 }),
  4: Object.freeze({ stationNumber: 4, letter: "D", label: "Bíp D", frequencyHz: 932, defaultVolumePct: 45 }),
  5: Object.freeze({ stationNumber: 5, letter: "E", label: "Bíp E", frequencyHz: 1046, defaultVolumePct: 45 }),
  6: Object.freeze({ stationNumber: 6, letter: "F", label: "Bíp F", frequencyHz: 1174, defaultVolumePct: 45 }),
});

/**
 * Danh mục mã QR giả lập từ màn D4 Buổi học trên web giảng viên.
 */
export const STATION_QR_CODES = Object.freeze({
  "CTD07-TAP": Object.freeze({
    code: "CTD07-TAP",
    classKey: "ctd-07-tap",
    expired: false,
  }),
  "CTD07-KT1": Object.freeze({
    code: "CTD07-KT1",
    classKey: "ctd-07-thi-diem",
    expired: false,
  }),
  "THPTA2-TAP": Object.freeze({
    code: "THPTA2-TAP",
    classKey: "thpt-a2-duoi-18",
    expired: false,
  }),
  "CTD07-TRONG": Object.freeze({
    code: "CTD07-TRONG",
    classKey: "ctd-07-trong",
    expired: false,
  }),
  "CTD07-EXPIRED": Object.freeze({
    code: "CTD07-EXPIRED",
    classKey: "ctd-07-tap",
    expired: true,
  }),
  "QR-HET-HAN": Object.freeze({
    code: "QR-HET-HAN",
    classKey: "ctd-07-tap",
    expired: true,
  }),
});

/**
 * Dữ liệu lớp học và danh sách học viên theo từng kịch bản.
 * Lớp dưới 18 tuổi ("thpt-a2-duoi-18") chỉ chứa `id` và `code` ("HS-01".."HS-09"), không chứa tên học sinh.
 */
export const STATION_CLASSES = Object.freeze({
  "ctd-07-tap": Object.freeze({
    classKey: "ctd-07-tap",
    classCode: "CTĐ-07",
    setupHeaderTitle: "Lớp CTĐ-07 · Buổi Tập",
    sessionKind: "tap",
    sessionTitle: "Buổi Tập",
    isAssessment: false,
    pilot: false,
    under18: false,
    stationCount: 6,
    defaultStationNumber: 2,
    assignmentText: "Bài: CPR cấp 2 · Đuối nước",
    turnPromptTitle: "Ai tập lượt này?",
    module: "cpr",
    variant: "duoi-nuoc",
    level: 2,
    skillId: null,
    prop: "bup-be",
    learners: Object.freeze([
      Object.freeze({ id: "hv-01", displayLabel: "Nguyễn An", tileState: "default", statusText: "Chưa tập", consent: true }),
      Object.freeze({ id: "hv-02", displayLabel: "Trần Bình", tileState: "done", statusText: "Đã xong", consent: true }),
      Object.freeze({ id: "hv-03", displayLabel: "Lê Chi", tileState: "busy", statusText: "Đang tập ở trạm 3", consent: true }),
      Object.freeze({ id: "hv-04", displayLabel: "Phạm Dung", tileState: "default", statusText: "Chưa tập", consent: true }),
      Object.freeze({ id: "hv-05", displayLabel: "Hoàng Giang", tileState: "default", statusText: "Chưa tập", consent: true }),
      Object.freeze({ id: "hv-06", displayLabel: "Vũ Hà", tileState: "done", statusText: "Đã xong", consent: true }),
      Object.freeze({ id: "hv-07", displayLabel: "Đỗ Khánh", tileState: "default", statusText: "Chưa tập", consent: true }),
      Object.freeze({ id: "hv-08", displayLabel: "Bùi Lan", tileState: "default", statusText: "Chưa tập", consent: true }),
      Object.freeze({ id: "hv-09", displayLabel: "Đinh Nga", tileState: "default", statusText: "Chưa tập", consent: true }),
    ]),
  }),

  "ctd-07-thi-diem": Object.freeze({
    classKey: "ctd-07-thi-diem",
    classCode: "CTĐ-07",
    setupHeaderTitle: "Lớp CTĐ-07 · Kiểm tra trước",
    sessionKind: "kiem-tra-truoc",
    sessionTitle: "Kiểm tra trước",
    isAssessment: true,
    pilot: true,
    under18: false,
    stationCount: 6,
    defaultStationNumber: 2,
    assignmentText: "Bài: Kiểm tra trước (lớp thí điểm)",
    turnPromptTitle: "Ai làm bài lượt này?",
    consentNotice:
      "Người chưa có phiếu đồng ý vẫn làm bài được, nhưng kết quả không được ghi vào dữ liệu nghiên cứu.",
    module: "cpr",
    variant: "duoi-nuoc",
    level: 3,
    skillId: null,
    prop: "bup-be",
    learners: Object.freeze([
      Object.freeze({ id: "hv-01", displayLabel: "Nguyễn An", tileState: "default", statusText: "Đã có phiếu đồng ý", consent: true }),
      Object.freeze({ id: "hv-02", displayLabel: "Trần Bình", tileState: "done", statusText: "Đã xong", consent: true }),
      Object.freeze({ id: "hv-03", displayLabel: "Lê Chi", tileState: "consent-missing", statusText: "Chưa có phiếu đồng ý", consent: false }),
      Object.freeze({ id: "hv-04", displayLabel: "Phạm Dung", tileState: "default", statusText: "Đã có phiếu đồng ý", consent: true }),
      Object.freeze({ id: "hv-05", displayLabel: "Hoàng Giang", tileState: "consent-missing", statusText: "Chưa có phiếu đồng ý", consent: false }),
      Object.freeze({ id: "hv-06", displayLabel: "Vũ Hà", tileState: "default", statusText: "Đã có phiếu đồng ý", consent: true }),
    ]),
  }),

  "thpt-a2-duoi-18": Object.freeze({
    classKey: "thpt-a2-duoi-18",
    classCode: "THPT-A2",
    setupHeaderTitle: "Lớp THPT-A2 · Buổi Tập",
    sessionKind: "tap",
    sessionTitle: "Buổi Tập",
    isAssessment: false,
    pilot: false,
    under18: true,
    stationCount: 6,
    defaultStationNumber: 2,
    assignmentText: "Bài: CPR cấp 1 · Ép đúng nhịp",
    turnPromptTitle: "Ai tập lượt này?",
    privacyNotice: "Lớp này chỉ hiện mã số, không hiện tên.",
    module: "cpr",
    variant: "nguoi-lon",
    level: 1,
    skillId: "ep-dung-nhip",
    prop: "bup-be",
    learners: Object.freeze([
      Object.freeze({ id: "hs-01", code: "HS-01", tileState: "default", statusText: "Chưa tập", consent: true }),
      Object.freeze({ id: "hs-02", code: "HS-02", tileState: "done", statusText: "Đã xong", consent: true }),
      Object.freeze({ id: "hs-03", code: "HS-03", tileState: "default", statusText: "Chưa tập", consent: true }),
      Object.freeze({ id: "hs-04", code: "HS-04", tileState: "busy", statusText: "Đang tập ở trạm 3", consent: true }),
      Object.freeze({ id: "hs-05", code: "HS-05", tileState: "default", statusText: "Chưa tập", consent: true }),
      Object.freeze({ id: "hs-06", code: "HS-06", tileState: "default", statusText: "Chưa tập", consent: true }),
      Object.freeze({ id: "hs-07", code: "HS-07", tileState: "done", statusText: "Đã xong", consent: true }),
      Object.freeze({ id: "hs-08", code: "HS-08", tileState: "default", statusText: "Chưa tập", consent: true }),
      Object.freeze({ id: "hs-09", code: "HS-09", tileState: "default", statusText: "Chưa tập", consent: true }),
    ]),
  }),

  "ctd-07-trong": Object.freeze({
    classKey: "ctd-07-trong",
    classCode: "CTĐ-07",
    setupHeaderTitle: "Lớp CTĐ-07 · Buổi Tập",
    sessionKind: "tap",
    sessionTitle: "Buổi Tập",
    isAssessment: false,
    pilot: false,
    under18: false,
    stationCount: 6,
    defaultStationNumber: 2,
    assignmentText: "Bài: CPR cấp 2 · Đuối nước",
    turnPromptTitle: "",
    module: "cpr",
    variant: "duoi-nuoc",
    level: 2,
    skillId: null,
    prop: "bup-be",
    learners: Object.freeze([]),
  }),
});

/**
 * Chuỗi giao diện nguyên văn từ Figma cho C1–C6.
 */
export const GOI6_COPY = Object.freeze({
  c1: Object.freeze({
    backLabel: "Cá nhân",
    scanTitle: "Quét mã của lớp",
    scanFrameHint: "Đưa mã QR vào khung",
    scanSourceHint: "Mã QR nằm trên màn Buổi học của web giảng viên.",
    manualCodeLabel: "Mã của lớp",
    manualCodePlaceholder: "Ví dụ: CTD07-TAP",
    manualSubmitLabel: "Tiếp",
    expiredChip: "Mã QR đã hết hạn",
    expiredMessage: "Xin mã mới từ giảng viên rồi quét lại.",
    rescanLabel: "Quét lại",
    stationQuestion: "Máy này là trạm số mấy?",
    beepCardHeading: "Tiếng bíp của trạm này",
    beepCardBodySuffix:
      "âm lượng thấp. Mỗi trạm một tiếng bíp khác nhau để học viên không nghe nhầm trạm bên cạnh.",
    pinLabel: "Đặt mã PIN để thoát trạm",
    pinPlaceholder: "4 chữ số",
    pinInvalidError: "Mã PIN cần đủ 4 chữ số.",
    qrInvalidError: "Mã lớp không đúng. Xin mã mới từ giảng viên rồi quét lại.",
    setupTips: Object.freeze([
      "Cắm sạc cho máy",
      "Bật ghim màn hình để học viên không thoát nhầm",
    ]),
    nextButton: "Tiếp",
  }),

  c2: Object.freeze({
    titlePrefix: "Thiết lập trạm",
    lead: "Đặt máy và căn chỉnh một lần cho cả buổi. Mỗi lượt sau chỉ kiểm tra nhanh 2 giây.",
    steps: Object.freeze([
      Object.freeze({
        id: "dat-may",
        title: "1. Đặt máy cạnh búp bê tập CPR",
        subtitle: "Chéo 45°, cách khoảng 2 m",
        status: "done",
        statusLabel: "Xong",
      }),
      Object.freeze({
        id: "thu-loa",
        title: "2. Thử loa",
        subtitlePrefix: "Tiếng bíp",
        status: "done",
        statusLabel: "Xong",
      }),
      Object.freeze({
        id: "can-chinh",
        title: "3. Căn chỉnh camera",
        subtitle: "Thấy vai, búp bê trong khung, đủ sáng",
        status: "current",
        statusLabel: "Đang làm",
      }),
    ]),
    ctaLabel: "Bắt đầu căn chỉnh",
  }),

  c3: Object.freeze({
    searchLabel: "Tìm tên",
    searchPlaceholder: "Gõ vài chữ đầu",
    onlinePrefix: "Có mạng",
    offlinePrefix: "Mất mạng",
    pendingSuffix: "kết quả chờ gửi",
    exitLinkLabel: "Thoát trạm (cần PIN)",
    missingNameLink: "Tên chưa có trong danh sách?",
    emptyTitle: "Giảng viên chưa thêm học viên",
    emptyBody: "Nhờ giảng viên thêm danh sách trên web. Màn này tự cập nhật khi có danh sách.",
    tempBackLabel: "Chọn tên",
    tempTitle: "Tên chưa có trong danh sách",
    tempInputLabel: "Tên của bạn",
    tempInputPlaceholder: "Ví dụ: Ngô Minh",
    tempUnder18InputLabel: "Mã số tạm",
    tempUnder18Placeholder: "Ví dụ: HS-10",
    tempInputError: "Nhập tên hoặc mã số để bắt đầu tập.",
    tempHint: "Tên này được lưu tạm. Giảng viên sẽ ghép vào danh sách lớp sau.",
    tempSubmitLabel: "Bắt đầu tập",
    confirmCancelLabel: "Không phải",
    confirmOkLabel: "Đúng, bắt đầu",
  }),

  c4: Object.freeze({
    cancelledTitle: "Đã huỷ lượt",
    cancelledBody: "Không thấy ai trước máy quá 30 giây. Lượt này không được ghi lại.",
    cancelledAutoReturnPrefix: "Tự về màn chọn tên sau",
    cancelledAutoReturnSuffix: "giây",
    cancelledButton: "Về chọn tên",
    assessmentContextPrefix: "Kiểm tra trước · CPR",
    assessmentTimerText: "Đang ghi",
    assessmentSilentPrompt: "Đang ghi lại…",
    assessmentSilentNote: "Bài kiểm tra không có lời nhắc.",
  }),

  c5: Object.freeze({
    syncedTimerText: "Đã gửi về lớp",
    queuedTimerText: "Chờ gửi về lớp",
    failHeading: "Lỗi chính của lượt này",
    passHeading: "Kết quả lượt này",
    defaultFailPrimary: "Tay rời ngực",
    defaultFailCount: "4",
    defaultFailUnit: "lần",
    defaultFailAdvice: "Nên tập lại: ép đúng nhịp. Màn này tự đóng sau 15 giây.",
    defaultPassPrimary: "Nhịp đều, không có lỗi nguy hiểm",
    defaultPassAdvice: "Giữ vững kỹ thuật này. Màn này tự đóng sau 15 giây.",
    nextPersonLabel: "Người tiếp theo",
    notMeLabel: "Không phải tôi",
    bandFail: "CHƯA ĐẠT",
    bandPass: "ĐẠT",
    reassignBackLabel: "Kết quả",
    reassignTitle: "Lượt vừa rồi là của ai?",
    reassignBody: "Chọn đúng tên để kết quả được ghi cho đúng người.",
  }),

  c5t: Object.freeze({
    defaultContextText: "Kiểm tra trước",
    timerText: "Đã ghi",
    prompt: "Đã ghi lại",
    note: "Cảm ơn bạn. Màn này tự đóng sau ít giây.",
    nextPersonLabel: "Người tiếp theo",
    notMeLabel: "Không phải tôi",
  }),

  c6: Object.freeze({
    title: "Thoát chế độ trạm",
    subtitle: "Chỉ giảng viên mới thoát được.",
    pinLabel: "Mã PIN của giảng viên",
    pinPlaceholder: "••••",
    pinWrongError: "Mã PIN chưa đúng.",
    exitButton: "Thoát trạm",
    stayButton: "Ở lại",
    pendingChipPrefix: "Còn",
    pendingChipSuffix: "kết quả chưa gửi",
    pendingBody:
      "Nối mạng để gửi trước khi thoát. Nếu thoát bây giờ, kết quả vẫn nằm trên máy và sẽ gửi khi mở lại trạm của lớp này.",
    retrySendButton: "Thử gửi lại",
    forceExitButton: "Vẫn thoát",
  }),
});

const SEG_CYCLE_2 = Object.freeze(["done", "current", "todo", "todo", "todo"]);
const SEG_ASSESSMENT = Object.freeze(["current", "todo", "todo", "todo", "todo"]);

/**
 * Trạng thái HUD mẫu cho màn C4 (dùng trực tiếp với createB6HudRenderer của Gói 4).
 */
export const C4_HUD_FIXTURES = Object.freeze({
  "dang-ep": Object.freeze({
    screenId: "c4-luot-tap",
    stateKey: "dang-ep",
    figma: "86:587",
    hudMode: "cpr",
    status: "ok",
    contextText: "CPR · Cấp 2 · Ép tim",
    timerPrefix: SESSION_COPY.timerElapsedPrefix,
    timerValue: "1:24",
    timerText: "",
    timerAriaLabel: "Thời gian đã tập 1 phút 24 giây",
    prompt: SESSION_COPY.cprOkPrompt,
    note: "",
    countdownParts: null,
    rateRing: Object.freeze({ visible: true, state: "ok", bpm: 112 }),
    holdTimer: Object.freeze({ visible: false, state: "ok", elapsedText: "", targetText: "" }),
    warning: null,
    danger: null,
    progress: Object.freeze({
      segments: SEG_CYCLE_2,
      current: 2,
      total: 5,
      valueText: "Chu kỳ 2 trên 5",
    }),
    paused: false,
    stopped: false,
    interrupted: false,
    actions: Object.freeze([]),
  }),

  "kiem-tra-ban-dung": Object.freeze({
    screenId: "c4-luot-tap",
    stateKey: "kiem-tra-ban-dung",
    figma: "82:328",
    hudMode: "cpr",
    status: "danger",
    contextText: "Kiểm tra trước · CPR",
    timerPrefix: "",
    timerValue: "",
    timerText: "Đang ghi",
    timerAriaLabel: "Đang ghi bài kiểm tra",
    prompt: SESSION_COPY.dangerLiftCommand,
    note: "",
    countdownParts: null,
    rateRing: Object.freeze({ visible: false, state: "measuring", bpm: null }),
    holdTimer: Object.freeze({ visible: false, state: "ok", elapsedText: "", targetText: "" }),
    warning: null,
    danger: Object.freeze({
      code: "doll_lifted",
      badge: SESSION_COPY.dangerBadge,
      command: SESSION_COPY.dangerLiftCommand,
      reason: SESSION_COPY.dangerLiftReasonCompress,
      note: SESSION_COPY.dangerNote,
    }),
    progress: Object.freeze({
      segments: SEG_ASSESSMENT,
      current: 1,
      total: 5,
      valueText: "Đang làm bài kiểm tra",
    }),
    paused: false,
    stopped: false,
    interrupted: false,
    actions: Object.freeze([]),
  }),

  "kiem-tra-ban-chi-ghi": Object.freeze({
    screenId: "c4-luot-tap",
    stateKey: "kiem-tra-ban-chi-ghi",
    figma: "82:336",
    hudMode: "step",
    status: "measuring",
    contextText: "Kiểm tra trước · CPR",
    timerPrefix: "",
    timerValue: "",
    timerText: "Đang ghi",
    timerAriaLabel: "Đang ghi bài kiểm tra",
    prompt: "Đang ghi lại…",
    note: "Bài kiểm tra không có lời nhắc.",
    countdownParts: null,
    rateRing: Object.freeze({ visible: false, state: "measuring", bpm: null }),
    holdTimer: Object.freeze({ visible: false, state: "ok", elapsedText: "", targetText: "" }),
    warning: null,
    danger: null,
    progress: Object.freeze({
      segments: SEG_ASSESSMENT,
      current: 1,
      total: 5,
      valueText: "Đang làm bài kiểm tra",
    }),
    paused: false,
    stopped: false,
    interrupted: false,
    actions: Object.freeze([]),
  }),
});

/**
 * Danh sách 6 học viên hiển thị ở trạng thái tĩnh `C5 · không phải tôi` (Figma 92:900).
 */
export const C5_REASSIGN_LEARNERS = Object.freeze([
  Object.freeze({ id: "hv-01", displayLabel: "Nguyễn An", tileState: "default", statusText: "Chưa tập" }),
  Object.freeze({ id: "hv-02", displayLabel: "Trần Bình", tileState: "default", statusText: "Chưa tập" }),
  Object.freeze({ id: "hv-03", displayLabel: "Lê Chi", tileState: "default", statusText: "Chưa tập" }),
  Object.freeze({ id: "hv-04", displayLabel: "Phạm Dung", tileState: "default", statusText: "Chưa tập" }),
  Object.freeze({ id: "hv-05", displayLabel: "Hoàng Giang", tileState: "default", statusText: "Chưa tập" }),
  Object.freeze({ id: "hv-06", displayLabel: "Vũ Hà", tileState: "default", statusText: "Chưa tập" }),
]);

export default {
  DEFAULT_INSTRUCTOR_PIN,
  STATION_BEEPS,
  STATION_QR_CODES,
  STATION_CLASSES,
  GOI6_COPY,
  C4_HUD_FIXTURES,
  C5_REASSIGN_LEARNERS,
};
