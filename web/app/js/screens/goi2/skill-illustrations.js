import { el } from "../../components/dom.js";
import { createIllustration } from "../../components/illustration.js";

const FIGMA_IMAGES = {
  "ep-dung-nhip": ["ep-dung-nhip", 326, 164, 218],
  "ngua-dau-nang-cam": ["ngua-dau-nang-cam", 358, 153, 180],
  "dat-tay": ["dat-tay", 326, 164, 191],
  "dat-khan": ["dat-khan", 326, 164, 210],
  "kiem-tra-phan-ung": ["kiem-tra-phan-ung", 358, 153, 180],
  "goi-115": ["goi-115", 358, 153, 180],
  "dat-them-khan": ["dat-them-khan", 358, 153, 180],
};

// POL-01: tranh thổi ngạt (a1-2-thoi-hoi.webp) giữ trong repo nhưng chưa được hiện cho học viên.
const CAPTIONS_ONLY = new Set(["thoi-2-hoi", "5-hoi-thoi-dau"]);

export function createSkillIllustrationStage({ key, illustrationKind, captions }) {
  const image = FIGMA_IMAGES[key];
  if (image) {
    const [name, width, height, frameHeight] = image;
    return el("figure", {
      className: "goi2-figure-box goi2-figure-box--figma",
      dataset: { illustrationKind },
      style: { minHeight: `${frameHeight}px` },
    }, [
      el("img", {
        src: `./assets/illustrations/a1-2-${name}.webp`,
        alt: captions.join(". "),
        width,
        height,
      }),
    ]);
  }

  return el("figure", { className: "goi2-figure-box", dataset: { illustrationKind } }, [
    CAPTIONS_ONLY.has(key) ? null : createIllustration({ type: illustrationKind, label: "" }),
    el("figcaption", { className: "goi2-figure-box__captions" },
      captions.map((line, index) => el("p", {
        className: index === 0
          ? "goi2-figure-box__caption"
          : "goi2-figure-box__caption goi2-figure-box__caption--sub",
      }, line))
    ),
  ]);
}
