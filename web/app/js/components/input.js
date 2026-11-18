import { el, uid } from "./dom.js";

/**
 * Input (Figma: 74:177)
 */
export function createInput(props = {}) {
  const {
    id = null,
    name = null,
    label,
    value = "",
    placeholder = "",
    type = "text",
    inputMode = null,
    maxLength = null,
    required = false,
    disabled = false,
    hint = "",
    error = "",
    onInput = null,
  } = props;

  if (!label) {
    throw new Error("Input yêu cầu truyền label.");
  }

  const inputId = id || uid("input");
  const msgId = error ? `${inputId}-error` : hint ? `${inputId}-hint` : null;

  const inputNode = el("input", {
    id: inputId,
    name: name || inputId,
    type,
    value,
    placeholder,
    inputmode: inputMode,
    maxlength: maxLength,
    required,
    disabled,
    className: "form-field__control",
    "aria-invalid": error ? "true" : null,
    "aria-describedby": msgId,
    onInput,
  });

  return el("div", { className: "form-field" }, [
    el("label", { className: "form-field__label", for: inputId }, label),
    inputNode,
    error
      ? el(
          "p",
          { className: "form-field__error", id: msgId, role: "alert" },
          error
        )
      : hint
      ? el("p", { className: "form-field__hint", id: msgId }, hint)
      : null,
  ]);
}
