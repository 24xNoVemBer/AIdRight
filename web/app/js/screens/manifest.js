/**
 * Danh mục toàn bộ màn hình Đợt 1 (Đ1) của First AIde.
 * Nguồn đối chiếu: docs/plans/ui-d1-plan.md (mục 5.1–5.4) và Figma xuất sẵn.
 * Tuyệt đối không đưa các màn Đợt 2 (Đ2) vào danh mục này.
 *
 * @typedef {Object} ScreenManifestEntry
 * @property {string} id - Mã định danh duy nhất (chữ thường không dấu)
 * @property {string} title - Tên màn theo Figma / kế hoạch
 * @property {"A" | "B" | "C" | "D"} area - Khu chức năng
 * @property {1 | 2 | 3 | 4 | 5 | 6 | 7} goi - Gói công việc phụ trách
 * @property {"portrait" | "landscape"} orientation - Hướng khung hình
 * @property {{ width: number, height: number }} viewport - Kích thước chuẩn khi chụp / hiển thị
 * @property {string | null} module - Đường dẫn module ES tương đối từ web/app/ (null với khu C, D)
 * @property {string} figma - Danh sách node ID trên Figma
 * @property {string[]} states - Danh sách trạng thái hỗ trợ qua ?state=
 * @property {Record<string, string>} figmaByState - Ánh xạ từng state sang node ID Figma
 */

const PORTRAIT_VIEWPORT = Object.freeze({ width: 390, height: 844 });
const LANDSCAPE_VIEWPORT = Object.freeze({ width: 844, height: 390 });
const DESKTOP_VIEWPORT = Object.freeze({ width: 1440, height: 900 });

function defineEntry(raw) {
  const figmaByState = Object.freeze({ ...raw.figmaByState });
  const states = Object.freeze([...raw.states]);
  const viewport =
    raw.viewport ||
    (raw.area === "D"
      ? DESKTOP_VIEWPORT
      : raw.orientation === "landscape"
        ? LANDSCAPE_VIEWPORT
        : PORTRAIT_VIEWPORT);

  return Object.freeze({
    id: raw.id,
    title: raw.title,
    area: raw.area,
    goi: raw.goi,
    orientation: raw.orientation,
    viewport,
    module: raw.module ?? null,
    figma: raw.figma,
    states,
    figmaByState,
  });
}

/** @type {readonly ScreenManifestEntry[]} */
export const SCREEN_MANIFEST = Object.freeze([
  /* ========================================================================
     GÓI 1 · Khu A — Chào, An toàn, Quyền camera, Trang chủ & Nút 115
     ======================================================================== */
  defineEntry({
    id: "a0-chao-1",
    title: "A0 Chào – 1/3",
    area: "A",
    goi: 1,
    orientation: "portrait",
    module: "./js/screens/goi1/a0-chao-1.js",
    figma: "76:6",
    states: ["mac-dinh"],
    figmaByState: { "mac-dinh": "76:6" },
  }),
  defineEntry({
    id: "a0-chao-2",
    title: "A0 Chào – 2/3",
    area: "A",
    goi: 1,
    orientation: "portrait",
    module: "./js/screens/goi1/a0-chao-2.js",
    figma: "76:19",
    states: ["mac-dinh"],
    figmaByState: { "mac-dinh": "76:19" },
  }),
  defineEntry({
    id: "a0-chao-3",
    title: "A0 Chào – 3/3",
    area: "A",
    goi: 1,
    orientation: "portrait",
    module: "./js/screens/goi1/a0-chao-3.js",
    figma: "76:32",
    states: ["mac-dinh"],
    figmaByState: { "mac-dinh": "76:32" },
  }),
  defineEntry({
    id: "a0-an-toan",
    title: "A0 An toàn",
    area: "A",
    goi: 1,
    orientation: "portrait",
    module: "./js/screens/goi1/a0-an-toan.js",
    figma: "76:45",
    states: ["mac-dinh"],
    figmaByState: { "mac-dinh": "76:45" },
  }),
  defineEntry({
    id: "a0c-quyen-camera",
    title: "A0c Quyền camera",
    area: "A",
    goi: 1,
    orientation: "portrait",
    module: "./js/screens/goi1/a0c-quyen-camera.js",
    figma: "76:71, 76:84, 76:99",
    states: ["xin-quyen", "tu-choi-ios", "tu-choi-android"],
    figmaByState: {
      "xin-quyen": "76:71",
      "tu-choi-ios": "76:84",
      "tu-choi-android": "76:99",
    },
  }),
  defineEntry({
    id: "home",
    title: "Trang chủ",
    area: "A",
    goi: 1,
    orientation: "portrait",
    module: "./js/screens/goi1/home.js",
    figma: "76:114, 76:146, 177:778",
    states: ["nguoi-moi", "dang-hoc", "hop-goi-115"],
    figmaByState: {
      "nguoi-moi": "76:114",
      "dang-hoc": "76:146",
      "hop-goi-115": "177:778",
    },
  }),

  /* ========================================================================
     GÓI 2 · Khu A — Chi tiết Module & Kỹ năng (A1, A1.1, A1.2, A1.3)
     ======================================================================== */
  defineEntry({
    id: "a1-module",
    title: "A1 Chi tiết module",
    area: "A",
    goi: 2,
    orientation: "portrait",
    module: "./js/screens/goi2/a1-module.js",
    figma: "76:233, 76:277",
    states: ["cpr", "cam-mau"],
    figmaByState: {
      cpr: "76:233",
      "cam-mau": "76:277",
    },
  }),
  defineEntry({
    id: "a1-1-ky-nang",
    title: "A1.1 Danh sách kỹ năng cấp 1",
    area: "A",
    goi: 2,
    orientation: "portrait",
    module: "./js/screens/goi2/a1-1-ky-nang.js",
    figma: "76:314, 76:357",
    states: ["cpr-duoi-nuoc", "cam-mau"],
    figmaByState: {
      "cpr-duoi-nuoc": "76:314",
      "cam-mau": "76:357",
    },
  }),
  defineEntry({
    id: "a1-2-the-ky-nang",
    title: "A1.2 Thẻ kỹ năng",
    area: "A",
    goi: 2,
    orientation: "portrait",
    module: "./js/screens/goi2/a1-2-the-ky-nang.js",
    figma: "76:390, 76:413, 111:818, 111:905, 149:741, 149:763, 149:785, 149:807, 151:753",
    states: [
      "ep-dung-nhip",
      "ngua-dau-nang-cam",
      "dat-tay",
      "dat-khan",
      "kiem-tra-phan-ung",
      "goi-115",
      "thoi-2-hoi",
      "dat-them-khan",
      "5-hoi-thoi-dau",
    ],
    figmaByState: {
      "ep-dung-nhip": "76:390",
      "ngua-dau-nang-cam": "76:413",
      "dat-tay": "111:818",
      "dat-khan": "111:905",
      "kiem-tra-phan-ung": "149:741",
      "goi-115": "149:763",
      "thoi-2-hoi": "149:785",
      "dat-them-khan": "149:807",
      "5-hoi-thoi-dau": "151:753",
    },
  }),
  defineEntry({
    id: "a1-3-cap-2",
    title: "A1.3 Cấp 2 · Quy trình có nhắc",
    area: "A",
    goi: 2,
    orientation: "portrait",
    module: "./js/screens/goi2/a1-3-cap-2.js",
    figma: "76:433",
    states: ["mac-dinh"],
    figmaByState: { "mac-dinh": "76:433" },
  }),
  defineEntry({
    id: "a1-3-cap-3",
    title: "A1.3 Cấp 3 · Tình huống",
    area: "A",
    goi: 2,
    orientation: "portrait",
    module: "./js/screens/goi2/a1-3-cap-3.js",
    figma: "76:451",
    states: ["mac-dinh"],
    figmaByState: { "mac-dinh": "76:451" },
  }),

  /* ========================================================================
     GÓI 3 · Khu B — Chuẩn bị Phiên tập & Căn chỉnh (B1–B5)
     ======================================================================== */
  defineEntry({
    id: "b1-dao-cu",
    title: "B1 Chọn đạo cụ",
    area: "B",
    goi: 3,
    orientation: "portrait",
    module: "./js/screens/goi3/b1-dao-cu.js",
    figma: "79:6, 79:29",
    states: ["cpr", "cam-mau"],
    figmaByState: {
      cpr: "79:6",
      "cam-mau": "79:29",
    },
  }),
  defineEntry({
    id: "b2-dat-may",
    title: "B2 Đặt máy + thử loa",
    area: "B",
    goi: 3,
    orientation: "portrait",
    module: "./js/screens/goi3/b2-dat-may.js",
    figma: "79:50, 79:67, 79:83, 79:98",
    states: ["cpr", "cam-mau", "loa-dang-tat", "pin-yeu"],
    figmaByState: {
      cpr: "79:50",
      "cam-mau": "79:67",
      "loa-dang-tat": "79:83",
      "pin-yeu": "79:98",
    },
  }),
  defineEntry({
    id: "b3-xoay-ngang",
    title: "B3 Xoay ngang & tải bộ nhận diện",
    area: "B",
    goi: 3,
    orientation: "portrait",
    module: "./js/screens/goi3/b3-xoay-ngang.js",
    figma: "79:113, 79:122, 79:131",
    states: ["xoay-ngang", "tai-bo-nhan-dien", "loi-mang"],
    figmaByState: {
      "xoay-ngang": "79:113",
      "tai-bo-nhan-dien": "79:122",
      "loi-mang": "79:131",
    },
  }),
  defineEntry({
    id: "b4-can-chinh",
    title: "B4 Căn chỉnh camera",
    area: "B",
    goi: 3,
    orientation: "landscape",
    module: "./js/screens/goi3/b4-can-chinh.js",
    figma: "80:59, 80:84, 80:109",
    states: ["chua-dat", "dang-khoa", "cam-mau"],
    figmaByState: {
      "chua-dat": "80:59",
      "dang-khoa": "80:84",
      "cam-mau": "80:109",
    },
  }),
  defineEntry({
    id: "b5-muc-tieu",
    title: "B5 Mục tiêu, tình huống & đếm ngược",
    area: "B",
    goi: 3,
    orientation: "landscape",
    module: "./js/screens/goi3/b5-muc-tieu.js",
    figma: "80:134, 80:148, 80:162",
    states: ["muc-tieu-cap-1", "tinh-huong-cap-3", "dem-nguoc"],
    figmaByState: {
      "muc-tieu-cap-1": "80:134",
      "tinh-huong-cap-3": "80:148",
      "dem-nguoc": "80:162",
    },
  }),

  /* ========================================================================
     GÓI 4 · Khu B — Màn Phiên tập HUD Ngang B6 & B6x
     ======================================================================== */
  defineEntry({
    id: "b6-cpr",
    title: "B6 Phiên tập CPR",
    area: "B",
    goi: 4,
    orientation: "landscape",
    module: "./js/screens/goi4/b6-cpr.js",
    figma: "80:187, 80:212, 80:237, 75:27, 80:262, 80:276, 80:296, 80:311, 80:319, 80:333, 80:347",
    states: [
      "dang-do",
      "dung-nhip",
      "cham",
      "nhanh",
      "tay-roi-nguc",
      "buoc-tu-xac-nhan",
      "thoi-hoi",
      "loi-nguy-hiem",
      "da-sua",
      "mat-khung",
      "da-dung",
    ],
    figmaByState: {
      "dang-do": "80:187",
      "dung-nhip": "80:212",
      cham: "80:237",
      nhanh: "75:27",
      "tay-roi-nguc": "80:262",
      "buoc-tu-xac-nhan": "80:276",
      "thoi-hoi": "80:296",
      "loi-nguy-hiem": "80:311",
      "da-sua": "80:319",
      "mat-khung": "80:333",
      "da-dung": "80:347",
    },
  }),
  defineEntry({
    id: "b6-cam-mau",
    title: "B6 Phiên tập Cầm máu",
    area: "B",
    goi: 4,
    orientation: "landscape",
    module: "./js/screens/goi4/b6-cam-mau.js",
    figma: "80:370, 80:384",
    states: ["dang-giu", "nhac-tay"],
    figmaByState: {
      "dang-giu": "80:370",
      "nhac-tay": "80:384",
    },
  }),
  defineEntry({
    id: "b6x",
    title: "B6x Gián đoạn & máy nóng",
    area: "B",
    goi: 4,
    orientation: "landscape",
    module: "./js/screens/goi4/b6x.js",
    figma: "80:392, 80:411",
    states: ["gian-doan", "may-nong"],
    figmaByState: {
      "gian-doan": "80:392",
      "may-nong": "80:411",
    },
  }),

  /* ========================================================================
     GÓI 5 · Khu B & A — Kết quả B7, Tiến độ A2, Cá nhân & Cài đặt A3
     ======================================================================== */
  defineEntry({
    id: "b7-tom-tat",
    title: "B7 Tóm tắt kết quả (ngang)",
    area: "B",
    goi: 5,
    orientation: "landscape",
    module: "./js/screens/goi5/b7-tom-tat.js",
    figma: "92:992, 92:1012",
    states: ["dat", "chua-dat"],
    figmaByState: {
      dat: "92:992",
      "chua-dat": "92:1012",
    },
  }),
  defineEntry({
    id: "b7-ket-qua",
    title: "B7 Kết quả chi tiết",
    area: "B",
    goi: 5,
    orientation: "portrait",
    module: "./js/screens/goi5/b7-ket-qua.js",
    figma: "79:143, 79:199, 79:274, 79:311",
    states: ["dat", "chua-dat", "cam-mau", "gian-doan"],
    figmaByState: {
      dat: "79:143",
      "chua-dat": "79:199",
      "cam-mau": "79:274",
      "gian-doan": "79:311",
    },
  }),
  defineEntry({
    id: "a2-tien-do",
    title: "A2 Tiến độ",
    area: "A",
    goi: 5,
    orientation: "portrait",
    module: "./js/screens/goi5/a2-tien-do.js",
    figma: "77:150, 77:207",
    states: ["co-lich-su", "trong"],
    figmaByState: {
      "co-lich-su": "77:150",
      trong: "77:207",
    },
  }),
  defineEntry({
    id: "a3-ca-nhan",
    title: "A3 Cá nhân",
    area: "A",
    goi: 5,
    orientation: "portrait",
    module: "./js/screens/goi5/a3-ca-nhan.js",
    figma: "77:295",
    states: ["mac-dinh"],
    figmaByState: { "mac-dinh": "77:295" },
  }),
  defineEntry({
    id: "a3-1-cai-dat",
    title: "A3.1 Cài đặt phiên tập",
    area: "A",
    goi: 5,
    orientation: "portrait",
    module: "./js/screens/goi5/a3-1-cai-dat.js",
    figma: "77:335",
    states: ["mac-dinh"],
    figmaByState: { "mac-dinh": "77:335" },
  }),
  defineEntry({
    id: "a3-2-quyen-rieng-tu",
    title: "A3.2 Quyền riêng tư",
    area: "A",
    goi: 5,
    orientation: "portrait",
    module: "./js/screens/goi5/a3-2-quyen-rieng-tu.js",
    figma: "77:378, 91:707",
    states: ["mac-dinh", "xac-nhan-xoa"],
    figmaByState: {
      "mac-dinh": "77:378",
      "xac-nhan-xoa": "91:707",
    },
  }),
  defineEntry({
    id: "a3-3-tro-giup",
    title: "A3.3 Trợ giúp & an toàn",
    area: "A",
    goi: 5,
    orientation: "portrait",
    module: "./js/screens/goi5/a3-3-tro-giup.js",
    figma: "77:396",
    states: ["mac-dinh"],
    figmaByState: { "mac-dinh": "77:396" },
  }),
  defineEntry({
    id: "a3-4-mo-tram",
    title: "A3.4 Mở chế độ trạm",
    area: "A",
    goi: 5,
    orientation: "portrait",
    module: "./js/screens/goi5/a3-4-mo-tram.js",
    figma: "77:471",
    states: ["mac-dinh"],
    figmaByState: { "mac-dinh": "77:471" },
  }),

  /* ========================================================================
     GÓI 6 · Khu C — Chế độ Trạm tại Lớp học (C1–C6)
     ======================================================================== */
  defineEntry({
    id: "c1-mo-tram",
    title: "C1 Mở trạm (Quét QR & PIN)",
    area: "C",
    goi: 6,
    orientation: "portrait",
    module: "./js/screens/goi6/c1-mo-tram.js",
    figma: "82:6, 82:16, 82:47",
    states: ["quet-qr", "chon-tram-pin", "qr-het-han"],
    figmaByState: {
      "quet-qr": "82:6",
      "chon-tram-pin": "82:16",
      "qr-het-han": "82:47",
    },
  }),
  defineEntry({
    id: "c2-thiet-lap-tram",
    title: "C2 Thiết lập trạm",
    area: "C",
    goi: 6,
    orientation: "portrait",
    module: "./js/screens/goi6/c2-thiet-lap-tram.js",
    figma: "82:60",
    states: ["mac-dinh"],
    figmaByState: { "mac-dinh": "82:60" },
  }),
  defineEntry({
    id: "c3-chon-ten",
    title: "C3 Ai tập lượt này?",
    area: "C",
    goi: 6,
    orientation: "landscape",
    module: "./js/screens/goi6/c3-chon-ten.js",
    figma: "92:682, 92:725, 92:755, 92:795, 92:808, 92:820",
    states: [
      "mac-dinh",
      "lop-thi-diem",
      "hoc-vien-duoi-18",
      "chua-co-hoc-vien",
      "ten-chua-co",
      "xac-nhan-ten",
    ],
    figmaByState: {
      "mac-dinh": "92:682",
      "lop-thi-diem": "92:725",
      "hoc-vien-duoi-18": "92:755",
      "chua-co-hoc-vien": "92:795",
      "ten-chua-co": "92:808",
      "xac-nhan-ten": "92:820",
    },
  }),
  defineEntry({
    id: "c4-luot-tap",
    title: "C4 Lượt tập tại trạm",
    area: "C",
    goi: 6,
    orientation: "landscape",
    module: "./js/screens/goi6/c4-luot-tap.js",
    figma: "86:587, 92:872, 82:328, 82:336",
    states: ["dang-ep", "huy-luot", "kiem-tra-ban-dung", "kiem-tra-ban-chi-ghi"],
    figmaByState: {
      "dang-ep": "86:587",
      "huy-luot": "92:872",
      "kiem-tra-ban-dung": "82:328",
      "kiem-tra-ban-chi-ghi": "82:336",
    },
  }),
  defineEntry({
    id: "c5-ket-qua-ngan",
    title: "C5 Kết quả ngắn",
    area: "C",
    goi: 6,
    orientation: "landscape",
    module: "./js/screens/goi6/c5-ket-qua-ngan.js",
    figma: "92:880, 92:900",
    states: ["mac-dinh", "khong-phai-toi"],
    figmaByState: {
      "mac-dinh": "92:880",
      "khong-phai-toi": "92:900",
    },
  }),
  defineEntry({
    id: "c5t-da-ghi-lai",
    title: "C5t Đã ghi lại",
    area: "C",
    goi: 6,
    orientation: "landscape",
    module: "./js/screens/goi6/c5t-da-ghi-lai.js",
    figma: "92:926",
    states: ["mac-dinh"],
    figmaByState: { "mac-dinh": "92:926" },
  }),
  defineEntry({
    id: "c6-thoat-tram",
    title: "C6 Thoát trạm",
    area: "C",
    goi: 6,
    orientation: "landscape",
    module: "./js/screens/goi6/c6-thoat-tram.js",
    figma: "92:941, 92:955",
    states: ["mac-dinh", "con-ket-qua-chua-gui"],
    figmaByState: {
      "mac-dinh": "92:941",
      "con-ket-qua-chua-gui": "92:955",
    },
  }),

  /* ========================================================================
     GÓI 7 · Khu D — Web Giảng viên Desktop (chỉ liệt kê, chưa cần đường dẫn)
     ======================================================================== */
  defineEntry({
    id: "d0-dang-nhap",
    title: "D0 Đăng nhập",
    area: "D",
    goi: 7,
    orientation: "landscape",
    viewport: DESKTOP_VIEWPORT,
    module: null,
    figma: "83:6, 83:25",
    states: ["mac-dinh", "quen-mat-khau"],
    figmaByState: {
      "mac-dinh": "83:6",
      "quen-mat-khau": "83:25",
    },
  }),
  defineEntry({
    id: "d2-danh-sach-lop",
    title: "D2 Danh sách lớp",
    area: "D",
    goi: 7,
    orientation: "landscape",
    viewport: DESKTOP_VIEWPORT,
    module: null,
    figma: "83:40, 83:136",
    states: ["mac-dinh", "trong"],
    figmaByState: {
      "mac-dinh": "83:40",
      trong: "83:136",
    },
  }),
  defineEntry({
    id: "d2-1-chi-tiet-lop",
    title: "D2.1 Chi tiết lớp",
    area: "D",
    goi: 7,
    orientation: "landscape",
    viewport: DESKTOP_VIEWPORT,
    module: null,
    figma: "83:163, 83:271",
    states: ["can-thiep", "doi-chung"],
    figmaByState: {
      "can-thiep": "83:163",
      "doi-chung": "83:271",
    },
  }),
  defineEntry({
    id: "d3-tao-lop",
    title: "D3 Tạo lớp",
    area: "D",
    goi: 7,
    orientation: "landscape",
    viewport: DESKTOP_VIEWPORT,
    module: null,
    figma: "83:356, 83:450",
    states: ["mac-dinh", "duoi-18"],
    figmaByState: {
      "mac-dinh": "83:356",
      "duoi-18": "83:450",
    },
  }),
  defineEntry({
    id: "d4-buoi-hoc",
    title: "D4 Buổi học",
    area: "D",
    goi: 7,
    orientation: "landscape",
    viewport: DESKTOP_VIEWPORT,
    module: null,
    figma: "83:573, 83:685",
    states: ["dang-chay", "ghep-ten-tam"],
    figmaByState: {
      "dang-chay": "83:573",
      "ghep-ten-tam": "83:685",
    },
  }),
  defineEntry({
    id: "d5-hoc-vien",
    title: "D5 Học viên",
    area: "D",
    goi: 7,
    orientation: "landscape",
    viewport: DESKTOP_VIEWPORT,
    module: null,
    figma: "83:811",
    states: ["mac-dinh"],
    figmaByState: { "mac-dinh": "83:811" },
  }),
  defineEntry({
    id: "d6-xuat",
    title: "D6 Xuất dữ liệu",
    area: "D",
    goi: 7,
    orientation: "landscape",
    viewport: DESKTOP_VIEWPORT,
    module: null,
    figma: "83:902",
    states: ["mac-dinh"],
    figmaByState: { "mac-dinh": "83:902" },
  }),
  defineEntry({
    id: "d8-phieu-dong-y",
    title: "D8 Phiếu đồng ý",
    area: "D",
    goi: 7,
    orientation: "landscape",
    viewport: DESKTOP_VIEWPORT,
    module: null,
    figma: "83:949, 94:442, 94:339",
    states: ["nguoi-lon", "lop-duoi-18", "xac-nhan-rut"],
    figmaByState: {
      "nguoi-lon": "83:949",
      "lop-duoi-18": "94:442",
      "xac-nhan-rut": "94:339",
    },
  }),
]);

const MANIFEST_BY_ID = new Map(SCREEN_MANIFEST.map((entry) => [entry.id, entry]));

/**
 * Tra cứu cấu hình màn theo id.
 * @param {string} id
 * @param {readonly ScreenManifestEntry[]} [manifest]
 * @returns {ScreenManifestEntry | null}
 */
export function getScreenEntry(id, manifest = SCREEN_MANIFEST) {
  if (manifest === SCREEN_MANIFEST) {
    return MANIFEST_BY_ID.get(id) || null;
  }
  return manifest.find((item) => item.id === id) || null;
}

/**
 * Trả về danh sách phẳng mọi cặp (id × state) phục vụ trang dev.html và công cụ chụp ảnh.
 * @param {{ goi?: number | string, area?: string, manifest?: readonly ScreenManifestEntry[] }} [filter]
 */
export function expandManifestStates(filter = {}) {
  const source = filter.manifest || SCREEN_MANIFEST;
  const targetGoi =
    filter.goi !== undefined && filter.goi !== null
      ? Number(String(filter.goi).replace(/^goi/i, ""))
      : null;

  const rows = [];
  for (const entry of source) {
    if (targetGoi !== null && entry.goi !== targetGoi) {
      continue;
    }
    if (filter.area && entry.area !== filter.area) {
      continue;
    }
    for (const state of entry.states) {
      rows.push({
        id: entry.id,
        state,
        title: entry.title,
        area: entry.area,
        goi: entry.goi,
        orientation: entry.orientation,
        viewport: entry.viewport,
        module: entry.module,
        figma: entry.figmaByState[state] || entry.figma,
      });
    }
  }
  return rows;
}

export default SCREEN_MANIFEST;
