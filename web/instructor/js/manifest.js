/**
 * Danh mục toàn bộ màn hình Đợt 1 (Đ1) của Gói 7 — Web Giảng viên (Khu D, Desktop 1440×900).
 * Tuyệt đối không đưa các màn Đợt 2 (D1 Tổng quan, D7 Ôn lại, D9 Tổ chức) vào danh mục chạy.
 */

export const DESKTOP_VIEWPORT = Object.freeze({ width: 1440, height: 900 });

function defineInstructorScreen(raw) {
  return Object.freeze({
    id: raw.id,
    title: raw.title,
    figma: raw.figma,
    states: Object.freeze([...raw.states]),
    figmaByState: Object.freeze({ ...raw.figmaByState }),
    stateLabels: Object.freeze({ ...raw.stateLabels }),
    viewport: DESKTOP_VIEWPORT,
  });
}

export const INSTRUCTOR_MANIFEST = Object.freeze([
  defineInstructorScreen({
    id: "d0-dang-nhap",
    title: "D0 Đăng nhập",
    figma: "83:6, 83:25",
    states: ["mac-dinh", "quen-mat-khau"],
    figmaByState: {
      "mac-dinh": "83:6",
      "quen-mat-khau": "83:25",
    },
    stateLabels: {
      "mac-dinh": "D0 Đăng nhập",
      "quen-mat-khau": "D0 · quên mật khẩu",
    },
  }),
  defineInstructorScreen({
    id: "d2-danh-sach-lop",
    title: "D2 Danh sách lớp",
    figma: "83:40, 83:136",
    states: ["mac-dinh", "trong"],
    figmaByState: {
      "mac-dinh": "83:40",
      trong: "83:136",
    },
    stateLabels: {
      "mac-dinh": "D2 Danh sách lớp",
      trong: "D2 · trống",
    },
  }),
  defineInstructorScreen({
    id: "d2-1-chi-tiet-lop",
    title: "D2.1 Chi tiết lớp",
    figma: "83:163, 83:271",
    states: ["can-thiep", "doi-chung"],
    figmaByState: {
      "can-thiep": "83:163",
      "doi-chung": "83:271",
    },
    stateLabels: {
      "can-thiep": "D2.1 Chi tiết lớp – thí điểm can thiệp",
      "doi-chung": "D2.1 Chi tiết lớp – đối chứng",
    },
  }),
  defineInstructorScreen({
    id: "d3-tao-lop",
    title: "D3 Tạo lớp",
    figma: "83:356, 83:450",
    states: ["mac-dinh", "duoi-18"],
    figmaByState: {
      "mac-dinh": "83:356",
      "duoi-18": "83:450",
    },
    stateLabels: {
      "mac-dinh": "D3 Tạo lớp",
      "duoi-18": "D3 · có học viên dưới 18",
    },
  }),
  defineInstructorScreen({
    id: "d4-buoi-hoc",
    title: "D4 Buổi học",
    figma: "83:573, 83:685",
    states: ["dang-chay", "ghep-ten-tam"],
    figmaByState: {
      "dang-chay": "83:573",
      "ghep-ten-tam": "83:685",
    },
    stateLabels: {
      "dang-chay": "D4 Buổi học · đang chạy",
      "ghep-ten-tam": "D4 · ghép tên tạm",
    },
  }),
  defineInstructorScreen({
    id: "d5-hoc-vien",
    title: "D5 Học viên",
    figma: "83:811",
    states: ["mac-dinh"],
    figmaByState: {
      "mac-dinh": "83:811",
    },
    stateLabels: {
      "mac-dinh": "D5 Học viên",
    },
  }),
  defineInstructorScreen({
    id: "d6-xuat",
    title: "D6 Xuất dữ liệu",
    figma: "83:902",
    states: ["mac-dinh"],
    figmaByState: {
      "mac-dinh": "83:902",
    },
    stateLabels: {
      "mac-dinh": "D6 Xuất",
    },
  }),
  defineInstructorScreen({
    id: "d8-phieu-dong-y",
    title: "D8 Phiếu đồng ý",
    figma: "83:949, 94:442, 94:339",
    states: ["nguoi-lon", "lop-duoi-18", "xac-nhan-rut"],
    figmaByState: {
      "nguoi-lon": "83:949",
      "lop-duoi-18": "94:442",
      "xac-nhan-rut": "94:339",
    },
    stateLabels: {
      "nguoi-lon": "D8 Phiếu đồng ý",
      "lop-duoi-18": "D8 · lớp dưới 18",
      "xac-nhan-rut": "D8 · xác nhận rút đồng ý",
    },
  }),
]);

const MANIFEST_MAP = new Map(INSTRUCTOR_MANIFEST.map((item) => [item.id, item]));

export function getInstructorScreenEntry(id) {
  return MANIFEST_MAP.get(id) || null;
}

export function expandInstructorStates({ id = null, state = null } = {}) {
  const rows = [];
  for (const entry of INSTRUCTOR_MANIFEST) {
    if (id && entry.id !== id) {
      continue;
    }
    for (const st of entry.states) {
      if (state && st !== state) {
        continue;
      }
      rows.push({
        id: entry.id,
        state: st,
        title: entry.title,
        stateLabel: entry.stateLabels[st] || entry.title,
        figma: entry.figmaByState[st] || entry.figma,
        viewport: entry.viewport,
      });
    }
  }
  return rows;
}
