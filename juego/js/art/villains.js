// KIT DE VILLANOS (v2.9) — dibujo «estilo jefes de Cuphead» para enemigos y jefes.
// Mientras CB.Art.rich está activo (lo activan Boss.draw y Enemy.draw), las herramientas de dibujo cambian:
//   · A.blob  → relleno con degradado (luz arriba a la izquierda), brillo especular y línea más gruesa.
//   · A.face  → ojos grandes con esclerótica sombreada, pupila «de pastel» con brillo, párpados según el humor,
//               cejas gruesas que se mueven, bocas con dientes, lengua y colmillos, parpadeo automático y gotas de sudor.
// Fuera de ese modo (el protagonista, menús, mapas) todo se dibuja como siempre.
(function (CB) {
  const A = CB.Art, INK = A.INK, TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- color ----------
  const parse = (col) => {
    if (typeof col !== 'string') return null;
    if (col[0] === '#') { let h = col.slice(1); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); if (h.length !== 6) return null; const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
    const m = col.match(/^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/); return m ? [+m[1], +m[2], +m[3]] : null;
  };
  const tint = (col, k) => {
    const c = parse(col); if (!c) return col;
    const f = (v) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k));
    return `rgb(${f(c[0])},${f(c[1])},${f(c[2])})`;
  };
  CB.U.tint = tint;
  const white = (col) => { const c = parse(col); return c && c[0] > 245 && c[1] > 245 && c[2] > 245; };

  A.rich = false; A.lidCol = null;

  // ---------- cuerpo con volumen ----------
  const oldBlob = A.blob;
  A.blob = function (ctx, x, y, rx, ry, t, fill, wob, n, lw) {
    if (!A.rich || !fill || !parse(fill) || white(fill)) return oldBlob.call(A, ctx, x, y, rx, ry, t, fill, wob, n, lw);
    wob = wob == null ? 0.06 : wob; n = n || 9;
    const path = () => {
      ctx.beginPath();
      for (let i = 0; i <= 44; i++) {
        const a = i / 44 * TAU, k = 1 + Math.sin(a * n + t * 3) * wob * 0.5 + Math.sin(a * 3 - t * 2) * wob * 0.5;
        const px = x + Math.cos(a) * rx * k, py = y + Math.sin(a) * ry * k;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };
    const R = Math.max(rx, ry);
    path();
    const g = ctx.createRadialGradient(x - rx * 0.38, y - ry * 0.45, R * 0.05, x + rx * 0.05, y + ry * 0.08, R * 1.25);
    g.addColorStop(0, tint(fill, 0.42)); g.addColorStop(0.38, tint(fill, 0.08)); g.addColorStop(0.72, fill); g.addColorStop(1, tint(fill, -0.38));
    ctx.fillStyle = g; ctx.fill();
    // sombra propia en forma de media luna (abajo a la derecha)
    ctx.save(); ctx.clip();
    ctx.fillStyle = 'rgba(70,20,50,0.20)';
    ctx.beginPath(); ctx.ellipse(x + rx * 0.08, y + ry * 0.12, rx * 1.05, ry * 1.02, 0, 0, TAU); ctx.ellipse(x - rx * 0.14, y - ry * 0.16, rx * 0.98, ry * 0.95, 0, 0, TAU, true); ctx.fill();
    ctx.restore();
    // brillo especular
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.ellipse(x - rx * 0.42, y - ry * 0.5, rx * 0.2, ry * 0.11, -0.65, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x - rx * 0.2, y - ry * 0.62, Math.max(1.5, R * 0.05), 0, TAU); ctx.fill();
    path(); ctx.strokeStyle = INK; ctx.lineWidth = lw || clamp(R * 0.075, 3, 7); ctx.lineJoin = 'round'; ctx.stroke();
  };

  // ---------- caras ----------
  const oldFace = A.face;
  const brow = (ctx, x1, y1, x2, y2, bend, w) => { // ceja gruesa, más ancha en el centro
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - bend;
    ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(mx, my - w, x2, y2); ctx.quadraticCurveTo(mx, my + w * 0.4, x1, y1); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(x1, y1, w * 0.32, 0, TAU); ctx.arc(x2, y2, w * 0.22, 0, TAU); ctx.fill();
  };
  const teethRow = (ctx, x0, x1, y, h, n, down) => {
    const w = (x1 - x0) / n; ctx.fillStyle = '#fffdf2'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.2, h * 0.14);
    for (let i = 0; i < n; i++) { const tx = x0 + i * w; ctx.beginPath(); if (down) { ctx.moveTo(tx, y); ctx.lineTo(tx + w, y); ctx.lineTo(tx + w, y + h * 0.7); ctx.quadraticCurveTo(tx + w / 2, y + h * 1.15, tx, y + h * 0.7); } else { ctx.moveTo(tx, y); ctx.lineTo(tx + w, y); ctx.lineTo(tx + w, y - h * 0.7); ctx.quadraticCurveTo(tx + w / 2, y - h * 1.15, tx, y - h * 0.7); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
  };
  A.face = function (ctx, x, y, s, o) {
    o = o || {};
    const mood = o.mood || 'happy';
    if (!A.rich || mood === 'dead' || mood === 'dizzy') return oldFace.call(A, ctx, x, y, s, o);
    const t = CB.time || 0, seed = Math.abs(Math.round(x * 3.1 + y * 1.7)) % 89;
    const lx = clamp(o.lx || 0, -1, 1), ly = clamp(o.ly || 0, -1, 1);
    const ex = s * 0.3, ey = -s * 0.12, rx = s * 0.215, ry = s * 0.32, lw = clamp(s * 0.06, 2.2, 5);
    const blink = o.blink || mood === 'sleepy' || ((t + seed * 0.17) % 3.7) < 0.13;
    const lid = o.lid || A.lidCol || '#c9a38e';
    const angry = mood === 'angry', smug = mood === 'smug', scared = mood === 'scared' || mood === 'hurt';
    for (const sx of [-1, 1]) {
      const cx = x + sx * ex, cy = y + ey;
      ctx.fillStyle = 'rgba(50,10,30,0.2)'; ctx.beginPath(); ctx.ellipse(cx + 1.5, cy + 2.5, rx * 1.1, ry * 1.07, 0, 0, TAU); ctx.fill(); // cuenca
      if (blink) {
        ctx.fillStyle = lid; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx - rx, cy + ry * 0.1); ctx.quadraticCurveTo(cx, cy + ry * 0.55, cx + rx, cy + ry * 0.1); ctx.stroke();
        continue;
      }
      const g = ctx.createLinearGradient(0, cy - ry, 0, cy + ry); g.addColorStop(0, '#ffffff'); g.addColorStop(0.7, '#f7f1e4'); g.addColorStop(1, '#ddd0bb');
      ctx.fillStyle = o.sclera || g; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.fill();
      // pupila de pastel (más pequeña si tiene miedo; bizca hacia dentro si está furioso)
      const pk = scared ? 0.42 : angry ? 0.6 : 0.56;
      const px = cx + lx * rx * 0.36 - (angry ? sx * rx * 0.1 : 0), py = cy + ly * ry * 0.3 + (angry ? ry * 0.12 : 0);
      ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.clip();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(px, py, rx * pk, ry * (pk + 0.1), 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, ry * (pk + 0.16), -1.3, -0.5); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(px - rx * 0.18, py + ry * 0.3, rx * 0.09, 0, TAU); ctx.fill();
      // párpados según el humor (del color de la piel)
      if (angry || smug || mood === 'sleepy') {
        ctx.fillStyle = lid; ctx.beginPath();
        const outer = angry ? cy - ry * 0.55 : cy - ry * 0.25, inner = angry ? cy - ry * 0.02 : cy - ry * (smug && sx > 0 ? 0.55 : 0.2);
        ctx.moveTo(cx - rx * 1.2, cy - ry * 1.3); ctx.lineTo(cx + rx * 1.2, cy - ry * 1.3);
        ctx.lineTo(cx + rx * 1.2, sx < 0 ? inner : outer); ctx.lineTo(cx - rx * 1.2, sx < 0 ? outer : inner); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(cx - rx * 1.2, sx < 0 ? outer : inner); ctx.lineTo(cx + rx * 1.2, sx < 0 ? inner : outer); ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.stroke();
      // cejas gruesas
      const by = cy - ry * 1.2 - (scared ? ry * 0.25 : 0) + Math.sin(t * 3 + seed) * s * 0.012, bw = s * 0.085;
      if (angry) brow(ctx, cx - sx * rx * 1.2, by - ry * 0.32, cx + sx * rx * 0.75, by + ry * 0.38, -s * 0.02, bw);
      else if (smug) brow(ctx, cx - rx, by - (sx > 0 ? ry * 0.35 : 0), cx + rx, by - (sx > 0 ? ry * 0.15 : 0), s * 0.05, bw);
      else if (scared) brow(ctx, cx - sx * rx * 1.1, by + ry * 0.15, cx + sx * rx * 0.7, by - ry * 0.3, s * 0.02, bw * 0.85);
      else brow(ctx, cx - rx, by, cx + rx, by, s * 0.06, bw * 0.85);
    }
    // boca
    const my = y + s * 0.34, mw = s * (angry ? 0.36 : 0.33);
    ctx.lineJoin = 'round';
    const inside = (top, bot) => { const g = ctx.createLinearGradient(0, top, 0, bot); g.addColorStop(0, '#2a0606'); g.addColorStop(1, '#7a1d1d'); return g; };
    if (angry) { // gruñido: dientes arriba, colmillos abajo
      const top = my - s * 0.06, bot = my + s * 0.2 + Math.abs(Math.sin(t * 7)) * s * 0.03;
      ctx.beginPath(); ctx.moveTo(x - mw, top + s * 0.04); ctx.quadraticCurveTo(x, top - s * 0.05, x + mw, top + s * 0.04); ctx.quadraticCurveTo(x + mw * 0.9, bot, x, bot); ctx.quadraticCurveTo(x - mw * 0.9, bot, x - mw, top + s * 0.04); ctx.closePath();
      ctx.fillStyle = inside(top, bot); ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = '#e8575a'; ctx.beginPath(); ctx.ellipse(x + s * 0.05, bot, mw * 0.5, s * 0.07, 0, 0, TAU); ctx.fill();
      teethRow(ctx, x - mw, x + mw, top - s * 0.02, s * 0.11, 5, true);
      teethRow(ctx, x - mw * 0.75, x - mw * 0.45, bot + s * 0.01, s * 0.1, 1, false); teethRow(ctx, x + mw * 0.45, x + mw * 0.75, bot + s * 0.01, s * 0.1, 1, false);
      ctx.restore();
      ctx.beginPath(); ctx.moveTo(x - mw, top + s * 0.04); ctx.quadraticCurveTo(x, top - s * 0.05, x + mw, top + s * 0.04); ctx.quadraticCurveTo(x + mw * 0.9, bot, x, bot); ctx.quadraticCurveTo(x - mw * 0.9, bot, x - mw, top + s * 0.04); ctx.closePath();
      ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke();
    } else if (mood === 'happy' || mood === 'grin') { // sonrisa en D con dientes y lengua
      const top = my - s * 0.06, bot = my + s * (mood === 'grin' ? 0.3 : 0.22);
      const P = () => { ctx.beginPath(); ctx.moveTo(x - mw, top); ctx.quadraticCurveTo(x, top + s * 0.04, x + mw, top); ctx.quadraticCurveTo(x + mw * 0.8, bot, x, bot); ctx.quadraticCurveTo(x - mw * 0.8, bot, x - mw, top); ctx.closePath(); };
      P(); ctx.fillStyle = inside(top, bot); ctx.fill(); ctx.save(); ctx.clip();
      ctx.fillStyle = '#ef6f7a'; ctx.beginPath(); ctx.ellipse(x, bot - s * 0.02, mw * 0.55, s * 0.1, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fffdf2'; ctx.fillRect(x - mw, top - 2, mw * 2, s * 0.07); ctx.restore();
      P(); ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke();
      ctx.fillStyle = 'rgba(255,120,140,0.45)'; ctx.beginPath(); ctx.ellipse(x - s * 0.5, my - s * 0.08, s * 0.1, s * 0.06, 0, 0, TAU); ctx.ellipse(x + s * 0.5, my - s * 0.08, s * 0.1, s * 0.06, 0, 0, TAU); ctx.fill();
    } else if (smug) { // sonrisita torcida con un diente
      ctx.strokeStyle = INK; ctx.lineWidth = lw * 1.1; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - mw * 0.8, my + s * 0.02); ctx.quadraticCurveTo(x + mw * 0.1, my + s * 0.16, x + mw, my - s * 0.1); ctx.stroke();
      ctx.fillStyle = '#fffdf2'; ctx.beginPath(); ctx.moveTo(x + mw * 0.35, my + s * 0.06); ctx.lineTo(x + mw * 0.6, my + s * 0.02); ctx.lineTo(x + mw * 0.52, my + s * 0.14); ctx.closePath(); ctx.fill(); ctx.lineWidth = lw * 0.6; ctx.stroke();
    } else if (scared) { // boca abierta temblorosa + gota de sudor
      const h = s * 0.17 + Math.sin(t * 30) * s * 0.01;
      ctx.beginPath(); ctx.ellipse(x, my + s * 0.06, s * 0.13, h, 0, 0, TAU); ctx.fillStyle = inside(my - h, my + h); ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = '#fffdf2'; ctx.fillRect(x - s * 0.13, my + s * 0.06 - h, s * 0.26, s * 0.06); ctx.fillStyle = '#ef6f7a'; ctx.beginPath(); ctx.ellipse(x, my + s * 0.06 + h, s * 0.09, s * 0.06, 0, 0, TAU); ctx.fill(); ctx.restore();
      ctx.beginPath(); ctx.ellipse(x, my + s * 0.06, s * 0.13, h, 0, 0, TAU); ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke();
      A.sweat(ctx, x + s * 0.62, y - s * 0.2 + ((t * 30 + seed) % 14), s * 0.09);
    } else oldFace.call(A, ctx, x, y, s, o);
  };

  // ---------- detalles reutilizables ----------
  A.sweat = (ctx, x, y, r) => {
    ctx.fillStyle = '#bfe8ff'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, r * 0.3);
    ctx.beginPath(); ctx.moveTo(x, y - r * 1.8); ctx.quadraticCurveTo(x + r * 1.1, y, x, y + r); ctx.quadraticCurveTo(x - r * 1.1, y, x, y - r * 1.8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - r * 0.25, y, r * 0.25, 0, TAU); ctx.fill();
  };
  A.vein = (ctx, x, y, r, t) => { // «vena de enfado» que late
    const k = 1 + Math.sin((t || 0) * 12) * 0.12; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    ctx.strokeStyle = '#e02f2f'; ctx.lineWidth = r * 0.32; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate(i * Math.PI / 2 + 0.78); ctx.beginPath(); ctx.moveTo(r * 0.25, -r * 0.35); ctx.quadraticCurveTo(r * 0.55, 0, r * 0.25, r * 0.35); ctx.stroke(); ctx.restore(); }
    ctx.restore();
  };
  A.bandage = (ctx, x, y, s, rot) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    for (const r of [-0.75, 0.75]) { ctx.save(); ctx.rotate(r); ctx.fillStyle = '#f3dcbc'; A.roundRect(ctx, -s * 0.6, -s * 0.17, s * 1.2, s * 0.34, s * 0.15); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, s * 0.08); ctx.stroke(); ctx.fillStyle = '#e6c49c'; ctx.fillRect(-s * 0.15, -s * 0.12, s * 0.3, s * 0.24); ctx.restore(); }
    ctx.restore();
  };
  A.crack = (ctx, x, y, s, seed) => {
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, s * 0.07); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); let px = x, py = y;
    for (let i = 0; i < 4; i++) { px += s * (0.2 + ((seed + i) % 3) * 0.08); py += s * ((i % 2 ? -1 : 1) * 0.18 + 0.05); ctx.lineTo(px, py); }
    ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + s * 0.3, y + s * 0.1); ctx.lineTo(x + s * 0.38, y + s * 0.32); ctx.stroke();
  };
  A.steam = (ctx, x, y, s, t) => { // vapor de rabia saliendo de la cabeza
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.9 + i / 3) % 1, px = x + Math.sin(k * 6 + i) * s * 0.3 + (i - 1) * s * 0.5, py = y - k * s * 1.6;
      ctx.globalAlpha = 0.75 * (1 - k); ctx.fillStyle = '#f4efe6'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px, py, s * (0.22 + k * 0.3), 0, TAU); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1;
    }
  };
  // brazo de manguera con guante (de un punto del cuerpo a la mano)
  A.arm = (ctx, x1, y1, x2, y2, bend, w, col, glove, gang, fist) => {
    A.hose(ctx, x1, y1, x2, y2, bend, w, col || '#f6ead0');
    A.glove(ctx, x2, y2, glove || w * 1.7, gang || 0, '#fff', fist);
  };
  // pierna de manguera con zapatón
  A.leg = (ctx, x1, y1, x2, y2, bend, w, col, dir, shoe) => {
    A.hose(ctx, x1, y1, x2, y2, bend, w, col || INK);
    ctx.save(); ctx.translate(x2, y2); const k = w / 4; ctx.scale(k, k); A.shoe(ctx, 0, 6, dir || 1, shoe || '#3a2a1a'); ctx.restore();
  };
})(window.CB);
