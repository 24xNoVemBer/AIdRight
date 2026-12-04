import { el, createButton } from "../../components/index.js";
import { A0C_CAMERA_CONTENT } from "../../fixtures/goi1.js";
import {
  detectCameraDeniedState,
  requestCameraPermission,
  renderOnboardStageGraphic,
} from "./onboarding-shared.js";

const VALID_STATES = new Set(["xin-quyen", "tu-choi-ios", "tu-choi-android"]);

function resolveUserAgent(ctx) {
  if (ctx?.store && typeof ctx.store.getRuntime === "function") {
    const runtimeUa = ctx.store.getRuntime("userAgent", null);
    if (typeof runtimeUa === "string") {
      return runtimeUa;
    }
  }
  if (typeof navigator !== "undefined" && typeof navigator.userAgent === "string") {
    return navigator.userAgent;
  }
  return "";
}

function resolveMediaDevices(ctx) {
  if (ctx?.store && typeof ctx.store.getRuntime === "function") {
    // Sentinel: store.getRuntime(key, undefined) falls back to null (default param), which
    // looked like "no camera" and skipped getUserMedia on real devices (QA-04 P1).
    const NOT_SET = {};
    const runtimeDevices = ctx.store.getRuntime("cameraMediaDevices", NOT_SET);
    if (runtimeDevices !== NOT_SET) {
      return runtimeDevices;
    }
  }
  return undefined;
}

function resolveCameraScreenState(ctx) {
  const paramState = ctx?.params?.state;
  if (paramState && VALID_STATES.has(paramState)) {
    return paramState;
  }
  const profile = ctx?.store?.getProfile?.();
  if (profile?.cameraPermission === "denied") {
    return detectCameraDeniedState(resolveUserAgent(ctx));
  }
  return "xin-quyen";
}

/**
 * Màn A0c Quyền camera (Figma: 76:71, 76:84, 76:99)
 * Quy tắc:
 * - Giải thích trước, chỉ gọi getUserMedia khi bấm "Cho phép camera" hoặc "Thử lại".
 * - Bị từ chối thì chọn hướng dẫn iOS / Android theo navigator.userAgent.
 * - Hỗ trợ ?state=xin-quyen | tu-choi-ios | tu-choi-android để xem/chụp cả 3 trạng thái.
 */
export const a0cQuyenCameraScreen = {
  id: "a0c-quyen-camera",
  orientation: "portrait",
  render(ctx = {}) {
    const activeState = resolveCameraScreenState(ctx);
    const nextScreenId = ctx?.params?.next || "home";
    const promptCopy = A0C_CAMERA_CONTENT["xin-quyen"];
    const nextParams = Object.fromEntries(
      Object.entries(ctx?.params || {}).filter(([key]) => !["next", "state"].includes(key))
    );
    let busy = false;

    const handleAllowOrRetry = async () => {
      if (busy) {
        return;
      }
      busy = true;
      try {
        const result = await requestCameraPermission(resolveMediaDevices(ctx));
        if (result.granted) {
          if (ctx.store && typeof ctx.store.updateProfile === "function") {
            await ctx.store.updateProfile({
              cameraPermission: "granted",
              onboarded: true,
            });
          }
          if (typeof ctx.go === "function") {
            await ctx.go(nextScreenId, nextParams);
          }
          return;
        }

        if (ctx.store && typeof ctx.store.updateProfile === "function") {
          await ctx.store.updateProfile({
            cameraPermission: "denied",
          });
        }
        const deniedState = detectCameraDeniedState(resolveUserAgent(ctx));
        if (typeof ctx.go === "function") {
          await ctx.go("a0c-quyen-camera", { ...ctx.params, state: deniedState }, { replace: true });
        }
      } finally {
        busy = false;
      }
    };

    const handleSkip = async () => {
      if (ctx.store && typeof ctx.store.updateProfile === "function") {
        await ctx.store.updateProfile({
          cameraPermission: "skipped",
          onboarded: true,
        });
      }
      if (typeof ctx.go === "function") {
        await ctx.go(nextScreenId, nextParams);
      }
    };

    const handleOpenSettings = async () => {
      if (typeof ctx.go === "function") {
        await ctx.go("a0c-quyen-camera", { ...ctx.params, state: "xin-quyen" }, { replace: true });
      }
    };

    if (activeState === "tu-choi-ios" || activeState === "tu-choi-android") {
      const deniedCopy = A0C_CAMERA_CONTENT[activeState];
      const stepNodes = deniedCopy.steps.map((stepText) => el("li", {}, stepText));

      return el(
        "div",
        {
          className: "app-frame",
          dataset: {
            screen: "a0c-quyen-camera",
            cameraState: activeState,
          },
        },
        [
          el("main", { className: "onboard-screen", id: "main-content" }, [
            el("div", { className: "onboard-copy" }, [
              el("h1", { className: "onboard-title" }, deniedCopy.title),
              el("p", { className: "onboard-body" }, deniedCopy.body),
            ]),
            el("div", { className: "onboard-card" }, [
              el("ol", { className: "onboard-steps" }, stepNodes),
            ]),
            el("div", { className: "onboard-actions" }, [
              createButton({
                label: deniedCopy.settingsLabel,
                kind: "primary",
                size: "lg",
                onClick: handleOpenSettings,
              }),
              createButton({
                label: deniedCopy.retryLabel,
                kind: "secondary",
                size: "lg",
                onClick: handleAllowOrRetry,
              }),
              createButton({
                label: promptCopy.skipLabel,
                kind: "text",
                size: "md",
                onClick: handleSkip,
              }),
            ]),
          ]),
        ]
      );
    }

    return el(
      "div",
      {
        className: "app-frame",
        dataset: {
          screen: "a0c-quyen-camera",
          cameraState: "xin-quyen",
        },
      },
      [
        el("main", { className: "onboard-screen", id: "main-content" }, [
          el("div", { className: "onboard-stage onboard-stage--camera" }, [
            renderOnboardStageGraphic("a0c-quyen-camera", promptCopy.caption, 420),
          ]),
          el("div", { className: "onboard-sheet" }, [
            el("div", { className: "onboard-copy" }, [
              el("h1", { className: "onboard-title" }, promptCopy.title),
              el("p", { className: "onboard-body" }, promptCopy.body),
            ]),
            el("div", { className: "onboard-actions" }, [
              createButton({
                label: promptCopy.allowLabel,
                kind: "primary",
                size: "lg",
                onClick: handleAllowOrRetry,
              }),
              createButton({
                label: promptCopy.skipLabel,
                kind: "text",
                size: "md",
                onClick: handleSkip,
              }),
            ]),
          ]),
        ]),
      ]
    );
  },
};

export { detectCameraDeniedState, requestCameraPermission };
export default a0cQuyenCameraScreen;
