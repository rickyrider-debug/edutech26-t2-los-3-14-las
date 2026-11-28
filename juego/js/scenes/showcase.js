// VITRINA 2.5D DE LA ENCICLOPEDIA
// Un pequeño teatro de los años 30: telón rojo, foco, tablas en perspectiva y un pedestal giratorio.
// Cada personaje se dibuja como un recortable de cartón con grosor: gira sobre el pedestal (vista 2.5D),
// recibe luz según hacia dónde mira y cambia de pose (correr, disparar, saltar, parry, avión...).
// El fondo es un diorama del órgano o escenario al que pertenece, con capas que se mueven en paralaje.
(function (CB) {
  const U = CB.U, TAU = Math.PI * 2;
  const OW = 240, OH = 300, OX = 120, OY = 262; // lienzo del recortable y su punto de apoyo (los pies)

  // ---------- Recortable de cartón 2.5D ----------
  let o1 = null, o2 = null, oRes = 0;
  function ensure(res) {
    if (o1 && oRes === res) return;
    o1 = document.createElement('canvas'); o2 = document.createElement('canvas');
    for (const c of [o1, o2]) { c.width = Math.ceil(OW * res); c.height = Math.ceil(OH * res); }
    oRes = res;
  }
  // Dibuja el sujeto girado "ang" radianes sobre el eje vertical, con grosor, luz y sombra
  function drawCutout(ctx, drawFn, cx, cy, ang) {
    const res = Math.min(2, CB.Engine.res || 1); ensure(res);
    const c1 = o1.getContext('2d'), c2 = o2.getContext('2d');
    c1.setTransform(1, 0, 0, 1, 0, 0); c1.clearRect(0, 0, o1.width, o1.height);
    c1.setTransform(res, 0, 0, res, OX * res, OY * res);
    try { drawFn(c1); } catch (e) { c1.setTransform(res, 0, 0, res, OX * res, OY * res); CB.Art.text(c1, '?', 0, -80, 60, '#fff6e0'); }
    const s = Math.sin(ang), co = Math.cos(ang);
    // luz que cambia al girar (lado iluminado / lado en sombra)
    c1.setTransform(1, 0, 0, 1, 0, 0);
    c1.globalCompositeOperation = 'source-atop';
    const g = c1.createLinearGradient(0, 0, o1.width, 0);
    const lit = `rgba(255,248,225,${0.22 * Math.max(0, co)})`, dark = `rgba(40,18,8,${0.18 + 0.22 * Math.abs(s)})`;
    if (s >= 0) { g.addColorStop(0, lit); g.addColorStop(0.55, 'rgba(255,255,255,0)'); g.addColorStop(1, dark); }
    else { g.addColorStop(0, dark); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, lit); }
    c1.fillStyle = g; c1.fillRect(0, 0, o1.width, o1.height);
    if (co < 0) { c1.fillStyle = 'rgba(40,18,8,0.22)'; c1.fillRect(0, 0, o1.width, o1.height); } // de espaldas: un poco más oscuro
    c1.globalCompositeOperation = 'source-over';
    // silueta para el canto del cartón
    c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, o2.width, o2.height);
    c2.drawImage(o1, 0, 0); c2.globalCompositeOperation = 'source-in'; c2.fillStyle = '#3a2214'; c2.fillRect(0, 0, o2.width, o2.height); c2.globalCompositeOperation = 'source-over';
    const kx = Math.sign(co || 1) * Math.max(0.06, Math.abs(co));
    const put = (img, dx) => { ctx.save(); ctx.translate(cx + dx, cy); ctx.scale(kx, 1); ctx.drawImage(img, -OX, -OY, OW, OH); ctx.restore(); };
    const n = CB.Art.hiQ() ? 7 : 3;
    for (let i = n; i >= 1; i--) put(o2, s * i * 1.25 * (7 / n));
    put(o1, 0);
  }

  // ---------- Escenario (teatrito) ----------
  function drawStage(ctx, r, sub, ang, t, poseName) {
    const A = CB.Art, INK = A.INK, x = r.x, y = r.y, w = r.w, h = r.h, cx = x + w / 2;
    const th = CB.THEMES[sub.theme] || CB.THEMES.blood;
    A.panel(ctx, x, y, w, h, '#3a2214', 12);
    ctx.save(); A.roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 9); ctx.clip();
    // diorama del escenario (paralaje según el giro)
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    const par = Math.sin(ang);
    for (let i = 0; i < 5; i++) {
      const dx = x + 20 + i * (w - 40) / 4 + par * (14 + i % 2 * 8), dy = y + 120 + (i % 2) * 70;
      try { CB.drawDecor(ctx, th.dF, dx, dy, 22 + (i % 3) * 6, t, th.far, th); } catch (e) { /* decorado opcional */ }
    }
    ctx.globalAlpha = 0.35; ctx.fillStyle = th.sky[0]; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1;
    // foco de luz
    const sg = ctx.createRadialGradient(cx, y + h * 0.66, 10, cx, y + h * 0.66, w * 0.6);
    sg.addColorStop(0, 'rgba(255,246,200,0.55)'); sg.addColorStop(1, 'rgba(255,246,200,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(cx - 30, y); ctx.lineTo(cx + 30, y); ctx.lineTo(cx + w * 0.42, y + h * 0.8); ctx.lineTo(cx - w * 0.42, y + h * 0.8); ctx.closePath(); ctx.fill();
    // tablas del escenario en perspectiva
    const fy = y + h - 96;
    ctx.fillStyle = '#8b5a2b'; ctx.fillRect(x, fy, w, h - (fy - y));
    ctx.strokeStyle = 'rgba(26,16,8,0.45)'; ctx.lineWidth = 2;
    for (let i = -6; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(cx + i * 12, fy); ctx.lineTo(cx + i * 60, y + h); ctx.stroke(); }
    for (let k = 1; k < 4; k++) { const yy = fy + (h - (fy - y)) * (k / 4) ** 1.4; ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,240,200,0.18)'; ctx.fillRect(x, fy, w, 4);
    // telón
    for (const side of [-1, 1]) {
      const ex = side < 0 ? x : x + w, sw = 38 + Math.sin(t * 0.8) * 3;
      ctx.fillStyle = '#9b1b1b'; ctx.beginPath(); ctx.moveTo(ex, y); ctx.lineTo(ex - side * (sw + 16), y); ctx.quadraticCurveTo(ex - side * sw, y + h * 0.5, ex - side * (sw - 10), y + h * 0.78); ctx.lineTo(ex, y + h * 0.8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(40,0,0,0.5)'; ctx.lineWidth = 3; for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(ex - side * k * 10, y); ctx.quadraticCurveTo(ex - side * (k * 9), y + h * 0.4, ex - side * k * 7, y + h * 0.78); ctx.stroke(); }
      ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(ex - side * (sw - 6), y + h * 0.52, 5, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.fillStyle = '#9b1b1b'; ctx.fillRect(x, y, w, 22);
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(x + (i + 0.5) * w / 9, y + 22, w / 18, 0, Math.PI); ctx.fill(); }
    ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y + 20); ctx.lineTo(x + w, y + 20); ctx.stroke();
    // pedestal giratorio (cilindro)
    const py = fy + 34, prx = 72, pry = 17;
    ctx.fillStyle = 'rgba(26,10,4,0.35)'; ctx.beginPath(); ctx.ellipse(cx, py + 30, prx * 1.1, pry, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#c8322b'; ctx.fillRect(cx - prx, py, prx * 2, 24);
    ctx.beginPath(); ctx.ellipse(cx, py + 24, prx, pry, 0, 0, Math.PI); ctx.fill();
    // marcas que giran en el costado
    ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) { const a = ang + i / 12 * TAU; if (Math.sin(a) < 0) continue; const mx = cx + Math.cos(a) * prx; ctx.beginPath(); ctx.moveTo(mx, py + 4); ctx.lineTo(mx, py + 20 + Math.sin(a) * pry); ctx.stroke(); }
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - prx, py); ctx.lineTo(cx - prx, py + 24); ctx.ellipse(cx, py + 24, prx, pry, 0, Math.PI, 0, true); ctx.lineTo(cx + prx, py); ctx.stroke();
    ctx.fillStyle = '#f3dcbc'; ctx.beginPath(); ctx.ellipse(cx, py, prx, pry, 0, 0, TAU); ctx.fill(); A.volume(ctx, cx, py, prx, 0.6); ctx.stroke();
    ctx.strokeStyle = 'rgba(26,16,8,0.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, py, prx * 0.7, pry * 0.7, 0, 0, TAU); ctx.stroke();
    // sombra del personaje (se estrecha cuando está de perfil)
    ctx.fillStyle = 'rgba(30,10,4,0.32)'; ctx.beginPath(); ctx.ellipse(cx + Math.sin(ang) * 6, py, prx * (0.35 + 0.35 * Math.abs(Math.cos(ang))), pry * 0.55, 0, 0, TAU); ctx.fill();
    // el personaje
    drawCutout(ctx, sub.poses[sub.pi % sub.poses.length].draw, cx, py + 2, ang);
    // brillo del foco y grano de película
    ctx.globalAlpha = 0.12; ctx.fillStyle = '#fff6c8'; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1;
    ctx.restore();
    // rótulos
    A.panel(ctx, cx - 92, y + 30, 184, 26, '#fff6e0', 8);
    A.text(ctx, '◀  ' + poseName + '  ▶', cx, y + 43, 13, INK, 'center', false);
    A.text(ctx, sub.auto ? '⟳ Arrastra para girar · toca: otra pose' : '⏸ Giro manual · arrastra para girar', cx, y + h - 12, 10, '#fff6e0', 'center', INK);
  }

  // ---------- Sujetos para la vitrina ----------
  const P = (name, draw) => ({ name, draw });
  // Célula protagonista (skins): 11 poses, incluido el avioncito
  function cellSubject(skin) {
    const S = 2.25, D = (pose) => (c) => { c.scale(S, S); CB.drawCell(c, skin, 0, 0, Object.assign({ t: CB.time, dir: 1, mood: 'happy', squash: 1 }, pose)); };
    const shots = (c, ax, ay) => { const k = (CB.time * 2.2) % 1; for (let i = 0; i < 3; i++) { const d = ((k + i / 3) % 1) * 60; c.fillStyle = '#fff6c8'; c.strokeStyle = CB.Art.INK; c.lineWidth = 1.5; c.beginPath(); c.ellipse(ax * (34 + d), -36 + ay * (22 + d), 5, 3.5, Math.atan2(ay, ax), 0, TAU); c.fill(); c.stroke(); } };
    return { theme: 'blood', poses: [
      P('Reposo', D({})),
      P('Carrera', (c) => D({ run: true, ph: CB.time * 13, lean: 0.08 })(c)),
      P('Disparo', (c) => { D({ aimX: 1, aimY: 0, shootT: Math.sin(CB.time * 30) > 0 ? 0.05 : 0 })(c); shots(c, 1, 0); }),
      P('Apunta arriba', (c) => { D({ aimX: 0, aimY: -1, shootT: Math.sin(CB.time * 30) > 0 ? 0.05 : 0 })(c); shots(c, 0, -1); }),
      P('Salto', (c) => { const k = Math.sin(CB.time * 3); c.translate(0, -Math.abs(k) * 50); D({ air: true, vy: k > 0 ? -400 : 300 })(c); }),
      P('Agachado', D({ duck: true })),
      P('Esquive', (c) => { for (let i = 2; i >= 1; i--) { c.save(); c.globalAlpha = 0.25 / i; c.translate(-i * 16 * S, 0); D({ lean: 0.28, squash: 0.85 })(c); c.restore(); } D({ lean: 0.28, squash: 0.85 })(c); }),
      P('Parry', (c) => { const sp = (CB.time * 6) % TAU; c.translate(0, -40); c.fillStyle = 'rgba(255,126,182,0.35)'; c.beginPath(); c.arc(0, -70, 70, 0, TAU); c.fill(); D({ air: true, vy: -500, parry: true, spin: sp })(c); }),
      P('Ataque EX', (c) => { D({ aimX: 1, aimY: 0, shootT: 0.05, mood: 'angry', squash: 1 + Math.sin(CB.time * 12) * 0.05 })(c); for (let i = 0; i < 6; i++) { const a = CB.time * 3 + i * 1.05; CB.Art.star(c, Math.cos(a) * 95, -80 + Math.sin(a) * 70, 10, 4.5, 5, i % 2 ? '#ffd84a' : '#ff9ec7'); } }),
      P('¡Daño!', D({ hurt: 1, mood: 'hurt' })),
      P('Victoria', (c) => { c.translate(0, -Math.abs(Math.sin(CB.time * 6)) * 20); c.rotate(Math.sin(CB.time * 6) * 0.12); D({ mood: 'grin', aimX: 0, aimY: -1 })(c); }),
      P('En avioncito', (c) => { c.translate(0, -90 + Math.sin(CB.time * 3) * 8); c.scale(1.7, 1.7); CB.drawPlane(c, { skin }, 0, 0, { t: CB.time, bank: Math.sin(CB.time * 2) * 0.15 }); })
    ] };
  }
  // Enemigos y cualquier "look" de caricatura
  function lookSubject(look, col, r, theme, extra) {
    const R = r || 40, y = -R * 1.65 - 8;
    const D = (o) => (c) => { c.scale(1.65, 1.65); CB.drawLook(c, look, 0, y / 1.65, R, CB.time, col, Object.assign({ mood: 'angry', dir: -1, hidden: false, revealed: true }, extra || {}, o)); };
    return { theme: theme || 'lung', poses: [
      P('Reposo', D({})),
      P('Movimiento', (c) => { c.translate(Math.sin(CB.time * 2) * 18, -Math.abs(Math.sin(CB.time * 6)) * 10); D({ dir: Math.cos(CB.time * 2) > 0 ? 1 : -1 })(c); }),
      P('Ataque', (c) => { D({ state: 'fire', squash: (CB.time % 0.6) * 0.5 })(c); }),
      P('¡Golpeado!', (c) => { c.translate(Math.sin(CB.time * 50) * 3, 0); D({ flash: Math.sin(CB.time * 20) > 0, mood: 'hurt' })(c); }),
      P('Mareado', D({ mood: 'dizzy' }))
    ] };
  }
  // Jefe: usa su propio dibujo del juego con un jefe "de exhibición"
  const POSE_ES = { burst: 'Estallido', call: 'Llamada', cane: 'Bastonazo', cough: 'Tos', foam: 'Espuma', howl: 'Aullido', inhale: 'Inhala', mirror: 'Espejo', phase: 'Cambio de fase', point: 'Señala', shield: 'Escudo', sneeze: 'Estornudo', spike: 'Púas', storm: 'Tormenta', swell: 'Se hincha', vanish: 'Desaparece', wind: 'Carga' };
  function stubLevel() {
    const noop = () => {}, fake = () => ({ active: true, dead: false });
    return { camX: 0, D: 0, state: 'intro', solids: [], enemies: [], eShots: [], pShots: [], beams: [], antigens: [], fogTarget: 0,
      player: { x: 300, y: 470, cx: 300, cy: 444, box: { x: 287, y: 418, w: 26, h: 52 }, meter: 0 },
      eShot: fake, spawnEnemy: fake, aimShot: noop, countAlive: () => 0, banner: noop, warnMark: noop, floorHazard: noop, clearEnemyShots: noop, pinkRoll: () => false,
      wallTop: () => 64, wallBot: () => 476, onBossDefeated: noop };
  }
  function bossSubject(def, flight) {
    let b = null;
    try { b = new CB.Boss(Object.assign({}, def), stubLevel()); } catch (e) { b = null; }
    const poses = [...new Set((def.ai.toString().match(/setPose\('(\w+)'/g) || []).map((m) => m.slice(9, -1)))].filter((p) => p !== 'phase');
    const fitR = def.r || 60, S = Math.min(1.25, 82 / fitR);
    let ticking = true, lastT = CB.time;
    const D = (setup) => (c) => {
      if (!b) { CB.drawLook(c, 'virus', 0, -110, 60, CB.time, def.col || '#c0392b', { mood: 'angry' }); return; }
      const now = CB.time, dt = Math.min(0.05, Math.max(0, now - lastT)); lastT = now;
      b.t += dt; b.pose = 'idle'; b.flash = 0; b.phase = 0; b.dying = false; b.mood = 'angry'; b.shield = b.shieldMax;
      if (setup) setup(b);
      if (ticking && def.tick) { try { const sx = b.x, sy = b.y; def.tick(b, b.L, dt); if (!flight) { b.x = sx; b.y = sy; } } catch (e) { ticking = false; } }
      c.scale(S, S); c.translate(-b.x, -b.y - 112 / S);
      def.draw(c, b, b.t);
    };
    const list = [P('Reposo', D())];
    for (const p of poses) list.push(P(POSE_ES[p] || 'Ataque especial', D((bb) => { bb.pose = p; })));
    for (let i = 1; i < def.phases.length; i++) list.push(P('Fase ' + (i + 1), D((bb) => { bb.phase = i; })));
    list.push(P('¡Golpeado!', D((bb) => { bb.flash = Math.sin(CB.time * 20) > 0 ? 0.05 : 0; })));
    return { theme: flight ? 'blood' : (def.theme || (CB.ORGANS[def.organ] || {}).theme || 'lung'), poses: list };
  }
  // Cuerpo humano con órganos marcados (anatomía)
  function bodySubject(organs, theme, label) {
    const H2 = 236;
    const D = (pulse) => (c) => {
      CB.drawBody(c, 0, -H2 - 6, H2, '#e8b49a', { face: true, sand: '#f3dcbc' });
      for (const k of organs) {
        const o = CB.ORGANS[k]; if (!o) continue;
        const ox = o.pos[0] * H2, oy = -H2 - 6 + o.pos[1] * H2, rr = 7 + (pulse ? Math.abs(Math.sin(CB.time * 4)) * 6 : 2);
        c.fillStyle = 'rgba(232,87,74,0.35)'; c.beginPath(); c.arc(ox, oy, rr + 8, 0, TAU); c.fill();
        c.fillStyle = '#e8574a'; c.beginPath(); c.arc(ox, oy, rr * 0.6, 0, TAU); c.fill(); c.strokeStyle = CB.Art.INK; c.lineWidth = 2; c.stroke();
      }
    };
    return { theme, poses: [P(label || 'Ubicación', D(true)), P('Silueta', D(false))] };
  }
  // Dos personajes juntos (conceptos, tipos de microbio, enfermedades)
  function pairSubject(a, b, theme, names) {
    const one = (c, it, x, o) => {
      c.save(); c.translate(x, 0);
      if (it.skin) { c.scale(1.6, 1.6); CB.drawCell(c, it.skin, 0, 0, Object.assign({ t: CB.time, dir: x < 0 ? 1 : -1, mood: 'happy', squash: 1 }, o.cell || {})); }
      else if (it.syringe) { c.scale(1.3, 1.3); CB.Art.syringe(c, 30, -70, Math.PI * 0.85, (Math.sin(CB.time * 2) + 1) / 2, () => {}); }
      else { const k = it.big ? 1.6 : 1.2; c.scale(k, k); CB.drawLook(c, it.look, 0, -(it.r || 30) * 1.3, it.r || 30, CB.time, it.col, Object.assign({ mood: 'angry', dir: x < 0 ? 1 : -1, hidden: false, revealed: true }, o.look || {})); if (it.crown) CB.Art.hat(c, 'crown', 0, -(it.r || 30) * 2.45, 30); }
      c.restore();
    };
    const D = (o) => (c) => { const k = Math.sin(CB.time * 2) * 6; if (b) { one(c, a, -58 - k, o); one(c, b, 58 + k, o); } else one(c, Object.assign({ big: true }, a), 0, o); };
    return { theme, poses: [
      P((names || [])[0] || 'Frente a frente', D({})),
      P((names || [])[1] || '¡Combate!', D({ cell: { aimX: 1, aimY: 0, shootT: Math.sin(CB.time * 30) > 0 ? 0.05 : 0 }, look: { state: 'fire' } })),
      P((names || [])[2] || 'Golpeado', D({ look: { flash: Math.sin(CB.time * 20) > 0, mood: 'hurt' } }))
    ] };
  }

  CB.Showcase = {
    drawStage, cellSubject, lookSubject, bossSubject, bodySubject, pairSubject,
    // Prepara el sujeto de una entrada de la enciclopedia (se guarda en la propia entrada)
    subjectFor(it) {
      if (!it.show) return null;
      if (!it._sub) { it._sub = it.show(); it._sub.pi = 0; it._sub.auto = true; }
      return it._sub;
    }
  };
})(window.CB);
