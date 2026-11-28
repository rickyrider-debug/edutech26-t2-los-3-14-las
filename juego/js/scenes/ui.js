// Componentes de interfaz reutilizables: menú vertical con teclado/mando/táctil y botones sueltos.
(function (CB) {
  const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  CB.inRect = inRect;

  class Menu {
    constructor(items, x, y, w, h, gap, opts) {
      this.items = items; this.x = x; this.y = y; this.w = w; this.h = h; this.gap = gap || 12; this.sel = 0; this.opts = opts || {};
      while (this.items[this.sel] && this.items[this.sel].disabled) this.sel++;
    }
    rect(i) { return { x: this.x, y: this.y + i * (this.h + this.gap), w: this.w, h: this.h }; }
    move(d) {
      const n = this.items.length; let s = this.sel;
      for (let k = 0; k < n; k++) { s = (s + d + n) % n; if (!this.items[s].disabled) break; }
      if (s !== this.sel) { this.sel = s; CB.Audio.sfx('select'); }
    }
    update() {
      const I = CB.Input;
      if (I.hit('up')) this.move(-1);
      if (I.hit('down')) this.move(1);
      if (I.hit('confirm')) this.activate(this.sel);
    }
    activate(i) {
      const it = this.items[i]; if (!it) return;
      if (it.disabled) { CB.Audio.sfx('deny'); return; }
      CB.Audio.sfx('confirm'); it.action && it.action();
    }
    pointer(x, y, type) {
      for (let i = 0; i < this.items.length; i++) {
        if (inRect(x, y, this.rect(i))) {
          if (type === 'move' && this.sel !== i && !this.items[i].disabled) { this.sel = i; CB.Audio.sfx('select'); }
          if (type === 'down') { this.sel = i; this.activate(i); }
          return true;
        }
      }
      return false;
    }
    draw(ctx) {
      this.items.forEach((it, i) => { const r = this.rect(i); CB.Art.button(ctx, r.x, r.y, r.w, r.h, it.label, i === this.sel, { disabled: it.disabled, size: this.opts.size || 22 }); });
    }
  }
  CB.Menu = Menu;

  // Botón "Atrás" estándar arriba a la izquierda
  CB.backButton = { x: 16, y: 14, w: 120, h: 40 };
  CB.drawBack = (ctx, label) => { const b = CB.backButton; CB.Art.button(ctx, b.x + 26, b.y, b.w, b.h, '◀ ' + (label || 'Atrás'), false, { size: 17 }); };
  CB.hitBack = (x, y) => { const b = CB.backButton; return inRect(x, y, { x: b.x + 26, y: b.y, w: b.w, h: b.h }); };

  // Fondo de papel antiguo con rayos de sol (para menús)
  CB.drawMenuBg = function (ctx, c1, c2) {
    const W = CB.W, H = CB.H, t = CB.time;
    ctx.fillStyle = c1 || '#e9c46a'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(W / 2, H * 1.1); ctx.rotate(t * 0.05);
    ctx.fillStyle = c2 || '#f4d58d';
    for (let i = 0; i < 18; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 1400, i / 18 * Math.PI * 2, (i + 0.5) / 18 * Math.PI * 2); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  };
})(window.CB);
