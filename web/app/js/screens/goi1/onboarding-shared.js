import {
  el,
  createButton,
  createPictogram,
  createIllustration,
} from "../../components/index.js";
import { A0_WELCOME_SLIDES } from "../../fixtures/goi1.js";

/**
 * Xác định trạng thái hướng dẫn cấp lại quyền camera theo User-Agent thiết bị.
 * @param {string} [userAgent]
 * @returns {"tu-choi-ios" | "tu-choi-android"}
 */
export function detectCameraDeniedState(userAgent = "") {
  const ua = String(userAgent || "");
  if (/iPhone|iPad|iPod/i.test(ua)) {
    return "tu-choi-ios";
  }
  return "tu-choi-android";
}

/**
 * Gọi getUserMedia khi người dùng chủ động bấm nút xin quyền camera.
 * Dừng ngay các track sau khi được cấp quyền để không giữ đèn camera ở Trang chủ.
 * @param {{ getUserMedia?: (constraints: MediaStreamConstraints) => Promise<MediaStream> } | null} [mediaDevices]
 * @returns {Promise<{ granted: boolean, error: unknown }>}
 */
export async function requestCameraPermission(mediaDevices) {
  const devices =
    mediaDevices !== undefined
      ? mediaDevices
      : typeof navigator !== "undefined"
        ? navigator.mediaDevices
        : null;

  if (!devices || typeof devices.getUserMedia !== "function") {
    return {
      granted: false,
      error: new Error("Thiết bị không hỗ trợ getUserMedia"),
    };
  }

  try {
    const stream = await devices.getUserMedia({ video: true, audio: false });
    if (stream && typeof stream.getTracks === "function") {
      for (const track of stream.getTracks()) {
        if (track && typeof track.stop === "function") {
          track.stop();
        }
      }
    }
    return { granted: true, error: null };
  } catch (err) {
    return { granted: false, error: err };
  }
}

function renderStepDots(activeStep, totalSteps) {
  const dots = [];
  for (let i = 1; i <= totalSteps; i += 1) {
    const cls =
      i === activeStep
        ? "onboard-dots__dot onboard-dots__dot--active"
        : "onboard-dots__dot";
    dots.push(
      el("span", {
        className: cls,
        dataset: { step: String(i), active: i === activeStep ? "true" : "false" },
      })
    );
  }
  return el("div", { className: "onboard-dots", "aria-hidden": "true" }, dots);
}

/**
 * Dựng hình minh hoạ cho khung mở đầu A0 / A0c:
 * - Nếu đã có hình tương ứng trong component Illustration (js/components/illustration.js) thì dùng Illustration.
 * - Nếu chưa có hình Illustration tương ứng thì giữ Pictogram của Gói 0 (không tự vẽ hình mới có người thật).
 * - Chữ mô tả chỗ đặt hình của bản low-fi luôn đưa vào aria-label, không hiện trên màn.
 */
export function renderOnboardStageGraphic({
  illustrationType = null,
  pictogramKind = "đặt máy",
  caption = "",
} = {}) {
  if (illustrationType) {
    const illu = createIllustration({
      type: illustrationType,
      label: caption,
    });
    illu.classList.add("onboard-stage__illustration");
    const img = illu.querySelector("img");
    if (img && caption) {
      img.setAttribute("aria-label", caption);
    }
    return illu;
  }

  return createPictogram({
    kind: pictogramKind,
    size: "lg",
    label: caption,
    className: "onboard-stage__pictogram",
  });
}

/**
 * Dựng màn chào A0 (1/3, 2/3, 3/3) theo đúng Figma 76:6, 76:19, 76:32.
 * @param {1 | 2 | 3} step
 * @param {{ store?: any, go?: (id: string, params?: Record<string, any>) => any }} ctx
 */
export function renderWelcomeSlide(step, ctx = {}) {
  const slide = A0_WELCOME_SLIDES[step] || A0_WELCOME_SLIDES[1];

  const handleNext = async () => {
    if (slide.step === 3 && ctx.store && typeof ctx.store.updateProfile === "function") {
      await ctx.store.updateProfile({ welcomed: true });
    }
    if (typeof ctx.go === "function") {
      await ctx.go(slide.nextId);
    }
  };

  return el(
    "div",
    {
      className: "app-frame",
      dataset: {
        screen: slide.id,
        step: String(slide.step),
      },
    },
    [
      el("main", { className: "onboard-screen", id: "main-content" }, [
        el("div", { className: "onboard-stage" }, [
          renderOnboardStageGraphic({
            illustrationType: slide.illustrationType,
            pictogramKind: slide.pictogramKind,
            caption: slide.caption,
          }),
        ]),
        el("div", { className: "onboard-copy" }, [
          el("h1", { className: "onboard-title" }, slide.title),
          el("p", { className: "onboard-body" }, slide.body),
          renderStepDots(slide.step, slide.total),
        ]),
        el("div", { className: "onboard-actions" }, [
          createButton({
            label: slide.ctaLabel,
            kind: "primary",
            size: "lg",
            onClick: handleNext,
          }),
        ]),
      ]),
    ]
  );
}
