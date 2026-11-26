/* ===================== core.js : shared helpers ===================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

/* ---------- light/dark theme toggle, shared by every page ---------- */
(function () {
  const KEY = 'os-theme';
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* storage unavailable */ }
  function effective() {
    if (saved === 'dark' || saved === 'light') return saved;
    return (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }
  function apply() {
    if (saved === 'dark' || saved === 'light') document.documentElement.setAttribute('data-theme', saved);
    else document.documentElement.removeAttribute('data-theme');
  }
  const SUN = '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19"></path>';
  const MOON = '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"></path>';
  function paint(btn) {
    const dark = effective() === 'dark', label = btn.querySelector('span'), icon = btn.querySelector('.btn-ic');
    if (label) label.textContent = dark ? 'Light mode' : 'Dark mode'; else btn.textContent = dark ? 'Light mode' : 'Dark mode';
    if (icon) icon.innerHTML = dark ? SUN : MOON;
    btn.setAttribute('aria-pressed', String(dark));
  }
  apply();
  const btn = document.getElementById('btn-theme');
  if (btn) {
    paint(btn);
    btn.addEventListener('click', () => {
      saved = effective() === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(KEY, saved); } catch (e) { /* storage unavailable */ }
      apply(); paint(btn);
    });
  }
})();

function mk(ns, tag, attrs, kids) {
  const e = ns ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'html') e.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') { for (const p in v) { if (p.slice(0, 2) === '--') e.style.setProperty(p, v[p]); else e.style[p] = v[p]; } }
    else if (k.slice(0, 2) === 'on' && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else e.setAttribute(k, v);
  }
  for (const c of kids.flat(Infinity)) {
    if (c == null || c === false) continue;
    e.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return e;
}
const h = (tag, attrs, ...kids) => mk(false, tag, attrs, kids);
const sv = (tag, attrs, ...kids) => mk(true, tag, attrs, kids);
const clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); return el; };
/* morph(el, ...kids): show the new children by updating the nodes already there (same tags in the same
   places keep their element, only attributes and text change), so stepping code does not flash or jump */
function morph(parent, ...kids) {
  const next = kids.flat(Infinity).filter((c) => c != null && c !== false).map((c) => (c.nodeType ? c : document.createTextNode(String(c))));
  const old = Array.from(parent.childNodes);
  next.forEach((n, i) => {
    const o = old[i];
    if (!o) { parent.append(n); return; }
    // a button whose label changes may also have a different action, so it is replaced, not reused
    if (o.nodeType !== n.nodeType || (o.nodeType === 1 && o.tagName !== n.tagName) || (o.nodeType !== 1 && o.nodeType !== 3) ||
        (o.tagName === 'BUTTON' && o.textContent !== n.textContent)) { parent.replaceChild(n, o); return; }
    if (o.nodeType === 3) { if (o.data !== n.data) o.data = n.data; return; }
    for (const a of Array.from(o.attributes)) if (!n.hasAttribute(a.name)) o.removeAttribute(a.name);
    for (const a of Array.from(n.attributes)) if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value);
    morph(o, Array.from(n.childNodes));
  });
  for (let i = old.length - 1; i >= next.length; i--) parent.removeChild(old[i]);
  return parent;
}

const App = {
  cleanups: [],
  onCleanup(fn) { this.cleanups.push(fn); },
  timer(fn, ms) { const id = setInterval(fn, ms); this.onCleanup(() => clearInterval(id)); return id; }
};

/* ---------- storage (localStorage guarded by try/catch) ---------- */
const Store = (() => {
  const KEY = 'ai-slides-v1';   /* own key: every course site shares the ayan-1829.github.io origin */
  let mem = {};
  try { const raw = localStorage.getItem(KEY); if (raw) mem = JSON.parse(raw) || {}; } catch (e) { mem = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* storage unavailable */ } };
  return {
    get(k, d) { return mem[k] === undefined ? d : mem[k]; },
    set(k, v) { mem[k] = v; save(); },
    sub(k, id) { return (mem[k] || {})[id]; },
    setSub(k, id, v) { mem[k] = mem[k] || {}; mem[k][id] = v; save(); }
  };
})();
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }

/* ---------- small utils ---------- */
const range = (n) => Array.from({ length: n }, (_, i) => i);
const rnd = (n) => Math.floor(Math.random() * n);
const pick = (a) => a[rnd(a.length)];
const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = rnd(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* ---------- widgets ---------- */
function tsw(label, init, onChange) {
  let v = init ? 1 : 0;
  const el = h('button', { type: 'button', class: 'tsw' + (v ? ' on' : ''), role: 'switch', 'aria-checked': String(!!v), 'aria-label': label },
    h('span', { class: 'track' }, h('span', { class: 'knob' })), label ? h('span', null, label) : null);
  const api = {
    el, get: () => v,
    set(x, silent) { v = x ? 1 : 0; el.classList.toggle('on', !!v); el.setAttribute('aria-checked', String(!!v)); if (!silent && onChange) onChange(v); }
  };
  el.addEventListener('click', () => api.set(v ? 0 : 1));
  return api;
}
function seg(options, value, onChange) {
  const opts = options.map((o) => (typeof o === 'object' ? o : { v: o, l: String(o) }));
  let cur = value;
  const btns = opts.map((o) => h('button', { type: 'button', class: o.v === cur ? 'on' : '', onclick: () => api.set(o.v) }, o.l));
  const el = h('div', { class: 'seg', role: 'group' }, btns);
  const api = {
    el, get: () => cur,
    set(v, silent) { cur = v; opts.forEach((o, i) => btns[i].classList.toggle('on', o.v === v)); if (!silent && onChange) onChange(v); }
  };
  return api;
}
function tabs(items, initial, render) {
  const body = h('div');
  const bar = h('div', { class: 'tabs', role: 'tablist' });
  let cl = [];
  const reg = (fn) => cl.push(fn);
  const closeAll = () => { cl.forEach((f) => { try { f(); } catch (e) { /* ignore */ } }); cl = []; };
  const btns = items.map((it) => h('button', { type: 'button', role: 'tab', onclick: () => sel(it.id) }, it.label));
  btns.forEach((b) => bar.append(b));
  function sel(id) {
    closeAll();
    items.forEach((it, i) => btns[i].classList.toggle('on', it.id === id));
    clear(body); render(id, body, reg);
  }
  const el = h('div', null, bar, body);
  sel(initial || items[0].id);
  return { el, sel };
}
function tableEl(headers, rows, cls) {
  return h('table', { class: cls || 'tt' },
    h('thead', null, h('tr', null, headers.map((x) => h('th', null, x)))),
    h('tbody', null, rows.map((r) => h('tr', null, r.map((c) => (c && c.nodeType ? h('td', null, c) : h('td', null, c)))))));
}
function field(label, input) { return h('label', { class: 'fld' }, label, input); }
function numInput(value, attrs) { return h('input', Object.assign({ type: 'number', value: String(value), style: { width: '110px' } }, attrs || {})); }
function textInput(value, attrs) { return h('input', Object.assign({ type: 'text', value: String(value), autocomplete: 'off', spellcheck: 'false' }, attrs || {})); }
function selectEl(options, value, onChange) {
  const s = h('select', { onchange: () => onChange && onChange(s.value) }, options.map((o) => {
    const v = typeof o === 'object' ? o.v : o, l = typeof o === 'object' ? o.l : o;
    return h('option', { value: v, selected: String(v) === String(value) }, l);
  }));
  return s;
}
/* a small console panel: api.set(text) */
function consoleEl(label) {
  const pre = h('pre', { class: 'console-body' });
  const el = h('div', { class: 'console' }, h('div', { class: 'console-h' }, label || 'Output'), pre);
  return { el, set(t) { pre.textContent = t; }, get: () => pre.textContent };
}

/* steady:begin -- GUB/_tools/scrollfix/steady.js, added by install.py; edit there, not here.
   Clicking a control inside a slide or a demo must not move the page. Demos often re-render and replace
   the clicked button, and the browser may then scroll: a focus() call, focus moving to a new element,
   or content shrinking for a moment. For a short while after such a click, every scrollable box that
   contains the control is put back where it was, unless the reader scrolls in the meantime.
   Links, slide navigation and anything marked data-scroll-ok are left alone. */
(function () {
  if (window.__steady) return;
  window.__steady = true;
  var SKIP = 'a[href], [data-scroll-ok], .deck-nav, .deck-top, .topbar, #slide-menu, .slide-menu, .toc, nav';
  var CONTROL = 'button, [role="button"], [role="switch"], [role="tab"], summary, select, input, label, ' +
                '[data-demo], [data-fig], [data-trace], .demo, .fig, .tracer';
  var held = null, until = 0, raf = 0;

  function boxes(el) {
    var out = [];
    for (var e = el && el.parentElement; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
      var s = getComputedStyle(e);
      if (/(auto|scroll)/.test(s.overflowY + s.overflowX) && (e.scrollHeight > e.clientHeight || e.scrollWidth > e.clientWidth)) out.push(e);
    }
    out.push(document.scrollingElement || document.documentElement);
    return out.map(function (b) { return { b: b, top: b.scrollTop, left: b.scrollLeft }; });
  }
  function hold(ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest(CONTROL) : null;
    if (!t || t.closest(SKIP)) { if (ev.type === 'pointerdown') held = null; return; }   // e.g. grabbing a scrollbar
    if (held && performance.now() < until) { until = performance.now() + 700; return; }   // same gesture: keep the first position
    held = boxes(t);
    until = performance.now() + 700;
    if (!raf) raf = requestAnimationFrame(keep);
  }
  function restore() {
    if (held) held.forEach(function (h) {
      if (h.b.scrollTop !== h.top) h.b.scrollTop = h.top;
      if (h.b.scrollLeft !== h.left) h.b.scrollLeft = h.left;
    });
  }
  function keep() {
    raf = 0;
    if (!held) return;
    restore();
    if (performance.now() < until) raf = requestAnimationFrame(keep); else held = null;
  }
  function release() { held = null; }
  ['pointerdown', 'click', 'change'].forEach(function (t) { document.addEventListener(t, hold, true); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') hold(e);
    else if (/^(Arrow|Page|Home|End)/.test(e.key)) release();
  }, true);
  ['wheel', 'touchmove'].forEach(function (t) { document.addEventListener(t, release, { capture: true, passive: true }); });
  /* restore synchronously too, so a scroll caused inside the click handler is undone before paint */
  document.addEventListener('click', restore, false);
})();
/* steady:end */
