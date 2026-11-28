// ESCENARIO DE JEFE Y PRESENTACIÓN CINEMATOGRÁFICA (v2.12.1)
// Solo dibujo y sonido: no cambia colisiones, IA, tiempos de combate, balance ni guardado.
//  · ARENA CON PLANOS: sombra arriba y abajo del telón de fondo (los personajes y las balas, a todo color, resaltan),
//    halo detrás del jefe en los órganos oscuros y bambalinas de tejido a los lados. Todo va
//    DETRÁS del plano de juego: nunca tapa proyectiles, peligros ni al protagonista.
//  · PRESENTACIÓN dentro de los mismos 2,4 s de siempre: franjas de cine, acercamiento de cámara anclado al suelo con
//    paralaje por capas (fondo 35 %, bambalinas 70 %, juego 100 %, techo 125 %), foco sobre el jefe, tarjeta de
//    película antigua (isla, órgano, categoría, nombre, título y frase) y el sello «¡A DESINFECTAR!».
//  · CALIDAD: con calidad baja o si el equipo va lento (Art.hiQ() falso) no hay sombras, halo, bambalinas,
//    acercamiento ni foco; quedan las franjas, la tarjeta y el sello, es decir, toda la información.
//    Modo «Menos movimiento» (estilo Sobrio): sin acercamiento, vaivén ni temblor; tarjeta, sello y franjas con fundido.
(function (CB) {
  const U = CB.U, W = CB.W, H = CB.H, FLOOR = 470, INK = '#1a1008';
  // Guion (segundos desde que empieza el nivel de jefe; la presentación dura 2,4 s, LevelScene.introTime)
  const CUE = { sting: 0.22, cardIn: 0.16, cardLand: 0.5, dimOut: 0.85, lightsUp: 0.6, stamp: 1.4, land: 1.56, out: 2.02 };

  const hex = (c) => {
    if (typeof c !== 'string' || c[0] !== '#') return [120, 60, 40];
    let h = c.slice(1); if (h.length === 3) h = h.split('').map((x) => x + x).join('');
    const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255];
  };
  const mix = (a, b, k) => { const p = hex(a), q = hex(b); return [0, 1, 2].map((i) => Math.round(p[i] + (q[i] - p[i]) * k)); };
  const rgba = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  const ease = (t) => t * t * (3 - 2 * t);
  const c01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
  const calm = () => !!(CB.Toon && CB.Toon.on('calm'));
  const hiQ = () => CB.Art.hiQ();
  const cache = {}; // lienzos pequeños reutilizables: se crean una sola vez

  // Halo de luz cálida (se dibuja detrás del jefe para separar su silueta del fondo)
  function glow() {
    if (cache.glow) return cache.glow;
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    rg.addColorStop(0, 'rgba(255,247,226,0.95)'); rg.addColorStop(0.42, 'rgba(255,240,206,0.42)'); rg.addColorStop(1, 'rgba(255,236,196,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
    return (cache.glow = c);
  }

  // Medidas de la tarjeta para un ancho dado: tamaño del nombre y líneas de la frase
  let mctx = null;
  function measure() { if (!mctx) mctx = document.createElement('canvas').getContext('2d'); return mctx; }
  function lines(ctx, s, maxW) {
    const out = []; let line = '';
    for (const w of s.split(' ')) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
    if (line) out.push(line); return out;
  }
  function layout(def, cw) {
    const A = CB.Art, ctx = measure(), w = cw - 60;
    let ns = 36; ctx.font = A.font(ns, 'title'); while (ns > 22 && ctx.measureText(def.name).width > w) { ns -= 2; ctx.font = A.font(ns, 'title'); }
    let ts = 17; ctx.font = A.font(ts); while (ts > 14 && ctx.measureText(def.title || '').width > w) { ts--; ctx.font = A.font(ts); }
    let qs = 15, ql = [];
    for (; qs >= 14; qs--) { ctx.font = A.font(qs); ql = def.quote ? lines(ctx, '«' + def.quote + '»', w) : []; if (ql.length <= 2) break; }
    let y = 16; const rows = {};
    rows.where = y + 8; y += 22;
    rows.name = y + ns * 0.52; y += ns + 6;
    rows.title = y + ts * 0.55; y += ts + 8;
    rows.rule = y; y += 9;
    rows.quote = y; y += ql.length * qs * 1.3;
    return { ns, ts, qs, ql, rows, h: Math.round(y + 14) };
  }

  // Plan de cada arena (se calcula una vez por nivel): encuadre, acercamiento máximo y hueco libre para la tarjeta
  function plan(L) {
    if (L._stage && L._stage.boss === L.boss) return L._stage;
    const b = L.boss, r = b.r || 70, th = L.lvl.theme, def = L.def;
    const box = { x0: b.x - r * 1.35, x1: b.x + r * 1.35, y0: b.y - r * 1.3, y1: Math.min(FLOOR, b.y + r * 1.15) }; // con espigas, brazos y sombrero
    const lb = Math.round(U.clamp(box.y0 - 8, 12, 30)); // alto de las franjas de cine: no tapan la cabeza del jefe
    const fx = U.clamp(b.x, 300, W - 300), fy = FLOOR; // el acercamiento se ancla al suelo: el suelo no se mueve
    let z = 0.065; // como mucho +6,5 %, y menos si el jefe se saldría del encuadre
    if (fy > box.y0) z = Math.min(z, (fy - lb - 8) / (fy - box.y0) - 1);
    if (box.x1 > fx) z = Math.min(z, (W - 8 - fx) / (box.x1 - fx) - 1);
    if (box.x0 < fx) z = Math.min(z, (fx - 8) / (fx - box.x0) - 1);
    // tarjeta: abajo (base en y = 452), en el hueco entre la jeringa del protagonista (x ≈ 150) y el jefe
    const bottom = 452, top = bottom - layout(def, 320).h; let s0 = 214, s1 = W - 24;
    if (box.y1 > top - 10 && box.x0 < s1) {
      const left = [214, box.x0 - 24], right = [box.x1 + 24, W - 24];
      if (right[1] - right[0] > left[1] - left[0]) { s0 = right[0]; s1 = right[1]; } else { s0 = left[0]; s1 = left[1]; }
    }
    const cw = Math.round(U.clamp(s1 - s0, 320, 470)), cx = Math.round(U.clamp((s0 + s1) / 2, 214 + cw / 2, W - 24 - cw / 2));
    const isl = CB.islandOf ? CB.islandOf(def.id) : null, rush = !!(L.c && L.c.mode === 'rush');
    const head = rush ? 'BOSS RUSH' : isl && isl.name ? isl.name : '';
    const where = head + (L.lvl.organ ? (head ? ' · ' : '') + L.lvl.organ.name : '');
    L._stage = {
      boss: b, lb, fx, fy, z: Math.max(0, z), cx, cw, bottom, card: layout(def, cw), where: where.toUpperCase(), cat: CB.CATS ? CB.CATS[def.cat] : null,
      gx: b.x, gy: b.y, lt: null, fired: {},
      wing: rgba(mix(th.mid, INK, 0.42), 0.94), wingFold: rgba(mix(th.mid, INK, 0.72), 0.55), wingHi: rgba(hex(th.top), 0.6),
      dark: mix(th.ground, INK, 0.5), lightTheme: hex(th.sky[1]).reduce((a, v) => a + v, 0) > 480
    };
    return L._stage;
  }

  // Bambalina de tejido (lado izquierdo; el derecho es su espejo). sw: vaivén lento del borde interior.
  function wingEdge(ctx, sw, dx) {
    ctx.moveTo(122 + dx, -20);
    ctx.bezierCurveTo(96 + sw + dx, 40, 40 + sw + dx, 70, 52 + sw + dx, 140);
    ctx.bezierCurveTo(64 + sw + dx, 200, 100 + sw + dx, 222, 74 + sw * 0.7 + dx, 292);
    ctx.bezierCurveTo(52 + sw * 0.5 + dx, 352, 50 + dx, 404, 92 + dx, FLOOR + 12);
  }
  function wing(ctx, P, side, sw) {
    ctx.save();
    if (side > 0) { ctx.translate(W, 0); ctx.scale(-1, 1); }
    ctx.beginPath(); ctx.moveTo(-40, -20); ctx.lineTo(122, -20);
    ctx.bezierCurveTo(96 + sw, 40, 40 + sw, 70, 52 + sw, 140);
    ctx.bezierCurveTo(64 + sw, 200, 100 + sw, 222, 74 + sw * 0.7, 292);
    ctx.bezierCurveTo(52 + sw * 0.5, 352, 50, 404, 92, FLOOR + 12);
    ctx.lineTo(-40, FLOOR + 12); ctx.closePath();
    ctx.fillStyle = P.wing; ctx.fill();
    // pliegues (volumen)
    ctx.lineCap = 'round'; ctx.strokeStyle = P.wingFold; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(14, -10); ctx.bezierCurveTo(34 + sw, 130, 2, 270, 26, FLOOR); ctx.stroke();
    ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(70, -10); ctx.bezierCurveTo(40 + sw, 60, 24 + sw, 110, 34 + sw, 160); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(40, 300); ctx.bezierCurveTo(30, 360, 38, 420, 60, FLOOR); ctx.stroke();
    // brillo del borde que mira al centro (la luz viene del escenario) y línea de tinta
    ctx.beginPath(); wingEdge(ctx, sw, -5); ctx.strokeStyle = P.wingHi; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); wingEdge(ctx, sw, 0); ctx.strokeStyle = 'rgba(26,16,8,0.6)'; ctx.lineWidth = 3; ctx.stroke(); // tinta más suave que la del plano de juego: se lee como fondo
    ctx.restore();
  }

  // Esquina art déco (abanico dorado) de la tarjeta
  function fan(ctx, x, y, a0) {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, 15, a0, a0 + Math.PI / 2); ctx.closePath();
    ctx.fillStyle = '#d9a441'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); for (let i = 1; i < 4; i++) { const a = a0 + i * Math.PI / 8; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 15, y + Math.sin(a) * 15); } ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 6, a0, a0 + Math.PI / 2); ctx.stroke();
  }
  function drawCard(ctx, L, P, x, y) {
    const A = CB.Art, def = L.def, w = P.cw, K = P.card, h = K.h, cx = x + w / 2, R = K.rows;
    // placa: sombra, fondo de tinta y marco doble crema con esquinas doradas
    ctx.fillStyle = 'rgba(18,10,4,0.55)'; A.roundRect(ctx, x + 7, y + 8, w, h, 12); ctx.fill();
    ctx.fillStyle = '#22160c'; A.roundRect(ctx, x, y, w, h, 12); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.strokeStyle = '#efdcb4'; ctx.lineWidth = 2.5; A.roundRect(ctx, x + 8, y + 8, w - 16, h - 16, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(239,220,180,0.4)'; ctx.lineWidth = 1.2; A.roundRect(ctx, x + 13, y + 13, w - 26, h - 26, 4); ctx.stroke();
    fan(ctx, x + 8, y + 8, 0); fan(ctx, x + w - 8, y + 8, Math.PI / 2); fan(ctx, x + w - 8, y + h - 8, Math.PI); fan(ctx, x + 8, y + h - 8, Math.PI * 1.5);
    // isla y órgano, entre dos filetes
    if (P.where) {
      ctx.font = A.font(13); const tw = ctx.measureText(P.where).width;
      ctx.strokeStyle = 'rgba(217,164,65,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath();
      ctx.moveTo(x + 34, y + R.where); ctx.lineTo(cx - tw / 2 - 10, y + R.where); ctx.moveTo(cx + tw / 2 + 10, y + R.where); ctx.lineTo(x + w - 34, y + R.where); ctx.stroke();
      A.text(ctx, P.where, cx, y + R.where + 1, 13, '#e2c98f', 'center', false);
    }
    // nombre (con sombra roja de imprenta), título y frase
    A.text(ctx, def.name, cx + 2, y + R.name + 3, K.ns, '#9a2a1d', 'center', false, 'title');
    A.text(ctx, def.name, cx, y + R.name, K.ns, '#ffd84a', 'center', false, 'title');
    A.text(ctx, def.title || '', cx, y + R.title, K.ts, '#f3e6c8', 'center', false);
    ctx.strokeStyle = 'rgba(239,220,180,0.45)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(cx - 70, y + R.rule); ctx.lineTo(cx + 70, y + R.rule); ctx.stroke();
    ctx.fillStyle = '#d9a441'; ctx.beginPath(); ctx.moveTo(cx, y + R.rule - 4); ctx.lineTo(cx + 5, y + R.rule); ctx.lineTo(cx, y + R.rule + 4); ctx.lineTo(cx - 5, y + R.rule); ctx.closePath(); ctx.fill();
    K.ql.forEach((s, i) => A.text(ctx, s, cx, y + R.quote + K.qs * 0.62 + i * K.qs * 1.3, K.qs, '#d8c39b', 'center', false));
    // categoría (color + texto: no depende solo del color)
    if (P.cat) {
      ctx.font = A.font(13); const cw = ctx.measureText(P.cat.short).width + 22, chx = x + w - 22 - cw, chy = y - 11;
      ctx.fillStyle = P.cat.col; A.roundRect(ctx, chx, chy, cw, 24, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
      A.text(ctx, P.cat.short, chx + cw / 2, chy + 12.5, 13, '#fff', 'center', INK, null, 3);
    }
  }
  // Sello «¡A DESINFECTAR!»: placa crema con doble borde rojo, como un sello de goma sobre la tarjeta
  function drawStamp(ctx, P, x, y) {
    const A = CB.Art, s = '¡A DESINFECTAR!';
    if (!P.stampSize) { let fs = 40; ctx.font = A.font(fs, 'title'); while (fs > 26 && ctx.measureText(s).width > P.cw - 10) { fs -= 2; ctx.font = A.font(fs, 'title'); } P.stampSize = fs; P.stampW = ctx.measureText(s).width; }
    const fs = P.stampSize, w = P.stampW + 46, h = fs + 26;
    ctx.fillStyle = 'rgba(18,10,4,0.45)'; A.roundRect(ctx, x - w / 2 + 5, y - h / 2 + 6, w, h, 8); ctx.fill();
    ctx.fillStyle = '#fff6e0'; A.roundRect(ctx, x - w / 2, y - h / 2, w, h, 8); ctx.fill();
    ctx.strokeStyle = '#c8322b'; ctx.lineWidth = 4; ctx.stroke();
    ctx.lineWidth = 1.5; A.roundRect(ctx, x - w / 2 + 6, y - h / 2 + 6, w - 12, h - 12, 5); ctx.stroke();
    A.text(ctx, s, x, y + 2, fs, '#c8322b', 'center', false, 'title');
  }

  const Stage = CB.Stage = {
    CUE,
    on(L) { return !!(L && L.isBoss && L.boss && L.lvl); },
    // Cámara de la presentación: { z, fx, fy } o null (fuera de la presentación, calidad baja o «Menos movimiento»)
    camera(L) {
      if (!this.on(L) || L.state !== 'intro' || !hiQ() || calm()) return null;
      const P = plan(L); if (P.z <= 0) return null;
      const s = L.stateT, e = s < 1 ? ease(c01(s)) : 1 - ease(c01((s - 1.45) / 0.8));
      return e > 0.001 ? { z: P.z * e, fx: P.fx, fy: P.fy } : null;
    },
    // Aplica el acercamiento a un plano: k = cuánto se mueve ese plano respecto al de juego (paralaje)
    zoom(ctx, cam, k) { const s = 1 + cam.z * k; ctx.translate(cam.fx, cam.fy); ctx.scale(s, s); ctx.translate(-cam.fx, -cam.fy); },
    // Detrás de todo lo jugable, justo después del fondo: sombra en lo alto del telón de fondo (la luz viene del
    // centro del escenario) y, en los órganos oscuros, un halo detrás del jefe que separa su silueta del fondo.
    // Solo franjas y un halo: nada de capas de pantalla completa (en equipos sin tarjeta gráfica cuestan varios ms).
    drawBack(ctx, L, t) {
      if (!this.on(L) || !hiQ()) return;
      const P = plan(L), b = L.boss;
      if (!P.top) { const g = ctx.createLinearGradient(0, 0, 0, 150); g.addColorStop(0, rgba(P.dark, 0.42)); g.addColorStop(1, rgba(P.dark, 0)); P.top = g; }
      ctx.fillStyle = P.top; ctx.fillRect(-60, -20, W + 120, 170);
      if (P.lightTheme) return;
      const dt = P.lt == null ? 0 : U.clamp(t - P.lt, 0, 0.1); P.lt = t;
      if (!b.hidden && !b.dying) { const k = 1 - Math.exp(-dt * 4); P.gx += (b.x - P.gx) * k; P.gy += (b.y - P.gy) * k; } // el halo sigue al jefe con retraso
      const r = (b.r || 70) * 2.4;
      ctx.globalAlpha = 0.6; ctx.drawImage(glow(), P.gx - r, P.gy - r * 0.92, r * 2, r * 1.84); ctx.globalAlpha = 1;
    },
    // Plano intermedio: sombra de contacto del fondo con el suelo y bambalinas de tejido
    drawMid(ctx, L, t) {
      if (!this.on(L) || !hiQ()) return;
      const P = plan(L);
      if (!P.band) { const g = ctx.createLinearGradient(0, FLOOR - 96, 0, FLOOR); g.addColorStop(0, rgba(P.dark, 0)); g.addColorStop(1, rgba(P.dark, 0.4)); P.band = g; }
      ctx.fillStyle = P.band; ctx.fillRect(-60, FLOOR - 96, W + 120, 98);
      const sw = calm() ? 0 : Math.sin(t * 0.7) * 5;
      wing(ctx, P, -1, sw); wing(ctx, P, 1, -sw);
    },
    // En pantalla, sobre el juego y bajo el HUD: foco sobre el jefe y franjas de cine (solo en la presentación)
    drawOverlay(ctx, L) {
      if (!this.on(L) || L.state !== 'intro') return;
      const P = plan(L), s = L.stateT, cm = calm();
      if (hiQ()) {
        const dim = s < 0.3 ? s / 0.3 : 1 - c01((s - CUE.dimOut) / CUE.lightsUp);
        if (dim > 0.01) {
          const cam = this.camera(L), b = L.boss, k = cam ? 1 + cam.z : 1;
          const bx = cam ? cam.fx + (b.x - cam.fx) * k : b.x, by = cam ? cam.fy + (b.y - cam.fy) * k : b.y, r0 = (b.r || 70) * 1.4 * k;
          const g = ctx.createRadialGradient(bx, by, r0, bx, by, r0 + 340);
          g.addColorStop(0, 'rgba(18,10,4,0)'); g.addColorStop(1, 'rgba(18,10,4,' + (0.48 * ease(dim)).toFixed(3) + ')');
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        }
      }
      const k = ease(c01(s / 0.32)) * (1 - ease(c01((s - CUE.out) / 0.36)));
      if (k > 0.001) {
        const h = cm ? P.lb : P.lb * k;
        ctx.save(); if (cm) ctx.globalAlpha = k;
        ctx.fillStyle = '#120a04'; ctx.fillRect(0, 0, W, h); ctx.fillRect(0, H - h, W, h);
        ctx.fillStyle = 'rgba(217,164,65,0.4)'; ctx.fillRect(0, h - 1.5, W, 1.5); ctx.fillRect(0, H - h, W, 1.5);
        ctx.restore();
      }
    },
    // Tarjeta y sello (desde el HUD de LevelScene, encima de todo)
    drawIntro(ctx, L) {
      if (!this.on(L)) return;
      const P = plan(L), s = L.stateT, cm = calm(), K = P.card;
      const pin = c01((s - CUE.cardIn) / (CUE.cardLand - CUE.cardIn)), pout = c01((s - CUE.out) / 0.3);
      if (pin <= 0 || pout >= 1) return;
      const top = P.bottom - K.h, cy = top + K.h / 2, x = P.cx - P.cw / 2;
      ctx.save();
      if (cm) ctx.globalAlpha = pin * (1 - pout);
      else {
        const e = U.easeOutBack(pin), sc = 0.86 + 0.14 * e;
        ctx.globalAlpha = Math.min(1, pin * 2.5) * (1 - pout); // entra cayendo con rebote; sale bajando y desvaneciéndose
        ctx.translate(P.cx, cy + (1 - e) * 46 + ease(pout) * 40); ctx.scale(sc, sc); ctx.translate(-P.cx, -cy);
      }
      drawCard(ctx, L, P, x, top);
      ctx.restore();
      if (s < CUE.stamp) return;
      // el sello cae acelerando y golpea la tarjeta en CUE.land (ahí suena y, si se permite, tiembla)
      const ps = c01((s - CUE.stamp) / (CUE.land - CUE.stamp)), sy = top - 20;
      ctx.save();
      if (cm) ctx.globalAlpha = ps * (1 - pout);
      else {
        const sc = 1 + 0.75 * (1 - ps * ps) + 0.08 * ease(pout); // cae acelerando; al final se despega un poco
        ctx.globalAlpha = Math.min(1, ps * 3) * (1 - pout);
        ctx.translate(P.cx, sy); ctx.rotate(-0.06); ctx.scale(sc, sc); ctx.translate(-P.cx, -sy);
      }
      drawStamp(ctx, P, P.cx, sy);
      ctx.restore();
    },
    // Sonidos y temblor ligados a la línea de tiempo (desde LevelScene.updateIntro: suenan una sola vez)
    events(L) {
      if (!this.on(L) || L.state !== 'intro') return;
      const P = plan(L), s = L.stateT, f = P.fired;
      if (!f.sting && s >= CUE.sting) { f.sting = true; CB.Audio.sfx('sting'); }
      if (!f.stamp && s >= CUE.land) { f.stamp = true; CB.Audio.sfx('stamp'); if (!calm()) CB.FX.shake(4, 0.14); }
    },
    _plan: plan
  };
})(window.CB);
