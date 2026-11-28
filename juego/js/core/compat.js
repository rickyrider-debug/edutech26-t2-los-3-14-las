// COMPATIBILIDAD con navegadores y WebView antiguos (v2.11.4)
// Pantallas interactivas de aula (MAXHUB, OneScreen…) y tabletas viejas suelen traer Android 7–10 sin
// actualizar el WebView (Chrome 55–80). Este archivo se carga PRIMERO y añade lo que falte.
// En el APK, además, todo el JavaScript se traduce a una versión que entiende Chrome 55 (android/build-apk.sh).
(function () {
  'use strict';
  const def = (obj, name, fn) => { if (!obj[name]) { try { Object.defineProperty(obj, name, { value: fn, configurable: true, writable: true }); } catch (e) { obj[name] = fn; } } };
  // Array
  def(Array.prototype, 'flat', function (depth) {
    depth = depth === undefined ? 1 : Math.floor(depth) || 0; const out = [];
    (function f(arr, d) { for (let i = 0; i < arr.length; i++) { const v = arr[i]; if (Array.isArray(v) && d > 0) f(v, d - 1); else if (i in arr) out.push(v); } })(this, depth);
    return out;
  });
  def(Array.prototype, 'flatMap', function (fn, thisArg) { return Array.prototype.map.call(this, fn, thisArg).flat(1); });
  def(Array.prototype, 'includes', function (x, from) { const n = this.length; for (let i = Math.max(0, from | 0); i < n; i++) { const v = this[i]; if (v === x || (v !== v && x !== x)) return true; } return false; });
  def(Array.prototype, 'find', function (fn, t) { for (let i = 0; i < this.length; i++) if (fn.call(t, this[i], i, this)) return this[i]; return undefined; });
  def(Array.prototype, 'findIndex', function (fn, t) { for (let i = 0; i < this.length; i++) if (fn.call(t, this[i], i, this)) return i; return -1; });
  def(Array.prototype, 'fill', function (v, s, e) { const n = this.length; s = s == null ? 0 : (s < 0 ? Math.max(n + s, 0) : Math.min(s, n)); e = e == null ? n : (e < 0 ? Math.max(n + e, 0) : Math.min(e, n)); for (let i = s; i < e; i++) this[i] = v; return this; });
  // Object
  def(Object, 'values', (o) => Object.keys(o).map((k) => o[k]));
  def(Object, 'entries', (o) => Object.keys(o).map((k) => [k, o[k]]));
  def(Object, 'fromEntries', (it) => { const o = {}; for (const p of it) o[p[0]] = p[1]; return o; });
  // String
  const pad = (s, n, f, start) => { s = String(s); f = f === undefined ? ' ' : String(f); if (s.length >= n || !f) return s; let p = ''; while (p.length < n - s.length) p += f; p = p.slice(0, n - s.length); return start ? p + s : s + p; };
  def(String.prototype, 'padStart', function (n, f) { return pad(this, n, f, true); });
  def(String.prototype, 'padEnd', function (n, f) { return pad(this, n, f, false); });
  def(String.prototype, 'includes', function (x, i) { return this.indexOf(x, i) !== -1; });
  def(String.prototype, 'startsWith', function (x, i) { return this.substr(i || 0, x.length) === x; });
  def(String.prototype, 'endsWith', function (x) { return this.slice(-x.length) === x; });
  def(String.prototype, 'trimStart', function () { return this.replace(/^\s+/, ''); });
  def(String.prototype, 'trimEnd', function () { return this.replace(/\s+$/, ''); });
  // Number / Math
  def(Number, 'isFinite', (v) => typeof v === 'number' && isFinite(v));
  def(Math, 'hypot', function () { let s = 0; for (let i = 0; i < arguments.length; i++) s += arguments[i] * arguments[i]; return Math.sqrt(s); });
  def(Math, 'sign', (x) => (x > 0) - (x < 0) || +x);
  // Promise.finally
  if (window.Promise) def(Promise.prototype, 'finally', function (f) { return this.then((v) => Promise.resolve(f()).then(() => v), (e) => Promise.resolve(f()).then(() => { throw e; })); });
  // DOM
  if (window.NodeList) def(NodeList.prototype, 'forEach', Array.prototype.forEach);
  if (window.Element) {
    def(Element.prototype, 'matches', Element.prototype.webkitMatchesSelector || Element.prototype.msMatchesSelector);
    def(Element.prototype, 'closest', function (sel) { let el = this; while (el && el.nodeType === 1) { if (el.matches(sel)) return el; el = el.parentElement; } return null; });
    def(Element.prototype, 'remove', function () { if (this.parentNode) this.parentNode.removeChild(this); });
  }
  // Pointer Events (joystick, botones y toques del juego) en WebView anteriores a Chrome 55:
  // cada dedo (o el ratón) se convierte en pointerdown / pointermove / pointerup. Los movimientos y el
  // levantar el dedo van al elemento donde empezó el toque (como setPointerCapture).
  if (!window.PointerEvent && document.addEventListener) {
    const owner = {};
    const fire = (el, type, src, id, kind) => {
      if (!el) return;
      let ev; try { ev = new CustomEvent(type, { bubbles: true, cancelable: true }); } catch (e) { ev = document.createEvent('CustomEvent'); ev.initCustomEvent(type, true, true, null); }
      const props = { clientX: src.clientX, clientY: src.clientY, pageX: src.pageX, pageY: src.pageY, pointerId: id, pointerType: kind, isPrimary: true, button: 0 };
      for (const k in props) { try { Object.defineProperty(ev, k, { value: props[k] }); } catch (e) {} }
      el.dispatchEvent(ev); return ev;
    };
    const touch = (type) => (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i], id = 100 + t.identifier;
        if (type === 'pointerdown') owner[id] = t.target;
        const ev = fire(owner[id] || t.target, type, t, id, 'touch');
        if (ev && ev.defaultPrevented && e.cancelable) e.preventDefault();
        if (type === 'pointerup' || type === 'pointercancel') delete owner[id];
      }
    };
    document.addEventListener('touchstart', touch('pointerdown'), { passive: false, capture: true });
    document.addEventListener('touchmove', touch('pointermove'), { passive: false, capture: true });
    document.addEventListener('touchend', touch('pointerup'), { passive: false, capture: true });
    document.addEventListener('touchcancel', touch('pointercancel'), { passive: false, capture: true });
    let mouseEl = null;
    document.addEventListener('mousedown', (e) => { mouseEl = e.target; fire(e.target, 'pointerdown', e, 1, 'mouse'); }, true);
    document.addEventListener('mousemove', (e) => fire(mouseEl || e.target, 'pointermove', e, 1, 'mouse'), true);
    document.addEventListener('mouseup', (e) => { fire(mouseEl || e.target, 'pointerup', e, 1, 'mouse'); mouseEl = null; }, true);
    if (window.Element) { def(Element.prototype, 'setPointerCapture', function () {}); def(Element.prototype, 'releasePointerCapture', function () {}); }
  }
})();
