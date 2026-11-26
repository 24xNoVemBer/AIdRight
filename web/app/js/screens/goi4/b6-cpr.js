/**
 * Màn B6 Phiên tập CPR (id: "b6-cpr", ngang 844×390).
 * Hỗ trợ đủ 11 trạng thái Figma (80:187..80:347, 75:27) qua ?state=
 * và chạy thời gian thực qua ?fake=<kịch-bản> hoặc luồng camera thật từ B5.
 */

import { mountSessionScreen } from "./session-view.js";

export const b6CprScreen = {
  id: "b6-cpr",
  orientation: "landscape",
  render(ctx) {
    return mountSessionScreen(ctx, {
      defaultModule: "cpr",
      defaultState: "dung-nhip",
    });
  },
};

export default b6CprScreen;
