/**
 * Màn B6x Phiên bị gián đoạn & Máy đang nóng (id: "b6x", ngang 844×390).
 * Hỗ trợ 2 trạng thái Figma: gián đoạn (80:392) và máy nóng (80:411).
 */

import { mountSessionScreen } from "./session-view.js";

export const b6xScreen = {
  id: "b6x",
  orientation: "landscape",
  render(ctx) {
    const params = ctx?.params || {};
    const effectiveParams =
      !params.state && !params.fake && !params.live
        ? { ...params, state: "gian-doan" }
        : params;
    return mountSessionScreen(
      { ...ctx, params: effectiveParams },
      {
        defaultModule: "cpr",
        defaultState: "gian-doan",
      }
    );
  },
};

export default b6xScreen;
