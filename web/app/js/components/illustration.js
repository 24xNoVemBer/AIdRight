import { el } from "./dom.js";

const PROP_FILE_MAP = {
  "búp bê tập CPR": "h5-bup-be.svg",
  "Búp bê tập CPR": "h5-bup-be.svg",
  gối: "h5-goi.svg",
  Gối: "h5-goi.svg",
  "thú bông": "h5-thu-bong.svg",
  "Thú bông": "h5-thu-bong.svg",
  khăn: "h5-khan.svg",
  "Khăn sạch": "h5-khan.svg",
  áo: "h5-ao.svg",
  "Áo hoặc vải sạch": "h5-ao.svg",
};

/**
 * Illustration/* (Figma: 110:53, 110:921, 110:922, 110:923, 111:1054)
 * Quy tắc từ ngữ AGENTS.md: luôn dùng "búp bê tập CPR", không hiển thị chữ "manikin".
 */
export function createIllustration(props = {}) {
  const {
    type = "ép tim",
    phase = "lên",
    propKind = "búp bê tập CPR",
    label = "",
    assetBase = "./assets/illustrations",
  } = props;

  let fileName = "h1-ep-tim-len.svg";
  let width = 350;
  let height = 175;
  let isProp = false;

  const safeProp =
    propKind === "manikin" || propKind === "bup-be"
      ? "búp bê tập CPR"
      : propKind;

  switch (type) {
    case "đặt tay":
      fileName = "h2-dat-tay.svg";
      break;
    case "cầm máu":
      fileName = "h3-cam-mau.svg";
      break;
    case "đặt máy CPR":
    case "Đặt máy CPR":
      fileName = "h4-dat-may.svg";
      height = 214;
      break;
    case "đạo cụ":
      isProp = true;
      fileName = PROP_FILE_MAP[safeProp] || "h5-bup-be.svg";
      width = 80;
      height = 80;
      break;
    case "ép tim":
    default:
      fileName =
        phase === "xuống" || phase === "down"
          ? "h1-ep-tim-xuong.svg"
          : "h1-ep-tim-len.svg";
      break;
  }

  const classes = isProp
    ? "illustration-frame illustration-frame--prop"
    : "illustration-frame";

  return el(
    "figure",
    {
      className: classes,
      dataset: {
        type,
        phase: type === "ép tim" ? phase : undefined,
        prop: isProp ? safeProp : undefined,
      },
    },
    [
      el("img", {
        src: `${assetBase}/${fileName}`,
        width,
        height,
        alt: label || "",
        "aria-hidden": label ? null : "true",
      }),
    ]
  );
}
