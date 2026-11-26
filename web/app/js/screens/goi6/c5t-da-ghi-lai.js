/**
 * Màn C5t — "Đã ghi lại" dành riêng cho bài kiểm tra tại trạm (ngang 844×390).
 * Figma: 92:926 (`mac-dinh`).
 *
 * Quy tắc chuyên môn bắt buộc (Spec mục C5 & Việc 12):
 * - Chỉ hiển thị "Đã ghi lại" và "Cảm ơn bạn. Màn này tự đóng sau ít giây.".
 * - TUYỆT ĐỐI KHÔNG hiển thị điểm số, kết luận Đạt/Chưa đạt, nhịp ép hay danh sách lỗi
 *   (tránh biến bài kiểm tra nghiên cứu thành buổi học làm lệch số liệu).
 */

import { el } from "../../components/dom.js";
import { createButton } from "../../components/button.js";
import { createSessionTopBar } from "../../components/session-topbar.js";
import { GOI6_COPY } from "../../fixtures/goi6.js";
import { getStationSession } from "./station-api.js";
import {
  createDarkSessionBackdrop,
  ensureGoi6Stylesheet,
  isStaticStatePreview,
} from "./shared.js";

const VALID_STATES = ["mac-dinh"];

export async function render(ctx) {
  const { params = {}, store, go } = ctx || {};
  const doc = globalThis.document;
  await ensureGoi6Stylesheet(doc);

  const isStatic = isStaticStatePreview(params, VALID_STATES);
  const { classInfo } = await getStationSession(store, {
    fallbackClassKey: "ctd-07-thi-diem",
  });

  const contextTitle =
    !isStatic && classInfo?.isAssessment && classInfo.sessionTitle
      ? classInfo.sessionTitle
      : GOI6_COPY.c5t.defaultContextText;

  let autoCloseTimer = null;

  function clearAutoClose() {
    if (autoCloseTimer !== null) {
      clearTimeout(autoCloseTimer);
      autoCloseTimer = null;
    }
  }

  const topBar = createSessionTopBar({
    contextText: contextTitle,
    timerText: GOI6_COPY.c5t.timerText,
    onPause: () => {
      clearAutoClose();
      go?.("c3-chon-ten", { state: "lop-thi-diem" });
    },
  });

  const frame = el(
    "section",
    {
      className: "session-frame",
      dataset: {
        screen: "c5t-da-ghi-lai",
        state: "mac-dinh",
      },
    },
    [
      createDarkSessionBackdrop(),
      topBar,
      el("main", { className: "goi6-dark-stage" }, [
        el("p", { className: "goi6-dark-prompt" }, GOI6_COPY.c5t.prompt),
        el("p", { className: "goi6-dark-note" }, GOI6_COPY.c5t.note),
        el("div", { className: "goi6-dark-actions" }, [
          createButton({
            label: GOI6_COPY.c5t.nextPersonLabel,
            kind: "primary",
            size: "lg",
            fullWidth: false,
            onClick: () => {
              clearAutoClose();
              go?.("c3-chon-ten", {
                ...(classInfo?.pilot ? { state: "lop-thi-diem" } : {}),
              });
            },
          }),
          createButton({
            label: GOI6_COPY.c5t.notMeLabel,
            kind: "secondary",
            size: "lg",
            fullWidth: false,
            onClick: () => {
              clearAutoClose();
              go?.("c5-ket-qua-ngan", { state: "khong-phai-toi", from: "c5t" });
            },
          }),
        ]),
      ]),
    ]
  );

  if (!isStatic) {
    const autoMs = params.fast === "1" ? 80 : 15000;
    autoCloseTimer = setTimeout(() => {
      go?.("c3-chon-ten", {
        ...(classInfo?.pilot ? { state: "lop-thi-diem" } : {}),
      });
    }, autoMs);
  }

  frame.destroy = () => {
    clearAutoClose();
  };

  return frame;
}

export default {
  id: "c5t-da-ghi-lai",
  orientation: "landscape",
  render,
};
