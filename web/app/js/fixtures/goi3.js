/**
 * Dữ liệu mẫu chuẩn Figma cho Gói 3 — Chuẩn bị phiên tập & Căn chỉnh (B1–B5).
 * Mọi chuỗi hiển thị lấy nguyên văn từ Figma xuất sẵn (79:6..79:131, 80:59..80:162) và Spec mục 5.
 */

export const B1_DAO_CU_FIXTURES = Object.freeze({
  cpr: {
    module: "cpr",
    figma: "79:6",
    backLabel: "Ép đúng nhịp",
    title: "Bạn tập trên gì?",
    selectedProp: "goi",
    lastProp: "goi",
    lastSelectedBadge: "Lần trước bạn chọn",
    activeSelectedBadge: "Đang chọn",
    options: [
      {
        id: "bup-be",
        propKind: "Búp bê tập CPR",
        title: "Búp bê tập CPR",
        subtitle: "Giống người thật nhất",
      },
      {
        id: "goi",
        propKind: "Gối",
        title: "Gối",
        subtitle: "Dùng khi tập CPR người lớn",
      },
      {
        id: "thu-bong",
        propKind: "Thú bông",
        title: "Thú bông",
        subtitle: "Dùng khi tập CPR trẻ em",
      },
    ],
    note: "App chưa đo độ sâu ép trên bất kỳ đạo cụ nào. Không bao giờ ép tim lên người thật.",
    card: null,
    ctaLabel: "Tiếp",
  },
  "cam-mau": {
    module: "cam-mau",
    figma: "79:29",
    backLabel: "Đặt khăn đúng chỗ",
    title: "Bạn tập với gì?",
    selectedProp: "khan",
    lastProp: null,
    lastSelectedBadge: "Lần trước bạn chọn",
    activeSelectedBadge: "Đang chọn",
    options: [
      {
        id: "khan",
        propKind: "Khăn sạch",
        title: "Khăn sạch",
        subtitle: "Khăn mặt hoặc khăn tay",
      },
      {
        id: "ao",
        propKind: "Áo hoặc vải sạch",
        title: "Áo hoặc vải sạch",
        subtitle: "Khi không có khăn",
      },
    ],
    note: null,
    card: {
      title: "Làm dấu vết thương",
      body: "Dán một mẩu băng dính lên cẳng tay của bạn. App dùng dấu này để biết bạn ép có đúng chỗ không.",
    },
    ctaLabel: "Tiếp",
  },
});

export const B2_DAT_MAY_FIXTURES = Object.freeze({
  cpr: {
    mode: "guide",
    module: "cpr",
    figma: "79:50",
    backLabel: "Chọn đạo cụ",
    title: "Đặt điện thoại",
    illustrationType: "Đặt máy CPR",
    figureCaption: "Máy đặt chéo 45° so với gối, bên phải bạn, cách khoảng 2 m",
    figureCaptionLeft: "Máy đặt chéo 45° so với gối, bên trái bạn, cách khoảng 2 m",
    bullets: [
      "Cao ngang thắt lưng (0,8–1,2 m)",
      "Cách bạn khoảng 2 m",
      "Thấy được cả hai vai và cái gối",
    ],
    noteRight: "Theo tay thuận: Phải. Đổi trong Cài đặt phiên tập.",
    noteLeft: "Theo tay thuận: Trái. Đổi trong Cài đặt phiên tập.",
    ctaLabel: "Đã đặt xong · thử loa",
  },
  "cam-mau": {
    mode: "guide",
    module: "cam-mau",
    figma: "79:67",
    backLabel: "Chọn đạo cụ",
    title: "Đặt điện thoại",
    illustrationType: null,
    pictogramKind: "đặt máy",
    figureCaption: "Máy dựng trên bàn, cách khoảng 1 m, nhìn thấy hai tay",
    bullets: [
      "Ngồi cạnh bàn, đặt cẳng tay lên bàn",
      "Máy cách bạn khoảng 1 m",
      "Thấy được hai bàn tay và dấu vết thương",
    ],
    noteRight: null,
    noteLeft: null,
    ctaLabel: "Đã đặt xong · thử loa",
  },
  "loa-dang-tat": {
    mode: "muted",
    figma: "79:83",
    backLabel: "Chọn đạo cụ",
    title: "Đặt điện thoại",
    chipStatus: "warn",
    chipLabel: "Không nghe thấy tiếng bíp?",
    body: "Điện thoại đang ở chế độ im lặng hoặc âm lượng quá nhỏ. Gạt nút im lặng và tăng âm lượng, vì khi tập bạn nghe lời nhắc là chính.",
    primaryLabel: "Thử loa lại",
    secondaryLabel: "Tôi nghe rõ rồi",
    secondaryKind: "text",
  },
  "pin-yeu": {
    mode: "battery",
    figma: "79:98",
    backLabel: "Chọn đạo cụ",
    title: "Đặt điện thoại",
    chipStatus: "warn",
    batteryPct: 24,
    chipPrefix: "Pin còn",
    body: "Cắm sạc trước khi tập để máy không tắt giữa chừng.",
    primaryLabel: "Đã cắm sạc",
    secondaryLabel: "Vẫn tiếp tục",
    secondaryKind: "secondary",
  },
});

export const B3_XOAY_NGANG_FIXTURES = Object.freeze({
  "xoay-ngang": {
    mode: "rotate",
    figma: "79:113",
    pictogramKind: "xoay",
    figureCaption: "Xoay ngang điện thoại trên chân máy",
    title: "Xoay ngang điện thoại",
    body: "Từ đây màn hình nằm ngang. Bạn không cần chạm vào máy nữa.",
  },
  "tai-bo-nhan-dien": {
    mode: "download",
    figma: "79:122",
    title: "Đang chuẩn bị",
    body: "Lần đầu cần tải phần nhận diện tư thế, khoảng 9 MB. Những lần sau không cần mạng.",
    pct: 50,
    loadedMbText: "4,5",
    totalMbText: "9",
    progressPrefix: "Đã tải",
    progressUnit: "MB",
  },
  "loi-mang": {
    mode: "offline",
    figma: "79:131",
    title: "Không tải được",
    chipStatus: "warn",
    chipLabel: "Mất kết nối mạng",
    body: "Kiểm tra Wi-Fi hoặc 4G rồi thử lại. Chỉ cần tải một lần.",
    retryLabel: "Thử lại",
  },
});

export const B4_CAN_CHINH_FIXTURES = Object.freeze({
  "chua-dat": {
    module: "cpr",
    figma: "80:59",
    contextText: "CPR · Chuẩn bị",
    timerText: "Căn chỉnh",
    locked: false,
    frameLabel: "Đặt gối vào khung này",
    privacyLabel: "Hình từ camera (không lưu)",
    conditions: [
      { id: "shoulders", met: false, label: "Chưa thấy hai vai" },
      { id: "prop", met: true, label: "Gối nằm trong khung" },
      { id: "light", met: true, label: "Đủ sáng" },
    ],
    prompt: "Lùi máy ra một chút, tôi chưa thấy vai bạn",
  },
  "dang-khoa": {
    module: "cpr",
    figma: "80:84",
    contextText: "CPR · Chuẩn bị",
    timerText: "Căn chỉnh",
    locked: true,
    frameLabel: "Đã khoá vị trí gối",
    privacyLabel: "Hình từ camera (không lưu)",
    conditions: [
      { id: "shoulders", met: true, label: "Thấy hai vai" },
      { id: "prop", met: true, label: "Gối nằm trong khung" },
      { id: "light", met: true, label: "Đủ sáng" },
    ],
    prompt: "Giữ nguyên… Đã khoá vị trí",
  },
  "cam-mau": {
    module: "cam-mau",
    figma: "80:109",
    contextText: "Cầm máu · Chuẩn bị",
    timerText: "Căn chỉnh",
    locked: false,
    frameLabel: "Đặt cẳng tay vào khung này",
    privacyLabel: "Hình từ camera (không lưu)",
    conditions: [
      {
        id: "hands",
        met: true,
        label: "Thấy hai bàn tay",
        metLabel: "Thấy hai bàn tay",
        unmetLabel: "Thấy hai bàn tay",
      },
      {
        id: "wound",
        met: true,
        label: "Thấy dấu vết thương",
        metLabel: "Thấy dấu vết thương",
        unmetLabel: "Thấy dấu vết thương",
      },
      {
        id: "cloth",
        met: false,
        label: "Chưa thấy khăn",
        metLabel: "Khăn sạch",
        unmetLabel: "Chưa thấy khăn",
      },
    ],
    prompt: "Đưa khăn vào trong khung",
    lockedPrompt: "Giữ nguyên… Đã khoá vị trí",
    confirmLabel: "Tôi đã làm được",
  },
});

export const B5_MUC_TIEU_FIXTURES = Object.freeze({
  "muc-tieu-cap-1": {
    mode: "goal",
    figma: "80:134",
    contextText: "CPR · Cấp 1 · Ép đúng nhịp",
    timerText: "Sắp bắt đầu",
    label: "Mục tiêu",
    prompt: "Ép 30 lần, 100–120 lần/phút",
    streakPrefix: "Đạt liên tiếp:",
    streakRatio: "2/3",
    streakSuffix: ". Đạt lần này là mở kỹ năng tiếp theo.",
  },
  "tinh-huong-cap-3": {
    mode: "scenario",
    figma: "80:148",
    contextText: "CPR · Cấp 3 · Đuối nước",
    timerText: "Sắp bắt đầu",
    label: "Tình huống · không có lời nhắc",
    prompt: "Bé vừa được vớt lên ở hồ bơi. Bé không cử động.",
    sub: "Bạn sẽ làm gì? Bắt đầu sau tiếng bíp.",
  },
  "dem-nguoc": {
    mode: "countdown",
    figma: "80:162",
    contextText: "CPR · Cấp 1 · Ép đúng nhịp",
    timerText: "Sắp bắt đầu",
    countdown: 3,
  },
});

export const LIVE_B5_PRESETS = Object.freeze({
  cprCap2: {
    mode: "scenario",
    contextText: "CPR · Cấp 2 · Ép tim",
    timerText: "Sắp bắt đầu",
    label: "Cấp 2 · Quy trình có nhắc",
    prompt: "30 lần ép : 2 hơi thổi, 5 chu kỳ",
    sub: "App nhắc từng bước. Làm sai thì app dừng lại, giải thích, rồi cho làm lại bước đó.",
  },
  camMauCap1: {
    mode: "goal",
    contextText: "Cầm máu · Cấp 1 · Giữ ép",
    timerText: "Sắp bắt đầu",
    label: "Mục tiêu",
    prompt: "Giữ ép liên tục 60 giây",
    streakPrefix: "Đạt liên tiếp:",
    streakRatio: "1/3",
    streakSuffix: ". Đạt lần này là mở kỹ năng tiếp theo.",
  },
  camMauCap2: {
    mode: "scenario",
    contextText: "Cầm máu · Cấp 2 · Giữ ép",
    timerText: "Sắp bắt đầu",
    label: "Cấp 2 · Quy trình có nhắc",
    prompt: "Đặt khăn đúng lên vết thương",
    sub: "Ép bằng cả lòng bàn tay",
  },
  camMauCap3: {
    mode: "scenario",
    contextText: "Cầm máu · Cấp 3 · Tình huống",
    timerText: "Sắp bắt đầu",
    label: "Tình huống · không có lời nhắc",
    prompt: "Đứt tay vì dao trong bếp, máu chảy nhiều",
    sub: "Bạn sẽ làm gì? Bắt đầu sau tiếng bíp.",
  },
});

export const goi3Fixtures = Object.freeze({
  "b1-dao-cu": B1_DAO_CU_FIXTURES,
  "b2-dat-may": B2_DAT_MAY_FIXTURES,
  "b3-xoay-ngang": B3_XOAY_NGANG_FIXTURES,
  "b4-can-chinh": B4_CAN_CHINH_FIXTURES,
  "b5-muc-tieu": B5_MUC_TIEU_FIXTURES,
  liveB5: LIVE_B5_PRESETS,
});

export default goi3Fixtures;
