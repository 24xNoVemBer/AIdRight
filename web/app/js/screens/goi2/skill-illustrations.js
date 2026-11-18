/**
 * Bộ hình minh hoạ kỹ thuật cho A1.2 Thẻ kỹ năng (9 trạng thái Figma).
 * - Các kỹ năng camera (ép tim, đặt tay, cầm máu) dùng trực tiếp createIllustration của Gói 0.
 * - Các kỹ năng tự xác nhận (H10, H15, H16, H17, H18) vẽ vector SVG chuẩn giải phẫu theo
 *   docs/specs/2026-11-15-hinh-huong-dan-design.md, sử dụng 100% biến màu từ tokens.css.
 */

import { el, svgEl } from "../../components/dom.js";
import { createIllustration } from "../../components/illustration.js";

function createBaseCanvas(children) {
  return svgEl(
    "svg",
    {
      viewBox: "0 0 360 156",
      width: "326",
      height: "142",
      fill: "none",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      className: "goi2-skill-svg",
      "aria-hidden": "true",
    },
    children
  );
}

/**
 * H10 — Ngửa đầu nâng cằm:
 * Nạn nhân nằm ngửa (gáy chạm sàn, mũi & xương cằm hướng lên).
 * Một bàn tay đặt phẳng trên trán ấn nhẹ ra sau, hai ngón tay kia đỡ dưới xương cằm nâng lên, cổ để trống.
 */
function renderHeadTiltChinLiftSvg() {
  return createBaseCanvas([
    svgEl("line", {
      x1: "36",
      y1: "140",
      x2: "324",
      y2: "140",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    // Lồng ngực & vai nạn nhân nằm ngửa
    svgEl("path", {
      d: "M52 138C52 114 72 104 104 104H174C186 104 194 112 194 124V138H52Z",
      fill: "var(--color-bg-subtle)",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    // Vùng cổ để trống hoàn toàn (không có ngón tay đè vào mô mềm cổ)
    svgEl("path", {
      d: "M194 124L220 120",
      stroke: "var(--color-text-primary)",
      "stroke-width": "13",
    }),
    svgEl("path", {
      d: "M194 124L220 120",
      stroke: "var(--color-bg-subtle)",
      "stroke-width": "8",
    }),
    // Đầu nạn nhân nhìn nghiêng đã ngửa: cằm nhô cao bên trái (224,84), mũi (252,82), trán dốc xuống phải (280,98), gáy chạm sàn (268,138)
    svgEl("path", {
      d: "M218 114C214 100 218 86 226 84C234 82 238 88 244 86C250 80 256 80 260 86C274 88 288 98 290 114C292 128 280 138 262 138H236C224 138 220 126 218 114Z",
      fill: "var(--color-bg-subtle)",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    // Đường mở thông đường thở (nét đứt Cobalt)
    svgEl("path", {
      d: "M236 74C228 92 214 106 186 112",
      stroke: "var(--color-brand-cobalt)",
      "stroke-width": "2.4",
      "stroke-dasharray": "4 4",
    }),
    // Bàn tay phải đặt phẳng lên trán ấn nhẹ ngửa đầu
    svgEl("path", {
      d: "M318 62L284 88",
      stroke: "var(--color-text-primary)",
      "stroke-width": "13",
    }),
    svgEl("path", {
      d: "M318 62L284 88",
      stroke: "var(--color-bg-card)",
      "stroke-width": "8",
    }),
    svgEl("rect", {
      x: "264",
      y: "82",
      width: "30",
      height: "10",
      rx: "5",
      transform: "rotate(26 264 82)",
      fill: "var(--color-bg-card)",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    // Hai ngón tay trái đỡ từ dưới mỏm xương cằm nâng thẳng lên (cổ bên dưới vẫn trống)
    svgEl("path", {
      d: "M186 78L210 92",
      stroke: "var(--color-text-primary)",
      "stroke-width": "12",
    }),
    svgEl("path", {
      d: "M186 78L210 92",
      stroke: "var(--color-bg-card)",
      "stroke-width": "7",
    }),
    svgEl("path", {
      d: "M210 94L221 86M214 99L225 90",
      stroke: "var(--color-text-primary)",
      "stroke-width": "6",
    }),
    svgEl("path", {
      d: "M210 94L221 86M214 99L225 90",
      stroke: "var(--color-bg-card)",
      "stroke-width": "2.4",
    }),
    // Mũi tên Cobalt chỉ hướng nâng xương cằm lên
    svgEl("path", {
      d: "M224 72V46M218 53L224 45L230 53",
      stroke: "var(--color-brand-cobalt)",
      "stroke-width": "2.6",
    }),
  ]);
}

/**
 * H15 — Kiểm tra phản ứng và nhịp thở:
 * Người sơ cứu quỳ cạnh, hai bàn tay đặt trên hai vai nạn nhân, đường nhìn nét đứt từ mắt xuống giữa ngực.
 */
function renderCheckResponseSvg() {
  return createBaseCanvas([
    svgEl("line", {
      x1: "36",
      y1: "140",
      x2: "324",
      y2: "140",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    // Thân người sơ cứu quỳ nghiêng phía sau
    svgEl("path", {
      d: "M252 54L276 98",
      stroke: "var(--color-text-primary)",
      "stroke-width": "26",
    }),
    svgEl("circle", {
      cx: "240",
      cy: "36",
      r: "15",
      fill: "var(--color-bg-card)",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    svgEl("path", {
      d: "M225 34C226 24 234 20 243 21C251 22 256 28 255 34C246 30 235 31 225 34Z",
      fill: "var(--color-text-primary)",
    }),
    // Nạn nhân nằm ngửa
    svgEl("path", {
      d: "M60 138C60 114 80 104 112 104H224C236 104 244 112 244 124V138H60Z",
      fill: "var(--color-bg-subtle)",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    svgEl("circle", {
      cx: "270",
      cy: "120",
      r: "18",
      fill: "var(--color-bg-subtle)",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    // Hai tay người sơ cứu đặt rõ lên vùng vai nạn nhân
    svgEl("path", {
      d: "M248 54L228 98",
      stroke: "var(--color-text-primary)",
      "stroke-width": "13",
    }),
    svgEl("path", {
      d: "M248 54L228 98",
      stroke: "var(--color-bg-card)",
      "stroke-width": "8",
    }),
    svgEl("rect", {
      x: "210",
      y: "96",
      width: "28",
      height: "10",
      rx: "5",
      fill: "var(--color-bg-card)",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    // Đường nhìn nét đứt từ tầm mắt hướng xuống giữa ngực + 3 vạch kiểm tra nhịp thở
    svgEl("line", {
      x1: "224",
      y1: "39",
      x2: "148",
      y2: "98",
      stroke: "var(--color-brand-cobalt)",
      "stroke-width": "2.5",
      "stroke-dasharray": "5 5",
    }),
    svgEl("path", {
      d: "M134 92L130 82M146 90V78M158 92L162 82",
      stroke: "var(--color-brand-cobalt)",
      "stroke-width": "2.5",
    }),
  ]);
}

/**
 * H16 — Gọi 115:
 * Điện thoại bật loa ngoài đặt trên sàn cạnh đầu nạn nhân, người sơ cứu quỳ sẵn hai tay giữa ngực.
 */
function renderCall115Svg() {
  return createBaseCanvas([
    svgEl("line", {
      x1: "36",
      y1: "140",
      x2: "328",
      y2: "140",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    // Người sơ cứu quỳ cạnh ngực nạn nhân (cùng phong cách H1)
    svgEl("path", {
      d: "M126 94L164 56",
      stroke: "var(--color-text-primary)",
      "stroke-width": "24",
    }),
    svgEl("circle", {
      cx: "178",
      cy: "38",
      r: "14",
      fill: "var(--color-bg-card)",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    svgEl("path", {
      d: "M164 36C165 27 172 23 180 24C188 25 192 30 192 36C184 32 173 33 164 36Z",
      fill: "var(--color-text-primary)",
    }),
    // Nạn nhân nằm ngửa
    svgEl("path", {
      d: "M46 138C46 116 64 106 94 106H198C210 106 218 114 218 126V138H46Z",
      fill: "var(--color-bg-subtle)",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    svgEl("circle", {
      cx: "242",
      cy: "120",
      r: "18",
      fill: "var(--color-bg-subtle)",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    // Hai tay thẳng đặt sẵn giữa ngực
    svgEl("path", {
      d: "M162 58L158 98",
      stroke: "var(--color-text-primary)",
      "stroke-width": "13",
    }),
    svgEl("path", {
      d: "M162 58L158 98",
      stroke: "var(--color-bg-card)",
      "stroke-width": "8",
    }),
    svgEl("rect", {
      x: "142",
      y: "96",
      width: "32",
      height: "10",
      rx: "5",
      fill: "var(--color-bg-card)",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    // Điện thoại đặt cạnh đầu nạn nhân + sóng loa ngoài màu Cobalt
    svgEl("rect", {
      x: "274",
      y: "120",
      width: "42",
      height: "18",
      rx: "4",
      fill: "var(--color-bg-card)",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    svgEl("line", {
      x1: "284",
      y1: "129",
      x2: "306",
      y2: "129",
      stroke: "var(--color-brand-cobalt)",
      "stroke-width": "2.5",
    }),
    svgEl("path", {
      d: "M286 108C292 102 298 102 304 108",
      stroke: "var(--color-brand-cobalt)",
      "stroke-width": "2.5",
    }),
    svgEl("path", {
      d: "M280 98C290 88 300 88 310 98",
      stroke: "var(--color-brand-cobalt)",
      "stroke-width": "2.5",
    }),
    svgEl("path", {
      d: "M274 88C288 74 302 74 316 88",
      stroke: "var(--color-brand-cobalt)",
      "stroke-width": "2.5",
    }),
  ]);
}

/**
 * H17 — Thổi 2 hơi / 5 hơi thổi đầu:
 * Đầu nạn nhân ngửa nhẹ (cổ trống), bàn tay trên trán bịt mũi, hai ngón nâng xương cằm,
 * đầu người sơ cứu cúi sát kín miệng nạn nhân, mũi tên Cobalt chỉ lồng ngực phồng lên.
 */
function renderRescueBreathsSvg() {
  return createBaseCanvas([
    svgEl("line", {
      x1: "36",
      y1: "140",
      x2: "324",
      y2: "140",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    // Đường ngực lúc bình thường (nét đứt mảnh) và lồng ngực phồng lên khi thổi hơi
    svgEl("path", {
      d: "M64 110H178",
      stroke: "var(--color-text-secondary)",
      "stroke-width": "2",
      "stroke-dasharray": "4 4",
    }),
    svgEl("path", {
      d: "M52 138C52 108 80 96 124 96C164 96 190 106 196 122V138H52Z",
      fill: "var(--color-bg-subtle)",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    // Mũi tên Cobalt chỉ ngực phồng lên
    svgEl("path", {
      d: "M124 86V56M117 64L124 55L131 64",
      stroke: "var(--color-brand-cobalt)",
      "stroke-width": "2.8",
    }),
    // Cổ để trống & đầu nạn nhân ngửa mở đường thở
    svgEl("path", {
      d: "M196 124L220 120",
      stroke: "var(--color-text-primary)",
      "stroke-width": "13",
    }),
    svgEl("path", {
      d: "M196 124L220 120",
      stroke: "var(--color-bg-subtle)",
      "stroke-width": "8",
    }),
    svgEl("path", {
      d: "M218 114C214 100 218 88 228 86C240 84 258 86 274 96C288 106 288 138 262 138H234C224 138 220 126 218 114Z",
      fill: "var(--color-bg-subtle)",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    // Thân và đầu người sơ cứu cúi sát ngậm kín miệng nạn nhân
    svgEl("path", {
      d: "M292 48L260 66",
      stroke: "var(--color-text-primary)",
      "stroke-width": "22",
    }),
    svgEl("circle", {
      cx: "242",
      cy: "70",
      r: "17",
      fill: "var(--color-bg-card)",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    svgEl("path", {
      d: "M226 66C228 54 238 51 248 53C256 55 260 61 259 68C249 63 236 63 226 66Z",
      fill: "var(--color-text-primary)",
    }),
    // Tay trên trán bịt mũi
    svgEl("rect", {
      x: "256",
      y: "82",
      width: "26",
      height: "9",
      rx: "4.5",
      transform: "rotate(22 256 82)",
      fill: "var(--color-bg-card)",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    // Hai ngón tay nâng dưới xương cằm (cổ để trống)
    svgEl("path", {
      d: "M208 94L220 86M212 99L224 91",
      stroke: "var(--color-text-primary)",
      "stroke-width": "6",
    }),
    svgEl("path", {
      d: "M208 94L220 86M212 99L224 91",
      stroke: "var(--color-bg-card)",
      "stroke-width": "2.4",
    }),
  ]);
}

/**
 * H18 — Khăn thấm thì đặt thêm khăn:
 * Giữ nguyên khăn cũ trên vết thương, đặt khăn sạch mới chồng thẳng lên trên rồi một lòng bàn tay ép tiếp.
 */
function renderAddClothSvg() {
  return createBaseCanvas([
    // Mặt bàn
    svgEl("rect", {
      x: "44",
      y: "126",
      width: "272",
      height: "10",
      rx: "5",
      fill: "var(--color-bg-subtle)",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    // Cẳng tay đặt thẳng trên mặt bàn
    svgEl("rect", {
      x: "72",
      y: "106",
      width: "216",
      height: "20",
      rx: "10",
      fill: "var(--color-bg-card)",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    // Khăn cũ bên dưới (giữ nguyên, không bỏ ra)
    svgEl("rect", {
      x: "132",
      y: "92",
      width: "96",
      height: "14",
      rx: "4",
      fill: "var(--color-bg-subtle)",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    // Khăn sạch mới đặt chồng lên trên khăn cũ
    svgEl("rect", {
      x: "126",
      y: "76",
      width: "108",
      height: "16",
      rx: "5",
      fill: "var(--color-bg-card)",
      stroke: "var(--color-brand-cobalt)",
      "stroke-width": "2.5",
    }),
    svgEl("line", {
      x1: "140",
      y1: "84",
      x2: "220",
      y2: "84",
      stroke: "var(--color-brand-cobalt)",
      "stroke-width": "2",
    }),
    // Một lòng bàn tay ép thẳng từ trên xuống
    svgEl("path", {
      d: "M108 38L154 64H208",
      stroke: "var(--color-text-primary)",
      "stroke-width": "14",
    }),
    svgEl("path", {
      d: "M108 38L154 64H208",
      stroke: "var(--color-bg-card)",
      "stroke-width": "9",
    }),
    svgEl("rect", {
      x: "146",
      y: "62",
      width: "68",
      height: "13",
      rx: "6.5",
      fill: "var(--color-bg-card)",
      stroke: "var(--color-text-primary)",
      "stroke-width": "2.5",
    }),
    // Hai mũi tên Cobalt chỉ lực ép thẳng xuống liên tục
    svgEl("path", {
      d: "M168 24V48M162 42L168 49L174 42",
      stroke: "var(--color-brand-cobalt)",
      "stroke-width": "2.6",
    }),
    svgEl("path", {
      d: "M196 24V48M190 42L196 49L202 42",
      stroke: "var(--color-brand-cobalt)",
      "stroke-width": "2.6",
    }),
  ]);
}

/**
 * Dựng khung minh hoạ thống nhất cho thẻ kỹ năng A1.2 (kèm chú thích bên dưới).
 */
export function createSkillIllustrationStage({
  illustrationKind,
  phase = "lên",
  captions = [],
}) {
  let graphicNode;

  if (
    illustrationKind === "ép tim" ||
    illustrationKind === "đặt tay" ||
    illustrationKind === "cầm máu"
  ) {
    graphicNode = createIllustration({
      type: illustrationKind,
      phase,
      label: "",
    });
  } else {
    let customSvg;
    switch (illustrationKind) {
      case "ngua-dau-nang-cam":
        customSvg = renderHeadTiltChinLiftSvg();
        break;
      case "kiem-tra-phan-ung":
        customSvg = renderCheckResponseSvg();
        break;
      case "goi-115":
        customSvg = renderCall115Svg();
        break;
      case "dat-them-khan":
        customSvg = renderAddClothSvg();
        break;
      case "5-hoi-thoi-dau":
      case "thoi-2-hoi":
      default:
        customSvg = renderRescueBreathsSvg();
        break;
    }
    graphicNode = el(
      "div",
      {
        className: "goi2-figure-box__svg-wrap",
        dataset: { skillIllustration: illustrationKind },
      },
      [customSvg]
    );
  }

  const captionNodes = captions.map((line, idx) =>
    el(
      "p",
      {
        className:
          idx === 0
            ? "goi2-figure-box__caption"
            : "goi2-figure-box__caption goi2-figure-box__caption--sub",
      },
      line
    )
  );

  return el(
    "figure",
    {
      className: "goi2-figure-box",
      dataset: { illustrationKind },
    },
    [
      graphicNode,
      captionNodes.length > 0
        ? el("figcaption", { className: "goi2-figure-box__captions" }, captionNodes)
        : null,
    ]
  );
}
