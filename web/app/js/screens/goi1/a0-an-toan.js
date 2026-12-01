import { el, createButton } from "../../components/index.js";
import { A0_SAFETY_CONTENT } from "../../fixtures/goi1.js";

/**
 * Màn A0 An toàn (Figma: 76:45)
 * Quy tắc bắt buộc: người dùng phải bấm "Tôi hiểu" mới đi tiếp sang A0c Quyền camera.
 */
export const a0AnToanScreen = {
  id: "a0-an-toan",
  orientation: "portrait",
  render(ctx = {}) {
    const handleConfirm = async () => {
      if (ctx.store && typeof ctx.store.updateProfile === "function") {
        await ctx.store.updateProfile({
          welcomed: true,
          safetyAccepted: true,
        });
      }
      if (typeof ctx.go === "function") {
        await ctx.go("a0c-quyen-camera", ctx.params || {});
      }
    };

    const handleStationMode = async () => {
      if (typeof ctx.go === "function") {
        await ctx.go("a3-4-mo-tram");
      }
    };

    const bulletNodes = A0_SAFETY_CONTENT.bullets.map((line) => el("li", {}, line));

    return el(
      "div",
      {
        className: "app-frame",
        dataset: { screen: "a0-an-toan" },
      },
      [
        el("main", { className: "onboard-screen", id: "main-content" }, [
          el("h1", { className: "onboard-title" }, A0_SAFETY_CONTENT.title),
          el("div", { className: "onboard-card" }, [
            el("ul", { className: "onboard-list" }, bulletNodes),
          ]),
          el("div", { className: "onboard-actions" }, [
            createButton({
              label: A0_SAFETY_CONTENT.confirmLabel,
              kind: "primary",
              size: "lg",
              onClick: handleConfirm,
            }),
            createButton({
              label: A0_SAFETY_CONTENT.stationLabel,
              kind: "text",
              size: "md",
              onClick: handleStationMode,
            }),
          ]),
        ]),
      ]
    );
  },
};

export default a0AnToanScreen;
