const SVG_NS = "http://www.w3.org/2000/svg";

let idCounter = 0;

export function uid(prefix = "fa") {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
}

export function resetUidForTests() {
  idCounter = 0;
}

function getDoc(customDoc) {
  const doc = customDoc || globalThis.document;
  if (!doc) {
    throw new Error("Không tìm thấy môi trường DOM (document).");
  }
  return doc;
}

export function appendChildren(parent, children, doc) {
  if (children === null || children === undefined || children === false) {
    return parent;
  }
  if (Array.isArray(children)) {
    for (const child of children) {
      appendChildren(parent, child, doc);
    }
    return parent;
  }
  if (typeof children === "string" || typeof children === "number") {
    parent.appendChild(getDoc(doc).createTextNode(String(children)));
    return parent;
  }
  parent.appendChild(children);
  return parent;
}

export function setAttrs(node, attrs = {}) {
  for (const [key, val] of Object.entries(attrs)) {
    if (val === undefined || val === null || val === false) {
      continue;
    }
    if (key === "className") {
      node.setAttribute("class", val);
    } else if (key === "dataset" && typeof val === "object") {
      for (const [dKey, dVal] of Object.entries(val)) {
        if (dVal !== undefined && dVal !== null) {
          const kebab = dKey.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
          node.setAttribute(`data-${kebab}`, String(dVal));
        }
      }
    } else if (key === "style" && typeof val === "object") {
      for (const [sKey, sVal] of Object.entries(val)) {
        if (sVal !== undefined && sVal !== null) {
          node.style[sKey] = String(sVal);
        }
      }
    } else if (key.startsWith("on") && typeof val === "function") {
      node.addEventListener(key.slice(2).toLowerCase(), val);
    } else if (val === true) {
      node.setAttribute(key, "");
    } else {
      node.setAttribute(key, String(val));
    }
  }
  return node;
}

export function el(tag, attrs = {}, children = null, doc) {
  const d = getDoc(doc);
  const node = d.createElement(tag);
  setAttrs(node, attrs);
  appendChildren(node, children, d);
  return node;
}

export function svgEl(tag, attrs = {}, children = null, doc) {
  const d = getDoc(doc);
  const node = d.createElementNS(SVG_NS, tag);
  setAttrs(node, attrs);
  appendChildren(node, children, d);
  return node;
}

/**
 * Bọc con số đo đếm động (nhịp, đồng hồ, %) bằng lớp .tnum theo đúng DESIGN.md.
 * Không dùng cho chữ số trong tiêu đề văn xuôi (Cấp 1, Gọi 115, 5 phút).
 */
export function tnum(value, extraClass = "") {
  const cls = extraClass ? `tnum ${extraClass}` : "tnum";
  return el("span", { className: cls }, String(value));
}
