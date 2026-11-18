/**
 * Màn D0 Đăng nhập & Quên mật khẩu (Figma: 83:6, 83:25).
 * Không gọi máy chủ: kiểm tra rỗng trên trình duyệt rồi điều hướng vào D2.
 */

import {
  el,
  createLogo,
  createInput,
  createButton,
} from "../../../app/js/components/index.js";
import { buildInstructorHash } from "../shell.js";

export const d0DangNhapScreen = {
  id: "d0-dang-nhap",
  async render(ctx = {}) {
    const state = ctx.params?.state === "quen-mat-khau" ? "quen-mat-khau" : "mac-dinh";
    const api = ctx.api;
    const go = ctx.go;

    const host = el("main", {
      className: "ins-auth-layout",
      id: "main-content",
      dataset: {
        screen: "d0-dang-nhap",
        state,
      },
    });

    let emailVal = "";
    let passwordVal = "";
    let errors = { email: "", password: "" };

    function renderForgotCard() {
      const emailField = createInput({
        id: "d0-reset-email",
        name: "email",
        label: "Email",
        type: "email",
        value: emailVal,
        placeholder: "ten@donvi.vn",
        required: true,
        error: errors.email,
        onInput: (ev) => {
          emailVal = ev.target.value;
        },
      });

      const submitBtn = createButton({
        label: "Gửi liên kết đặt lại",
        kind: "primary",
        size: "lg",
        type: "submit",
      });

      const form = el(
        "form",
        {
          className: "ins-auth-form",
          novalidate: true,
          onSubmit: async (ev) => {
            ev.preventDefault();
            const inputNode = form.querySelector("#d0-reset-email");
            const currentEmail = inputNode ? inputNode.value : emailVal;
            emailVal = currentEmail;
            const res = await api.requestPasswordReset(currentEmail);
            if (!res.ok) {
              errors = { email: res.errors?.email || "Vui lòng nhập email.", password: "" };
              renderForgotCard();
              return;
            }
            errors = { email: "", password: "" };
            if (typeof go === "function") {
              go("d0-dang-nhap", { state: "mac-dinh" });
            }
          },
        },
        [emailField, submitBtn]
      );

      const backLink = el(
        "a",
        {
          className: "ins-auth-link",
          href: buildInstructorHash("d0-dang-nhap", { state: "mac-dinh" }),
          onClick: (ev) => {
            if (typeof go === "function") {
              ev.preventDefault();
              go("d0-dang-nhap", { state: "mac-dinh" });
            }
          },
        },
        "Về trang đăng nhập"
      );

      const card = el("section", { className: "ins-auth-card", "aria-labelledby": "d0-title" }, [
        el("div", { className: "ins-auth-card__header" }, [
          createLogo(),
          el("h1", { className: "ins-auth-card__title", id: "d0-title" }, "Quên mật khẩu"),
          el(
            "p",
            { className: "ins-auth-card__desc" },
            "Nhập email của bạn. Chúng tôi gửi một liên kết để đặt lại mật khẩu."
          ),
        ]),
        form,
        el("div", { className: "ins-auth-card__footer" }, [backLink]),
      ]);

      host.replaceChildren(card);
    }

    function renderLoginCard() {
      const emailField = createInput({
        id: "d0-login-email",
        name: "email",
        label: "Email",
        type: "email",
        value: emailVal,
        placeholder: "ten@donvi.vn",
        required: true,
        error: errors.email,
        onInput: (ev) => {
          emailVal = ev.target.value;
        },
      });

      const passwordField = createInput({
        id: "d0-login-password",
        name: "password",
        label: "Mật khẩu",
        type: "password",
        value: passwordVal,
        placeholder: "••••••••",
        required: true,
        error: errors.password,
        onInput: (ev) => {
          passwordVal = ev.target.value;
        },
      });

      const submitBtn = createButton({
        label: "Đăng nhập",
        kind: "primary",
        size: "lg",
        type: "submit",
      });

      const form = el(
        "form",
        {
          className: "ins-auth-form",
          novalidate: true,
          onSubmit: async (ev) => {
            ev.preventDefault();
            const emailInput = form.querySelector("#d0-login-email");
            const passInput = form.querySelector("#d0-login-password");
            emailVal = emailInput ? emailInput.value : emailVal;
            passwordVal = passInput ? passInput.value : passwordVal;

            const res = await api.login({ email: emailVal, password: passwordVal });
            if (!res.ok) {
              errors = {
                email: res.errors?.email || "",
                password: res.errors?.password || "",
              };
              renderLoginCard();
              return;
            }
            errors = { email: "", password: "" };
            if (typeof go === "function") {
              go("d2-danh-sach-lop", { state: "mac-dinh" });
            }
          },
        },
        [emailField, passwordField, submitBtn]
      );

      const forgotLink = el(
        "a",
        {
          className: "ins-auth-link",
          href: buildInstructorHash("d0-dang-nhap", { state: "quen-mat-khau" }),
          onClick: (ev) => {
            if (typeof go === "function") {
              ev.preventDefault();
              go("d0-dang-nhap", { state: "quen-mat-khau" });
            }
          },
        },
        "Quên mật khẩu?"
      );

      const card = el("section", { className: "ins-auth-card", "aria-labelledby": "d0-title" }, [
        el("div", { className: "ins-auth-card__header" }, [
          createLogo(),
          el(
            "h1",
            { className: "ins-auth-card__title", id: "d0-title" },
            "Đăng nhập cho giảng viên"
          ),
          el(
            "p",
            { className: "ins-auth-card__desc" },
            "Tài khoản do First AIde cấp cho đơn vị đào tạo."
          ),
        ]),
        form,
        el("div", { className: "ins-auth-card__footer" }, [forgotLink]),
      ]);

      host.replaceChildren(card);
    }

    if (state === "quen-mat-khau") {
      renderForgotCard();
    } else {
      renderLoginCard();
    }

    return host;
  },
};

export default d0DangNhapScreen;
