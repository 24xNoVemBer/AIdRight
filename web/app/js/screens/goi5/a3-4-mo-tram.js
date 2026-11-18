// A3.4 Mở chế độ trạm (390 × 844 · Figma 77:471)

import { el, createButton, createQR } from "../../components/index.js";
import { createBackNav } from "./helpers.js";

export function render(ctx) {
  const heroArt = el("div", { className: "goi5-hero-art" }, [
    createQR({
      code: "FIRST-AIDE-TRAM",
      label: "Mã QR mẫu trên web giảng viên",
    }),
    el("p", { className: "goi5-hero-art__caption" }, "Quét mã QR trên web giảng viên"),
  ]);

  const scanBtn = createButton({
    label: "Quét mã QR",
    kind: "primary",
    size: "lg",
    onClick: () => ctx.go("c1-mo-tram", { state: "quet-qr" }),
  });

  const mainEl = el("main", { className: "goi5-subscreen", id: "main-content" }, [
    createBackNav("Cá nhân", () => ctx.go("a3-ca-nhan")),
    el("h1", { className: "goi5-page-title" }, "Mở chế độ trạm"),
    heroArt,
    el(
      "p",
      { className: "goi5-body-copy" },
      "Quét mã QR trên màn Buổi học của web giảng viên. Máy này sẽ thành một trạm tập của lớp."
    ),
    el("p", { className: "goi5-muted-copy" }, "Không cần đăng nhập trên điện thoại."),
    el("div", { className: "goi5-footer-action" }, [scanBtn]),
  ]);

  return el("div", { className: "app-frame--scroll", dataset: { state: "mac-dinh" } }, [
    mainEl,
  ]);
}

export default {
  id: "a3-4-mo-tram",
  orientation: "portrait",
  render,
};
