import {
  el,
  createButton,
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

export function renderOnboardStageGraphic(name, alt, height) {
  return el("img", {
    src: `./assets/illustrations/${name}.webp`,
    alt,
    width: 390,
    height,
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
          renderOnboardStageGraphic(slide.id, slide.caption, 460),
        ]),
        el("div", { className: "onboard-sheet" }, [
          el("div", { className: "onboard-copy" }, [
            renderStepDots(slide.step, slide.total),
            el("h1", { className: "onboard-title" }, slide.title),
            el("p", { className: "onboard-body" }, slide.body),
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
      ]),
    ]
  );
}
