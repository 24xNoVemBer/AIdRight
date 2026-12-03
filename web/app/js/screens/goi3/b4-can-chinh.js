/**
 * Màn B4 — Căn chỉnh camera trước phiên tập (ngang 844×390).
 * Figma: 80:59 (chưa đạt) · 80:84 (đang khoá) · 80:109 (Cầm máu).
 *
 * Quy tắc bắt buộc:
 * - Camera lật gương với đường căn chỉnh trong suốt.
 * - CPR: mở camera trước, chạy createVision(), đo độ sáng khung hình; đủ 3 điều kiện liên tục 2s thì khoá rồi sang B5.
 * - Câu nhắc sửa tư thế đọc bằng giọng nói (speechSynthesis, vi-VN nếu có) mỗi 6 giây.
 * - Cầm máu: dựng giao diện, điều kiện để người tập tự xác nhận.
 */

import { el } from "../../components/dom.js";
import { createButton } from "../../components/button.js";
import { createSessionTopBar } from "../../components/session-topbar.js";
import { createPracticeShell } from "../../components/practice-shell.js";
import { B4_CAN_CHINH_FIXTURES } from "../../fixtures/goi3.js";
import { detectCameraDeniedState } from "../goi1/onboarding-shared.js";
import {
  isStaticStatePreview,
  pickSessionFlowParams,
  speakVietnamese,
  stopSpeaking,
} from "./shared.js";
import {
  createCprAlignmentTracker,
  createFakeVisionSession,
  createVideoBrightnessMeter,
  getCprPropCopy,
  wrapSharedVisionHandle,
} from "./alignment-logic.js";

const VALID_STATES = ["chua-dat", "dang-khoa", "cam-mau"];

export async function openPracticeCamera(video, height) {
  const stream = await globalThis.navigator?.mediaDevices?.getUserMedia?.({
    video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: height } },
    audio: false,
  });
  if (!stream) {
    throw new Error("Thiết bị không hỗ trợ camera trên trình duyệt.");
  }
  try {
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    await video.play?.();
    return stream;
  } catch (error) {
    stream.getTracks().forEach((track) => track.stop());
    video.srcObject = null;
    throw new Error("Camera playback failed", { cause: error });
  }
}

export async function routeCameraDenial(error, { store, go }, isDestroyed) {
  if (error?.name !== "NotAllowedError" && error?.name !== "PermissionDeniedError") {
    return false;
  }
  await store?.updateProfile?.({ cameraPermission: "denied" });
  if (!isDestroyed()) {
    await go("a0c-quyen-camera", {
      state: detectCameraDeniedState(globalThis.navigator?.userAgent),
    }, { replace: true });
  }
  return true;
}

export function createCameraRecoveryStage({ retry, back, doc }) {
  let retrying = false;
  const retryButton = createButton({
    label: "Thử lại",
    kind: "primary",
    size: "lg",
    onClick: () => {
      if (!retrying) {
        retrying = true;
        retryButton.disabled = true;
        retry();
      }
    },
  });
  return el("main", {
    className: "session-stage",
    style: {
      flex: "1",
      flexDirection: "column",
      alignItems: "flex-start",
      gap: "var(--space-8)",
      marginBottom: "0",
      padding: "var(--space-12) var(--space-32)",
      backgroundColor: "var(--v2-status-warning-bg)",
      color: "var(--v2-status-warning-ink)",
    },
  }, [
    el("div", { role: "status" }, [
      el("h2", {
        className: "goi3-b5-prompt session-prompt__text",
        style: {
          color: "inherit",
          fontSize: "clamp(28px, 5.25vw, 44px)",
          lineHeight: "1.1",
        },
      }, "Camera chưa khả dụng", doc),
      el("p", {}, "Kiểm tra quyền camera và thiết bị.", doc),
    ], doc),
    el("div", {
      className: "goi3-actions",
      style: {
        display: "grid",
        gap: "var(--space-16)",
        width: "min(240px, 100%)",
        marginTop: "0",
        paddingTop: "0",
      },
    }, [
      retryButton,
      createButton({ label: "Quay lại", kind: "secondary", onClick: back }),
    ], doc),
  ], doc);
}

export function render(ctx) {
  const { params = {}, store, go, back } = ctx;
  const isFake =
    params.fake !== undefined &&
    params.fake !== null &&
    String(params.fake).trim() !== "" &&
    params.fake !== false &&
    params.fake !== "0" &&
    params.fake !== "false";
  const isStatic = !isFake && isStaticStatePreview(params, VALID_STATES);
  const moduleKey =
    params.state === "cam-mau" || params.module === "cam-mau" ? "cam-mau" : "cpr";
  const propKey =
    params.prop || store?.getProfile?.()?.lastProp?.[moduleKey] || "goi";

  let destroyed = false;
  let forwardingVision = false;
  let lockAdvanceTimer = null;
  let ownedVisionHandle = null;
  const backToSetup = () => {
    forwardingVision = false;
    return back("b2-dat-may", pickSessionFlowParams(params, { module: moduleKey }));
  };

  const settings = store?.getSettings?.() || { voiceVolume: 80 };

  const initialFixtureKey = isStatic
    ? params.state
    : moduleKey === "cam-mau"
      ? "cam-mau"
      : "chua-dat";
  const baseSpec = B4_CAN_CHINH_FIXTURES[initialFixtureKey];

  let viewState = {
    contextText: baseSpec.contextText,
    timerText: baseSpec.timerText,
    locked: isStatic && baseSpec.locked,
    conditions: baseSpec.conditions.map((c) => ({ ...c, met: isStatic && c.met })),
    prompt: baseSpec.prompt,
  };

  if (!isStatic && moduleKey === "cpr" && propKey !== "goi") {
    viewState.conditions = viewState.conditions.map((c) =>
      c.id === "prop" ? { ...c, label: getCprPropCopy(propKey).inFrameUnmet } : c
    );
  }

  const frame = el("section", {
    className: "session-frame goi3-session",
    "data-v2-mode": "practice",
    dataset: {
      screen: "b4-can-chinh",
      state: initialFixtureKey,
      locked: String(viewState.locked),
    },
  });

  const topBarNode = createSessionTopBar({
    contextText: viewState.contextText,
    timerText: viewState.timerText,
    onPause: backToSetup,
  });
  const guide = el("div", { className: "practice__guide", "aria-hidden": "true" });
  let shell;

  function attachPracticeShell() {
    shell = createPracticeShell(frame, {
      onPause: backToSetup,
      onCheckToggle: moduleKey === "cam-mau" ? toggleBleedCondition : undefined,
    });
    shell.overlaySlot.appendChild(guide);
  }

  attachPracticeShell();

  function advanceToB5() {
    if (destroyed) {
      return;
    }
    forwardingVision = true;
    go(
      "b5-muc-tieu",
      pickSessionFlowParams(params, {
        module: moduleKey,
        prop: propKey,
      }),
      { replace: true }
    );
  }

  function toggleBleedCondition(id) {
    if (destroyed || viewState.locked) return;

    viewState.conditions = viewState.conditions.map((condition) =>
      condition.id === id ? { ...condition, met: !condition.met } : condition
    );
    syncAlignmentDom();
    confirmBleedAndAdvance();
  }

  function confirmBleedAndAdvance() {
    if (destroyed || viewState.locked || (!isStatic && !ownedVisionHandle) ||
        !viewState.conditions.every((condition) => condition.met)) {
      return;
    }
    viewState = {
      ...viewState,
      locked: true,
      prompt: B4_CAN_CHINH_FIXTURES["cam-mau"].lockedPrompt,
    };
    syncAlignmentDom();
    const delayMs = isFake || params.fast === "1" ? 80 : 450;
    lockAdvanceTimer = setTimeout(advanceToB5, delayMs);
  }

  function syncAlignmentDom() {
    frame.setAttribute("data-locked", String(viewState.locked));
    shell.update({
      state: "calibrating", level: ctx.params?.cap || ctx.params?.level || 1, module: moduleKey,
      title: viewState.contextText, chip: { kind: "calibrating", label: "Đang căn chỉnh" },
      timerText: "", stepLabel: "",
      prompt: { text: viewState.prompt, glyph: viewState.locked ? "check" : null, size: "l" },
      ring: null, progress: ["todo", "todo", "todo", "todo", "todo"],
      checklist: viewState.conditions.map(({ id, label, met, status }) => ({
        id, label, status: status ?? (met ? "ok" : "pending"),
      })),
    });
  }

  async function startLiveOrFakeAlignment() {
    if (destroyed) {
      return;
    }

    let videoEl = null;
    let stream = null;
    if (!isFake) {
      videoEl = globalThis.document.createElement("video");
      try {
        stream = await openPracticeCamera(videoEl, 360);
      } catch (error) {
        if (destroyed) {
          return;
        }
        if (await routeCameraDenial(error, ctx, () => destroyed) || destroyed) {
          return;
        }
        frame.setAttribute("data-state", "camera-error");
        frame.replaceChildren(topBarNode, createCameraRecoveryStage({
          retry: startLiveOrFakeAlignment,
          back: backToSetup,
        }));
        return;
      }
      if (destroyed) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      if (frame.getAttribute("data-state") === "camera-error") {
        frame.setAttribute("data-state", initialFixtureKey);
        attachPracticeShell();
        syncAlignmentDom();
      }
      videoEl.setAttribute("data-mirrored", "");
      shell.cameraSlot.replaceChildren(videoEl, shell.overlaySlot);
    }

    // 1. Luồng Cầm máu: tự xác nhận
    if (moduleKey === "cam-mau") {
      if (isFake) {
        const existing = store?.getActiveVision?.();
        if (existing && (!existing.isFake || existing.video)) {
          existing.close?.();
        }
        const fakeHandle =
          existing && existing.isFake && !existing.video
            ? existing
            : createFakeVisionSession();
        ownedVisionHandle = fakeHandle;
        store?.setActiveVision?.(fakeHandle);
        confirmBleedAndAdvance();
        return;
      }

      const camOnlyHandle = wrapSharedVisionHandle({
        rawVision: {
          meter: { reset() {}, resetCount() {} },
          process() {
            return null;
          },
          async restart() {},
          async attach() {},
          stop() {},
          close() {},
        },
        video: videoEl,
        stream,
        isFake: false,
      });
      ownedVisionHandle = camOnlyHandle;
      store?.setActiveVision?.(camOnlyHandle);
      confirmBleedAndAdvance();
      return;
    }

    // 2. Luồng CPR: đo thật 3 điều kiện liên tục 2 giây + đọc giọng nói mỗi 6 giây
    const holdMs = params.fast === "1" ? 120 : 2000;
    const tracker = createCprAlignmentTracker({
      prop: propKey,
      holdMs,
      voiceIntervalMs: 6000,
      onSpeak: (text) => {
        if (!isFake) {
          speakVietnamese(text, { volumePct: settings.voiceVolume });
        }
      },
      onLocked: (lockedSnap) => {
        if (destroyed) {
          return;
        }
        viewState = {
          ...viewState,
          locked: true,
          conditions: lockedSnap.conditions,
          prompt: lockedSnap.prompt,
        };
        syncAlignmentDom();
        const afterLockDelay = isFake || params.fast === "1" ? 80 : 450;
        lockAdvanceTimer = setTimeout(advanceToB5, afterLockDelay);
      },
    });

    if (isFake) {
      const existing = store?.getActiveVision?.();
      if (existing && (!existing.isFake || existing.video)) {
        existing.close?.();
      }
      const fakeHandle =
        existing && existing.isFake && !existing.video
          ? existing
          : createFakeVisionSession({
              unmetDurationMs: params.fast === "1" ? 30 : 220,
            });
      ownedVisionHandle = fakeHandle;
      store?.setActiveVision?.(fakeHandle);

      fakeHandle.setOnFrame((msg) => {
        if (destroyed || tracker.isLocked()) {
          return;
        }
        const snap = tracker.update(msg, { brightness: 130 });
        if (!snap.locked) {
          viewState = {
            ...viewState,
            locked: false,
            conditions: snap.conditions,
            prompt: snap.prompt,
          };
          syncAlignmentDom();
        }
      });
      return;
    }

    // Mở camera trước + khởi chạy MediaPipe Pose thật từ web/vision/pose.js
    try {
      await store?.updateProfile?.({ cameraPermission: "granted" });

      if (destroyed) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      const measureBrightness = createVideoBrightnessMeter();
      const { createVision } = await import("../../../../vision/pose.js");

      let sharedHandle = null;
      const rawVision = await createVision({
        model: "full",
        onFrame: (msg) => {
          if (sharedHandle) {
            sharedHandle._emitFrame(msg);
          }
        },
      });

      if (destroyed) {
        rawVision.close();
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      sharedHandle = wrapSharedVisionHandle({
        rawVision,
        video: videoEl,
        stream,
        isFake: false,
      });
      ownedVisionHandle = sharedHandle;
      store?.setActiveVision?.(sharedHandle);

      sharedHandle.setOnFrame((msg) => {
        if (destroyed || tracker.isLocked()) {
          return;
        }
        const brightness = measureBrightness(videoEl);
        const snap = tracker.update(msg, { brightness });
        if (!snap.locked) {
          viewState = {
            ...viewState,
            locked: false,
            conditions: snap.conditions,
            prompt: snap.prompt,
          };
          syncAlignmentDom();
        }
      });

      await sharedHandle.attach(videoEl);
    } catch {
      if (destroyed) {
        return;
      }
      if (ownedVisionHandle) {
        ownedVisionHandle.close();
        store?.clearActiveVision?.();
        ownedVisionHandle = null;
      } else {
        stream.getTracks().forEach((track) => track.stop());
      }
      viewState = {
        ...viewState,
        locked: false,
        prompt: "Chưa có quyền camera",
      };
      syncAlignmentDom();
    }
  }

  syncAlignmentDom();

  if (!isStatic) {
    queueMicrotask(() => {
      startLiveOrFakeAlignment();
    });
  }

  frame.destroy = () => {
    destroyed = true;
    stopSpeaking();
    if (lockAdvanceTimer !== null) {
      clearTimeout(lockAdvanceTimer);
      lockAdvanceTimer = null;
    }
    if (ownedVisionHandle) {
      ownedVisionHandle.setOnFrame(null);
      if (!forwardingVision) {
        ownedVisionHandle.close();
        store?.clearActiveVision?.();
      }
    }
  };

  return frame;
}

export default {
  id: "b4-can-chinh",
  orientation: "landscape",
  render,
};
