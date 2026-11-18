/**
 * Dữ liệu mẫu và hằng số nội dung nguyên văn từ Figma cho Gói 1:
 * - A0 Chào 1/3, 2/3, 3/3 (76:6, 76:19, 76:32)
 * - A0 An toàn (76:45)
 * - A0c Quyền camera & Bị từ chối iOS / Android (76:71, 76:84, 76:99)
 * - Trang chủ người mới, đang học & Hộp gọi 115 (76:114, 76:146, 177:778)
 */

import { createCommonFixtureState } from "./common.js";

export const A0_WELCOME_SLIDES = Object.freeze({
  1: Object.freeze({
    step: 1,
    total: 3,
    id: "a0-chao-1",
    nextId: "a0-chao-2",
    figma: "76:6",
    illustrationType: "đặt máy CPR",
    pictogramKind: "đặt máy",
    caption: "Điện thoại trên chân máy, nhìn người đang tập",
    title: "Camera xem bạn tập",
    body: "Đặt điện thoại cách bạn khoảng 2 m. First AIde nhìn tư thế của bạn khi bạn tập trên búp bê tập CPR, gối hoặc thú bông.",
    ctaLabel: "Tiếp",
  }),
  2: Object.freeze({
    step: 2,
    total: 3,
    id: "a0-chao-2",
    nextId: "a0-chao-3",
    figma: "76:19",
    illustrationType: null,
    pictogramKind: "giọng nói",
    caption: "Loa điện thoại đọc lời nhắc",
    title: "Sửa ngay bằng giọng nói",
    body: "Sai ở đâu, app nhắc ngay ở đó bằng tiếng Việt. Bạn không cần chạm vào máy khi đang tập.",
    ctaLabel: "Tiếp",
  }),
  3: Object.freeze({
    step: 3,
    total: 3,
    id: "a0-chao-3",
    nextId: "a0-an-toan",
    figma: "76:32",
    illustrationType: null,
    pictogramKind: "riêng tư",
    caption: "Video ở lại trong điện thoại",
    title: "Video không rời máy",
    body: "Hình ảnh được xử lý ngay trên điện thoại. Không có video nào được lưu hay tải lên.",
    ctaLabel: "Bắt đầu",
  }),
});

export const A0_SAFETY_CONTENT = Object.freeze({
  figma: "76:45",
  title: "Trước khi bắt đầu",
  bullets: Object.freeze([
    "Đây là công cụ luyện tập, không dùng khi cấp cứu thật.",
    "Gặp cấp cứu thật, hãy gọi 115.",
    "Không ép tim lên người thật khi tập.",
    "Tập trên gối thì app chưa đo được độ sâu ép.",
  ]),
  confirmLabel: "Tôi hiểu",
  stationLabel: "Bạn là giảng viên? Mở chế độ trạm",
});

export const A0C_CAMERA_CONTENT = Object.freeze({
  "xin-quyen": Object.freeze({
    figma: "76:71",
    illustrationType: null,
    pictogramKind: "camera",
    caption: "Camera nhìn tư thế, không quay phim",
    title: "Cho phép dùng camera",
    body: "First AIde cần camera để nhìn tư thế của bạn. Video được xử lý trên máy, không lưu và không gửi đi.",
    allowLabel: "Cho phép camera",
    skipLabel: "Để sau",
  }),
  "tu-choi-ios": Object.freeze({
    figma: "76:84",
    title: "Chưa có quyền camera",
    body: "Không có camera thì app không nhìn được tư thế của bạn. Bật lại theo các bước sau:",
    steps: Object.freeze([
      "Mở Cài đặt của iPhone",
      "Chọn First AIde",
      "Bật Camera",
    ]),
    settingsLabel: "Mở Cài đặt",
    retryLabel: "Thử lại",
  }),
  "tu-choi-android": Object.freeze({
    figma: "76:99",
    title: "Chưa có quyền camera",
    body: "Không có camera thì app không nhìn được tư thế của bạn. Bật lại theo các bước sau:",
    steps: Object.freeze([
      "Mở Cài đặt của máy",
      "Chọn Ứng dụng › First AIde › Quyền",
      "Chọn Máy ảnh › Cho phép khi dùng ứng dụng",
    ]),
    settingsLabel: "Mở Cài đặt",
    retryLabel: "Thử lại",
  }),
});

export function createGoi1HomeFixtureState(stateName = "nguoi-moi") {
  if (stateName === "dang-hoc" || stateName === "hop-goi-115") {
    return createCommonFixtureState("dang-hoc");
  }
  return createCommonFixtureState("nguoi-moi");
}

export const goi1Fixtures = Object.freeze({
  welcomeSlides: A0_WELCOME_SLIDES,
  safety: A0_SAFETY_CONTENT,
  camera: A0C_CAMERA_CONTENT,
  createHomeState: createGoi1HomeFixtureState,
});

export default goi1Fixtures;
