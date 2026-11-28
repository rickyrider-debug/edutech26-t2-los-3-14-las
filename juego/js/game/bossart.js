// REDISEÑO DE LOS JEFES (v2.9) — dibujos nuevos «estilo jefes de Cuphead».
// Sustituye solo el DIBUJO de cada jefe (CB.BOSSES[id].draw); su comportamiento, ataques y fases no cambian.
// Cada jefe tiene brazos de manguera con guantes, accesorios propios y animaciones distintas por pose.
// El tamaño, el rebote, la anticipación, la provocación inicial y el daño por fase los añade Boss.draw (bosses.js).
(function (CB) {
  const U = CB.U, TAU = Math.PI * 2, A = () => CB.Art;
  const B = CB.BOSSES, INK = '#1a1008';
  const look = (b) => { const P = b.L && b.L.player; return P ? U.clamp((P.x - b.x) / 380, -1, 1) : -1; };
  const lookY = (b) => { const P = b.L && b.L.player; return P ? U.clamp((P.y - b.y) / 300, -1, 1) : 0.3; };
  const moodOf = (b, map, def) => b.dying ? 'dizzy' : (map[b.pose] || (b.phase >= 2 ? 'angry' : def));
  const ink = (ctx, w) => { ctx.strokeStyle = INK; ctx.lineWidth = w || 3; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; };
  const tint = (c, k) => CB.U.tint(c, k);
  // relleno con degradado vertical (para piezas que no son blobs)
  const grad = (ctx, col, y0, y1, k) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, tint(col, k || 0.3)); g.addColorStop(0.55, col); g.addColorStop(1, tint(col, -(k || 0.3))); return g; };
  const rgrad = (ctx, col, x, y, r) => { const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r * 1.15); g.addColorStop(0, tint(col, 0.4)); g.addColorStop(0.6, col); g.addColorStop(1, tint(col, -0.35)); return g; };
  const shine = (ctx, x, y, w, h, rot) => { ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.beginPath(); ctx.ellipse(x, y, w, h, rot || -0.6, 0, TAU); ctx.fill(); };
  const puffs = (ctx, x, y, s, t, col) => { // humo / vaho que sube
    for (let i = 0; i < 3; i++) { const k = (t * 0.8 + i / 3) % 1; ctx.globalAlpha = 0.8 * (1 - k); ctx.fillStyle = col || '#f4efe6'; ink(ctx, 2); ctx.beginPath(); ctx.arc(x + Math.sin(k * 7 + i) * s * 0.5, y - k * s * 3, s * (0.4 + k * 0.6), 0, TAU); ctx.fill(); ctx.stroke(); }
    ctx.globalAlpha = 1;
  };

  // ═══ ISLA 1 · CAPITÁN CATARRO — rinovirus marinero ═══
  Object.assign(B.b1, {
    vk: 1.38, decal: { bx: -0.62, by: -0.15, sx: 0.78, sy: -0.2, cx: 0.2, cy: 0.45, vx: 0.55, vy: -0.6, ty: 1.55 },
    draw(ctx, b, t) {
      const a = A(), r = b.r, x = b.x, y = b.y + Math.sin(t * 2) * 6;
      const inh = b.pose === 'inhale', snz = b.pose === 'sneeze', call = b.pose === 'call';
      const col = b.flash > 0 ? '#fff' : b.def.col, lx = look(b);
      ctx.save(); ctx.translate(x, y);
      if (inh) ctx.scale(1.1 + Math.sin(t * 40) * 0.015, 1.06); if (snz) { ctx.translate(-r * 0.12, r * 0.04); ctx.rotate(-0.12); }
      // brazo trasero con catalejo
      a.arm(ctx, r * 0.75, r * 0.2, r * 1.25, r * 0.15 + Math.sin(t * 3) * 6, -10, 7, col, 13, 0.3, true);
      ctx.save(); ctx.translate(r * 1.25, r * 0.08 + Math.sin(t * 3) * 6); ctx.rotate(-0.5);
      ctx.fillStyle = grad(ctx, '#c79a3a', -7, 7); a.roundRect(ctx, -4, -7, 52, 14, 5); ctx.fill(); ink(ctx, 2.5); ctx.stroke();
      ctx.fillStyle = '#6b3d1f'; ctx.fillRect(14, -8, 6, 16); ctx.strokeRect(14, -8, 6, 16); ctx.fillStyle = '#bfe3f2'; ctx.beginPath(); ctx.ellipse(48, 0, 3, 7, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
      // espículas (proteínas de la cápsida)
      a.spikes(ctx, 0, 0, r, 14, r * 0.22, t * 0.4, INK, b.flash > 0 ? '#fff' : '#d8eeb0');
      a.blob(ctx, 0, 0, r, r, t, col, 0.03);
      // placas hexagonales de la cápsida
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r * 0.97, 0, TAU); ctx.clip();
      for (let i = 0; i < 12; i++) { const an = i * 2.4, rr = r * (0.35 + (i % 3) * 0.2), hx = Math.cos(an + t * 0.15) * rr, hy = Math.sin(an + t * 0.15) * rr;
        ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.13)' : 'rgba(40,80,20,0.14)'; ctx.beginPath(); for (let k = 0; k < 6; k++) ctx.lineTo(hx + Math.cos(k * 1.047) * r * 0.16, hy + Math.sin(k * 1.047) * r * 0.16); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(26,16,8,0.18)'; ctx.lineWidth = 1.5; ctx.stroke(); }
      ctx.restore();
      // salvavidas en la cintura
      ctx.save(); ctx.beginPath(); ctx.ellipse(0, r * 0.72, r * 0.95, r * 0.3, 0, 0, TAU); ctx.lineWidth = r * 0.2; ctx.strokeStyle = INK; ctx.stroke();
      for (let i = 0; i < 8; i++) { ctx.strokeStyle = i % 2 ? '#fff6e0' : '#e8574a'; ctx.lineWidth = r * 0.15; ctx.beginPath(); ctx.ellipse(0, r * 0.72, r * 0.95, r * 0.3, 0, i / 8 * TAU, (i + 1) / 8 * TAU); ctx.stroke(); }
      ctx.restore();
      // cara
      a.face(ctx, -r * 0.12, -r * 0.12, r * 0.95, { mood: moodOf(b, { sneeze: 'hurt', inhale: 'scared', call: 'grin' }, 'smug'), lx, ly: lookY(b), blink: snz });
      // nariz roja que gotea
      const nx = -r * 0.24, ny = r * 0.12, nr = r * (inh ? 0.24 : 0.2);
      ctx.fillStyle = rgrad(ctx, '#e8574a', nx, ny, nr); ctx.beginPath(); ctx.arc(nx, ny, nr, 0, TAU); ctx.fill(); ink(ctx, 3); ctx.stroke(); shine(ctx, nx - nr * 0.35, ny - nr * 0.35, nr * 0.25, nr * 0.15);
      const drip = (t * 0.45) % 1; ctx.fillStyle = '#c6e09a'; ctx.beginPath(); ctx.ellipse(nx + nr * 0.4, ny + nr + drip * r * 0.25, 4 + drip * 3, 6 + drip * 6, 0, 0, TAU); ctx.fill(); ink(ctx, 2); ctx.stroke();
      // bigote de manillar
      ctx.fillStyle = '#5a3a20'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(nx, ny + nr * 0.7); ctx.bezierCurveTo(nx + s * r * 0.25, ny + nr * 1.3, nx + s * r * 0.45, ny + nr * 0.6, nx + s * r * 0.52, ny - nr * 0.2 + Math.sin(t * 4) * 2); ctx.bezierCurveTo(nx + s * r * 0.42, ny + nr * 0.4, nx + s * r * 0.2, ny + nr * 0.6, nx, ny + nr * 0.95); ctx.fill(); ink(ctx, 2.5); ctx.stroke(); }
      // pipa de mazorca con humo
      if (!snz) { const px = -r * 0.62, py = r * 0.42; ctx.fillStyle = '#6b3d1f'; ctx.save(); ctx.translate(px, py); ctx.rotate(-0.25); a.roundRect(ctx, 0, -3, r * 0.32, 7, 3); ctx.fill(); ink(ctx, 2.5); ctx.stroke(); ctx.fillStyle = grad(ctx, '#e8c36a', -18, 4); a.roundRect(ctx, -10, -20, 16, 24, 4); ctx.fill(); ctx.stroke(); ctx.restore(); puffs(ctx, px - 4, py - 26, 7, t, '#f4efe6'); }
      // gorra de capitán con ancla
      const hy = -r * 0.92;
      ctx.fillStyle = grad(ctx, '#fffdf2', hy - r * 0.45, hy); ctx.beginPath(); ctx.ellipse(r * 0.05, hy - r * 0.1, r * 0.82, r * 0.38, 0.05, Math.PI, TAU); ctx.closePath(); ctx.fill(); ink(ctx, 3); ctx.stroke();
      ctx.fillStyle = '#2b3a67'; ctx.fillRect(-r * 0.76, hy - r * 0.16, r * 1.62, r * 0.17); ctx.strokeRect(-r * 0.76, hy - r * 0.16, r * 1.62, r * 0.17);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(-r * 0.1, hy + r * 0.04, r * 0.7, r * 0.12, -0.06, 0, Math.PI); ctx.fill();
      ctx.save(); ctx.translate(r * 0.02, hy - r * 0.08); ink(ctx, 3); ctx.strokeStyle = '#ffd84a'; ctx.beginPath(); ctx.moveTo(0, -r * 0.18); ctx.lineTo(0, r * 0.07); ctx.moveTo(-r * 0.1, r * 0.0); ctx.quadraticCurveTo(0, r * 0.12, r * 0.1, r * 0.0); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -r * 0.2, r * 0.04, 0, TAU); ctx.stroke(); ctx.restore();
      ctx.restore();
      // brazo delantero: saluda, se tapa para estornudar o llama a sus marineros
      const hx = call ? x - r * 0.55 : snz ? x - r * 0.35 : x - r * 1.2, hy2 = call ? y + r * 0.2 : snz ? y + r * 0.05 : y + r * 0.3 + Math.sin(t * 3) * 8;
      a.arm(ctx, x - r * 0.7, y + r * 0.35, hx, hy2, 14, 8, col, 14, call ? -0.3 : Math.PI + 0.3, !call);
      // estornudo: salpicadura y líneas de velocidad
      if (snz) { ctx.strokeStyle = '#d8eeb0'; ctx.lineWidth = 4; for (let i = 0; i < 6; i++) { const an = Math.PI + (i - 2.5) * 0.18; ctx.beginPath(); ctx.moveTo(x - r * 0.7 + Math.cos(an) * 10, y + Math.sin(an) * 10); ctx.lineTo(x - r * 0.7 + Math.cos(an) * (70 + i * 6), y + Math.sin(an) * (70 + i * 6)); ctx.stroke(); }
        ctx.fillStyle = '#c6e09a'; for (let i = 0; i < 8; i++) { const an = Math.PI + (i - 3.5) * 0.15; ctx.beginPath(); ctx.arc(x - r * 0.7 + Math.cos(an) * (60 + i * 9), y + Math.sin(an) * (60 + i * 9), 4 + (i % 3) * 2, 0, TAU); ctx.fill(); ink(ctx, 1.8); ctx.stroke(); } }
      if (call) a.text(ctx, '¡A BORDO!', x - r * 1.1, y - r * 0.5, 18, '#fff6e0', 'center', INK);
    }
  });

  // ═══ ISLA 2 · REINA PLASMODIA — merozoíto real que se esconde en glóbulos rojos ═══
  Object.assign(B.b2, {
    vk: 1, wide: true, decal: { bx: 0.45, by: 0.35, sx: 0.6, sy: -0.5, cx: -0.25, cy: 0.4, vx: 0.35, vy: -0.85, ty: 1.9 },
    draw(ctx, b, t) {
      const a = A();
      for (const p of b.parts) { CB.drawLook(ctx, 'rbc', p.x, p.y, p.r, p.t, '#d64541', { hidden: false, flash: false }); if (p.real && b.v.reveal < 1.2 && Math.sin(t * 20) > 0) { ctx.fillStyle = '#b07cc6'; ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, TAU); ctx.fill(); ink(ctx, 2); ctx.stroke(); } }
      if (b.hidden) return;
      const r = b.r * 1.35, x = b.x, y = b.y + Math.sin(t * 2.4) * 6, col = b.flash > 0 ? '#fff' : b.def.col, burst = b.pose === 'burst', lx = look(b);
      ctx.save(); ctx.translate(x, y);
      // capa real ondeando
      ctx.fillStyle = grad(ctx, '#7d2d8f', -r * 0.6, r * 1.2, 0.25); ctx.beginPath(); ctx.moveTo(-r * 0.55, -r * 0.45);
      for (let i = 0; i <= 8; i++) ctx.lineTo(-r * 0.75 + i * r * 0.19, r * 1.15 + Math.sin(t * 4 + i) * 7 * (i % 2 ? 1 : 0.4));
      ctx.lineTo(r * 0.55, -r * 0.45); ctx.closePath(); ctx.fill(); ink(ctx, 3); ctx.stroke();
      // cola segmentada con manchas
      ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i < 12; i++) ctx.lineTo(r * 0.1 + i * 9, r * 0.75 + i * 6 + Math.sin(t * 6 - i * 0.7) * 9);
      ctx.strokeStyle = INK; ctx.lineWidth = 20; ctx.stroke(); ctx.strokeStyle = tint(b.def.col, 0.1); ctx.lineWidth = 13; ctx.stroke();
      // cuerpo en lágrima con complejo apical (la «corona» real del parásito)
      const body = () => { ctx.beginPath(); ctx.moveTo(0, -r * 1.15); ctx.bezierCurveTo(r * 1.15, -r * 0.2, r * 0.9, r * 0.95, 0, r * 0.95); ctx.bezierCurveTo(-r * 0.9, r * 0.95, -r * 1.15, -r * 0.2, 0, -r * 1.15); ctx.closePath(); };
      body(); ctx.fillStyle = col === '#fff' ? '#fff' : rgrad(ctx, col, 0, 0, r); ctx.fill(); ink(ctx, 4); ctx.stroke();
      ctx.fillStyle = 'rgba(80,30,100,0.35)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(Math.cos(i * 2.1) * r * 0.45, r * 0.35 + Math.sin(i * 1.7) * r * 0.25, r * 0.07, 0, TAU); ctx.fill(); }
      shine(ctx, -r * 0.35, -r * 0.45, r * 0.18, r * 0.09);
      // gorguera (cuello real)
      for (let i = 0; i < 9; i++) { const ax = -r * 0.62 + i * r * 0.155; ctx.fillStyle = '#fffdf2'; ctx.beginPath(); ctx.ellipse(ax, r * 0.5, r * 0.11, r * 0.16, 0, 0, TAU); ctx.fill(); ink(ctx, 2); ctx.stroke(); }
      // cara con pestañas largas y sarpullido de rubor
      const mood = moodOf(b, { burst: 'grin' }, 'smug');
      a.face(ctx, -r * 0.05, -r * 0.12, r * 0.78, { mood, lx, ly: lookY(b) });
      ink(ctx, 2.5); for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { const ex = -r * 0.05 + sx * r * 0.235; ctx.beginPath(); ctx.moveTo(ex + (i - 1) * 6, -r * 0.37); ctx.quadraticCurveTo(ex + (i - 1) * 9, -r * 0.47, ex + (i - 1) * 12 + sx * 3, -r * 0.5); ctx.stroke(); }
      // corona con joyas
      ctx.save(); ctx.translate(0, -r * 1.08); ctx.rotate(Math.sin(t * 2) * 0.06);
      ctx.fillStyle = grad(ctx, '#ffd84a', -r * 0.4, 0, 0.35); ctx.beginPath(); ctx.moveTo(-r * 0.42, 0); for (let i = 0; i <= 4; i++) { ctx.lineTo(-r * 0.42 + i * r * 0.21, i % 2 ? -r * 0.22 : -r * 0.45); } ctx.lineTo(r * 0.42, 0); ctx.closePath(); ctx.fill(); ink(ctx, 3); ctx.stroke();
      for (const [jx, jc] of [[-r * 0.21, '#e8574a'], [0, '#5dade2'], [r * 0.21, '#58d68d']]) { ctx.fillStyle = jc; ctx.beginPath(); ctx.arc(jx, -r * 0.1, r * 0.06, 0, TAU); ctx.fill(); ink(ctx, 1.8); ctx.stroke(); }
      ctx.restore();
      ctx.restore();
      // brazos: cetro con un glóbulo rojo de orbe y mano en jarra (o los dos arriba al salir del glóbulo)
      const sx2 = burst ? x - r * 1.15 : x - r * 1.05, sy2 = burst ? y - r * 0.8 : y + r * 0.05 + Math.sin(t * 3) * 5;
      a.arm(ctx, x - r * 0.55, y + r * 0.1, sx2, sy2, 12, 8, col, 13, Math.PI - 0.6, true);
      ctx.save(); ctx.translate(sx2, sy2); ctx.rotate(-0.25 + Math.sin(t * 2) * 0.05);
      ctx.fillStyle = grad(ctx, '#ffd84a', 0, 0); ctx.fillRect(-4, -r * 0.9, 8, r * 1.4); ink(ctx, 2.5); ctx.strokeRect(-4, -r * 0.9, 8, r * 1.4);
      CB.drawLook(ctx, 'rbc', 0, -r * 0.98, r * 0.24, t, '#d64541', { hidden: false }); ctx.restore();
      a.arm(ctx, x + r * 0.5, y + r * 0.1, burst ? x + r * 1.1 : x + r * 0.75, burst ? y - r * 0.8 : y + r * 0.45, -12, 8, col, 13, burst ? -0.6 : 0.8, !burst);
      if (burst) for (let i = 0; i < 6; i++) a.star(ctx, x + Math.cos(t * 3 + i) * r * 1.4, y + Math.sin(t * 3 + i) * r * 1.1, 8, 3.5, 4, '#fff6c8');
    }
  });

  // ═══ ISLA 2 · LORD TISIS — bacilo aristócrata (tuberculosis) ═══
  Object.assign(B.b3, {
    vk: 1.34, quote: B.b3.quote || 'Ejem... *cof* ¡Este pulmón ahora es mi mansión!', decal: { bx: 0.38, by: 0.0, sx: 0.55, sy: -0.75, cx: -0.4, cy: -0.05, vx: 0.4, vy: -0.95, ty: 2.0 },
    draw(ctx, b, t) {
      const a = A(), r = b.r, walk = Math.abs(b.tx - b.x) > 5, x = b.x, y = b.y, cough = b.pose === 'cough', cane = b.pose === 'cane';
      const col = b.flash > 0 ? '#fff' : b.def.col;
      ctx.save(); ctx.translate(x, y); if (cough) { ctx.translate(0, r * 0.08); ctx.rotate(-0.08 + Math.sin(t * 30) * 0.03); }
      // piernas con polainas
      const ph = walk ? Math.sin(t * 8) : 0;
      for (const [lx0, s] of [[-r * 0.32, 1], [r * 0.32, -1]]) {
        const fx = lx0 + ph * 12 * s; a.hose(ctx, lx0, r * 0.45, fx, r - 6, 4 * s, 9, '#2c3e50');
        a.shoe(ctx, fx, r + 4, -1, '#111'); ctx.fillStyle = '#f4efe6'; a.roundRect(ctx, fx - 9, r - 10, 18, 9, 3); ctx.fill(); ink(ctx, 2); ctx.stroke();
      }
      // faldones del frac
      ctx.fillStyle = grad(ctx, '#2c2c34', -r * 0.2, r * 0.8, 0.2); ctx.beginPath(); ctx.moveTo(r * 0.3, -r * 0.1); ctx.quadraticCurveTo(r * 1.05, r * 0.5 + Math.sin(t * 5) * 4, r * 0.85, r * 0.85 + Math.sin(t * 5) * 6); ctx.lineTo(r * 0.45, r * 0.55); ctx.closePath(); ctx.fill(); ink(ctx, 3); ctx.stroke();
      // capa cerosa (micólica) y cuerpo de bacilo
      ctx.fillStyle = 'rgba(232,220,190,0.9)'; a.roundRect(ctx, -r * 0.84, -r * 1.14, r * 1.68, r * 1.88, r * 0.82); ctx.fill(); ink(ctx, 3); ctx.stroke();
      ctx.fillStyle = col === '#fff' ? '#fff' : grad(ctx, col, -r, r * 0.6); a.roundRect(ctx, -r * 0.7, -r, r * 1.4, r * 1.6, r * 0.7); ctx.fill(); ctx.stroke();
      shine(ctx, -r * 0.35, -r * 0.62, r * 0.12, r * 0.25, -0.2);
      // chaleco rojo con botones dorados y reloj de bolsillo
      ctx.fillStyle = grad(ctx, '#8e2a1f', 0, r * 0.55); ctx.beginPath(); ctx.moveTo(-r * 0.5, r * 0.0); ctx.lineTo(0, r * 0.32); ctx.lineTo(r * 0.5, r * 0.0); ctx.lineTo(r * 0.5, r * 0.55); ctx.quadraticCurveTo(0, r * 0.66, -r * 0.5, r * 0.55); ctx.closePath(); ctx.fill(); ink(ctx, 3); ctx.stroke();
      for (let i = 0; i < 3; i++) { ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(0, r * 0.38 + i * r * 0.09, 3.5, 0, TAU); ctx.fill(); ink(ctx, 1.5); ctx.stroke(); }
      ink(ctx, 2); ctx.strokeStyle = '#d4ac0d'; ctx.beginPath(); ctx.moveTo(-r * 0.05, r * 0.42); ctx.quadraticCurveTo(-r * 0.25, r * 0.58, -r * 0.4, r * 0.42); ctx.stroke();
      ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(-r * 0.42, r * 0.4, 6, 0, TAU); ctx.fill(); ink(ctx, 2); ctx.stroke();
      // corbatín
      ctx.fillStyle = '#f4efe6'; ctx.beginPath(); ctx.moveTo(0, r * 0.05); ctx.lineTo(-r * 0.18, -r * 0.06); ctx.lineTo(-r * 0.18, r * 0.16); ctx.closePath(); ctx.moveTo(0, r * 0.05); ctx.lineTo(r * 0.18, -r * 0.06); ctx.lineTo(r * 0.18, r * 0.16); ctx.closePath(); ctx.fill(); ink(ctx, 2); ctx.stroke();
      // cara, monóculo y bigote
      const lx = look(b);
      a.face(ctx, -r * 0.08, -r * 0.48, r * 0.76, { mood: moodOf(b, { cough: 'hurt', cane: 'angry' }, 'smug'), lx, ly: lookY(b), blink: cough });
      ctx.strokeStyle = '#d4ac0d'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(-r * 0.31, -r * 0.57, r * 0.2, 0, TAU); ctx.stroke(); ink(ctx, 1.5); ctx.beginPath(); ctx.arc(-r * 0.31, -r * 0.57, r * 0.22, 0, TAU); ctx.stroke();
      ctx.fillStyle = 'rgba(200,230,255,0.35)'; ctx.beginPath(); ctx.arc(-r * 0.31, -r * 0.57, r * 0.19, 0, TAU); ctx.fill(); shine(ctx, -r * 0.37, -r * 0.64, r * 0.06, r * 0.03);
      ctx.strokeStyle = '#d4ac0d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-r * 0.31, -r * 0.36); ctx.quadraticCurveTo(-r * 0.45, -r * 0.1, -r * 0.4, r * 0.05); ctx.stroke();
      ctx.fillStyle = '#4a3020'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-r * 0.08, -r * 0.25); ctx.quadraticCurveTo(-r * 0.08 + s * r * 0.3, -r * 0.12, -r * 0.08 + s * r * 0.38, -r * 0.3); ctx.quadraticCurveTo(-r * 0.08 + s * r * 0.2, -r * 0.2, -r * 0.08, -r * 0.2); ctx.fill(); ink(ctx, 2); ctx.stroke(); }
      // sombrero de copa
      const hy = -r * 1.02; ctx.save(); ctx.translate(0, hy); ctx.rotate(cane ? -0.15 : 0.05);
      ctx.fillStyle = grad(ctx, '#2c2c34', -r * 0.95, 0, 0.18); a.roundRect(ctx, -r * 0.42, -r * 0.95, r * 0.84, r * 0.92, 6); ctx.fill(); ink(ctx, 3); ctx.stroke();
      ctx.fillStyle = '#8e2a1f'; ctx.fillRect(-r * 0.42, -r * 0.3, r * 0.84, r * 0.15); ctx.strokeRect(-r * 0.42, -r * 0.3, r * 0.84, r * 0.15);
      ctx.fillStyle = '#2c2c34'; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.75, r * 0.13, 0, 0, TAU); ctx.fill(); ctx.stroke(); shine(ctx, -r * 0.22, -r * 0.7, r * 0.05, r * 0.18, 0);
      ctx.restore();
      ctx.restore();
      // brazo con bastón (lo alza y golpea) y brazo libre (tapa la tos)
      const up = cane && b.poseT > 0.2, cx = x - r - 18, cy = y + (up ? -r * 1.1 : r * 0.15);
      a.hose(ctx, x - r * 0.6, y + r * 0.0, cx + 4, cy + 10, 12, 8, '#2c2c34');
      ink(ctx, 9); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx - 6, Math.min(cy + r * 1.2, y + r * 0.98)); ctx.stroke(); ctx.strokeStyle = '#6e2c00'; ctx.lineWidth = 5; ctx.stroke();
      ctx.fillStyle = rgrad(ctx, '#d4ac0d', cx, cy - 4, 10); ctx.beginPath(); ctx.arc(cx, cy - 4, 10, 0, TAU); ctx.fill(); ink(ctx, 2.5); ctx.stroke();
      a.glove(ctx, cx + 4, cy + 12, 13, Math.PI, '#fff', true);
      const hx = cough ? x - r * 0.25 : x + r * 0.95, hy2 = cough ? y - r * 0.25 : y + r * 0.2 + Math.sin(t * 2) * 6;
      a.hose(ctx, x + r * 0.55, y + r * 0.0, hx, hy2, -10, 8, '#2c2c34'); a.glove(ctx, hx, hy2, 13, cough ? Math.PI : 0.6, '#fff', true);
      if (cough) { puffs(ctx, x - r * 0.6, y - r * 0.2, 12, t * 3, '#d5c4a1'); a.text(ctx, '*COF*', x - r * 0.9, y - r * 1.1, 18, '#fff6e0', 'center', INK); }
    }
  });

  // ═══ ISLA 3 · HIDRA RESISTENTE — superbacteria de tres cabezas ═══
  Object.assign(B.b4, {
    vk: 1, boxK: 3.8, decal: { bx: -0.45, by: 0.1, sx: 0.4, sy: 0.0, cx: 0.1, cy: 0.25, vx: -0.2, vy: -0.2, ty: 0.6 },
    draw(ctx, b, t) {
      const a = A(), r = b.r * 1.22, x = b.x, y = b.y, col = b.flash > 0 ? '#fff' : b.def.col;
      // cuellos con anillos de plásmido (los genes de resistencia)
      b.v.heads.forEach((h, i) => {
        a.hose(ctx, x + (i - 1) * r * 0.35, y - r * 0.3, h.x, h.y + h.r * 0.5, 22 * Math.sin(t * 2 + h.ang), 22, col);
        const mx = (x + (i - 1) * r * 0.35 + h.x) / 2, my = (y - r * 0.3 + h.y) / 2;
        ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(mx, my, 15, 7, 0.3, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 3.5; ctx.stroke();
      });
      ctx.save(); ctx.translate(x, y);
      // flagelos en la cola
      ink(ctx, 3); for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(r * 0.95, i * 12 - 18); for (let k = 0; k < 7; k++) ctx.lineTo(r * 0.95 + k * 11, i * 12 - 18 + Math.sin(t * 12 + k + i) * 7); ctx.stroke(); }
      // patas cortas con zapatos
      for (let i = 0; i < 4; i++) { const lx = -r * 0.75 + i * r * 0.5, ph = Math.sin(t * 6 + i * 1.6) * 5; a.hose(ctx, lx, r * 0.5, lx + ph, r * 0.88, 3, 8, INK); a.shoe(ctx, lx + ph, r * 0.95, -1, '#2b2b2b'); }
      // cuerpo de bacilo acorazado
      ctx.fillStyle = col === '#fff' ? '#fff' : grad(ctx, col, -r * 0.7, r * 0.7, 0.32); a.roundRect(ctx, -r * 1.1, -r * 0.7, r * 2.2, r * 1.4, r * 0.7); ctx.fill(); ink(ctx, 4); ctx.stroke();
      // placas de armadura con remaches y biopelícula verdosa
      for (let i = -1; i <= 1; i++) { const px = i * r * 0.62; ctx.fillStyle = grad(ctx, '#3d566e', -r * 0.66, r * 0.66, 0.35); a.roundRect(ctx, px - 20, -r * 0.66, 40, r * 1.32, 12); ctx.fill(); ink(ctx, 3); ctx.stroke(); for (const ry of [-0.45, 0, 0.45]) { ctx.fillStyle = '#d5dbdb'; ctx.beginPath(); ctx.arc(px, ry * r, 3.5, 0, TAU); ctx.fill(); ink(ctx, 1.5); ctx.stroke(); } }
      ctx.fillStyle = 'rgba(120,170,60,0.45)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(-r * 0.9 + i * r * 0.35, r * 0.6, 14, 6, 0, 0, TAU); ctx.fill(); }
      shine(ctx, -r * 0.6, -r * 0.45, r * 0.2, r * 0.07, 0);
      ctx.restore();
      // tres cabezas de dragón con personalidades distintas
      const pers = [{ c: '#5d8ec7', m: 'smug', crest: '#8e44ad' }, { c: '#4a7bb8', m: 'angry', crest: '#c0392b' }, { c: '#6a9ad0', m: 'happy', crest: '#27ae60' }];
      b.v.heads.forEach((h, i) => {
        const p = pers[i], hr = h.r * 1.28, open = h.open > 0, hc = b.flash > 0 ? '#fff' : p.c;
        ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(Math.sin(t * 2.2 + i) * 0.08 + (open ? -0.12 : 0));
        // cresta de biopelícula
        for (let k = 0; k < 4; k++) { ctx.fillStyle = grad(ctx, p.crest, -hr * 1.4, -hr * 0.6); ctx.beginPath(); ctx.moveTo(-hr * 0.5 + k * hr * 0.32, -hr * 0.7); ctx.lineTo(-hr * 0.35 + k * hr * 0.32, -hr * (1.25 + (k % 2) * 0.2)); ctx.lineTo(-hr * 0.2 + k * hr * 0.32, -hr * 0.7); ctx.closePath(); ctx.fill(); ink(ctx, 2.5); ctx.stroke(); }
        // cabeza con hocico
        ctx.fillStyle = hc === '#fff' ? '#fff' : rgrad(ctx, hc, 0, 0, hr); ctx.beginPath(); ctx.ellipse(0, 0, hr * 1.1, hr * 0.88, 0, 0, TAU); ctx.fill(); ink(ctx, 3.5); ctx.stroke();
        ctx.fillStyle = hc === '#fff' ? '#fff' : rgrad(ctx, tint(p.c, 0.15), -hr * 0.85, hr * 0.25, hr * 0.6); ctx.beginPath(); ctx.ellipse(-hr * 0.8, hr * 0.28, hr * 0.62, hr * (open ? 0.5 : 0.38), 0, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(-hr * 1.18, hr * 0.12, 3, 4.5, 0.3, 0, TAU); ctx.ellipse(-hr * 0.98, hr * 0.08, 3, 4.5, 0.3, 0, TAU); ctx.fill();
        if (open) { ctx.fillStyle = '#4a0d0d'; ctx.beginPath(); ctx.ellipse(-hr * 0.85, hr * 0.46, hr * 0.5, hr * 0.25, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fffdf2'; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-hr * 1.25 + k * hr * 0.22, hr * 0.28); ctx.lineTo(-hr * 1.15 + k * hr * 0.22, hr * 0.44); ctx.lineTo(-hr * 1.05 + k * hr * 0.22, hr * 0.28); ctx.fill(); ink(ctx, 1.5); ctx.stroke(); } ctx.fillStyle = 'rgba(190,230,255,0.8)'; ctx.beginPath(); ctx.arc(-hr * 1.5, hr * 0.45, hr * 0.25 + Math.sin(t * 20) * 3, 0, TAU); ctx.fill(); }
        else { ctx.fillStyle = '#fffdf2'; for (const fx of [-hr * 1.05, -hr * 0.65]) { ctx.beginPath(); ctx.moveTo(fx, hr * 0.5); ctx.lineTo(fx + 5, hr * 0.68); ctx.lineTo(fx + 10, hr * 0.5); ctx.fill(); ink(ctx, 1.5); ctx.stroke(); } }
        a.face(ctx, hr * 0.05, -hr * 0.2, hr * 0.8, { mood: b.dying ? 'dizzy' : (open ? 'angry' : p.m), lx: look(b), ly: 0.2 });
        if (i === 0) { ctx.strokeStyle = '#d4ac0d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(hr * 0.29, -hr * 0.24, hr * 0.2, 0, TAU); ctx.stroke(); }   // la lista: con monóculo
        if (i === 2) { ctx.fillStyle = '#e8574a'; ctx.beginPath(); ctx.ellipse(-hr * 0.7, hr * 0.75, hr * 0.18, hr * 0.28, 0.2, 0, TAU); ctx.fill(); ink(ctx, 2); ctx.stroke(); } // la tonta: lengua afuera
        ctx.restore();
      });
      if (b.resist) { const lab = { granule: 'GRÁNULOS', spread: 'ENZIMAS', net: 'RED NET' }[b.resist] || b.resist.toUpperCase(); a.panel(ctx, x - 92, y + r * 0.95, 184, 30, '#d6eaf8', 8); a.text(ctx, '🛡 Resiste ' + lab, x, y + r * 0.95 + 16, 15, INK, 'center', false); }
    }
  });

  // ═══ ISLA 3 · CONDE SÉPTICO — la tormenta de citocinas ═══
  Object.assign(B.b5, {
    vk: 1.2, decal: { bx: -0.55, by: -0.2, sx: 0.65, sy: -0.3, cx: 0.25, cy: 0.25, vx: 0.45, vy: -0.6, ty: 1.4 },
    draw(ctx, b, t) {
      const a = A(), r = b.r, x = b.x, y = b.y + Math.sin(t * 2) * 6, storm = b.pose === 'storm';
      const heat = 1 - b.frac, base = b.flash > 0 ? '#fff' : (storm ? '#e74c3c' : b.def.col);
      ctx.save(); ctx.translate(x, y);
      // cuello alto de conde (rojo por dentro, oscuro por fuera)
      for (const sd of [-1, 1]) {
        ctx.fillStyle = grad(ctx, '#2a0a12', -r * 1.1, r * 0.2, 0.2); ctx.beginPath(); ctx.moveTo(sd * r * 0.2, r * 0.15); ctx.quadraticCurveTo(sd * r * 1.25, r * 0.1, sd * r * 1.45, -r * 0.95 + Math.sin(t * 2 + sd) * 4); ctx.quadraticCurveTo(sd * r * 1.0, -r * 0.55, sd * r * 0.75, -r * 0.6); ctx.closePath(); ctx.fill(); ink(ctx, 3.5); ctx.stroke();
        ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(sd * r * 0.35, r * 0.05); ctx.quadraticCurveTo(sd * r * 1.1, 0, sd * r * 1.3, -r * 0.8 + Math.sin(t * 2 + sd) * 4); ctx.quadraticCurveTo(sd * r * 0.95, -r * 0.5, sd * r * 0.75, -r * 0.52); ctx.closePath(); ctx.fill(); ink(ctx, 2); ctx.stroke();
      }
      // nube de tormenta (racimos de citocinas)
      for (let i = 0; i < 8; i++) { const an = i / 8 * TAU + Math.sin(t + i) * 0.05; a.blob(ctx, Math.cos(an) * r * 0.82, Math.sin(an) * r * 0.42, r * 0.48, r * 0.42, t + i, i % 2 ? base : tint(base, -0.12), 0.07); }
      a.blob(ctx, 0, 0, r, r * 0.72, t, base, 0.05);
      // cara: bigote retorcido y termómetro en la boca
      a.face(ctx, 0, -r * 0.08, r * 0.9, { mood: moodOf(b, { storm: 'grin' }, 'angry'), lx: look(b), ly: lookY(b) });
      ctx.fillStyle = '#2b1a10'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, r * 0.14); ctx.bezierCurveTo(s * r * 0.25, r * 0.3, s * r * 0.45, r * 0.15, s * r * 0.5, r * 0.0); ctx.bezierCurveTo(s * r * 0.55, -r * 0.08, s * r * 0.62, r * 0.02, s * r * 0.55, r * 0.06); ctx.bezierCurveTo(s * r * 0.4, r * 0.22, s * r * 0.2, r * 0.24, 0, r * 0.2); ctx.fill(); ink(ctx, 2); ctx.stroke(); }
      ctx.save(); ctx.translate(r * 0.15, r * 0.36); ctx.rotate(0.45 + Math.sin(t * 5) * 0.05);
      ctx.fillStyle = '#fffdf2'; a.roundRect(ctx, -5, -6, r * 0.75, 12, 6); ctx.fill(); ink(ctx, 2.5); ctx.stroke();
      ctx.fillStyle = '#e74c3c'; ctx.fillRect(2, -2.5, (r * 0.62) * (0.3 + heat * 0.7), 5); ctx.beginPath(); ctx.arc(-1, 0, 8, 0, TAU); ctx.fill(); ctx.stroke();
      for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(4 + i * r * 0.11, -6); ctx.lineTo(4 + i * r * 0.11, -2); ctx.stroke(); }
      ctx.restore();
      // sombrero de copa con banda de rayo
      ctx.save(); ctx.translate(-r * 0.05, -r * 0.62); ctx.rotate(-0.12);
      ctx.fillStyle = grad(ctx, '#4a0e0e', -r * 0.8, 0, 0.2); a.roundRect(ctx, -r * 0.36, -r * 0.78, r * 0.72, r * 0.76, 5); ctx.fill(); ink(ctx, 3); ctx.stroke();
      ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.moveTo(-r * 0.1, -r * 0.5); ctx.lineTo(r * 0.08, -r * 0.5); ctx.lineTo(-r * 0.02, -r * 0.33); ctx.lineTo(r * 0.1, -r * 0.33); ctx.lineTo(-r * 0.12, -r * 0.08); ctx.lineTo(-r * 0.04, -r * 0.27); ctx.lineTo(-r * 0.16, -r * 0.27); ctx.closePath(); ctx.fill(); ink(ctx, 1.8); ctx.stroke();
      ctx.fillStyle = '#4a0e0e'; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.62, r * 0.12, 0, 0, TAU); ctx.fill(); ink(ctx, 3); ctx.stroke();
      ctx.restore();
      ctx.restore();
      // brazos: dirige la tormenta con una batuta
      const wave = storm ? Math.sin(t * 14) : Math.sin(t * 2.5) * 0.4;
      const hx = x + r * 1.15, hy = y - r * (storm ? 0.7 : 0.1) + wave * 22;
      a.arm(ctx, x + r * 0.75, y + r * 0.1, hx, hy, -14, 8, base, 13, -0.6 + wave * 0.5, true);
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(-1.2 + wave * 0.7); ink(ctx, 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r * 0.8); ctx.stroke(); ctx.strokeStyle = '#fffdf2'; ctx.lineWidth = 3; ctx.stroke(); a.star(ctx, 0, -r * 0.82, 7, 3, 5, '#ffd84a'); ctx.restore();
      a.arm(ctx, x - r * 0.75, y + r * 0.1, x - r * 1.15, y - r * (storm ? 0.75 : 0.0) - wave * 18, 14, 8, base, 13, Math.PI + 0.5, false);
      // rayos y gotas de fiebre
      if (storm || b.phase >= 1) { ctx.strokeStyle = '#fff6c8'; ctx.lineWidth = 4; for (let k = 0; k < (storm ? 3 : 1); k++) { if (Math.sin(t * 9 + k * 2) < 0.2) continue; let lx2 = x + Math.sin(t * 3 + k * 2) * r, ly2 = y + r * 0.5; ctx.beginPath(); ctx.moveTo(lx2, ly2); for (let i = 0; i < 4; i++) { lx2 += ((i + k) % 2 ? 1 : -1) * 16; ly2 += 24; ctx.lineTo(lx2, ly2); } ctx.stroke(); } }
      for (let i = 0; i < 4; i++) { const k = (t * 1.2 + i / 4) % 1; A().sweat(ctx, x - r * 0.9 + i * r * 0.6, y + r * 0.6 + k * r * 0.8, 4); }
    }
  });

  // ═══ ISLA 3 · LYSSA LA FURIOSA — virus de la rabia con forma de perro rabioso ═══
  Object.assign(B.b6, {
    vk: 1.3, decal: { bx: 0.2, by: -0.15, sx: -0.6, sy: -0.55, cx: 0.4, cy: 0.1, vx: -0.3, vy: -0.7, ty: 1.2 },
    draw(ctx, b, t) {
      const a = A(), r = b.r, dir = b.v.dir || -1, x = b.x, y = b.y, run = !!b.v.charge, wind = b.pose === 'wind', howl = b.pose === 'howl', foam = b.pose === 'foam';
      const col = b.flash > 0 ? '#fff' : b.def.col;
      ctx.save(); ctx.translate(x, y); if (wind) ctx.translate(U.rand(-3, 3), r * 0.08); ctx.scale(-dir, 1);
      if (howl) ctx.rotate(-0.25);
      // patas: galope cuando embiste
      const ph = run ? t * 26 : t * 4;
      for (const [lx, o] of [[-r * 0.75, 0], [-r * 0.35, 2], [r * 0.45, 1], [r * 0.85, 3]]) { const s = Math.sin(ph + o * 1.6) * (run ? 16 : 3); a.hose(ctx, lx, r * 0.35, lx + s, r * 0.88, 3, 9, '#6e2c00'); a.shoe(ctx, lx + s, r * 0.95, -1, '#2b1a0e'); }
      // cola con espículas que se agita
      ink(ctx, 12); ctx.beginPath(); ctx.moveTo(r * 1.05, -r * 0.1); ctx.quadraticCurveTo(r * 1.5, -r * 0.6 + Math.sin(t * (run ? 30 : 10)) * 10, r * 1.7, -r * 0.8 + Math.sin(t * (run ? 30 : 10)) * 16); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.stroke();
      // cuerpo de bala (forma del virus de la rabia)
      const body = () => { ctx.beginPath(); ctx.moveTo(r * 1.15, -r * 0.6); ctx.lineTo(-r * 0.35, -r * 0.6); ctx.arc(-r * 0.35, 0, r * 0.6, -Math.PI / 2, Math.PI / 2, true); ctx.lineTo(r * 1.15, r * 0.6); ctx.quadraticCurveTo(r * 1.3, 0, r * 1.15, -r * 0.6); ctx.closePath(); };
      body(); ctx.fillStyle = col === '#fff' ? '#fff' : grad(ctx, col, -r * 0.6, r * 0.6, 0.3); ctx.fill(); ink(ctx, 4); ctx.stroke();
      ctx.save(); body(); ctx.clip(); ctx.strokeStyle = 'rgba(26,16,8,0.25)'; ctx.lineWidth = 3; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(-r * 0.2 + i * r * 0.22, -r * 0.62); ctx.quadraticCurveTo(-r * 0.25 + i * r * 0.22, 0, -r * 0.2 + i * r * 0.22, r * 0.62); ctx.stroke(); } ctx.restore();
      shine(ctx, r * 0.1, -r * 0.38, r * 0.35, r * 0.08, 0);
      // cresta de espículas (glicoproteína G) como cresta punk
      for (let i = 0; i < 8; i++) { const sx = -r * 0.35 + i * r * 0.2, h = r * (0.3 + (i % 2) * 0.12) + (run ? Math.sin(t * 30 + i) * 3 : 0); ctx.fillStyle = '#e8574a'; ctx.beginPath(); ctx.moveTo(sx - 7, -r * 0.58); ctx.lineTo(sx + 2, -r * 0.58 - h); ctx.lineTo(sx + 9, -r * 0.58); ctx.closePath(); ctx.fill(); ink(ctx, 2.5); ctx.stroke(); }
      // orejas puntiagudas
      for (const [ex, k] of [[-r * 0.55, 0], [-r * 0.2, 1]]) { ctx.fillStyle = col === '#fff' ? '#fff' : tint(b.def.col, -0.15); ctx.beginPath(); ctx.moveTo(ex - 12, -r * 0.5); ctx.lineTo(ex - 4 + Math.sin(t * 6 + k) * 3, -r * 1.05); ctx.lineTo(ex + 12, -r * 0.55); ctx.closePath(); ctx.fill(); ink(ctx, 3); ctx.stroke(); ctx.fillStyle = '#f5b7b1'; ctx.beginPath(); ctx.moveTo(ex - 6, -r * 0.55); ctx.lineTo(ex - 3, -r * 0.88); ctx.lineTo(ex + 5, -r * 0.57); ctx.fill(); }
      // collar de pinchos con placa
      ctx.save(); body(); ctx.clip(); ctx.fillStyle = '#2b2b2b'; ctx.fillRect(r * 0.12, -r * 0.7, r * 0.12, r * 1.4); ctx.restore(); ink(ctx, 2.5); ctx.beginPath(); ctx.moveTo(r * 0.12, -r * 0.6); ctx.lineTo(r * 0.12, r * 0.6); ctx.moveTo(r * 0.24, -r * 0.6); ctx.lineTo(r * 0.24, r * 0.6); ctx.stroke();
      for (let i = 0; i < 4; i++) { ctx.fillStyle = '#d5dbdb'; ctx.beginPath(); ctx.moveTo(r * 0.12, -r * 0.45 + i * r * 0.3); ctx.lineTo(r * 0.12 - 8, -r * 0.4 + i * r * 0.3); ctx.lineTo(r * 0.12, -r * 0.35 + i * r * 0.3); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(r * 0.18, r * 0.66, 8, 0, TAU); ctx.fill(); ctx.stroke(); a.text(ctx, 'L', r * 0.18, r * 0.67, 9, INK, 'center', false);
      // cara mirando hacia delante
      ctx.save(); ctx.scale(-1, 1);
      a.face(ctx, r * 0.5, -r * 0.12, r * 0.75, { mood: b.dying ? 'dizzy' : (howl ? 'grin' : 'angry'), lx: 1, ly: 0.2 });
      ctx.restore();
      // hocico con nariz, colmillos y espuma
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(-r * 0.93, -r * 0.05, 7, 5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fffdf2'; for (const fx of [-r * 0.72, -r * 0.42]) { ctx.beginPath(); ctx.moveTo(fx, r * 0.2); ctx.lineTo(fx + 6, r * 0.45); ctx.lineTo(fx + 12, r * 0.2); ctx.fill(); ink(ctx, 2); ctx.stroke(); }
      if (foam || howl || run || b.phase >= 1) for (let i = 0; i < 5; i++) { ctx.fillStyle = '#f8f9f9'; ctx.beginPath(); ctx.arc(-r * 0.95 + i * 9, r * 0.38 + Math.sin(t * 10 + i) * 4 + (i % 2) * 5, 5 + (i % 3) * 2, 0, TAU); ctx.fill(); ink(ctx, 1.5); ctx.stroke(); }
      ctx.restore();
      if (run) { ctx.strokeStyle = 'rgba(255,246,224,0.85)'; ctx.lineWidth = 4; for (let i = 0; i < 4; i++) { const yy = y - r * 0.4 + i * r * 0.3; ctx.beginPath(); ctx.moveTo(x - dir * r * 1.3, yy); ctx.lineTo(x - dir * r * (2 + i * 0.3), yy); ctx.stroke(); } }
      if (howl) a.text(ctx, '¡AUUU!', x, y - r * 1.4, 22, '#fff6e0', 'center', INK);
      if (wind) a.text(ctx, 'GRRR…', x - dir * r * 0.2, y - r * 1.25, 18, '#e8574a', 'center', INK);
    }
  });

  // ═══ ISLA 4 · EL COLOSO MITÓTICO — cada pieza es una célula tumoral (se mejora con el aspecto «tumor») ═══
  Object.assign(B.b7, {
    vk: 1, wide: true, noDecals: true,
    draw(ctx, b, t) {
      // husos mitóticos (fibras) entre las piezas, como si se estuvieran dividiendo
      const ps = b.parts.filter((p) => !p.dead);
      ctx.strokeStyle = 'rgba(255,246,224,0.6)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
      for (let i = 0; i < ps.length - 1; i++) { ctx.beginPath(); ctx.moveTo(ps[i].x, ps[i].y); ctx.quadraticCurveTo((ps[i].x + ps[i + 1].x) / 2, Math.min(ps[i].y, ps[i + 1].y) - 40, ps[i + 1].x, ps[i + 1].y); ctx.stroke(); }
      ctx.setLineDash([]);
      for (const p of b.parts) {
        ctx.save(); ctx.translate(p.x, p.y);
        const s = p.squash > 0 ? 1 + p.squash * 0.6 : (p.ground ? 1 : 0.9);
        ctx.scale(s, 1 / s); ctx.translate(-p.x, -p.y);
        CB.drawLook(ctx, 'tumor', p.x, p.y, p.r, p.t + p.x * 0.01, b.flash > 0 ? '#fff' : b.def.col, { mood: b.dying ? 'dizzy' : (p.ground ? 'angry' : 'grin'), dir: look(b) < 0 ? -1 : 1, legs: p.r > 40, arms: true });
        ctx.restore();
        if (p.r > 60) { A().hat(ctx, 'crown', p.x, p.y - p.r * 0.95, p.r * 0.55); A().text(ctx, 'REY', p.x, p.y - p.r * 1.2, 12, '#ffd84a', 'center', INK); }
        // cromosomas en X flotando sobre las piezas que acaban de dividirse
        if (p.squash > 0) for (let k = 0; k < 3; k++) { const cx = p.x + (k - 1) * 22, cy = p.y - p.r - 20 - k * 4; ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 3 + k); ink(ctx, 6); ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(8, 8); ctx.moveTo(8, -8); ctx.lineTo(-8, 8); ctx.stroke(); ctx.strokeStyle = '#ff9ec7'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); }
      }
    }
  });

  // ═══ ISLA 4 · LUPINA LA DESORIENTADA — linfocito autoinmune que se equivoca de enemigo ═══
  Object.assign(B.b8, {
    vk: 1.4, decal: { bx: 0.55, by: -0.55, sx: -0.75, sy: -0.3, cx: -0.4, cy: 0.35, vx: -0.45, vy: -0.85, ty: 1.6 },
    draw(ctx, b, t) {
      const a = A(), r = b.r, x = b.x, y = b.y + Math.sin(t * 3) * 6, point = b.pose === 'point';
      const col = b.flash > 0 ? '#fff' : b.def.col;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.3) * 0.12); // se tambalea
      if (b.v.mirror > 0) { ctx.globalAlpha = 0.28; a.blob(ctx, Math.sin(t * 8) * 10, 0, r * 1.4, r * 1.4, t, '#fff', 0.1); ctx.globalAlpha = 1; }
      // cofia de enfermera torcida (es una célula de defensa… despistada)
      a.blob(ctx, 0, 0, r, r, t, col, 0.06);
      ctx.fillStyle = 'rgba(125,102,8,0.35)'; ctx.beginPath(); ctx.arc(r * 0.28, r * 0.28, r * 0.38, 0, TAU); ctx.fill(); // núcleo
      // sarpullido en forma de mariposa (signo típico del lupus)
      ctx.fillStyle = 'rgba(231,76,60,0.45)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(-r * 0.08 + s * r * 0.28, r * 0.14, r * 0.22, r * 0.13, s * 0.4, 0, TAU); ctx.fill(); } ctx.beginPath(); ctx.ellipse(-r * 0.08, r * 0.1, r * 0.06, r * 0.1, 0, 0, TAU); ctx.fill();
      a.face(ctx, -r * 0.08, -r * 0.08, r * 0.88, { mood: b.dying ? 'dead' : (point ? 'angry' : (Math.sin(t * 0.8) > 0 ? 'scared' : 'smug')), lx: Math.sin(t * 2.3), ly: Math.cos(t * 1.9) * 0.6 }); // la mirada se le va a todas partes
      // cabello de anticuerpos en Y, despeinado
      for (let i = -3; i <= 3; i++) { const hx = i * r * 0.24, hy = -r * 0.88 + Math.abs(i) * 7, w = Math.sin(t * 4 + i) * 4; ink(ctx, 7); ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + w, hy - 14); ctx.moveTo(hx + w, hy - 14); ctx.lineTo(hx + w - 8, hy - 24); ctx.moveTo(hx + w, hy - 14); ctx.lineTo(hx + w + 8, hy - 24); ctx.stroke(); ctx.strokeStyle = '#f7dc6f'; ctx.lineWidth = 3.5; ctx.stroke(); }
      ctx.save(); ctx.translate(r * 0.15, -r * 0.95); ctx.rotate(0.45); ctx.fillStyle = '#fffdf2'; a.roundRect(ctx, -r * 0.35, -r * 0.22, r * 0.7, r * 0.3, 6); ctx.fill(); ink(ctx, 2.5); ctx.stroke(); ctx.fillStyle = '#e74c3c'; ctx.fillRect(-4, -r * 0.18, 8, r * 0.22); ctx.fillRect(-r * 0.1, -r * 0.11, r * 0.2, 8); ctx.restore();
      ctx.restore();
      // signos de interrogación que orbitan
      for (let i = 0; i < 3; i++) { const an = t * 1.8 + i * 2.1; a.text(ctx, '?', x + Math.cos(an) * r * 1.35, y - r * 0.4 + Math.sin(an) * r * 0.6, 24 + i * 3, '#f9e79f', 'center', INK); }
      // una mano con el mapa AL REVÉS; la otra con lupa que apunta (a veces al lugar equivocado)
      const mx = x - r * 1.25, my = y + r * 0.35 + Math.sin(t * 2) * 6;
      a.hose(ctx, x - r * 0.7, y + r * 0.3, mx + 10, my, 12, 8, col);
      ctx.save(); ctx.translate(mx - 10, my - 18); ctx.rotate(Math.PI + Math.sin(t * 1.5) * 0.1);
      ctx.fillStyle = '#f6e7c1'; ctx.beginPath(); ctx.moveTo(-26, -18); ctx.lineTo(-8, -22); ctx.lineTo(8, -18); ctx.lineTo(26, -22); ctx.lineTo(26, 18); ctx.lineTo(8, 22); ctx.lineTo(-8, 18); ctx.lineTo(-26, 22); ctx.closePath(); ctx.fill(); ink(ctx, 2.5); ctx.stroke();
      ink(ctx, 1.5); ctx.beginPath(); ctx.moveTo(-8, -22); ctx.lineTo(-8, 18); ctx.moveTo(8, -18); ctx.lineTo(8, 22); ctx.stroke(); ctx.strokeStyle = '#e74c3c'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(-20, 10); ctx.quadraticCurveTo(0, -12, 18, 6); ctx.stroke(); ctx.setLineDash([]); a.text(ctx, 'N', 18, -10, 10, INK, 'center', false); ctx.restore();
      a.glove(ctx, mx, my, 13, Math.PI, '#fff', true);
      const ang = point ? Math.atan2(260 - y, -1) : -0.5 + Math.sin(t * 2) * 0.3, gx = x + r * 1.2 + Math.cos(ang) * 10, gy = y + Math.sin(ang) * 10;
      a.hose(ctx, x + r * 0.7, y + r * 0.2, gx, gy, -12, 8, col);
      ctx.save(); ctx.translate(gx, gy); ctx.rotate(ang); ctx.fillStyle = '#6b3d1f'; ctx.fillRect(8, -4, 26, 8); ink(ctx, 2.5); ctx.strokeRect(8, -4, 26, 8);
      ctx.fillStyle = 'rgba(200,230,255,0.55)'; ctx.beginPath(); ctx.arc(48, 0, 16, 0, TAU); ctx.fill(); ink(ctx, 4); ctx.stroke(); shine(ctx, 42, -6, 5, 3); ctx.restore();
      a.glove(ctx, gx, gy, 13, ang, '#fff', true);
    }
  });

  // ═══ ISLA 4 · LA GRAN MARAÑA — abuela ovillo de proteína tau ═══
  Object.assign(B.b9, {
    vk: 1.3, decal: { bx: -0.55, by: 0.4, sx: 0.5, sy: -0.25, cx: 0.4, cy: 0.5, vx: 0.4, vy: -0.6, ty: 1.3 },
    draw(ctx, b, t) {
      const a = A(), r = b.r, x = b.x, y = b.y, col = b.flash > 0 ? '#fff' : b.def.col, cols = ['#85929e', '#99a3a4', '#aab7b8', '#7f8c8d', '#b2a4c8'];
      ctx.save(); ctx.translate(x, y);
      // hebras colgantes que se mueven como tentáculos
      for (let i = 0; i < 6; i++) { const an = Math.PI * 0.18 + i * 0.13 * Math.PI; a.hose(ctx, Math.cos(an) * r * 0.6, Math.sin(an) * r * 0.6, Math.cos(an) * r * 1.35 + Math.sin(t * 2 + i) * 12, Math.sin(an) * r * 1.55, 16 * Math.sin(t + i), 7, b.flash > 0 ? '#fff' : cols[i % 5]); }
      // el gran ovillo: bola sombreada + vueltas de hebra
      ctx.fillStyle = b.flash > 0 ? '#fff' : rgrad(ctx, '#9aa5ad', 0, 0, r); ctx.beginPath(); ctx.arc(0, 0, r * 0.98, 0, TAU); ctx.fill(); ink(ctx, 4); ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r * 0.98, 0, TAU); ctx.clip(); ctx.lineCap = 'round';
      for (let k = 0; k < 7; k++) { ctx.beginPath(); const rot = k * 0.9 + t * (k % 2 ? 0.15 : -0.12); for (let i = 0; i <= 40; i++) { const an = i / 40 * Math.PI; ctx.lineTo(Math.cos(rot) * Math.cos(an) * r - Math.sin(rot) * Math.sin(an) * r * 0.35 * (k % 3 + 1), Math.sin(rot) * Math.cos(an) * r + Math.cos(rot) * Math.sin(an) * r * 0.35 * (k % 3 + 1)); }
        ctx.strokeStyle = 'rgba(26,16,8,0.55)'; ctx.lineWidth = 7; ctx.stroke(); ctx.strokeStyle = b.flash > 0 ? '#fff' : cols[k % 5]; ctx.lineWidth = 4; ctx.stroke(); }
      ctx.restore(); shine(ctx, -r * 0.4, -r * 0.45, r * 0.22, r * 0.1);
      // agujas de tejer clavadas
      for (const [ax, ay, an] of [[r * 0.45, -r * 0.6, -0.7], [r * 0.7, -r * 0.3, -0.35]]) { ctx.save(); ctx.translate(ax, ay); ctx.rotate(an); ink(ctx, 7); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 0.7, 0); ctx.stroke(); ctx.strokeStyle = '#d5dbdb'; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = '#e8574a'; ctx.beginPath(); ctx.arc(r * 0.72, 0, 7, 0, TAU); ctx.fill(); ink(ctx, 2); ctx.stroke(); ctx.restore(); }
      // carita en el centro con chal y gafas de abuela
      ctx.fillStyle = grad(ctx, '#b2a4c8', r * 0.1, r * 0.6); ctx.beginPath(); ctx.moveTo(-r * 0.55, r * 0.25); ctx.quadraticCurveTo(0, r * 0.75, r * 0.55, r * 0.25); ctx.lineTo(r * 0.38, r * 0.15); ctx.quadraticCurveTo(0, r * 0.5, -r * 0.38, r * 0.15); ctx.closePath(); ctx.fill(); ink(ctx, 3); ctx.stroke();
      a.blob(ctx, 0, -r * 0.05, r * 0.5, r * 0.45, t, b.flash > 0 ? '#fff' : '#e6e9ea', 0.04);
      a.face(ctx, 0, -r * 0.05, r * 0.5, { mood: moodOf(b, { phase: 'angry' }, Math.sin(t * 0.6) > 0.3 ? 'sleepy' : 'smug'), lx: look(b) * 0.5 });
      ink(ctx, 2.5); for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * r * 0.15, -r * 0.08, r * 0.12, 0, TAU); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-r * 0.03, -r * 0.08); ctx.lineTo(r * 0.03, -r * 0.08); ctx.stroke();
      ctx.restore();
      // burbujas de olvido
      const bub = Math.sin(t * 0.9) > 0 ? '?' : 'Zz'; a.text(ctx, bub, x + r * 0.9, y - r * 1.05 - (t * 14) % 12, 22, '#fff6e0', 'center', INK);
    }
  });

  // ═══ ISLA 4 · METÁSTASIS PRIME — rey tumoral que viaja ═══
  Object.assign(B.b10, {
    vk: 1.3, decal: { bx: -0.55, by: -0.35, sx: 0.65, sy: -0.3, cx: 0.25, cy: 0.35, vx: 0.45, vy: -0.65, ty: 1.55 },
    draw(ctx, b, t) {
      const a = A(), r = b.r, x = b.x, y = b.y, col = b.flash > 0 ? '#fff' : b.def.col;
      if (b.pose === 'vanish') ctx.globalAlpha = Math.max(0.1, b.poseT / 0.4);
      // capa de armiño por detrás
      ctx.fillStyle = grad(ctx, '#7b1e3a', y - r, y + r * 1.2, 0.2); ctx.beginPath(); ctx.moveTo(x - r * 0.8, y - r * 0.4); ctx.quadraticCurveTo(x - r * 1.5, y + r * 0.6, x - r * 1.25 + Math.sin(t * 3) * 5, y + r * 1.25); ctx.lineTo(x + r * 1.25 + Math.sin(t * 3 + 1) * 5, y + r * 1.25); ctx.quadraticCurveTo(x + r * 1.5, y + r * 0.6, x + r * 0.8, y - r * 0.4); ctx.closePath(); ctx.fill(); ink(ctx, 3.5); ctx.stroke();
      ctx.fillStyle = '#fffdf2'; ctx.beginPath(); ctx.moveTo(x - r * 1.3, y + r * 1.1); for (let i = 0; i <= 12; i++) ctx.quadraticCurveTo(x - r * 1.3 + (i - 0.5) * r * 0.217, y + r * (i % 2 ? 1.36 : 1.3), x - r * 1.3 + i * r * 0.217, y + r * 1.32); ctx.lineTo(x + r * 1.3, y + r * 1.12); ctx.closePath(); ctx.fill(); ink(ctx, 2.5); ctx.stroke();
      ctx.fillStyle = INK; for (let i = 0; i < 5; i++) { const ex = x - r * 1.0 + i * r * 0.5; ctx.beginPath(); ctx.moveTo(ex, y + r * 1.17); ctx.quadraticCurveTo(ex + 4, y + r * 1.24, ex, y + r * 1.3); ctx.quadraticCurveTo(ex - 4, y + r * 1.24, ex, y + r * 1.17); ctx.fill(); }
      // venas propias (angiogénesis) que laten
      for (let i = 0; i < 8; i++) { const an = i / 8 * TAU + Math.sin(t + i) * 0.1, k = 1 + Math.sin(t * 5 + i) * 0.05; ink(ctx, 7); ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r * 0.8, y + Math.sin(an) * r * 0.8); ctx.quadraticCurveTo(x + Math.cos(an + 0.3) * r * 1.3 * k, y + Math.sin(an + 0.3) * r * 1.3 * k, x + Math.cos(an) * r * 1.55 * k, y + Math.sin(an) * r * 1.55 * k); ctx.stroke(); ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 3.5; ctx.stroke(); }
      CB.drawLook(ctx, 'tumor', x, y, r, t, col, { mood: moodOf(b, { vanish: 'grin' }, 'smug'), dir: look(b) < 0 ? -1 : 1, legs: false, arms: false });
      // corona alta y cetro
      ctx.save(); ctx.translate(x, y - r * 0.92); ctx.rotate(-0.08);
      ctx.fillStyle = grad(ctx, '#ffd84a', -r * 0.6, 0, 0.35); ctx.beginPath(); ctx.moveTo(-r * 0.5, 0); for (let i = 0; i <= 6; i++) ctx.lineTo(-r * 0.5 + i * r / 6, i % 2 ? -r * 0.3 : -r * 0.62); ctx.lineTo(r * 0.5, 0); ctx.closePath(); ctx.fill(); ink(ctx, 3); ctx.stroke();
      ctx.fillStyle = '#8e44ad'; ctx.beginPath(); ctx.arc(0, -r * 0.14, r * 0.08, 0, TAU); ctx.fill(); ink(ctx, 2); ctx.stroke(); ctx.restore();
      const sx = x + r * 1.15, sy = y + r * 0.1 + Math.sin(t * 2) * 6;
      a.arm(ctx, x + r * 0.7, y + r * 0.2, sx, sy, -12, 9, col, 14, -0.4, true);
      ink(ctx, 8); ctx.beginPath(); ctx.moveTo(sx, sy + 14); ctx.lineTo(sx + 4, sy - r * 1.05); ctx.stroke(); ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 4.5; ctx.stroke();
      CB.drawLook(ctx, 'tumor', sx + 4, sy - r * 1.12, r * 0.2, t * 2, '#bb8fce', { mood: 'grin', legs: false, arms: false });
      a.arm(ctx, x - r * 0.7, y + r * 0.2, x - r * 1.1, y + r * 0.55 + Math.sin(t * 2) * 6, 12, 9, col, 14, Math.PI - 0.4, false);
      ctx.globalAlpha = 1;
      for (const s of b.v.sats) if (!s.dead) { CB.drawLook(ctx, 'tumor', s.x, s.y, s.r, t + s.a, '#bb8fce', { mood: 'angry', legs: false, arms: true }); A().hat(ctx, 'crown', s.x, s.y - s.r * 0.9, s.r * 0.45); }
    }
  });

  // ═══ COVID-19 · CORONA REX — el rey de las espículas ═══
  Object.assign(B.b11, {
    vk: 1.32, decal: { bx: -0.5, by: -0.35, sx: 0.62, sy: -0.3, cx: 0.25, cy: 0.35, vx: 0.45, vy: -0.6, ty: 1.6 },
    draw(ctx, b, t) {
      const a = A(), r = b.r, x = b.x, y = b.y + Math.sin(t * 2) * 6, spike = b.pose === 'spike';
      const vcol = ['#d35454', '#e67e22', '#8e44ad'][b.phase] || '#8e44ad', col = b.flash > 0 ? '#fff' : vcol;
      ctx.save(); ctx.translate(x, y);
      // aura de la variante Ω
      if (b.phase >= 2) { ctx.globalAlpha = 0.35 + Math.sin(t * 6) * 0.1; for (let i = 0; i < 10; i++) { const an = i / 10 * TAU + t; ctx.fillStyle = '#c39bd3'; ctx.beginPath(); ctx.moveTo(Math.cos(an) * r * 1.2, Math.sin(an) * r * 1.2); ctx.lineTo(Math.cos(an + 0.2) * r * 1.65, Math.sin(an + 0.2) * r * 1.65); ctx.lineTo(Math.cos(an + 0.35) * r * 1.2, Math.sin(an + 0.35) * r * 1.2); ctx.fill(); } ctx.globalAlpha = 1; }
      // espículas Spike con forma de maza y punta dorada
      const n = 18;
      for (let i = 0; i < n; i++) {
        const an = i / n * TAU + t * 0.25, len = r * (spike ? 0.5 : 0.34) * (1 + Math.sin(t * 6 + i) * 0.06);
        ctx.save(); ctx.rotate(an); ink(ctx, 10); ctx.beginPath(); ctx.moveTo(r * 0.9, 0); ctx.lineTo(r + len, 0); ctx.stroke(); ctx.strokeStyle = '#e8574a'; ctx.lineWidth = 5.5; ctx.stroke();
        ctx.fillStyle = grad(ctx, '#f5b041', -10, 10, 0.4); ctx.beginPath(); ctx.moveTo(r + len - 4, -6); ctx.quadraticCurveTo(r + len + 8, -13, r + len + 14, -8); ctx.lineTo(r + len + 14, 8); ctx.quadraticCurveTo(r + len + 8, 13, r + len - 4, 6); ctx.closePath(); ctx.fill(); ink(ctx, 2.2); ctx.stroke();
        ctx.restore();
      }
      // envoltura gris con proteínas de membrana del color de la variante
      a.blob(ctx, 0, 0, r, r, t, b.flash > 0 ? '#fff' : '#cfd8dc', 0.03);
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r * 0.95, 0, TAU); ctx.clip();
      for (let i = 0; i < 14; i++) { const px = Math.cos(i * 2.3 + 0.4) * r * (0.3 + (i % 4) * 0.17), py = Math.sin(i * 1.7) * r * 0.75; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, r * 0.07, 0, TAU); ctx.fill(); ink(ctx, 1.8); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(px - 2, py - 2, 2, 0, TAU); ctx.fill(); }
      ctx.restore();
      // cara con diente de oro y (variante β) gafas de sol
      a.face(ctx, 0, -r * 0.08, r * 0.88, { mood: moodOf(b, { spike: 'grin' }, 'smug'), lx: look(b), ly: lookY(b) });
      if (b.phase === 1) { ctx.fillStyle = INK; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * r * 0.26, -r * 0.2, r * 0.22, r * 0.16, 0, 0, TAU); ctx.fill(); } ctx.fillRect(-r * 0.06, -r * 0.24, r * 0.12, 5); shine(ctx, -r * 0.34, -r * 0.26, r * 0.07, r * 0.035); shine(ctx, r * 0.18, -r * 0.26, r * 0.07, r * 0.035); }
      ctx.fillStyle = '#ffd84a'; ctx.fillRect(r * 0.08, r * 0.24, r * 0.1, r * 0.09); ink(ctx, 1.5); ctx.strokeRect(r * 0.08, r * 0.24, r * 0.1, r * 0.09);
      // corona y capa
      ctx.save(); ctx.translate(0, -r - 6); ctx.rotate(Math.sin(t * 2) * 0.06);
      ctx.fillStyle = grad(ctx, '#ffd84a', -r * 0.5, 0, 0.35); ctx.beginPath(); ctx.moveTo(-r * 0.48, 0); for (let i = 0; i <= 4; i++) ctx.lineTo(-r * 0.48 + i * r * 0.24, i % 2 ? -r * 0.26 : -r * 0.5); ctx.lineTo(r * 0.48, 0); ctx.closePath(); ctx.fill(); ink(ctx, 3); ctx.stroke();
      ctx.fillStyle = '#e8574a'; ctx.beginPath(); ctx.arc(0, -r * 0.12, r * 0.07, 0, TAU); ctx.fill(); ink(ctx, 2); ctx.stroke(); ctx.restore();
      ctx.restore();
      // brazo con la LLAVE SPIKE gigante (abre la «cerradura» ACE2) y brazo que se burla
      const kx = x + r * 1.25, ky = y + r * 0.15 + (spike ? -r * 0.5 : Math.sin(t * 2) * 8), ka = spike ? -0.9 : -0.35;
      a.arm(ctx, x + r * 0.75, y + r * 0.25, kx, ky, -12, 9, '#cfd8dc', 15, ka, true);
      ctx.save(); ctx.translate(kx, ky); ctx.rotate(ka - 0.3);
      ctx.fillStyle = grad(ctx, '#f5b041', -8, 8, 0.4); ctx.fillRect(10, -6, r * 0.95, 12); ink(ctx, 3); ctx.strokeRect(10, -6, r * 0.95, 12);
      ctx.beginPath(); ctx.arc(r * 0.95 + 26, 0, 20, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e8574a'; ctx.beginPath(); ctx.arc(r * 0.95 + 26, 0, 8, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = grad(ctx, '#f5b041', 0, 26, 0.4); ctx.fillRect(16, 6, 10, 16); ctx.strokeRect(16, 6, 10, 16); ctx.fillRect(34, 6, 8, 11); ctx.strokeRect(34, 6, 8, 11); ctx.restore();
      a.arm(ctx, x - r * 0.75, y + r * 0.25, x - r * 1.2, y + (spike ? -r * 0.6 : r * 0.5 + Math.sin(t * 3) * 6), 12, 9, '#cfd8dc', 15, Math.PI + (spike ? -0.8 : 0.3), !spike);
      a.text(ctx, ['VARIANTE α', 'VARIANTE β', 'VARIANTE Ω'][b.phase] || '', x, y + r * 1.55, 16, '#fff6e0', 'center', INK);
    }
  });
})(window.CB);
