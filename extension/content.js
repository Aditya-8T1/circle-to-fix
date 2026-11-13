// Circle to Fix: the drawing layer, the element finder and the prompt builder.
// Injected only when you press the shortcut or click the toolbar button. Sends nothing anywhere.
(() => {
  if (window.__circleToFix) return window.__circleToFix.toggle();

  const DEFAULTS = { color: "#e5484d", save: true, styles: true };
  let settings = { ...DEFAULTS };
  try {
    chrome.storage.sync.get(DEFAULTS, (s) => (settings = { ...DEFAULTS, ...s }));
  } catch {}

  /* ---------- the layer, in a closed shadow root so page CSS can't touch it ---------- */
  const host = document.createElement("circle-to-fix");
  host.style.cssText = "all:initial;position:fixed;inset:0;z-index:2147483647;display:block;";
  const root = host.attachShadow({ mode: "closed" });
  root.innerHTML = `
<style>
  :host { all: initial; }
  * { box-sizing: border-box; font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  canvas { position: fixed; inset: 0; width: 100vw; height: 100vh; cursor: crosshair; touch-action: none; }
  .bar { position: fixed; top: 12px; left: 50%; transform: translateX(-50%); display: flex; align-items: center; gap: 4px;
         padding: 5px; border-radius: 12px; background: #17161c; color: #f4f2f8; box-shadow: 0 8px 28px rgb(0 0 0 / .35); font-size: 13px; }
  .bar b { padding: 0 10px 0 8px; font-weight: 650; white-space: nowrap; }
  button { all: unset; cursor: pointer; border-radius: 8px; padding: 6px 10px; font-size: 13px; font-weight: 550; line-height: 1.2;
           display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
  button:focus-visible { outline: 2px solid #8f7cff; outline-offset: 1px; }
  .bar button { color: #d7d3e2; }
  .bar button:hover { background: #2a2833; }
  .bar button[aria-pressed="true"] { background: #f4f2f8; color: #17161c; }
  .bar kbd { font: 11px ui-monospace, monospace; opacity: .55; }
  .sep { width: 1px; height: 20px; background: #3a3844; margin: 0 4px; }
  .panel { position: fixed; right: 16px; bottom: 16px; width: 360px; max-height: calc(100vh - 90px); display: flex; flex-direction: column;
           background: #fff; color: #1c1b22; border-radius: 14px; box-shadow: 0 16px 48px rgb(0 0 0 / .28), 0 0 0 1px rgb(0 0 0 / .06); font-size: 13px; }
  .panel[hidden], .toast[hidden] { display: none; }
  .marks { overflow: auto; padding: 12px 34px 4px 14px; display: flex; flex-direction: column; gap: 12px; }
  .mark { display: grid; grid-template-columns: 22px minmax(0, 1fr); gap: 4px 8px; }
  .num { grid-row: span 3; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; color: #fff; font-weight: 700; font-size: 12px; }
  .el { font: 12.5px ui-monospace, "SF Mono", Menlo, Consolas, monospace; color: #3b2fb0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .spot { color: #9a5b00; font-size: 12px; }
  textarea { width: 100%; min-height: 54px; resize: vertical; border: 1px solid #d9d6e2; border-radius: 8px; padding: 7px 9px; font-size: 13px; color: #1c1b22; background: #faf9fc; }
  textarea:focus { outline: 2px solid #8f7cff; border-color: transparent; background: #fff; }
  .foot { display: flex; gap: 8px; padding: 10px 14px 12px; border-top: 1px solid #eeecf3; }
  .primary { background: #4f3ddb; color: #fff; flex: 1; justify-content: center; padding: 9px 12px; }
  .primary:hover { background: #4332c4; }
  .ghost { color: #4f3ddb; padding: 9px 10px; }
  .ghost:hover { background: #f1eefc; }
  .hint { padding: 0 14px 10px; color: #77737f; font-size: 11.5px; }
  .x { position: absolute; top: 6px; right: 6px; color: #77737f; padding: 4px 8px; }
  @media (max-width: 600px) {
    .bar { top: 8px; padding: 4px; gap: 2px; }
    .bar b, .bar kbd { display: none; }
    .bar button { padding: 6px 8px; }
    .panel { left: 8px; right: 8px; bottom: 8px; width: auto; max-height: 55vh; }
    .foot .ghost { padding: 9px 6px; }
  }
</style>
<canvas></canvas>
<div class="bar" role="toolbar" aria-label="Circle to Fix">
  <b>Circle the problem</b>
  <button data-tool="circle" aria-pressed="true">◯ Circle <kbd>C</kbd></button>
  <button data-tool="box" aria-pressed="false">▭ Box <kbd>B</kbd></button>
  <button data-tool="arrow" aria-pressed="false">↗ Arrow <kbd>A</kbd></button>
  <span class="sep"></span>
  <button data-act="undo" title="Undo (Ctrl+Z)">↶ Undo</button>
  <button data-act="close" title="Close (Esc)">✕</button>
</div>
<div class="panel" hidden>
  <button class="x" data-act="close" aria-label="Close">✕</button>
  <div class="marks"></div>
  <div class="foot">
    <button class="primary" data-act="copy">Copy prompt</button>
    <button class="ghost" data-act="image" title="Copy the screenshot as an image">Copy image</button>
  </div>
  <div class="hint">Draw again to add another mark. Esc closes.</div>
</div>`;

  const $ = (s) => root.querySelector(s);
  const canvas = $("canvas");
  const ctx = canvas.getContext("2d");
  const panel = $(".panel");
  const list = $(".marks");
  const bar = $(".bar");

  let tool = "circle";
  let marks = []; // { kind, pts:[[x,y] in page coords], el, info, note }
  let stroke = null;
  let capturing = false;
  let active = true;

  /* ---------- drawing ---------- */
  function fit() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint();
  }

  const toView = ([x, y]) => [x - scrollX, y - scrollY];

  function path(kind, pts) {
    const v = pts.map(toView);
    ctx.beginPath();
    if (kind === "box") {
      const [a, b] = [v[0], v[v.length - 1]];
      ctx.roundRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), 6);
    } else if (kind === "arrow") {
      const [a, b] = [v[0], v[v.length - 1]];
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      for (const s of [-1, 1]) {
        ctx.moveTo(b[0], b[1]);
        ctx.lineTo(b[0] - 16 * Math.cos(ang + s * 0.5), b[1] - 16 * Math.sin(ang + s * 0.5));
      }
    } else {
      // freehand, smoothed through midpoints
      ctx.moveTo(v[0][0], v[0][1]);
      for (let i = 1; i < v.length - 1; i++) ctx.quadraticCurveTo(v[i][0], v[i][1], (v[i][0] + v[i + 1][0]) / 2, (v[i][1] + v[i + 1][1]) / 2);
      const l = v[v.length - 1];
      ctx.lineTo(l[0], l[1]);
    }
  }

  function draw(kind, pts) {
    ctx.lineCap = ctx.lineJoin = "round";
    path(kind, pts);
    ctx.strokeStyle = "rgb(255 255 255 / .9)";
    ctx.lineWidth = 7;
    ctx.stroke();
    path(kind, pts);
    ctx.strokeStyle = settings.color;
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }

  function paint() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    if (!capturing) {
      // the element each mark found, outlined so you can see what it picked
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#4f3ddb";
      for (const m of marks) {
        if (!m.el || !m.el.isConnected) continue;
        const r = m.el.getBoundingClientRect();
        ctx.strokeRect(r.left - 2, r.top - 2, r.width + 4, r.height + 4);
      }
      ctx.setLineDash([]);
    }
    marks.forEach((m, i) => {
      draw(m.kind, m.pts);
      if (marks.length > 1) {
        const [x, y] = toView(m.pts.reduce((a, p) => [Math.min(a[0], p[0]), Math.min(a[1], p[1])], [1e9, 1e9]));
        ctx.fillStyle = settings.color;
        ctx.beginPath();
        ctx.arc(x - 4, y - 4, 10, 0, 7);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "bold 12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(i + 1), x - 4, y - 3.5);
      }
    });
    if (stroke) draw(stroke.kind, stroke.pts);
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    stroke = { kind: tool, pts: [[e.clientX + scrollX, e.clientY + scrollY]] };
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!stroke) return;
    const p = [e.clientX + scrollX, e.clientY + scrollY];
    if (stroke.kind === "circle") stroke.pts.push(p);
    else stroke.pts[1] = p;
    paint();
  });
  canvas.addEventListener("pointerup", () => {
    if (!stroke) return;
    const s = stroke;
    stroke = null;
    const b = bounds(s.pts);
    if (s.pts.length < 2 || (b.w < 8 && b.h < 8)) return paint();
    addMark(s);
  });

  function bounds(pts) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y] of pts) {
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  /* ---------- finding the element under the drawing ---------- */
  function hitAll(x, y) {
    host.style.pointerEvents = "none";
    const els = document.elementsFromPoint(x, y);
    host.style.pointerEvents = "";
    return els.filter((el) => el !== host && el !== document.documentElement && el !== document.body);
  }

  function findElement(m) {
    const b = bounds(m.pts);
    if (m.kind === "arrow") {
      const [x, y] = toView(m.pts[m.pts.length - 1]);
      return hitAll(x, y)[0] || null;
    }
    // Sample the area inside the drawing and score every element found by how well
    // its box matches the drawing's box (intersection over union).
    const R = { x: b.x - scrollX, y: b.y - scrollY, w: b.w, h: b.h };
    const seen = new Set();
    const N = 9;
    for (let i = 0; i <= N; i++)
      for (let j = 0; j <= N; j++) {
        const x = R.x + (R.w * (i + 0.5)) / (N + 1);
        const y = R.y + (R.h * (j + 0.5)) / (N + 1);
        if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
        for (const el of hitAll(x, y)) seen.add(el);
      }
    // Near-ties go to the smaller element, and links, buttons and fields get a small nudge,
    // so a box around a link picks the link, not the same-sized wrapper around it.
    const scored = [];
    for (const el of seen) {
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      const ix = Math.max(0, Math.min(r.right, R.x + R.w) - Math.max(r.left, R.x));
      const iy = Math.max(0, Math.min(r.bottom, R.y + R.h) - Math.max(r.top, R.y));
      const inter = ix * iy;
      const area = r.width * r.height;
      const score = inter / (area + R.w * R.h - inter) + (el.matches("a, button, input, select, textarea, img, [role=button]") ? 0.04 : 0);
      scored.push({ el, score, area });
    }
    if (!scored.length) return null;
    const top = Math.max(...scored.map((c) => c.score));
    let best = scored.filter((c) => c.score >= top - 0.06).sort((a, b) => a.area - b.area)[0].el;
    // A wrapper around a single link or button almost always means the link or button.
    const INTERACTIVE = "a, button, input, select, textarea, [role=button]";
    if (!best.matches(INTERACTIVE)) {
      const inner = [...best.querySelectorAll(INTERACTIVE)].filter((n) => n.getClientRects().length);
      const r = best.getBoundingClientRect();
      if (inner.length === 1) {
        const q = inner[0].getBoundingClientRect();
        if (q.width * q.height >= 0.4 * r.width * r.height) best = inner[0];
      }
    }
    return best;
  }

  /* ---------- describing it ---------- */
  const GENERATED = /^(css|sc|jsx|svelte|emotion|tw)-[a-z0-9]+$|^_?[a-zA-Z]+_[a-zA-Z0-9]{5,}$|^[a-z]{1,3}[A-Z0-9][a-zA-Z0-9]{4,}$|[-_](?=[a-zA-Z0-9]*\d)(?=[a-zA-Z0-9]*[A-Z])[a-zA-Z0-9]{5,}$/;
  const goodClasses = (el) => [...el.classList].filter((c) => c.length < 32 && !GENERATED.test(c) && !c.includes(":"));

  function part(el) {
    let s = el.tagName.toLowerCase();
    const cls = goodClasses(el).slice(0, 2);
    if (cls.length) s += cls.map((c) => "." + CSS.escape(c)).join("");
    const p = el.parentElement;
    if (p) {
      const same = [...p.children].filter((c) => c.tagName === el.tagName && (!cls.length || cls.every((k) => c.classList.contains(k))));
      if (same.length > 1) s += `:nth-of-type(${[...p.children].filter((c) => c.tagName === el.tagName).indexOf(el) + 1})`;
    }
    return s;
  }

  function selector(el) {
    if (el.id && document.querySelectorAll("#" + CSS.escape(el.id)).length === 1) return "#" + CSS.escape(el.id);
    const chain = [];
    for (let cur = el; cur && cur !== document.documentElement && chain.length < 9; cur = cur.parentElement) {
      if (cur !== el && cur.id && document.querySelectorAll("#" + CSS.escape(cur.id)).length === 1) {
        chain.unshift("#" + CSS.escape(cur.id));
        break;
      }
      chain.unshift(part(cur));
      try {
        if (document.querySelectorAll(chain.join(" > ")).length === 1) break;
      } catch {}
    }
    return chain.join(" > ");
  }

  function label(el) {
    const words = (el.innerText || el.value || el.getAttribute("aria-label") || el.alt || "").trim().replace(/\s+/g, " ");
    const me = el.tagName.toLowerCase() + (el.id ? "#" + el.id : goodClasses(el).slice(0, 1).map((c) => "." + c).join("")) + (words && words.length <= 40 ? ` "${words}"` : "");
    for (let p = el.parentElement, n = 0; p && p !== document.body && n < 6; p = p.parentElement, n++) {
      const c = goodClasses(p)[0];
      if (p.id) return `${me} in #${p.id}`;
      if (c) return `${me} in .${c}`;
    }
    return me;
  }

  function code(el) {
    const c = el.cloneNode(true);
    c.querySelectorAll("script, style, noscript").forEach((n) => n.remove());
    c.querySelectorAll("svg").forEach((n) => (n.innerHTML = "…"));
    for (const n of [c, ...c.querySelectorAll("*")])
      for (const a of [...n.attributes]) if (a.value.length > 90) n.setAttribute(a.name, a.value.slice(0, 80) + "…");
    let html = c.outerHTML.replace(/\n\s*\n/g, "\n");
    if (html.length > 1600) {
      const open = html.slice(0, html.indexOf(">") + 1);
      const inner = c.innerHTML.slice(0, 1200);
      html = `${open}\n  ${inner.trim()}\n  <!-- … ${html.length - 1300} more characters … -->\n</${el.tagName.toLowerCase()}>`;
    }
    return html;
  }

  const STYLE_KEYS = ["display", "position", "width", "height", "padding", "margin", "font-size", "font-weight", "line-height", "color",
    "background-color", "border", "border-radius", "overflow", "white-space", "text-overflow", "flex", "gap", "z-index", "opacity"];
  const BORING = /^(auto|normal|none|0px|static|visible|1|rgba\(0, 0, 0, 0\)|0px none.*|0 1 auto)$/;
  function styles(el) {
    const cs = getComputedStyle(el);
    return STYLE_KEYS.map((k) => [k, cs.getPropertyValue(k)]).filter(([k, v]) => v && !(BORING.test(v) && !["display", "overflow"].includes(k))).map(([k, v]) => `${k}: ${v}`).join("; ");
  }

  function component(el) {
    // React keeps its fiber on the DOM node; walk up to the nearest named component.
    for (let n = el; n; n = n.parentElement) {
      const key = Object.keys(n).find((k) => k.startsWith("__reactFiber$") || k.startsWith("__reactInternalInstance$"));
      if (key) {
        for (let f = n[key]; f; f = f.return) {
          const t = f.type;
          const name = typeof t === "function" ? t.displayName || t.name : t && typeof t === "object" ? t.displayName || t.render?.name : null;
          if (name && /^[A-Z]/.test(name) && name.length >= 3 && /[a-z]{2}/.test(name)) return `React component: ${name}`; // skip minified names
        }
        return null;
      }
      const vue = n.__vueParentComponent;
      if (vue) return `Vue component: ${vue.type?.name || vue.type?.__name || "anonymous"}`;
    }
    return null;
  }

  const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
  const lum = ([r, g, b]) => {
    const f = (c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  function background(el) {
    for (let n = el; n; n = n.parentElement) {
      const c = rgb(getComputedStyle(n).backgroundColor);
      if (c.length >= 3 && (c[3] === undefined || c[3] > 0.5)) return c;
      if (getComputedStyle(n).backgroundImage !== "none") return null;
    }
    return [255, 255, 255];
  }

  function spot(el) {
    const out = [];
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0) {
      out.push(cs.overflowX === "visible" ? `content overflows its box (${el.scrollWidth}px of content in ${el.clientWidth}px)` : `content is cut off (${el.scrollWidth}px of content in ${el.clientWidth}px, overflow ${cs.overflowX})`);
    }
    if (r.right > innerWidth + 1 || r.left < -1) out.push(`sticks out past the ${r.left < -1 ? "left" : "right"} edge of the ${innerWidth}px viewport`);
    if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`the page scrolls sideways (${document.documentElement.scrollWidth}px wide in a ${innerWidth}px viewport)`);
    const text = (el.innerText || "").trim();
    if (text) {
      const fg = rgb(cs.color);
      const bg = background(el);
      if (bg && fg.length >= 3) {
        const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
        const ratio = (a + 0.05) / (b + 0.05);
        const big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.6 && +cs.fontWeight >= 700);
        if (ratio < (big ? 3 : 4.5)) out.push(`low text contrast (${ratio.toFixed(1)}:1, needs ${big ? 3 : 4.5}:1)`);
      }
    }
    if (el.matches("a, button, input, select, textarea, [role=button]") && (r.width < 24 || r.height < 24)) out.push(`small tap target (${Math.round(r.width)}×${Math.round(r.height)}px, aim for 24px or more)`);
    if (el.tagName === "IMG") {
      if (el.complete && el.naturalWidth === 0) out.push("image failed to load");
      if (!el.hasAttribute("alt")) out.push("image has no alt text");
    }
    return out;
  }

  function describe(el) {
    const r = el.getBoundingClientRect();
    return {
      label: label(el),
      selector: selector(el),
      component: component(el),
      text: (el.innerText || el.value || el.alt || "").trim().replace(/\s+/g, " ").slice(0, 140),
      box: `${Math.round(r.width)}×${Math.round(r.height)}px at x ${Math.round(r.left + scrollX)}, y ${Math.round(r.top + scrollY)}`,
      spotted: spot(el),
      code: code(el),
      styles: styles(el),
    };
  }

  /* ---------- marks and the panel ---------- */
  function addMark(s) {
    const el = findElement(s);
    marks.push({ ...s, el, info: el ? describe(el) : null, note: "" });
    renderList();
    paint();
    const boxes = list.querySelectorAll("textarea");
    boxes[boxes.length - 1]?.focus();
  }

  function renderList() {
    panel.hidden = marks.length === 0;
    list.textContent = "";
    marks.forEach((m, i) => {
      const row = document.createElement("div");
      row.className = "mark";
      row.innerHTML = `<span class="num"></span><div class="el"></div><div class="spot"></div><textarea rows="2"></textarea>`;
      row.querySelector(".num").textContent = i + 1;
      row.querySelector(".num").style.background = settings.color;
      row.querySelector(".el").textContent = m.info ? m.info.label : "nothing found under this mark";
      row.querySelector(".el").title = m.info ? m.info.selector : "";
      const sp = row.querySelector(".spot");
      if (m.info?.spotted.length) sp.textContent = "Spotted: " + m.info.spotted.join("; ");
      else sp.remove();
      const ta = row.querySelector("textarea");
      ta.placeholder = i === 0 ? "What's wrong? e.g. text overflows on phone" : "What's wrong here?";
      ta.value = m.note;
      ta.addEventListener("input", () => (m.note = ta.value));
      ta.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) copyPrompt();
      });
      list.append(row);
    });
  }

  /* ---------- screenshot ---------- */
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  async function screenshot() {
    capturing = true;
    bar.style.visibility = panel.style.visibility = "hidden";
    paint();
    await frame();
    let res;
    try {
      res = await chrome.runtime.sendMessage({ type: "capture" });
    } finally {
      capturing = false;
      bar.style.visibility = panel.style.visibility = "";
      paint();
    }
    if (!res?.dataUrl) throw new Error(res?.error || "screenshot failed");
    // keep files small: at most 1600px wide
    const img = new Image();
    img.src = res.dataUrl;
    await img.decode();
    const k = Math.min(1, 1600 / img.width);
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/png");
  }

  function stamp() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
  }

  /* ---------- the prompt ---------- */
  function buildPrompt(shotPath) {
    const phone = innerWidth <= 480 ? " (phone size)" : innerWidth <= 900 ? " (tablet size)" : "";
    const lines = [`Fix this on ${location.href}`, `Page "${document.title.trim() || location.hostname}", viewport ${innerWidth}×${innerHeight}${phone}.`, ""];
    const many = marks.length > 1;
    marks.forEach((m, i) => {
      const pad = many ? "   " : "";
      lines.push(`${many ? `${i + 1}. ` : "Problem: "}${m.note.trim() || "(no note: see the marked area in the screenshot)"}`);
      if (!m.info) {
        lines.push(pad + "Element: nothing found under this mark", "");
        return;
      }
      const I = m.info;
      lines.push(`${pad}Element: ${I.label}`, `${pad}Selector: ${I.selector}`);
      if (I.component) lines.push(pad + I.component);
      if (I.text) lines.push(`${pad}Text: "${I.text}"`);
      lines.push(`${pad}Box: ${I.box}`);
      if (I.spotted.length) lines.push(`${pad}Spotted: ${I.spotted.join("; ")}`);
      lines.push(`${pad}Code:`, pad + "```html", ...I.code.split("\n").map((l) => pad + l), pad + "```");
      if (settings.styles && I.styles) lines.push(`${pad}Computed styles: ${I.styles}`);
      lines.push("");
    });
    lines.push(shotPath ? `Screenshot: ${shotPath} (my marks are drawn in red)` : "Screenshot: pasted separately (my marks are drawn in red)");
    lines.push("", "Find this element in the source, explain the cause in one line, then fix it. Keep the change small and don't change anything I didn't mark.");
    return lines.join("\n");
  }

  async function writeText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const t = document.createElement("textarea");
      t.value = text;
      t.style.cssText = "position:fixed;left:-9999px;top:0;";
      document.body.append(t);
      t.select();
      const ok = document.execCommand("copy");
      t.remove();
      return ok;
    }
  }

  async function copyPrompt() {
    if (!marks.length) return;
    const btn = $('[data-act="copy"]');
    btn.textContent = "Copying…";
    let path = null;
    let shot = null;
    try {
      shot = await screenshot();
      if (settings.save) {
        const name = `circle-to-fix/${location.hostname || "page"}_${stamp()}.png`;
        path = (await chrome.runtime.sendMessage({ type: "save", dataUrl: shot, filename: name }))?.path || null;
      }
    } catch (e) {
      console.warn("Circle to Fix: screenshot skipped:", e.message);
    }
    const prompt = buildPrompt(path);
    const ok = await writeText(prompt);
    api.lastPrompt = prompt;
    api.lastShot = shot;
    try {
      chrome.storage.local.get({ history: [] }, ({ history }) => {
        history.unshift({ at: Date.now(), url: location.href, prompt });
        chrome.storage.local.set({ history: history.slice(0, 10) });
      });
    } catch {}
    close();
    toast(ok ? "Prompt copied ✓" : "Couldn't copy: open the extension's options page to get the last prompt", marks.map((m) => (m.info ? `${m.info.label}: ` : "") + (m.note.trim() || "no note")).join(" · ") + (path ? ". Screenshot saved." : ""));
  }

  async function copyImage() {
    const btn = $('[data-act="image"]');
    try {
      const shot = await screenshot();
      const bytes = Uint8Array.from(atob(shot.split(",")[1]), (c) => c.charCodeAt(0));
      const blob = new Blob([bytes], { type: "image/png" });
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      btn.textContent = "Image copied ✓";
    } catch {
      btn.textContent = "Couldn't copy";
    }
    setTimeout(() => (btn.textContent = "Copy image"), 1600);
  }

  /* ---------- toast that outlives the layer ---------- */
  function toast(title, body) {
    const t = document.createElement("circle-to-fix-toast");
    t.style.cssText = "all:initial;position:fixed;right:16px;bottom:16px;z-index:2147483647;";
    const s = t.attachShadow({ mode: "closed" });
    s.innerHTML = `<style>div{font:13px/1.4 ui-sans-serif,system-ui,sans-serif;max-width:320px;background:#17161c;color:#f4f2f8;border-radius:12px;padding:11px 14px;box-shadow:0 10px 30px rgb(0 0 0/.35);transition:opacity .3s}b{display:block;margin-bottom:3px}</style><div><b></b><span></span></div>`;
    s.querySelector("b").textContent = title;
    s.querySelector("span").textContent = body;
    document.documentElement.append(t);
    setTimeout(() => (s.querySelector("div").style.opacity = "0"), 3200);
    setTimeout(() => t.remove(), 3600);
  }

  /* ---------- open, close, keys ---------- */
  function setTool(t) {
    tool = t;
    root.querySelectorAll("[data-tool]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tool === t)));
  }

  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.tool) setTool(b.dataset.tool);
    if (b.dataset.act === "undo") undo();
    if (b.dataset.act === "close") close();
    if (b.dataset.act === "copy") copyPrompt();
    if (b.dataset.act === "image") copyImage();
  });

  function undo() {
    marks.pop();
    renderList();
    paint();
  }

  // the root is closed, so events seen from the page only show the host; ask the root what has focus
  const typingNow = () => root.activeElement?.tagName === "TEXTAREA";

  function onKey(e) {
    if (!active) return;
    const typing = typingNow();
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopImmediatePropagation();
      return close();
    }
    if (typing) {
      e.stopImmediatePropagation(); // keep page shortcuts (like "/" or "s") from stealing your typing
      return;
    }
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === "z") {
      e.preventDefault();
      return undo();
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === "c" || k === "b" || k === "a") {
      e.preventDefault();
      e.stopImmediatePropagation();
      setTool({ c: "circle", b: "box", a: "arrow" }[k]);
    }
  }

  function open() {
    active = true;
    marks = [];
    renderList();
    document.documentElement.append(host);
    fit();
  }

  function close() {
    active = false;
    host.remove();
  }

  addEventListener("keydown", onKey, true);
  addEventListener("keyup", (e) => active && typingNow() && e.stopImmediatePropagation(), true);
  addEventListener("keypress", (e) => active && typingNow() && e.stopImmediatePropagation(), true);
  addEventListener("resize", () => active && fit());
  addEventListener("scroll", () => active && paint(), true);

  const api = {
    toggle: () => (active ? close() : open()),
    // for the automated tests
    get marks() { return marks; },
    get active() { return active; },
    setTool,
    lastPrompt: null,
    lastShot: null,
    copy: copyPrompt,
    note: (i, t) => { marks[i].note = t; renderList(); },
  };
  window.__circleToFix = api;
  open();
})();
