/**
 * Màn B6 Phiên tập Cầm máu (id: "b6-cam-mau", ngang 844×390).
 * Hỗ trợ 2 trạng thái Figma: đang giữ (80:370) và nhấc tay phủ đỏ lỗi nguy hiểm (80:384).
 */

import { mountSessionScreen } from "./session-view.js";

export const b6CamMauScreen = {
  id: "b6-cam-mau",
  orientation: "landscape",
  render(ctx) {
    return mountSessionScreen(ctx, {
      defaultModule: "cam-mau",
      defaultState: "dang-giu",
    });
  },
};

export default b6CamMauScreen;
