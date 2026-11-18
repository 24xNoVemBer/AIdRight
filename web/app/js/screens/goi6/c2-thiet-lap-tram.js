/**
 * Màn C2 — Thiết lập trạm một lần cho cả buổi (dọc 390×844).
 * Figma: 82:60 (mac-dinh).
 *
 * Hành vi:
 * - Hiển thị 3 bước chuẩn bị cố định cho trạm (Đặt máy cạnh búp bê tập CPR · Thử loa tiếng bíp riêng · Căn chỉnh camera).
 * - Bấm dòng "2. Thử loa" phát thử tiếng bíp riêng của trạm ở mức âm lượng thấp.
 * - Bấm "Bắt đầu căn chỉnh" đánh dấu trạm đã thiết lập và chuyển sang màn chờ C3 (hoặc B4 nếu yêu cầu ?align=b4).
 */

import { el } from "../../components/dom.js";
import { createButton } from "../../components/button.js";
import { createIcon } from "../../components/icons.js";
import { GOI6_COPY } from "../../fixtures/goi6.js";
import { getStationSession, markStationAligned } from "./station-api.js";
import { ensureGoi6Stylesheet, playStationBeep } from "./shared.js";

export async function render(ctx) {
  const { params = {}, store, go } = ctx || {};
  const doc = globalThis.document;
  await ensureGoi6Stylesheet(doc);

  const { session } = await getStationSession(store);
  const stationNumber = Number(params.station) || session.stationNumber || 2;
  const beep = session.beep || { letter: "B", frequencyHz: 740, defaultVolumePct: 45 };

  const stepItems = GOI6_COPY.c2.steps.map((step) => {
    const subtitle =
      step.id === "thu-loa" ? `${step.subtitlePrefix} ${beep.letter}` : step.subtitle;
    const isDone = step.status === "done";

    const statusNode = el(
      "span",
      {
        className: isDone
          ? "goi6-setup-step__status"
          : "goi6-setup-step__status goi6-setup-step__status--current",
      },
      [
        isDone ? createIcon("check", { size: 14 }) : null,
        el("span", {}, step.statusLabel),
      ]
    );

    if (step.id === "thu-loa") {
      return el("li", {}, [
        el(
          "button",
          {
            type: "button",
            className: "goi6-setup-step goi6-setup-step--interactive",
            "aria-label": `${step.title} · ${subtitle} · ${step.statusLabel}`,
            onClick: () => {
              playStationBeep({
                frequencyHz: beep.frequencyHz,
                volumePct: beep.defaultVolumePct,
              });
            },
          },
          [
            el("div", { className: "goi6-setup-step__body" }, [
              el("span", { className: "goi6-setup-step__title" }, step.title),
              el("span", { className: "goi6-setup-step__sub" }, subtitle),
            ]),
            statusNode,
          ]
        ),
      ]);
    }

    return el("li", { className: "goi6-setup-step" }, [
      el("div", { className: "goi6-setup-step__body" }, [
        el("p", { className: "goi6-setup-step__title" }, step.title),
        el("p", { className: "goi6-setup-step__sub" }, subtitle),
      ]),
      statusNode,
    ]);
  });

  const frame = el(
    "section",
    {
      className: "app-frame",
      dataset: {
        screen: "c2-thiet-lap-tram",
        state: "mac-dinh",
      },
    },
    [
      el("main", { className: "goi6-portrait-body" }, [
        el(
          "h1",
          { className: "goi6-portrait-title" },
          `${GOI6_COPY.c2.titlePrefix} ${stationNumber}`
        ),
        el("p", { className: "goi6-portrait-lead" }, GOI6_COPY.c2.lead),
        el("ol", { className: "goi6-setup-steps" }, stepItems),
        el("div", { className: "goi6-portrait-actions" }, [
          createButton({
            label: GOI6_COPY.c2.ctaLabel,
            kind: "primary",
            size: "lg",
            onClick: async () => {
              await markStationAligned(store);
              if (params.align === "b4") {
                go?.("b4-can-chinh", { module: "cpr" });
              } else {
                go?.("c3-chon-ten");
              }
            },
          }),
        ]),
      ]),
    ]
  );

  frame.destroy = () => {};
  return frame;
}

export default {
  id: "c2-thiet-lap-tram",
  orientation: "portrait",
  render,
};
