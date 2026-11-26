import { el, uid } from "./dom.js";
import { createIcon } from "./icons.js";

/**
 * Select (Figma: 74:181)
 */
export function createSelect(props = {}) {
  const {
    id = null,
    name = null,
    label,
    options = [],
    value = "",
    placeholder = "",
    required = false,
    disabled = false,
    error = "",
    onChange = null,
  } = props;

  if (!label) {
    throw new Error("Select yêu cầu truyền label.");
  }

  const selectId = id || uid("select");
  const errId = error ? `${selectId}-error` : null;

  const optionNodes = [];
  if (placeholder) {
    optionNodes.push(
      el(
        "option",
        {
          value: "",
          disabled: required,
          selected: value === "" || value === null || value === undefined,
        },
        placeholder
      )
    );
  }

  for (const opt of options) {
    const optVal = typeof opt === "object" ? opt.value : String(opt);
    const optLabel = typeof opt === "object" ? opt.label : String(opt);
    optionNodes.push(
      el(
        "option",
        {
          value: optVal,
          selected: optVal === value,
        },
        optLabel
      )
    );
  }

  const selectNode = el(
    "select",
    {
      id: selectId,
      name: name || selectId,
      required,
      disabled,
      className: "form-field__control form-field__control--select",
      "aria-invalid": error ? "true" : null,
      "aria-describedby": errId,
      onChange,
    },
    optionNodes
  );

  return el("div", { className: "form-field" }, [
    el("label", { className: "form-field__label", for: selectId }, label),
    el("div", { className: "form-field__select-wrap" }, [
      selectNode,
      createIcon("chevron-down", { size: 18, className: "form-field__chevron" }),
    ]),
    error
      ? el(
          "p",
          { className: "form-field__error", id: errId, role: "alert" },
          error
        )
      : null,
  ]);
}
