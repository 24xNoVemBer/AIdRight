/**
 * Dữ liệu mẫu và hằng số nội dung nguyên văn từ Figma & Spec cho Gói 2:
 * - A1 Chi tiết module: CPR (76:233), Cầm máu (76:277)
 * - A1.1 Danh sách kỹ năng cấp 1: CPR – đuối nước (76:314), Cầm máu (76:357)
 * - A1.2 Thẻ kỹ năng (9 trạng thái): 76:390, 76:413, 111:818, 111:905, 149:741, 149:763, 149:785, 149:807, 151:753
 * - A1.3 Cấp 2 quy trình có nhắc (76:433)
 * - A1.3 Cấp 3 tình huống (76:451)
 */

import { createInitialState } from "../core/store.js";
import { SAMPLE_PROGRESS_CPR_CAP2_60 } from "./common.js";

/**
 * Thứ tự các biến thể CPR trên thanh chọn A1 (76:238) và dòng tóm tắt tiến độ (91:679).
 */
export const CPR_VARIANT_PILLS = Object.freeze([
  Object.freeze({ id: "nguoi-lon", label: "Người lớn" }),
  Object.freeze({ id: "tre-em", label: "Trẻ em" }),
  Object.freeze({ id: "duoi-nuoc", label: "Đuối nước" }),
]);

export const CPR_SUMMARY_VARIANT_ORDER = Object.freeze([
  Object.freeze({ id: "duoi-nuoc", label: "Đuối nước" }),
  Object.freeze({ id: "nguoi-lon", label: "Người lớn" }),
  Object.freeze({ id: "tre-em", label: "Trẻ em" }),
]);

/**
 * Thông tin chi tiết từng module cho màn A1 (Figma 76:233 & 76:277).
 */
export const A1_MODULE_CONTENT = Object.freeze({
  cpr: Object.freeze({
    id: "cpr",
    figma: "76:233",
    backLabel: "Tập",
    shortTitle: "CPR",
    title: "Hồi sinh tim phổi (CPR)",
    whenToUse: "Dùng khi một người bất tỉnh và không thở bình thường.",
    defaultVariant: "duoi-nuoc",
    hasVariants: true,
    mistakesHeading: "Lỗi người Việt hay mắc",
    mistakes: Object.freeze([
      "Dốc ngược hoặc vác nạn nhân chạy",
      "Nhấc nạn nhân lên khi đang ép tim",
    ]),
    propsHeading: "Đạo cụ",
    propsBody: "Búp bê tập CPR. Không có thì dùng gối hoặc thú bông.",
    sourceNote: "Nguồn quy trình: AHA/ILCOR 2025.",
  }),
  "cam-mau": Object.freeze({
    id: "cam-mau",
    figma: "76:277",
    backLabel: "Tập",
    shortTitle: "Cầm máu",
    title: "Cầm máu bằng ép trực tiếp",
    whenToUse: "Dùng khi vết thương chảy máu nhiều.",
    defaultVariant: "mac-dinh",
    hasVariants: false,
    mistakesHeading: "Lỗi hay mắc",
    mistakes: Object.freeze([
      "Mở khăn ra xem quá sớm",
      "Buông tay khi máu chưa cầm",
    ]),
    propsHeading: "Đạo cụ",
    propsBody:
      "Một cái khăn sạch và một mẩu băng dính dán lên cẳng tay làm dấu vết thương.",
    sourceNote: "Nguồn quy trình: AHA/ILCOR 2025.",
  }),
});

/**
 * Nhãn lộ trình 3 cấp từ component LevelPath/Step (Figma 74:120).
 */
export const LEVEL_PATH_COPY = Object.freeze({
  titles: Object.freeze({
    1: "Cấp 1 · Từng kỹ năng",
    2: "Cấp 2 · Quy trình có nhắc",
    3: "Cấp 3 · Tình huống, có chấm điểm",
  }),
  statusDone: "Đã xong",
  statusCurrent: "Đang tập",
  statusLocked: Object.freeze({
    1: "Khoá",
    2: "Khoá · Mở khi đạt hết kỹ năng cấp 1",
    3: "Khoá · Mở khi đạt cấp 2 một lần",
  }),
});

/**
 * Danh sách kỹ năng Cấp 1 theo từng module và biến thể (Spec Phụ lục & Figma 76:314, 76:357).
 * - kind = "camera": cần đạt 3 lần liên tiếp (streak >= 3)
 * - kind = "self-confirm": xem mẫu rồi bấm "Tôi đã làm được" (confirmed === true)
 */
const CPR_BASE_SKILLS_BEFORE_BREATH = [
  Object.freeze({
    id: "kiem-tra-phan-ung",
    title: "Kiểm tra phản ứng và nhịp thở",
    kind: "self-confirm",
    cardState: "kiem-tra-phan-ung",
  }),
  Object.freeze({
    id: "goi-115",
    title: "Gọi 115",
    kind: "self-confirm",
    cardState: "goi-115",
  }),
  Object.freeze({
    id: "dat-tay",
    title: "Đặt tay đúng chỗ",
    kind: "camera",
    cardState: "dat-tay",
  }),
  Object.freeze({
    id: "ep-dung-nhip",
    title: "Ép đúng nhịp",
    kind: "camera",
    cardState: "ep-dung-nhip",
  }),
  Object.freeze({
    id: "ngua-dau-nang-cam",
    title: "Ngửa đầu nâng cằm",
    kind: "self-confirm",
    cardState: "ngua-dau-nang-cam",
  }),
];

const CPR_SKILL_FIVE_INITIAL_BREATHS = Object.freeze({
  id: "5-hoi-thoi-dau",
  title: "5 hơi thổi đầu",
  kind: "self-confirm",
  cardState: "5-hoi-thoi-dau",
});

const CPR_SKILL_TWO_BREATHS = Object.freeze({
  id: "thoi-2-hoi",
  title: "Thổi 2 hơi",
  kind: "self-confirm",
  cardState: "thoi-2-hoi",
});

export const LEVEL1_SKILLS_BY_MODULE = Object.freeze({
  cpr: Object.freeze({
    "nguoi-lon": Object.freeze([
      ...CPR_BASE_SKILLS_BEFORE_BREATH,
      CPR_SKILL_TWO_BREATHS,
    ]),
    "tre-em": Object.freeze([
      ...CPR_BASE_SKILLS_BEFORE_BREATH,
      CPR_SKILL_TWO_BREATHS,
    ]),
    "duoi-nuoc": Object.freeze([
      ...CPR_BASE_SKILLS_BEFORE_BREATH,
      CPR_SKILL_FIVE_INITIAL_BREATHS,
      CPR_SKILL_TWO_BREATHS,
    ]),
  }),
  "cam-mau": Object.freeze({
    "mac-dinh": Object.freeze([
      Object.freeze({
        id: "goi-115",
        title: "Gọi 115",
        kind: "self-confirm",
        cardState: "goi-115",
      }),
      Object.freeze({
        id: "dat-khan",
        title: "Đặt khăn đúng lên vết thương",
        kind: "camera",
        cardState: "dat-khan",
      }),
      Object.freeze({
        id: "ep-long-ban-tay",
        title: "Ép bằng cả lòng bàn tay",
        kind: "camera",
        cardState: "ep-long-ban-tay",
      }),
      Object.freeze({
        id: "giu-ep-60-giay",
        title: "Giữ ép liên tục 60 giây",
        kind: "camera",
        cardState: "giu-ep-60-giay",
      }),
      Object.freeze({
        id: "dat-them-khan",
        title: "Khăn thấm thì đặt thêm khăn",
        kind: "self-confirm",
        cardState: "dat-them-khan",
      }),
    ]),
  }),
});

export const A1_1_COPY = Object.freeze({
  title: "Cấp 1 · Từng kỹ năng",
  selfConfirmSub: "Xem mẫu rồi xác nhận",
  cameraSub: "Camera chấm",
  cameraActiveSub: "Camera chấm · đang tập",
  statusConfirmed: "Đã xác nhận",
  statusUnseen: "Chưa xem",
  statusCameraDone: "Đạt",
  statusLocked: "Khoá",
  unlockNote: "Cấp 2 mở khi đạt hết các kỹ năng ở trên.",
});

/**
 * Nội dung nguyên văn 9 trạng thái Figma của A1.2 Thẻ kỹ năng
 * (+ 2 thẻ kỹ năng camera tiếp theo của Cầm máu khi mở động từ A1.1).
 */
export const A1_2_SKILL_CARDS = Object.freeze({
  "ep-dung-nhip": Object.freeze({
    key: "ep-dung-nhip",
    skillId: "ep-dung-nhip",
    figma: "76:390",
    defaultModule: "cpr",
    defaultVariant: "duoi-nuoc",
    kind: "camera",
    backLabel: "Cấp 1",
    title: "Ép đúng nhịp",
    illustrationKind: "ép tim",
    captions: Object.freeze([
      "Hai tay chồng lên nhau ở giữa ngực, tay thẳng",
      "Nhịp mẫu: 110 lần/phút",
    ]),
    listenLabel: "Nghe lời hướng dẫn",
    keyPointsHeading: "3 điểm chính",
    keyPoints: Object.freeze([
      "Hai tay chồng lên nhau, đặt giữa ngực",
      "Tay thẳng, ép bằng sức nặng thân người",
      "100–120 lần/phút, theo tiếng bíp",
    ]),
    mistakesHeading: "Lỗi hay gặp",
    mistakes: Object.freeze([
      "Ép quá chậm",
      "Tay rời khỏi ngực giữa các lần ép",
    ]),
    footerNote:
      "Một lần đạt: 30 lần ép, ít nhất 80% đúng nhịp, tay không rời ngực. Cần 3 lần đạt liên tiếp.",
    ctaLabel: "Tập kỹ năng này",
  }),

  "ngua-dau-nang-cam": Object.freeze({
    key: "ngua-dau-nang-cam",
    skillId: "ngua-dau-nang-cam",
    figma: "76:413",
    defaultModule: "cpr",
    defaultVariant: "duoi-nuoc",
    kind: "self-confirm",
    backLabel: "Cấp 1",
    title: "Ngửa đầu nâng cằm",
    illustrationKind: "ngua-dau-nang-cam",
    captions: Object.freeze(["Một tay đặt lên trán, hai ngón tay nâng cằm"]),
    listenLabel: "Nghe lời hướng dẫn",
    keyPointsHeading: "3 điểm chính",
    keyPoints: Object.freeze([
      "Một tay đặt lên trán nạn nhân",
      "Hai ngón tay của tay kia nâng cằm",
      "Ngửa đầu nhẹ để mở đường thở",
    ]),
    mistakesHeading: null,
    mistakes: Object.freeze([]),
    footerNote:
      "Camera chưa chấm được kỹ năng này. Hãy xem mẫu, tự làm thử, rồi xác nhận.",
    ctaLabel: "Tôi đã làm được",
    replayLabel: "Xem lại mẫu",
  }),

  "dat-tay": Object.freeze({
    key: "dat-tay",
    skillId: "dat-tay",
    figma: "111:818",
    defaultModule: "cpr",
    defaultVariant: "duoi-nuoc",
    kind: "camera",
    backLabel: "Cấp 1",
    title: "Đặt tay đúng chỗ",
    illustrationKind: "đặt tay",
    captions: Object.freeze(["Gót bàn tay đặt giữa ngực, tay kia chồng lên"]),
    listenLabel: "Nghe lời hướng dẫn",
    keyPointsHeading: "3 điểm chính",
    keyPoints: Object.freeze([
      "Giữa ngực, trên nửa dưới xương ức",
      "Gót bàn tay chạm ngực, các ngón đan và nhấc lên",
      "Vai thẳng phía trên hai tay",
    ]),
    mistakesHeading: "Lỗi hay gặp",
    mistakes: Object.freeze([
      "Đặt tay quá thấp, xuống bụng",
      "Đặt lệch sang một bên ngực",
    ]),
    footerNote:
      "Một lần đạt: giữ đúng vị trí 10 giây. Cần 3 lần đạt liên tiếp.",
    ctaLabel: "Tập kỹ năng này",
  }),

  "dat-khan": Object.freeze({
    key: "dat-khan",
    skillId: "dat-khan",
    figma: "111:905",
    defaultModule: "cam-mau",
    defaultVariant: "mac-dinh",
    kind: "camera",
    backLabel: "Cấp 1",
    title: "Đặt khăn đúng lên vết thương",
    illustrationKind: "cầm máu",
    captions: Object.freeze([
      "Khăn che kín dấu vết thương, lòng bàn tay ép thẳng xuống",
    ]),
    listenLabel: "Nghe lời hướng dẫn",
    keyPointsHeading: "3 điểm chính",
    keyPoints: Object.freeze([
      "Gấp khăn, đặt che kín dấu vết thương",
      "Ép bằng cả lòng bàn tay, thẳng xuống",
      "Ép liên tục, không nhấc tay ra xem",
    ]),
    mistakesHeading: "Lỗi hay gặp",
    mistakes: Object.freeze([
      "Khăn lệch, không che hết vết thương",
      "Nhấc tay lên kiểm tra quá sớm",
    ]),
    footerNote:
      "Một lần đạt: khăn che dấu vết thương, giữ 5 giây. Cần 3 lần đạt liên tiếp.",
    ctaLabel: "Tập kỹ năng này",
  }),

  "kiem-tra-phan-ung": Object.freeze({
    key: "kiem-tra-phan-ung",
    skillId: "kiem-tra-phan-ung",
    figma: "149:741",
    defaultModule: "cpr",
    defaultVariant: "duoi-nuoc",
    kind: "self-confirm",
    backLabel: "Cấp 1",
    title: "Kiểm tra phản ứng và nhịp thở",
    illustrationKind: "kiem-tra-phan-ung",
    captions: Object.freeze(["Vỗ hai vai, nhìn ngực xem có thở không"]),
    listenLabel: "Nghe lời hướng dẫn",
    keyPointsHeading: "3 điểm chính",
    keyPoints: Object.freeze([
      "Vỗ nhẹ hai vai và gọi to",
      "Nhìn ngực không quá 10 giây",
      "Không đáp, không thở bình thường: gọi 115",
    ]),
    mistakesHeading: null,
    mistakes: Object.freeze([]),
    footerNote:
      "Camera chưa chấm được kỹ năng này. Hãy xem mẫu, tự làm thử, rồi xác nhận.",
    ctaLabel: "Tôi đã làm được",
    replayLabel: "Xem lại mẫu",
  }),

  "goi-115": Object.freeze({
    key: "goi-115",
    skillId: "goi-115",
    figma: "149:763",
    defaultModule: "cpr",
    defaultVariant: "duoi-nuoc",
    kind: "self-confirm",
    backLabel: "Cấp 1",
    title: "Gọi 115",
    illustrationKind: "goi-115",
    captions: Object.freeze(["Bật loa ngoài, đặt máy cạnh đầu nạn nhân"]),
    listenLabel: "Nghe lời hướng dẫn",
    keyPointsHeading: "3 điểm chính",
    keyPoints: Object.freeze([
      "Gọi 115 và bật loa ngoài",
      "Nói rõ địa chỉ và tình trạng nạn nhân",
      "Đặt máy cạnh đầu, bắt đầu ép tim ngay",
    ]),
    mistakesHeading: null,
    mistakes: Object.freeze([]),
    footerNote:
      "Camera chưa chấm được kỹ năng này. Hãy xem mẫu, tự làm thử, rồi xác nhận.",
    ctaLabel: "Tôi đã làm được",
    replayLabel: "Xem lại mẫu",
  }),

  "thoi-2-hoi": Object.freeze({
    key: "thoi-2-hoi",
    skillId: "thoi-2-hoi",
    figma: "149:785",
    defaultModule: "cpr",
    defaultVariant: "duoi-nuoc",
    kind: "self-confirm",
    backLabel: "Cấp 1",
    title: "Thổi 2 hơi",
    illustrationKind: "thoi-2-hoi",
    captions: Object.freeze([
      "Bịt mũi, ngậm kín miệng, thổi tới khi ngực phồng",
    ]),
    listenLabel: "Nghe lời hướng dẫn",
    keyPointsHeading: "3 điểm chính",
    keyPoints: Object.freeze([
      "Ngửa đầu nâng cằm, bịt mũi nạn nhân",
      "Ngậm kín miệng, thổi đều khoảng 1 giây",
      "Thấy ngực phồng lên là đủ một hơi",
    ]),
    mistakesHeading: null,
    mistakes: Object.freeze([]),
    footerNote:
      "Camera chưa chấm được kỹ năng này. Hãy xem mẫu, tự làm thử, rồi xác nhận.",
    ctaLabel: "Tôi đã làm được",
    replayLabel: "Xem lại mẫu",
  }),

  "dat-them-khan": Object.freeze({
    key: "dat-them-khan",
    skillId: "dat-them-khan",
    figma: "149:807",
    defaultModule: "cam-mau",
    defaultVariant: "mac-dinh",
    kind: "self-confirm",
    backLabel: "Cầm máu",
    title: "Khăn thấm thì đặt thêm khăn",
    illustrationKind: "dat-them-khan",
    captions: Object.freeze(["Đặt khăn mới chồng lên khăn cũ rồi ép tiếp"]),
    listenLabel: "Nghe lời hướng dẫn",
    keyPointsHeading: "3 điểm chính",
    keyPoints: Object.freeze([
      "Không bỏ khăn cũ ra",
      "Đặt khăn mới chồng lên trên",
      "Ép thẳng xuống bằng lòng bàn tay, giữ tiếp",
    ]),
    mistakesHeading: null,
    mistakes: Object.freeze([]),
    footerNote:
      "Camera chưa chấm được kỹ năng này. Hãy xem mẫu, tự làm thử, rồi xác nhận.",
    ctaLabel: "Tôi đã làm được",
    replayLabel: "Xem lại mẫu",
  }),

  "5-hoi-thoi-dau": Object.freeze({
    key: "5-hoi-thoi-dau",
    skillId: "5-hoi-thoi-dau",
    figma: "151:753",
    defaultModule: "cpr",
    defaultVariant: "duoi-nuoc",
    kind: "self-confirm",
    backLabel: "Cấp 1",
    title: "5 hơi thổi đầu",
    illustrationKind: "5-hoi-thoi-dau",
    captions: Object.freeze(["Đuối nước: thổi 5 hơi trước rồi mới ép tim"]),
    listenLabel: "Nghe lời hướng dẫn",
    keyPointsHeading: "3 điểm chính",
    keyPoints: Object.freeze([
      "Ngửa đầu nâng cằm, bịt mũi nạn nhân",
      "Thổi 5 hơi, mỗi hơi khoảng 1 giây",
      "Ngực phồng mỗi hơi, xong thì ép tim",
    ]),
    mistakesHeading: null,
    mistakes: Object.freeze([]),
    footerNote:
      "Camera chưa chấm được kỹ năng này. Hãy xem mẫu, tự làm thử, rồi xác nhận.",
    ctaLabel: "Tôi đã làm được",
    replayLabel: "Xem lại mẫu",
  }),

  /* Hai kỹ năng camera tiếp theo của Cầm máu (mở động khi đạt kỹ năng trước ở A1.1) */
  "ep-long-ban-tay": Object.freeze({
    key: "ep-long-ban-tay",
    skillId: "ep-long-ban-tay",
    figma: "111:905",
    defaultModule: "cam-mau",
    defaultVariant: "mac-dinh",
    kind: "camera",
    backLabel: "Cấp 1",
    title: "Ép bằng cả lòng bàn tay",
    illustrationKind: "cầm máu",
    captions: Object.freeze([
      "Khăn che kín dấu vết thương, lòng bàn tay ép thẳng xuống",
    ]),
    listenLabel: "Nghe lời hướng dẫn",
    keyPointsHeading: "3 điểm chính",
    keyPoints: Object.freeze([
      "Gấp khăn, đặt che kín dấu vết thương",
      "Ép bằng cả lòng bàn tay, thẳng xuống",
      "Ép liên tục, không nhấc tay ra xem",
    ]),
    mistakesHeading: "Lỗi hay gặp",
    mistakes: Object.freeze([
      "Khăn lệch, không che hết vết thương",
      "Nhấc tay lên kiểm tra quá sớm",
    ]),
    footerNote:
      "Một lần đạt: một lòng bàn tay ép thẳng xuống khăn, giữ 5 giây. Cần 3 lần đạt liên tiếp.",
    ctaLabel: "Tập kỹ năng này",
  }),

  "giu-ep-60-giay": Object.freeze({
    key: "giu-ep-60-giay",
    skillId: "giu-ep-60-giay",
    figma: "111:905",
    defaultModule: "cam-mau",
    defaultVariant: "mac-dinh",
    kind: "camera",
    backLabel: "Cấp 1",
    title: "Giữ ép liên tục 60 giây",
    illustrationKind: "cầm máu",
    captions: Object.freeze([
      "Khăn che kín dấu vết thương, lòng bàn tay ép thẳng xuống",
    ]),
    listenLabel: "Nghe lời hướng dẫn",
    keyPointsHeading: "3 điểm chính",
    keyPoints: Object.freeze([
      "Gấp khăn, đặt che kín dấu vết thương",
      "Ép bằng cả lòng bàn tay, thẳng xuống",
      "Ép liên tục, không nhấc tay ra xem",
    ]),
    mistakesHeading: "Lỗi hay gặp",
    mistakes: Object.freeze([
      "Mở khăn ra xem quá sớm",
      "Buông tay khi máu chưa cầm",
    ]),
    footerNote:
      "Một lần đạt: giữ 60 giây không nhấc tay. Cần 3 lần đạt liên tiếp.",
    ctaLabel: "Tập kỹ năng này",
  }),
});

/**
 * Nội dung A1.3 Cấp 2 · Quy trình có nhắc (Figma 76:433 & Spec Phụ lục).
 */
export const A1_3_CAP2_CONTENT = Object.freeze({
  figma: "76:433",
  title: "Cấp 2 · Quy trình có nhắc",
  lead: "App nhắc từng bước. Làm sai thì app dừng lại, giải thích, rồi cho làm lại bước đó.",
  ctaLabel: "Bắt đầu cấp 2",
  byModuleVariant: Object.freeze({
    "cpr:duoi-nuoc": Object.freeze({
      backLabel: "CPR",
      meta: "CPR · Đuối nước · khoảng 6 phút",
      steps: Object.freeze([
        "Kiểm tra phản ứng",
        "Gọi 115",
        "Ngửa đầu nâng cằm",
        "5 hơi thổi đầu",
        "30 lần ép : 2 hơi thổi, 5 chu kỳ",
      ]),
    }),
    "cpr:nguoi-lon": Object.freeze({
      backLabel: "CPR",
      meta: "CPR · Người lớn · khoảng 6 phút",
      steps: Object.freeze([
        "Kiểm tra phản ứng",
        "Gọi 115",
        "30 lần ép : 2 hơi thổi, 5 chu kỳ",
      ]),
    }),
    "cpr:tre-em": Object.freeze({
      backLabel: "CPR",
      meta: "CPR · Trẻ em · khoảng 6 phút",
      steps: Object.freeze([
        "Kiểm tra phản ứng",
        "Gọi 115",
        "30 lần ép : 2 hơi thổi, 5 chu kỳ",
      ]),
    }),
    "cam-mau:mac-dinh": Object.freeze({
      backLabel: "Cầm máu",
      meta: "Cầm máu · khoảng 5 phút",
      steps: Object.freeze([
        "Gọi 115",
        "Đặt khăn đúng lên vết thương",
        "Ép bằng cả lòng bàn tay",
        "Giữ ép liên tục",
        "Khăn thấm thì đặt thêm khăn",
      ]),
    }),
  }),
});

/**
 * Nội dung A1.3 Cấp 3 · Tình huống (Figma 76:451 & Spec Phụ lục).
 */
export const A1_3_CAP3_CONTENT = Object.freeze({
  figma: "76:451",
  title: "Cấp 3 · Tình huống",
  lead: "Không có lời nhắc. Có chấm điểm. Lỗi nguy hiểm vẫn dừng phiên ngay.",
  selectedBadge: "Đang chọn",
  fixtureBestScore: 85,
  passRuleSuffix: "Đạt khi từ 80 điểm và không có lỗi nguy hiểm nào.",
  noScorePrefix: "Chưa có điểm.",
  ctaLabel: "Bắt đầu tình huống",
  cprOptions: Object.freeze([
    Object.freeze({
      id: "duoi-nuoc",
      variant: "duoi-nuoc",
      title: "Bé vừa được vớt lên ở hồ bơi",
      subtitle: "Đuối nước",
    }),
    Object.freeze({
      id: "nguoi-lon",
      variant: "nguoi-lon",
      title: "Đồng nghiệp gục xuống ở văn phòng",
      subtitle: "Người lớn",
    }),
    Object.freeze({
      id: "tre-em",
      variant: "tre-em",
      title: "Bé 6 tuổi bất tỉnh ở nhà",
      subtitle: "Trẻ em",
    }),
    Object.freeze({
      id: "ngau-nhien",
      variant: null,
      title: "Ngẫu nhiên",
      subtitle: "App tự chọn một tình huống",
    }),
  ]),
  camMauOptions: Object.freeze([
    Object.freeze({
      id: "mac-dinh",
      variant: "mac-dinh",
      title: "Đứt tay vì dao trong bếp, máu chảy nhiều",
      subtitle: "Cầm máu bằng ép trực tiếp",
    }),
  ]),
});

/**
 * Trạng thái dữ liệu mẫu khớp chính xác với Figma cho chụp ảnh ?state= (dev.html / shoot.mjs).
 */
export function createGoi2FixtureState(screenId, stateName) {
  const base = createInitialState();

  if (screenId === "a1-module" && stateName === "cpr") {
    return {
      ...base,
      progress: JSON.parse(JSON.stringify(SAMPLE_PROGRESS_CPR_CAP2_60)),
    };
  }

  if (screenId === "a1-module" && stateName === "cam-mau") {
    return base;
  }

  if (screenId === "a1-1-ky-nang" && stateName === "cpr-duoi-nuoc") {
    // Khớp Figma 76:314: Kiểm tra phản ứng ✓, Gọi 115 ✓, Đặt tay ●●● Đạt, Ép đúng nhịp ●●○ 2/3, 3 kỹ năng cuối Chưa xem
    base.progress.cpr.activeVariant = "duoi-nuoc";
    base.progress.cpr.variants["duoi-nuoc"].levels["1"].skills = {
      "kiem-tra-phan-ung": { streak: 0, confirmed: true, done: true },
      "goi-115": { streak: 0, confirmed: true, done: true },
      "dat-tay": { streak: 3, confirmed: false, done: true },
      "ep-dung-nhip": { streak: 2, confirmed: false, done: false },
    };
    return base;
  }

  if (screenId === "a1-1-ky-nang" && stateName === "cam-mau") {
    // Khớp Figma 76:357: Gọi 115 ✓, Đặt khăn ●○○ 1/3, Ép lòng bàn tay Khoá, Giữ ép 60 giây Khoá, Đặt thêm khăn Chưa xem
    base.progress["cam-mau"].variants["mac-dinh"].levels["1"].skills = {
      "goi-115": { streak: 0, confirmed: true, done: true },
      "dat-khan": { streak: 1, confirmed: false, done: false },
    };
    return base;
  }

  if (screenId === "a1-3-cap-3") {
    base.progress.cpr.activeVariant = "duoi-nuoc";
    base.progress.cpr.variants["duoi-nuoc"].levels["1"].state = "done";
    base.progress.cpr.variants["duoi-nuoc"].levels["1"].pct = 100;
    base.progress.cpr.variants["duoi-nuoc"].levels["2"].state = "done";
    base.progress.cpr.variants["duoi-nuoc"].levels["2"].pct = 100;
    base.progress.cpr.variants["duoi-nuoc"].levels["3"].state = "current";
    base.progress.cpr.variants["duoi-nuoc"].levels["3"].bestScore =
      A1_3_CAP3_CONTENT.fixtureBestScore;
    return base;
  }

  return base;
}

export const goi2Fixtures = Object.freeze({
  cprVariantPills: CPR_VARIANT_PILLS,
  a1Modules: A1_MODULE_CONTENT,
  levelPathCopy: LEVEL_PATH_COPY,
  level1Skills: LEVEL1_SKILLS_BY_MODULE,
  a11Copy: A1_1_COPY,
  a12Cards: A1_2_SKILL_CARDS,
  a13Cap2: A1_3_CAP2_CONTENT,
  a13Cap3: A1_3_CAP3_CONTENT,
  createFixtureState: createGoi2FixtureState,
});

export default goi2Fixtures;
