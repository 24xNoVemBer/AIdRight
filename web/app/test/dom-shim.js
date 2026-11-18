class TextNode {
  constructor(data = "") {
    this.nodeType = 3;
    this.data = String(data);
    this.parentNode = null;
  }

  get textContent() {
    return this.data;
  }

  set textContent(val) {
    this.data = String(val);
  }
}

class ClassListShim {
  constructor(el) {
    this.el = el;
  }

  _tokens() {
    const raw = this.el.getAttribute("class") || "";
    return raw.split(/\s+/).filter(Boolean);
  }

  contains(cls) {
    return this._tokens().includes(cls);
  }

  add(...names) {
    const set = new Set(this._tokens());
    for (const n of names) {
      if (n) {
        set.add(n);
      }
    }
    this.el.setAttribute("class", [...set].join(" "));
  }

  remove(...names) {
    const rem = new Set(names);
    const next = this._tokens().filter((t) => !rem.has(t));
    this.el.setAttribute("class", next.join(" "));
  }
}

function matchesSelector(node, selector) {
  if (!node || node.nodeType !== 1) {
    return false;
  }
  const sel = selector.trim();
  if (sel.includes(",")) {
    return sel.split(",").some((s) => matchesSelector(node, s));
  }
  if (sel.includes(" ")) {
    const parts = sel.split(/\s+/).filter(Boolean);
    const last = parts[parts.length - 1];
    if (!matchesSelector(node, last)) {
      return false;
    }
    let cur = node.parentNode;
    for (let i = parts.length - 2; i >= 0; i -= 1) {
      while (cur && !matchesSelector(cur, parts[i])) {
        cur = cur.parentNode;
      }
      if (!cur) {
        return false;
      }
      cur = cur.parentNode;
    }
    return true;
  }

  const attrRegex = /\[([a-zA-Z0-9_-]+)(?:="([^"]*)")?\]/g;
  let rest = sel;
  let m;
  while ((m = attrRegex.exec(sel)) !== null) {
    const [, attrName, attrVal] = m;
    if (!node.hasAttribute(attrName)) {
      return false;
    }
    if (attrVal !== undefined && node.getAttribute(attrName) !== attrVal) {
      return false;
    }
    rest = rest.replace(m[0], "");
  }

  if (!rest) {
    return true;
  }

  const idMatch = rest.match(/#([a-zA-Z0-9_-]+)/);
  if (idMatch) {
    if (node.getAttribute("id") !== idMatch[1]) {
      return false;
    }
    rest = rest.replace(idMatch[0], "");
  }

  const classMatches = [...rest.matchAll(/\.([a-zA-Z0-9_-]+)/g)];
  for (const cm of classMatches) {
    if (!node.classList.contains(cm[1])) {
      return false;
    }
    rest = rest.replace(cm[0], "");
  }

  if (rest && rest !== "*") {
    return node.tagName.toLowerCase() === rest.toLowerCase();
  }
  return true;
}

class ElementShim {
  constructor(tagName, namespaceURI = null, ownerDocument = null) {
    this.nodeType = 1;
    this.tagName = namespaceURI ? tagName : String(tagName).toUpperCase();
    this.namespaceURI = namespaceURI;
    this.ownerDocument = ownerDocument;
    this.parentNode = null;
    this.childNodes = [];
    this._attrs = new Map();
    this._listeners = new Map();
    this.style = {};
    this.classList = new ClassListShim(this);
  }

  get children() {
    return this.childNodes.filter((c) => c.nodeType === 1);
  }

  get id() {
    return this._attrs.get("id") || "";
  }

  set id(val) {
    this.setAttribute("id", val);
  }

  get className() {
    return this._attrs.get("class") || "";
  }

  set className(val) {
    this.setAttribute("class", val);
  }

  get hidden() {
    return this._attrs.has("hidden");
  }

  set hidden(val) {
    if (val) {
      this.setAttribute("hidden", "");
    } else {
      this.removeAttribute("hidden");
    }
  }

  get disabled() {
    return this._attrs.has("disabled");
  }

  set disabled(val) {
    if (val) {
      this.setAttribute("disabled", "");
    } else {
      this.removeAttribute("disabled");
    }
  }

  get open() {
    return this._attrs.has("open");
  }

  showModal() {
    this.setAttribute("open", "");
  }

  close() {
    this.removeAttribute("open");
  }

  focus() {
    if (this.ownerDocument) {
      this.ownerDocument.activeElement = this;
    }
  }

  setAttribute(name, value) {
    this._attrs.set(String(name), String(value));
  }

  getAttribute(name) {
    return this._attrs.has(name) ? this._attrs.get(name) : null;
  }

  hasAttribute(name) {
    return this._attrs.has(name);
  }

  removeAttribute(name) {
    this._attrs.delete(name);
  }

  appendChild(child) {
    if (!child) {
      return child;
    }
    if (child.parentNode) {
      const idx = child.parentNode.childNodes.indexOf(child);
      if (idx >= 0) {
        child.parentNode.childNodes.splice(idx, 1);
      }
    }
    child.parentNode = this;
    this.childNodes.push(child);
    return child;
  }

  replaceChildren(...nodes) {
    for (const c of this.childNodes) {
      c.parentNode = null;
    }
    this.childNodes = [];
    for (const n of nodes) {
      if (typeof n === "string" || typeof n === "number") {
        this.appendChild(new TextNode(n));
      } else if (n) {
        this.appendChild(n);
      }
    }
  }

  get textContent() {
    return this.childNodes.map((c) => c.textContent).join("");
  }

  set textContent(val) {
    this.replaceChildren(new TextNode(val));
  }

  addEventListener(type, fn) {
    if (!this._listeners.has(type)) {
      this._listeners.set(type, []);
    }
    this._listeners.get(type).push(fn);
  }

  dispatchEvent(event) {
    const ev = {
      type: event.type,
      target: event.target || this,
      currentTarget: this,
      defaultPrevented: false,
      preventDefault() {
        this.defaultPrevented = true;
      },
    };
    const handlers = this._listeners.get(ev.type) || [];
    for (const fn of handlers) {
      fn(ev);
    }
    return !ev.defaultPrevented;
  }

  click() {
    this.dispatchEvent({ type: "click", target: this });
  }

  querySelectorAll(selector) {
    const results = [];
    const visit = (node) => {
      for (const child of node.children) {
        if (matchesSelector(child, selector)) {
          results.push(child);
        }
        visit(child);
      }
    };
    visit(this);
    return results;
  }

  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }
}

export class DocumentShim {
  constructor() {
    this.body = new ElementShim("body", null, this);
    this.activeElement = null;
  }

  createElement(tag) {
    return new ElementShim(tag, null, this);
  }

  createElementNS(ns, tag) {
    return new ElementShim(tag, ns, this);
  }

  createTextNode(data) {
    return new TextNode(data);
  }

  getElementById(id) {
    return this.body.querySelector(`#${id}`);
  }
}

export function installDomShim() {
  const doc = new DocumentShim();
  globalThis.document = doc;
  return doc;
}
