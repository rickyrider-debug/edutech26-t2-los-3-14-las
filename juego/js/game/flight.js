// Niveles de vuelo (estilo "avioncito" de Cuphead) dentro de venas y arterias.
// El protagonista pilota un pequeño biplano: se mueve en 8 direcciones, dispara hacia delante,
// ESQUIVE = encogerse (más pequeño y rápido; dispara gránulos pequeños con menos daño y alcance) y SALTO = parry sobre objetos rosas.
(function (CB) {
  const U = CB.U, W = CB.W, H = CB.H, TAU = Math.PI * 2;

  // ---------- Dibujo del avioncito ----------
  CB.drawPlane = function (ctx, P, x, y, o) {
    const A = CB.Art, INK = A.INK, skin = P.skin, t = o.t || 0;
    ctx.save(); ctx.translate(x, y);
    ctx.rotate((o.bank || 0) + (o.spin || 0) + (o.hurt ? Math.sin(t * 40) * 0.25 * o.hurt : 0));
    const k = o.small ? 0.55 : 1.15; ctx.scale(k, k);
    const body = o.hurt && Math.floor(t * 18) % 2 ? '#ff8f8f' : (o.parry ? '#ff9ec7' : (skin.planeCol || '#c8322b'));
    ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    // ala inferior
    ctx.fillStyle = '#f3e7cf'; A.roundRect(ctx, -14, 6, 34, 9, 4); ctx.fill(); ctx.stroke();
    // cola
    ctx.fillStyle = body; ctx.beginPath(); ctx.moveTo(-30, -2); ctx.lineTo(-44, -18); ctx.lineTo(-38, -1); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f3e7cf'; A.roundRect(ctx, -46, -3, 16, 6, 3); ctx.fill(); ctx.stroke();
    // fuselaje
    ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(-2, 0, 32, 11, 0, 0, TAU); ctx.fill(); A.volume(ctx, -2, 0, 30); ctx.stroke();
    ctx.fillStyle = '#fff6e0'; ctx.fillRect(-20, -3, 26, 5); ctx.strokeRect(-20, -3, 26, 5);
    // piloto (la célula del jugador)
    ctx.save(); ctx.translate(-2, -12);
    A.blob(ctx, 0, 0, 11, 11, t, skin.body, 0.05);
    A.face(ctx, 3, -1, 10, { mood: o.hurt ? 'hurt' : (o.parry ? 'grin' : (o.mood || 'happy')), lx: 1 });
    ctx.strokeStyle = '#6b3d1f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, -2); ctx.lineTo(10, -2); ctx.stroke(); // gafas
    ctx.fillStyle = '#9fd3ff'; ctx.beginPath(); ctx.arc(5, -3, 3.5, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
    if (skin.acc && skin.acc !== 'arms' && skin.acc !== 'antibodies') A.hat(ctx, skin.acc, 0, -8, 11, skin.accCol, t);
    // bufanda al viento
    ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.moveTo(-8, 6); ctx.lineTo(-24, 3 + Math.sin(t * 20) * 3); ctx.lineTo(-22, 9 + Math.sin(t * 20 + 1) * 3); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
    // parabrisas
    ctx.fillStyle = 'rgba(200,235,255,0.7)'; ctx.beginPath(); ctx.moveTo(8, -9); ctx.lineTo(14, -18); ctx.lineTo(17, -9); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    // ala superior y montantes
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-8, -22); ctx.lineTo(-8, 6); ctx.moveTo(12, -22); ctx.lineTo(12, 6); ctx.stroke();
    ctx.fillStyle = '#f3e7cf'; ctx.lineWidth = 3; A.roundRect(ctx, -18, -27, 40, 8, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = body; ctx.beginPath(); ctx.arc(2, -23, 3, 0, TAU); ctx.fill();
    // nariz y hélice
    ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(30, 0, 6, 0, TAU); ctx.fill(); ctx.stroke();
    const pr = Math.abs(Math.sin((o.prop || t * 40)));
    ctx.fillStyle = 'rgba(255,246,224,0.55)'; ctx.beginPath(); ctx.ellipse(35, 0, 3, 24, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#6b3d1f'; ctx.beginPath(); ctx.ellipse(35, 0, 2.5, 22 * pr + 2, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
  };

  // ---------- Avioncito del jugador ----------
  // Disparo del avión encogido (ajustable): multiplicadores de daño, alcance y tiempo entre disparos
  const PLANE_SMALL = { dmg: 0.4, range: 0.4, rate: 1.15 };
  CB.PLANE_SMALL = PLANE_SMALL;
  class PlanePlayer extends CB.Player {
    constructor(x, y, L) { super(x, y, L); this.small = false; this.bank = 0; this.prop = 0; this.smokeT = 0; }
    get box() { const k = this.small ? 0.42 : 1, w = 42 * k, h = 22 * k; return { x: this.x - w / 2, y: this.y - h / 2, w, h }; }
    get cx() { return this.x; }
    get cy() { return this.y; }
    gunPos() { return this.small ? { x: this.x + 18, y: this.y + 1, ax: 1, ay: 0 } : { x: this.x + 36, y: this.y + 1, ax: 1, ay: 0 }; }
    // Encogido también dispara, pero gránulos pequeños: menos daño (40 %) y menos alcance (≈ 40 %)
    fire() {
      const L = this.L, n = L.pShots.length;
      super.fire();
      if (!this.small) return;
      for (let i = n; i < L.pShots.length; i++) { const s = L.pShots[i]; s.dmg *= PLANE_SMALL.dmg; s.life *= PLANE_SMALL.range; s.r = Math.max(3, s.r * 0.6); s.mini = true; }
      this.fireCd *= PLANE_SMALL.rate;
    }
    get isPlane() { return true; }
    update(dt) {
      const I = CB.Input, L = this.L;
      this.t += dt; this.prop += dt * 45;
      for (const k of ['inv', 'hurtT', 'shootT', 'parryT', 'cardGlow', 'exT', 'fireCd', 'blink']) if (this[k] > 0) this[k] -= dt;
      this.squash = U.lerp(this.squash, 1, Math.min(1, dt * 10));
      if (this.dead) { this.deadT += dt; this.vy = Math.min(this.vy + 600 * dt, 500); this.y += this.vy * dt; this.x += L.scrollV * dt; if (Math.random() < 0.5) CB.FX.puff(this.x - 10, this.y, 9, '#5d5d5d'); return; }
      if (this.hold) { this.x = L.camX + 290; this.y = 270; return; }
      this.tickExQ(dt);
      if (this.victory) { this.vicT += dt; this.x += (L.scrollV + 380) * dt; this.y = U.lerp(this.y, 220, dt * 2); this.bank = -0.2; return; }
      if (this.superT > 0) { this.superT -= dt; this.x += L.scrollV * dt; if (this.superT <= 0) this.inv = Math.max(this.inv, 0.5); return; }
      if (this.frozen) { this.x += L.scrollV * dt; this.vx *= 0.9; this.x += this.vx * dt; return; }
      const ax = (I.down('right') ? 1 : 0) - (I.down('left') ? 1 : 0), ay = (I.down('down') ? 1 : 0) - (I.down('up') ? 1 : 0);
      const wasSmall = this.small;
      this.small = I.down('dash');
      if (this.small && !wasSmall) { CB.Audio.sfx('dash'); CB.FX.puff(this.x, this.y, 14, '#f3e7cf'); }
      this.dashT = 0;
      const sp = this.small ? 470 : 320;
      this.vx = U.approach(this.vx, ax * sp, 2600 * dt);
      this.vy = U.approach(this.vy, ay * sp, 2600 * dt);
      this.x += (this.vx + L.scrollV) * dt; this.y += this.vy * dt;
      const top = L.wallTop() + 22, bot = L.wallBot() - 22;
      if (this.y < top) { this.y = top; this.vy = Math.max(0, this.vy); if (L.wallHurt) this.hurt(); }
      if (this.y > bot) { this.y = bot; this.vy = Math.min(0, this.vy); if (L.wallHurt) this.hurt(); }
      this.x = U.clamp(this.x, L.camX + 40, L.camX + W - 70);
      this.bank = U.lerp(this.bank, U.clamp(this.vy / 320, -1, 1) * 0.28, Math.min(1, dt * 10));
      // parry
      if (I.hit('jump')) L.tryParry(this);
      if (I.hit('swap')) { this.weapon ^= 1; CB.Audio.sfx('select'); CB.FX.text(CB.weaponName(this), this.x, this.y - 40, '#ffd84a', 18); }
      if (I.hit('autofire')) { I.autofire = !I.autofire; CB.FX.text(I.autofire ? 'Disparo continuo: SÍ' : 'Disparo continuo: NO', this.x, this.y - 40, '#fff6e0', 16); CB.Touch.applyLayout(); }
      const shooting = (I.down('shoot') || I.autofire) && this.exT <= 0;
      if (this.weapon === 1 && CB.PHARMACY.w2().charge) this.updateCharge(I, dt, shooting);
      else if (shooting && this.fireCd <= 0) this.fire();
      if (I.hit('ex') && !this.small) { if (this.meter >= CB.METER_MAX) this.doSuper(); else if (this.meter >= 100) this.doEx(); else CB.Audio.sfx('deny'); }
      // humo del motor
      this.smokeT -= dt; if (this.smokeT <= 0) { this.smokeT = 0.08; CB.FX.add({ x: this.x - 44, y: this.y + U.rand(-3, 3), vx: -60, vy: U.rand(-15, 15), life: 0.35, size: this.small ? 2.5 : 4, col: 'rgba(243,231,207,0.8)', type: 'dot' }); }
    }
    hurt(force) { const r = super.hurt(force); if (r) { this.vx = -200; this.vy = U.rand(-150, 150); } return r; }
    get blinkBox() { return { w: 240, h: 190, ox: 120, oy: 95 }; } // zona del avión para el parpadeo semitransparente
    drawBody(ctx) {
      if (this.hidden) return;
      if (this.dead) { CB.drawPlane(ctx, this, this.x, this.y, { t: this.t, spin: this.deadT * 6, hurt: 1 }); return; }
      const parry = this.parryT > 0;
      if (parry) { const k = this.parryT / 0.42; ctx.fillStyle = `rgba(255,126,182,${0.35 * k})`; ctx.beginPath(); ctx.arc(this.x, this.y, 40 + (1 - k) * 16, 0, TAU); ctx.fill(); }
      if (this.superT > 0) { ctx.fillStyle = 'rgba(255,246,200,0.35)'; ctx.beginPath(); ctx.arc(this.x, this.y, 60 + Math.sin(this.superT * 30) * 8, 0, TAU); ctx.fill(); }
      if (this.small) { ctx.strokeStyle = 'rgba(255,246,224,0.7)'; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(this.x - 16, this.y - 6 + i * 6); ctx.lineTo(this.x - 40 - i * 6, this.y - 6 + i * 6); ctx.stroke(); } }
      CB.drawPlane(ctx, this, this.x, this.y, { t: this.t, bank: this.bank, small: this.small, hurt: this.hurtT > 0 ? this.hurtT / 0.6 : 0, parry, spin: parry ? (1 - this.parryT / 0.42) * TAU : 0, prop: this.prop, mood: this.shootT > 0 ? 'angry' : 'happy' });
      if (this.hurtT > 0) for (let i = 0; i < 3; i++) { const a = this.t * 9 + i * 2.09; CB.Art.star(ctx, this.x + Math.cos(a) * 20, this.y - 36 + Math.sin(a) * 6, 6, 2.6, 5, '#ffd84a'); }
    }
  }
  CB.PlanePlayer = PlanePlayer;

  // ---------- Jefes aéreos ----------
  const K = () => CB.BossKit;
  const FB = CB.FLIGHT_BOSSES = {};
  const camR = (L, dx) => L.camX + dx;

  // Isla 1 · Dirigible Estornudo: globo-virus que estornuda en abanico y suelta escuadrillas de viriones.
  FB.g1 = {
    id: 'g1', name: 'Dirigible Estornudo', title: 'Globo de la congestión', col: '#9ccc65', hp: 460, r: 58, phases: [1, 0.5],
    quote: '¡Atención, tripulación! ¡Formación de estornudo!', personality: 'Inflado, ruidoso y orgulloso de su flota.',
    enc: 'Un globo con forma de virus respiratorio. En la vida real los virus del resfriado viajan en gotitas al estornudar; no dentro de las arterias, pero aquí la sangre lo lleva de paseo.',
    *ai(b, L) {
      const k = K(); let n = 0;
      while (true) {
        k.toward(b, camR(L, 730), U.rand(150, 390), 1.6); yield 1.0;
        b.setPose('inhale', 0.6); CB.Audio.sfx('warn'); yield 0.6;
        b.setPose('sneeze', 0.4); k.fan(L, b.x - 50, b.y, Math.PI, 7 + b.phase * 2, 1.1, 260, '#b7d98b', { pinkIdx: 3 }); yield 0.9;
        if (n % 2 === 0) { for (let i = 0; i < 3 + b.phase; i++) { const e = L.spawnEnemy('virus_fly', b.x - 30, b.y + (i - 1) * 40, { beh: 'wave', vx: -260, amp: 30, freq: 4, ph: i, dive: b.phase > 0, hp: 3 }); e.active = true; } yield 0.8; }
        if (b.phase >= 1) { k.ring(L, b.x, b.y, 12, 200, '#c6e09a', n * 0.3, { pinkEvery: 6 }); yield 0.9; }
        n++;
      }
    },
    draw(ctx, b, t) {
      const A = CB.Art, r = b.r, s = b.pose === 'inhale' ? 1.12 : b.pose === 'sneeze' ? 0.9 : 1;
      ctx.save(); ctx.translate(b.x, b.y + Math.sin(t * 2) * 5); ctx.scale(s * 1.35, 1 / s);
      A.spikes(ctx, 0, 0, r * 0.8, 12, 12, t * 0.4, A.INK, '#c6e09a');
      A.blob(ctx, 0, 0, r, r * 0.7, t, b.flash > 0 ? '#fff' : b.def.col, 0.03);
      ctx.restore();
      // góndola
      ctx.fillStyle = '#6b3d1f'; A.roundRect(ctx, b.x - 30, b.y + 42, 60, 22, 6); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(b.x - 24, b.y + 42); ctx.lineTo(b.x - 18, b.y + 26); ctx.moveTo(b.x + 24, b.y + 42); ctx.lineTo(b.x + 18, b.y + 26); ctx.stroke();
      A.face(ctx, b.x - 14, b.y - 4, r * 0.75, { mood: b.dying ? 'dizzy' : (b.pose === 'sneeze' ? 'hurt' : b.pose === 'inhale' ? 'scared' : 'smug'), lx: -1 });
      ctx.fillStyle = '#e8574a'; ctx.beginPath(); ctx.arc(b.x - 34, b.y + 6, 9, 0, TAU); ctx.fill(); ctx.stroke();
      A.hat(ctx, 'captain', b.x, b.y - r * 0.68, r * 0.7);
      // hélice trasera
      ctx.fillStyle = '#6b3d1f'; ctx.beginPath(); ctx.ellipse(b.x + r * 1.4, b.y, 3, 20 * Math.abs(Math.sin(t * 30)) + 2, 0, 0, TAU); ctx.fill(); ctx.stroke();
    }
  };

  // Isla 2 · Barón Merozoíto: monta un glóbulo rojo como platillo; forma un convoy de glóbulos-escudo y lanza racimos.
  FB.g2 = {
    id: 'g2', name: 'Barón Merozoíto', title: 'Jinete de glóbulos rojos', col: '#b07cc6', hp: 700, r: 44, phases: [1, 0.55],
    quote: '¡Mis glóbulos me protegen! ¡Dispárales si te atreves!', personality: 'Presumido y cobarde: siempre se esconde detrás de otros.',
    enc: 'Inspirado en los merozoítos de Plasmodium, la forma del parásito de la malaria que viaja por la sangre e invade glóbulos rojos.',
    *ai(b, L) {
      const k = K(); let n = 0;
      while (true) {
        k.toward(b, camR(L, 760), U.rand(150, 390), 2); yield 0.8;
        // convoy de glóbulos rojos que absorben disparos
        for (let i = 0; i < 4; i++) { const e = L.spawnEnemy('rbc_hider', b.x - 90, 120 + i * 90, { beh: 'wave', vx: -70, amp: 12, freq: 2, ph: i, hp: 10 }); e.revealed = false; e.active = true; e.shield = true; }
        yield 0.9;
        for (let i = 0; i < 2 + b.phase; i++) { const a = k.aimAng(L, b.x, b.y) + (i - 1) * 0.3; k.cluster(L, b.x - 30, b.y, Math.cos(a) * 280, Math.sin(a) * 280, '#c39bd3'); yield 0.45; }
        k.fan(L, b.x - 30, b.y, k.aimAng(L, b.x, b.y), 3, 0.35, 320, '#b07cc6', { pinkIdx: 1 }); yield 0.8;
        if (b.phase >= 1) { k.toward(b, camR(L, 560), b.y < 270 ? 400 : 140, 3); yield 0.6; k.ring(L, b.x, b.y, 14, 210, '#d7bde2', n * 0.2, { pinkEvery: 7 }); yield 0.8; }
        n++;
      }
    },
    draw(ctx, b, t) {
      const A = CB.Art, r = b.r;
      ctx.save(); ctx.translate(b.x, b.y + Math.sin(t * 3) * 4); ctx.rotate(Math.sin(t * 2) * 0.08);
      // glóbulo rojo como platillo
      ctx.fillStyle = b.flash > 0 ? '#fff' : '#d64541'; ctx.beginPath(); ctx.ellipse(0, 22, r * 1.4, r * 0.55, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.fillStyle = '#a93226'; ctx.beginPath(); ctx.ellipse(0, 22, r * 0.7, r * 0.25, 0, 0, TAU); ctx.fill();
      // jinete
      ctx.fillStyle = b.flash > 0 ? '#fff' : b.def.col; ctx.beginPath(); ctx.moveTo(0, -r * 1.1); ctx.bezierCurveTo(r, -r * 0.3, r * 0.8, r * 0.5, 0, r * 0.5); ctx.bezierCurveTo(-r * 0.8, r * 0.5, -r, -r * 0.3, 0, -r * 1.1); ctx.fill(); ctx.stroke();
      A.face(ctx, -4, -r * 0.25, r * 0.7, { mood: b.dying ? 'dizzy' : 'smug', lx: -1 });
      ctx.strokeStyle = A.INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-r * 0.35, -r * 0.02); ctx.quadraticCurveTo(-r * 0.6, r * 0.05, -r * 0.7, -r * 0.15); ctx.moveTo(r * 0.2, -r * 0.02); ctx.quadraticCurveTo(r * 0.45, r * 0.05, r * 0.55, -r * 0.15); ctx.stroke();
      A.hat(ctx, 'tophat', 0, -r * 0.95, r * 0.7, '#4a235a');
      ctx.restore();
    }
  };

  // Isla 3 · Trombo Titán: coágulo gigante. Redes de fibrina (rayos que barren), plaquetas que persiguen y anillos.
  FB.g3 = {
    id: 'g3', name: 'Trombo Titán', title: 'El atasco de la aorta', col: '#922b21', hp: 950, r: 66, phases: [1, 0.6, 0.3],
    quote: '¡Nadie pasa! ¡Aquí no circula ni una gota!', personality: 'Terco, pesado y amante de los atascos.',
    enc: 'Un trombo es un coágulo que se forma dentro de un vaso sanguíneo. Las plaquetas y la fibrina forman una red; si bloquea una arteria importante puede impedir que la sangre llegue a un órgano.',
    *ai(b, L) {
      const k = K(); let n = 0;
      while (true) {
        k.toward(b, camR(L, 750), U.rand(170, 370), 1.3); yield 1.0;
        k.beam(L, { x1: b.x, y1: b.y, ang: Math.PI + (n % 2 ? -0.45 : 0.45), len: 1000, sweep: n % 2 ? 0.9 : -0.9, warn: 0.8, active: 0.9, w: 22, src: b, col: '#f5cba7' }); yield 1.8;
        for (let i = 0; i < 3 + b.phase; i++) { k.homing(L, b.x - 30, b.y + U.rand(-40, 40), '#f5b7b1', 4); yield 0.25; }
        yield 0.6;
        k.ring(L, b.x, b.y, 12 + b.phase * 3, 190, '#e6b0aa', n * 0.4, { pinkEvery: 6 }); yield 0.8;
        if (b.phase >= 2) { k.fan(L, b.x - 40, b.y, Math.PI, 9, 1.4, 300, '#cd6155', { pinkIdx: 4 }); yield 0.8; }
        n++;
      }
    },
    draw(ctx, b, t) {
      const A = CB.Art, r = b.r;
      // hilos de fibrina
      ctx.strokeStyle = '#f5cba7'; ctx.lineWidth = 2.5;
      for (let i = 0; i < 10; i++) { const a = i * 0.63 + t * 0.2; ctx.beginPath(); ctx.moveTo(b.x + Math.cos(a) * r * 1.5, b.y + Math.sin(a) * r * 1.3); ctx.lineTo(b.x - Math.cos(a + 1) * r * 1.5, b.y - Math.sin(a + 1) * r * 1.3); ctx.stroke(); }
      A.blob(ctx, b.x, b.y, r * 1.1, r, t, b.flash > 0 ? '#fff' : b.def.col, 0.12, 5);
      ctx.fillStyle = '#d64541'; for (let i = 0; i < 7; i++) { const a = i * 0.9; ctx.beginPath(); ctx.ellipse(b.x + Math.cos(a) * r * 0.6, b.y + Math.sin(a) * r * 0.55, 10, 7, a, 0, TAU); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 2; ctx.stroke(); }
      A.face(ctx, b.x - 10, b.y - 4, r * 0.8, { mood: b.dying ? 'dizzy' : 'angry', lx: -1 });
      A.glove(ctx, b.x - r - 12, b.y + 20 + Math.sin(t * 3) * 6, 14, Math.PI, '#fff', true);
      A.glove(ctx, b.x + r + 6, b.y - 20, 14, 0, '#fff', true);
    }
  };

  // Isla 4 · Ateroma Rex: placa de grasa en la pared de la coronaria. ¡Estrecha la arteria! (aterosclerosis)
  FB.g4 = {
    id: 'g4', name: 'Ateroma Rex', title: 'La placa que estrecha el camino', col: '#f4d03f', hp: 1150, r: 60, phases: [1, 0.6, 0.3],
    quote: 'Un poquito más de grasa... ¡y esta arteria será toda mía!', personality: 'Glotón y paciente: crece capa a capa.',
    enc: 'Inspirado en la aterosclerosis: depósitos de grasa (placas o ateromas) se acumulan en las paredes de las arterias y las estrechan. No es una infección. Una dieta sana, el ejercicio y no fumar ayudan a prevenirla.',
    *ai(b, L) {
      const k = K(); let n = 0;
      while (true) {
        k.toward(b, camR(L, 760), U.rand(180, 360), 1.6); yield 0.8;
        // estrechamiento de la arteria
        L.narrowTarget = 0.35 + b.phase * 0.2; L.wallHurt = true; L.banner('¡LA ARTERIA SE ESTRECHA!', 1.1); CB.Audio.sfx('warn');
        for (let i = 0; i < 3; i++) { k.fan(L, b.x - 40, b.y, Math.PI, 5, 0.9, 250, '#f7dc6f', { pinkIdx: 2 }); yield 0.7; }
        L.narrowTarget = 0.1; yield 0.8;
        for (let i = 0; i < 2 + b.phase; i++) k.homing(L, b.x - 30, b.y + (i - 1) * 40, '#f9e79f', 5);
        yield 1.0;
        k.ring(L, b.x, b.y, 12 + b.phase * 3, 200, '#f8c471', n * 0.3, { pinkEvery: 6 }); yield 0.8;
        if (b.phase >= 2) { k.beam(L, { x1: b.x, y1: b.y, ang: Math.PI, len: 1000, warn: 0.7, active: 0.6, w: 28, src: b, col: '#fcf3cf' }); yield 1.4; }
        n++;
      }
    },
    draw(ctx, b, t) {
      const A = CB.Art, r = b.r;
      for (let i = 0; i < 5; i++) { const a = i * 1.26 + t * 0.3; A.blob(ctx, b.x + Math.cos(a) * r * 0.5, b.y + Math.sin(a) * r * 0.45, r * 0.55, r * 0.5, t + i, b.flash > 0 ? '#fff' : (i % 2 ? '#f7dc6f' : '#f5b041'), 0.1); }
      A.blob(ctx, b.x, b.y, r * 0.8, r * 0.75, t, b.flash > 0 ? '#fff' : b.def.col, 0.06);
      A.face(ctx, b.x - 8, b.y - 4, r * 0.75, { mood: b.dying ? 'dizzy' : 'grin', lx: -1 });
      A.hat(ctx, 'crown', b.x, b.y - r * 0.8, r * 0.55);
      ctx.fillStyle = '#fff'; A.roundRect(ctx, b.x - 22, b.y + r * 0.55, 44, 10, 4); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 2; ctx.stroke(); // servilleta
    }
  };

  // ---------- Más jefes aéreos (rutas 5–12) ----------
  const fakeP = (body, plane, acc) => ({ skin: { body, planeCol: plane, acc, accCol: '#fff', shoe: '#222' } });

  // Isla 1 · Escuadrilla Rinovirus: tres avionetas en formación (cada fase derriba una).
  FB.g5 = {
    id: 'g5', name: 'Escuadrilla Rinovirus', title: 'Ases del estornudo', col: '#8cc068', hp: 480, r: 26, phases: [1, 0.66, 0.33],
    quote: '¡Formación en V, muchachos! ¡Al ataque!', personality: 'Tres pilotos fanfarrones que siempre vuelan juntos.',
    enc: 'Inspirada en los rinovirus, la causa más común del resfriado. Hay más de cien tipos distintos, por eso es fácil resfriarse varias veces.',
    init(b) { b.bodyOn = false; b.parts = [0, 1, 2].map((i) => ({ x: b.x, y: b.y, r: 26, hit: true, i, alive: true, fireT: 1 + i * 0.6 })); },
    *ai(b, L) {
      const k = K(); let n = 0;
      while (true) {
        const form = n % 3; b.v.form = form; yield 2.2;
        for (const p of b.parts) if (p.alive) k.fan(L, p.x - 20, p.y, Math.PI, 3, 0.4 + b.phase * 0.15, 260, '#b7d98b', { pinkIdx: p.i === 1 ? 1 : -1 });
        yield 0.8;
        if (n % 2) { const p = b.parts.find((q) => q.alive); if (p) { p.dive = 1.2; CB.Audio.sfx('dash'); } yield 1.2; }
        n++;
      }
    },
    onPhase(b) { const p = b.parts.find((q) => q.alive); if (p) { p.alive = false; p.hit = false; CB.FX.explosion(p.x, p.y, 50, '#8cc068'); } },
    tick(b, L, dt) {
      const cx = L.camX + 740, alive = b.parts.filter((p) => p.alive);
      alive.forEach((p, j) => {
        let tx, ty;
        if (b.v.form === 0) { tx = cx - Math.abs(j - 1) * 70; ty = 270 + (j - 1) * 90; }
        else if (b.v.form === 1) { const a = b.t * 1.6 + j * 2.09; tx = cx - 40 + Math.cos(a) * 110; ty = 270 + Math.sin(a) * 120; }
        else { tx = cx - j * 30; ty = 140 + j * 130 + Math.sin(b.t * 2 + j) * 30; }
        if (p.dive > 0) { p.dive -= dt; tx = L.player.x + 30; ty = L.player.y; }
        p.x = U.lerp(p.x, tx, Math.min(1, dt * (p.dive > 0 ? 2.2 : 3))); p.y = U.lerp(p.y, ty, Math.min(1, dt * 3));
      });
      b.x = alive.length ? alive[0].x : b.x; b.y = alive.length ? alive[0].y : b.y;
    },
    draw(ctx, b, t) {
      for (const p of b.parts) { if (!p.alive) continue; ctx.save(); ctx.translate(p.x, p.y); ctx.scale(-0.9, 0.9); CB.drawPlane(ctx, fakeP(b.flash > 0 ? '#fff' : '#a3c45a', ['#4f7a3a', '#6b8f3a', '#3f6a2a'][p.i], 'captain'), 0, 0, { t: t + p.i, bank: Math.sin(t * 2 + p.i) * 0.15 }); ctx.restore(); CB.Art.spikes(ctx, p.x + 6, p.y - 12, 9, 7, 5, t, CB.Art.INK, '#c6e09a'); }
    }
  };

  // Isla 1 · Estreptococo Encadenado: una cadena de cocos que serpentea; la cabeza recibe más daño.
  FB.g6 = {
    id: 'g6', name: 'Estreptococo Encadenado', title: 'La cadena de la garganta', col: '#5d8ec7', hp: 540, r: 28, phases: [1, 0.5],
    quote: '¡Somos muchos, pero pensamos como uno!', personality: 'Ordenado y testarudo: nunca rompe la fila.',
    enc: 'Los estreptococos son bacterias esféricas que se agrupan en cadenas. Streptococcus pyogenes causa la faringitis estreptocócica, que sí se trata con antibióticos.',
    init(b) { b.bodyOn = false; b.v.trail = []; b.parts = []; for (let i = 0; i < 8; i++) b.parts.push({ x: b.x, y: b.y, r: i === 0 ? 28 : 20, hit: true, head: i === 0 }); },
    onHit(b, L, d, kind, part) { return part && part.head ? d * 1.6 : d * 0.5; },
    *ai(b, L) {
      const k = K(); let n = 0;
      while (true) {
        yield 1.4;
        const h = b.parts[0]; k.fan(L, h.x - 20, h.y, k.aimAng(L, h.x, h.y), 3 + b.phase * 2, 0.5, 280, '#85c1e9', { pinkIdx: 1 }); yield 0.7;
        for (let i = 2; i < b.parts.length; i += 2) { const p = b.parts[i]; k.fan(L, p.x, p.y, k.aimAng(L, p.x, p.y), 1, 0, 220, '#aed6f1'); }
        yield 1.0; n++;
      }
    },
    tick(b, L, dt) {
      const h = b.parts[0], a = b.t * (1.2 + b.phase * 0.4);
      h.x = L.camX + 640 + Math.cos(a) * 220; h.y = 270 + Math.sin(a * 2) * 150;
      b.v.trail.unshift({ x: h.x, y: h.y }); if (b.v.trail.length > 120) b.v.trail.pop();
      for (let i = 1; i < b.parts.length; i++) { const q = b.v.trail[Math.min(b.v.trail.length - 1, i * 7)]; b.parts[i].x = q.x; b.parts[i].y = q.y; }
      b.x = h.x; b.y = h.y;
    },
    draw(ctx, b, t) {
      for (let i = b.parts.length - 1; i >= 0; i--) { const p = b.parts[i]; CB.Art.blob(ctx, p.x, p.y, p.r, p.r, t + i, b.flash > 0 ? '#fff' : (i % 2 ? '#6fa8dc' : '#5d8ec7'), 0.04); if (p.head) { CB.Art.face(ctx, p.x - 4, p.y, p.r * 0.85, { mood: b.dying ? 'dizzy' : 'angry', lx: -1 }); CB.Art.hat(ctx, 'bowler', p.x, p.y - p.r * 0.85, p.r * 0.9, '#2b2b2b'); } }
    }
  };

  // Isla 2 · Neumococo Capsulado: su cápsula es un escudo que se regenera.
  FB.g7 = {
    id: 'g7', name: 'Neumococo Capsulado', title: 'El escondido de los alvéolos', col: '#4f7fbf', hp: 680, r: 46, phases: [1, 0.55],
    quote: 'Mi cápsula es mi capa invisible. ¡No me verás venir!', personality: 'Reservado y defensivo; ataca desde su burbuja.',
    shieldName: 'CÁPSULA', customShield: true,
    enc: 'Streptococcus pneumoniae tiene una cápsula de azúcares que lo ayuda a escapar de los fagocitos. Las vacunas antineumocócicas enseñan al cuerpo a reconocer esas cápsulas.',
    init(b) { b.shieldMax = b.shield = 70; b.v.regen = 0; },
    *ai(b, L) {
      const k = K(); let n = 0;
      while (true) {
        k.toward(b, L.camX + U.rand(640, 800), U.rand(150, 390), 1.8); yield 1.0;
        for (let i = 0; i < 2; i++) { k.fan(L, b.x - 30, b.y - 14, k.aimAng(L, b.x, b.y), 2, 0.25, 300, '#85c1e9'); k.fan(L, b.x - 30, b.y + 14, k.aimAng(L, b.x, b.y), 2, 0.25, 300, '#85c1e9', { pinkIdx: 0 }); yield 0.45; }
        k.cluster(L, b.x - 20, b.y, -260, 0, '#aed6f1'); yield 0.8;
        if (b.phase >= 1) { k.ring(L, b.x, b.y, 14, 200, '#d6eaf8', n * 0.3, { pinkEvery: 7 }); yield 0.8; }
        n++;
      }
    },
    tick(b, L, dt) { if (b.shield <= 0) { b.v.regen += dt; if (b.v.regen > 6 - b.phase) { b.v.regen = 0; b.shieldMax = b.shield = 60 + b.phase * 25; CB.Audio.sfx('shield'); L.banner('¡LA CÁPSULA SE REGENERA!', 1); } } },
    draw(ctx, b, t) {
      const r = b.r;
      for (const dx of [-r * 0.5, r * 0.5]) CB.Art.blob(ctx, b.x + dx, b.y, r * 0.7, r * 0.82, t + dx, b.flash > 0 ? '#fff' : b.def.col, 0.04);
      CB.Art.face(ctx, b.x - r * 0.45, b.y, r * 0.6, { mood: b.dying ? 'dizzy' : 'smug', lx: -1 }); CB.Art.face(ctx, b.x + r * 0.5, b.y, r * 0.55, { mood: b.dying ? 'dizzy' : 'happy', lx: -1 });
      if (b.shield > 0) { ctx.globalAlpha = 0.35 + Math.sin(t * 5) * 0.1; ctx.fillStyle = '#d6eaf8'; ctx.beginPath(); ctx.ellipse(b.x, b.y, r * 1.6, r * 1.25, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.stroke(); ctx.setLineDash([]); }
    }
  };

  // Isla 2 · Esquizonte Rex: crece en cada fase y estalla soltando enjambres de merozoítos.
  FB.g8 = {
    id: 'g8', name: 'Esquizonte Rex', title: 'El glóbulo a punto de estallar', col: '#d64541', hp: 760, r: 50, phases: [1, 0.66, 0.33],
    quote: 'Uno se vuelve dieciséis... ¡y dieciséis se vuelven legión!', personality: 'Impaciente y explosivo.',
    enc: 'El esquizonte es la fase de Plasmodium que se multiplica dentro del glóbulo rojo hasta romperlo y liberar merozoítos. El bazo ayuda a retirar los glóbulos infectados.',
    *ai(b, L) {
      const k = K(); let n = 0;
      while (true) {
        k.toward(b, L.camX + U.rand(650, 800), U.rand(160, 380), 1.4); yield 1.1;
        b.setPose('swell', 0.8); CB.Audio.sfx('warn'); yield 0.8;
        for (let i = 0; i < 3 + b.phase * 2; i++) { const e = L.spawnEnemy('worm_fly', b.x - 20, b.y + U.rand(-40, 40), { beh: 'wave', vx: -230, amp: 40, freq: 4, ph: i, dive: i % 2 === 0, hp: 4 }); e.active = true; }
        k.ring(L, b.x, b.y, 10 + b.phase * 4, 190, '#e6b0aa', n * 0.4, { pinkEvery: 5 }); CB.FX.explosion(b.x, b.y, 40, '#d64541'); yield 1.2;
        k.fan(L, b.x - 30, b.y, k.aimAng(L, b.x, b.y), 5, 0.6, 290, '#c39bd3', { pinkIdx: 2 }); yield 0.9; n++;
      }
    },
    draw(ctx, b, t) {
      const r = b.r * (1 + b.phase * 0.18) * (b.pose === 'swell' ? 1 + Math.sin(t * 30) * 0.05 + 0.1 : 1);
      ctx.fillStyle = b.flash > 0 ? '#fff' : b.def.col; ctx.beginPath(); ctx.ellipse(b.x, b.y, r * 1.15, r, 0, 0, TAU); ctx.fill(); CB.Art.volume(ctx, b.x, b.y, r); ctx.strokeStyle = CB.Art.INK; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.fillStyle = '#b07cc6'; for (let i = 0; i < 6 + b.phase * 4; i++) { const a = i * 2.4 + t * 0.5; ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * r * 0.6 * ((i % 3) / 3 + 0.4), b.y + Math.sin(a) * r * 0.55 * ((i % 3) / 3 + 0.4), 6, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = CB.Art.INK; ctx.lineWidth = 2; for (let i = 0; i < b.phase * 2; i++) { ctx.beginPath(); ctx.moveTo(b.x + r * 0.2 * i, b.y - r); ctx.lineTo(b.x + r * 0.1 * i - 8, b.y - r * 0.6); ctx.lineTo(b.x + r * 0.15 * i + 4, b.y - r * 0.3); ctx.stroke(); }
      CB.Art.face(ctx, b.x - 6, b.y - 4, r * 0.7, { mood: b.dying ? 'dizzy' : (b.pose === 'swell' ? 'scared' : 'grin'), lx: -1 });
    }
  };

  // Isla 3 · Tormenta de Citocinas: espirales de proyectiles (bullet hell) que giran.
  FB.g9 = {
    id: 'g9', name: 'Tormenta de Citocinas', title: 'El remolino de la inflamación', col: '#f39c12', hp: 980, r: 58, phases: [1, 0.6, 0.3],
    quote: '¡Más alarmas! ¡Más señales! ¡Que todo se inflame!', personality: 'Caótica y ruidosa; no sabe cuándo parar.',
    enc: 'Las citocinas son mensajeros del sistema inmune. En infecciones graves como la sepsis pueden liberarse en exceso ("tormenta de citocinas") y dañar los órganos.',
    *ai(b, L) {
      const k = K(); let n = 0;
      while (true) {
        k.toward(b, L.camX + 720, 270, 1.4); yield 0.8;
        for (let i = 0; i < 14 + b.phase * 4; i++) { const a = b.t * (2.2 + b.phase * 0.5); for (let j = 0; j < 2 + b.phase; j++) { const aa = a + j * (Math.PI * 2 / (2 + b.phase)); L.eShot({ x: b.x, y: b.y, vx: Math.cos(aa) * 210, vy: Math.sin(aa) * 210, r: 8, col: '#f8c471', kind: 'spike', pink: i % 7 === 0 && j === 0 }); } yield 0.12; }
        yield 0.6;
        k.toward(b, L.camX + U.rand(600, 800), U.rand(150, 390), 2); yield 0.6;
        for (let i = 0; i < 3; i++) K().homing(L, b.x, b.y, '#f39c12', 4); yield 1.0; n++;
      }
    },
    draw(ctx, b, t) {
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(t * 2);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; CB.Art.star(ctx, Math.cos(a) * b.r, Math.sin(a) * b.r, 16, 8, 6, i % 2 ? '#f5b041' : '#e67e22'); }
      ctx.restore();
      CB.Art.blob(ctx, b.x, b.y, b.r * 0.75, b.r * 0.75, t * 2, b.flash > 0 ? '#fff' : b.def.col, 0.15, 6);
      CB.Art.face(ctx, b.x, b.y, b.r * 0.6, { mood: b.dying ? 'dizzy' : 'grin', lx: -1 });
    }
  };

  // Isla 3 · Meningococos Gemelos: dos diplococos que giran unidos por un rayo; no cruces el rayo.
  FB.g10 = {
    id: 'g10', name: 'Meningococos Gemelos', title: 'Siempre en pareja', col: '#d98880', hp: 1050, r: 30, phases: [1, 0.6, 0.3],
    quote: '¡Donde va uno, va el otro! ¡Y en medio, tú!', personality: 'Inseparables; terminan las frases del otro.',
    enc: 'Neisseria meningitidis es un diplococo: al microscopio se ve en parejas. Puede causar meningitis, una emergencia médica; existen vacunas.',
    init(b) { b.bodyOn = false; b.parts = [{ x: b.x, y: b.y - 60, r: 30, hit: true }, { x: b.x, y: b.y + 60, r: 30, hit: true }]; b.v.ang = 0; b.v.dist = 90; b.v.tether = false; },
    *ai(b, L) {
      const k = K(); let n = 0;
      while (true) {
        b.v.tether = false; yield 1.0;
        for (const p of b.parts) k.fan(L, p.x, p.y, k.aimAng(L, p.x, p.y), 3, 0.4, 270, '#f5b7b1', { pinkIdx: 1 });
        yield 0.8;
        L.banner('¡RAYO GEMELO!', 0.9); CB.Audio.sfx('laser'); b.v.tether = true; b.v.dist = 90; yield 3.2 - b.phase * 0.4;
        b.v.tether = false; yield 0.6; n++;
      }
    },
    tick(b, L, dt) {
      b.v.ang += dt * (b.v.tether ? 1.6 + b.phase * 0.5 : 0.8);
      b.v.dist = U.lerp(b.v.dist, b.v.tether ? 170 + Math.sin(b.t * 2) * 30 : 80, Math.min(1, dt * 2));
      const cx = L.camX + 640, cy = 270;
      b.parts[0].x = cx + Math.cos(b.v.ang) * b.v.dist; b.parts[0].y = cy + Math.sin(b.v.ang) * b.v.dist;
      b.parts[1].x = cx - Math.cos(b.v.ang) * b.v.dist; b.parts[1].y = cy - Math.sin(b.v.ang) * b.v.dist;
      b.x = cx; b.y = cy;
      const P = L.player;
      if (b.v.tether && L.state === 'play' && U.segDist(P.cx, P.cy, b.parts[0].x, b.parts[0].y, b.parts[1].x, b.parts[1].y) < 10) P.hurt();
    },
    draw(ctx, b, t) {
      const [p, q] = b.parts;
      if (b.v.tether) { ctx.strokeStyle = '#1a1008'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(p.x, p.y); for (let i = 1; i < 8; i++) ctx.lineTo(U.lerp(p.x, q.x, i / 8) + U.rand(-8, 8), U.lerp(p.y, q.y, i / 8) + U.rand(-8, 8)); ctx.lineTo(q.x, q.y); ctx.stroke(); ctx.strokeStyle = '#fff6c8'; ctx.lineWidth = 4; ctx.stroke(); }
      for (const [o, i] of [[p, 0], [q, 1]]) { ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(i ? 0.3 : -0.3); CB.Art.blob(ctx, 0, 0, o.r * 0.9, o.r * 1.1, t + i, b.flash > 0 ? '#fff' : b.def.col, 0.05); ctx.restore(); CB.Art.face(ctx, o.x, o.y, o.r * 0.75, { mood: b.dying ? 'dizzy' : (b.v.tether ? 'grin' : 'angry'), lx: -1 }); }
    }
  };

  // Isla 4 · Blasto Rey: inunda el vaso con blastos inmaduros.
  FB.g11 = {
    id: 'g11', name: 'Blasto Rey', title: 'Monarca de la médula', col: '#d98880', hp: 1150, r: 60, phases: [1, 0.6, 0.3],
    quote: '¿Madurar? ¿Para qué? ¡Somos más si nos quedamos así!', personality: 'Inmaduro y rodeado de súbditos idénticos.',
    enc: 'En la leucemia, la médula ósea fabrica muchísimos blastos (células sanguíneas inmaduras) que no maduran ni funcionan bien y desplazan a las células sanas.',
    *ai(b, L) {
      const k = K(); let n = 0;
      while (true) {
        k.toward(b, L.camX + U.rand(660, 800), U.rand(170, 370), 1.5); yield 0.9;
        for (let w = 0; w < 2 + b.phase; w++) { const y0 = U.rand(130, 410); for (let i = 0; i < 5; i++) { const e = L.spawnEnemy('blast_walk', b.x - 30 - i * 40, y0, { beh: 'wave', vx: -200 - b.phase * 40, amp: 25, freq: 3, ph: i, hp: 3 }); e.active = true; e.baseY = y0; } yield 0.6; }
        k.fan(L, b.x - 40, b.y, k.aimAng(L, b.x, b.y), 5 + b.phase, 0.7, 290, '#e6b0aa', { pinkIdx: 2 }); yield 0.8;
        if (b.phase >= 1) { k.beam(L, { x1: b.x, y1: b.y, ang: Math.PI + (n % 2 ? 0.35 : -0.35), len: 1000, sweep: n % 2 ? -0.7 : 0.7, warn: 0.8, active: 0.8, w: 24, src: b, col: '#fadbd8' }); yield 1.7; }
        n++;
      }
    },
    draw(ctx, b, t) { CB.drawLook(ctx, 'blast', b.x, b.y, b.r, t, b.flash > 0 ? '#fff' : b.def.col, { mood: b.dying ? 'dizzy' : 'grin', dir: -1, legs: false }); CB.Art.hat(ctx, 'crown', b.x, b.y - b.r * 0.9, b.r * 0.6); }
  };

  // Isla 4 · Émbolo Errante: coágulo viajero que rebota por todo el vaso a gran velocidad.
  FB.g12 = {
    id: 'g12', name: 'Émbolo Errante', title: 'El viajero que tapa caminos', col: '#922b21', hp: 1250, r: 46, phases: [1, 0.6, 0.3],
    quote: '¡Voy a donde me lleve la corriente... y me quedaré atascado en ti!', personality: 'Inquieto e imparable; nunca se queda quieto.',
    enc: 'Un émbolo es un coágulo u otro material que viaja por la sangre hasta tapar un vaso más estrecho. En la arteria pulmonar causa una embolia pulmonar, que es una emergencia.',
    noFollow: true,
    init(b) { b.follow = 0; b.v.vx = -320; b.v.vy = 240; },
    *ai(b, L) {
      const k = K(); let n = 0;
      while (true) {
        yield 1.6 - b.phase * 0.3;
        k.ring(L, b.x, b.y, 8 + b.phase * 3, 200, '#cd6155', n * 0.4, { pinkEvery: 5 });
        if (n % 2) for (let i = 0; i < 2; i++) { const e = L.spawnEnemy('clot_fly', b.x, b.y, { beh: 'wave', vx: -150, vy: U.rand(-80, 80), hp: 6, r: 14 }); e.active = true; }
        n++;
      }
    },
    tick(b, L, dt) {
      const sp = 1 + b.phase * 0.25;
      b.x += b.v.vx * sp * dt; b.y += b.v.vy * sp * dt;
      const minX = L.camX + 260, maxX = L.camX + W - b.r - 10, top = L.wallTop() + b.r, bot = L.wallBot() - b.r;
      const bump = () => { CB.FX.shake(5, 0.15); CB.Audio.sfx('land'); CB.FX.puff(b.x, b.y, 18, '#cd6155'); };
      if (b.x < minX) { b.x = minX; b.v.vx = Math.abs(b.v.vx); bump(); } if (b.x > maxX) { b.x = maxX; b.v.vx = -Math.abs(b.v.vx); bump(); }
      if (b.y < top) { b.y = top; b.v.vy = Math.abs(b.v.vy); bump(); } if (b.y > bot) { b.y = bot; b.v.vy = -Math.abs(b.v.vy); bump(); }
    },
    draw(ctx, b, t) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(t * 3 * Math.sign(b.v.vx || 1)); ctx.translate(-b.x, -b.y); CB.drawLook(ctx, 'clot', b.x, b.y, b.r, t, b.flash > 0 ? '#fff' : b.def.col, { mood: b.dying ? 'dizzy' : 'grin', dir: -1 }); ctx.restore(); }
  };

  // ---------- Tipos de vaso: colores y regla especial ----------
  CB.VESSELS = {
    artery:    { name: 'Arteria', sky: ['#c0392b', '#5e0f0f'], far: '#9b2323', mid: '#7b1a1a', wall: '#d65c5c', wallTop: '#f5a3a3', rule: 'Arteria: cada latido te empuja hacia atrás.' },
    vein:      { name: 'Vena', sky: ['#6b2147', '#2c0a1d'], far: '#7d3c5c', mid: '#5b2c4f', wall: '#9b5b7b', wallTop: '#c48aa8', rule: 'Vena: cruza las válvulas cuando estén abiertas.' },
    capillary: { name: 'Capilar', sky: ['#e8818a', '#9b3b4a'], far: '#d46a75', mid: '#b04a58', wall: '#e8a0a8', wallTop: '#fbd3d8', narrow: 0.28, rule: 'Capilar: es estrecho y los glóbulos rojos (aliados) bloquean tus disparos.' },
    lymph:     { name: 'Vaso linfático', sky: ['#e9d9a0', '#a8935a'], far: '#d6c27c', mid: '#b8a35e', wall: '#e8d9a8', wallTop: '#fff3cc', rule: 'Vaso linfático: los linfocitos aliados te ayudan disparando anticuerpos.' }
  };

  // ---------- Escena de vuelo ----------
  class FlightScene extends CB.LevelScene {
    constructor(c) { super(c); this.isFlight = true; this.isBoss = false; }
    enter() {
      const def = this.def;
      if (this.lvl) { CB.Audio.play(this.boss ? 'boss' : 'flight'); return; }
      this.D = CB.stageDifficulty(def.id);
      const vein = def.vessel === 'vein', V = CB.VESSELS[def.vessel] || CB.VESSELS.artery;
      this.V = V;
      const th = Object.assign({}, CB.THEMES.blood, { fx: def.vessel === 'lymph' ? 'lymph' : 'blood', name: V.name, sky: V.sky, far: V.far, mid: V.mid, wall: V.wall, wallTop: V.wallTop });
      const decorItems = []; for (let x = 0; x < 6000; x += 220 + Math.random() * 200) decorItems.push({ x, y: 120 + Math.random() * 280, s: 16 + Math.random() * 14 });
      this.lvl = { len: 1e7, solids: [], movers: [], hazards: [], spawns: [], coins: [], antigens: [], drippers: [], crushers: [], theme: th, organ: CB.ORGANS.sangre, decor: [{ kind: 'vessels', f: 0.3, col: th.far, items: decorItems }], core: null, flight: true, vein };
      const lv = this.lvl;
      this.solids = lv.solids; this.movers = lv.movers; this.hazards = lv.hazards; this.antigens = lv.antigens; this.drippers = lv.drippers; this.crushers = lv.crushers; this.core = null;
      this.minX = -1e9; this.maxX = 1e9; this.camX = 0; this.scrollV = 0; this.baseScroll = 150 + this.D * 40;
      this.enemies = []; this.pShots = []; this.eShots = []; this.beams = []; this.warns = []; this.floorHaz = []; this.temps = [];
      this.fog = 0; this.fogTarget = 0; this.bannerTxt = null; this.narrowBase = V.narrow || 0; this.narrow = this.narrowBase; this.narrowTarget = 0; this.wallHurt = false; this.valves = []; this.allyT = 4;
      this.stats = { time: 0, hits: 0, parries: 0, ex: 0, supers: 0, coins: 0, kills: 0 };
      this.pinkN = 0;
      this.player = new PlanePlayer(170, 270, this);
      const P = this.player;
      this.initMatchup();
      if (P.special === 'memory' && CB.Save.isCleared(def.id)) P.meter = 200;
      this.duration = Math.round(48 + this.D * 26);
      this.waves = this.genWaves(); this.wi = 0; this.ft = 0;
      // 5 monedas ATP repartidas por la ruta
      const rng = U.rng(U.hash(def.id) + 77);
      this.coins = lv.coins = [0, 1, 2, 3, 4].map((i) => { const id = def.id + '_c' + i, ts = this.duration * (i + 0.7) / 5.6; return { id, x: this.baseScroll * ts + W + 40, y: 130 + rng() * 280, taken: CB.Save.data.coins[id] }; });
      this.state = 'intro'; this.stateT = 0; this.paused = false; this.pauseSel = 0;
      P.frozen = true;
      this.setupInjection();
      CB.Audio.play('flight'); CB.Audio.sfx('ready');
      CB.Save.data.lastIsland = (CB.islandOf(def.id) || { id: 1 }).id;
    }
    // La jeringa inyecta el avioncito en horizontal
    setupInjection() { const P = this.player; this.inj = { x: 250, y: 270, ang: 0, rel: 1.0, done: false }; P.hold = true; P.hidden = true; P.x = 290; P.y = 270; }
    releaseInjection() { super.releaseInjection(); this.player.vy = 0; this.player.vx = 420; }
    drawInjection(ctx) { if (this.inj) { this.inj.x = this.camX + 250; } super.drawInjection(ctx); }
    introTime() { return 1.8; }
    parried(P, x, y) { super.parried(P, x, y); P.vy = -160; }
    wallTop() { return 64 + this.narrow * 110; }
    wallBot() { return 476 - this.narrow * 110; }
    progress() { return this.boss ? 0.85 + 0.15 * (1 - this.boss.frac) : U.clamp(this.ft / this.duration, 0, 1) * 0.85; }
    genWaves() {
      const def = this.def, D = this.D, rng = U.rng(U.hash(def.id) + 5);
      const pool = CB.ENEMY_POOLS[def.cat] || CB.ENEMY_POOLS.viral;
      const air = pool.air.slice(); if (!air.length) air.push('virus_fly');
      const kinds = ['line', 'sine', 'v', 'dive', 'turret', 'clot', 'pink', 'sine', 'circle', 'zigzag', 'dive', 'v'];
      if (def.vessel === 'vein') kinds.push('valve', 'valve', 'valve');
      if (def.vessel === 'capillary') kinds.push('convoy', 'convoy', 'convoy');
      const out = []; let t = 2.5;
      while (t < this.duration) {
        out.push({ t, k: kinds[Math.floor(rng() * kinds.length)], y: 120 + rng() * 300, n: 3 + Math.floor(rng() * (2 + D * 3)), type: air[Math.floor(rng() * air.length)], turret: pool.turret[0], r: rng() });
        t += 2.8 - D * 1.0 + rng() * 1.3;
      }
      return out;
    }
    spawnWave(w) {
      const x0 = this.camX + W + 50, sp = -(170 + this.D * 90), D = this.D;
      const base = CB.ENEMY_TYPES[w.type].hp;
      const E = (type, x, y, o) => { const e = this.spawnEnemy(type, x, y, Object.assign({ beh: 'wave', hp: Math.max(3, base * 0.6) }, o)); e.active = true; e.baseY = y; return e; };
      const yy = U.clamp(w.y, this.wallTop() + 60, this.wallBot() - 60);
      switch (w.k) {
        case 'line': for (let i = 0; i < w.n; i++) E(w.type, x0 + i * 60, yy, { vx: sp, shoot: i === 0 && D > 0.25 }); break;
        case 'sine': for (let i = 0; i < w.n; i++) E(w.type, x0 + i * 55, yy, { vx: sp, amp: 70, freq: 3, ph: i * 0.6 }); break;
        case 'v': for (let i = 0; i < 5; i++) E(w.type, x0 + Math.abs(i - 2) * 45, U.clamp(yy + (i - 2) * 42, 100, 440), { vx: sp, shoot: i === 2 }); break;
        case 'dive': for (let i = 0; i < Math.min(4, w.n); i++) E(w.type, x0 + i * 70, i % 2 ? 100 : 440, { vx: sp * 0.7, vy: i % 2 ? 60 : -60, dive: true }); break;
        case 'turret': { const top = w.r < 0.5; const e = this.spawnEnemy(w.turret, x0, top ? this.wallTop() + 22 : this.wallBot() - 22, {}); e.active = true; e.ceiling = top; if (D > 0.4) E(w.type, x0 + 120, yy, { vx: sp, amp: 40, freq: 2 }); break; }
        case 'clot': E('clot_fly', x0, yy, { vx: -60, amp: 25, freq: 1.2, r: 28, hp: 22 + D * 20 }); break;
        case 'valve': this.valves.push({ x: x0 + 40, t: U.rand(0, 1), period: 2.6 - D * 0.5, open: 1 }); E(w.type, x0 + 220, yy, { vx: sp, amp: 30, freq: 2 }); break;
        case 'convoy': { CB.Save.markSeen('rbc_friend'); const cy = U.clamp(yy, this.wallTop() + 30, this.wallBot() - 30); for (let i = 0; i < 4; i++) { const e = this.spawnEnemy('rbc_friend', x0 + i * 52, cy, { beh: 'wave', vx: -40, amp: 6, freq: 2, ph: i }); e.active = true; e.baseY = cy; e.revealed = true; } E(w.type, x0 + 260, U.clamp(cy + (cy > 270 ? -90 : 90), 110, 430), { vx: sp, shoot: true }); break; }
        case 'circle': for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; E(w.type, x0 + 60 + Math.cos(a) * 60, U.clamp(yy + Math.sin(a) * 60, 100, 440), { vx: sp * 0.8, amp: 20, freq: 3, ph: a }); } break;
        case 'zigzag': for (let i = 0; i < w.n; i++) E(w.type, x0 + i * 70, i % 2 ? 140 : 400, { vx: sp, vy: i % 2 ? 90 : -90 }); break;
        case 'pink': for (let i = 0; i < 3; i++) this.antigens.push({ x: x0 + i * 140, y: U.clamp(yy + (i - 1) * 60, 110, 430), r: 16, t: Math.random() * 6, cd: 0 }); E(w.type, x0 + 200, yy, { vx: sp, amp: 50, freq: 2.5 }); break;
      }
    }
    // Reglas propias de cada tipo de vaso
    updateVessel(dt) {
      const P = this.player, v = this.def.vessel;
      // arteria: el latido empuja hacia atrás
      if (v === 'artery' && !this.boss && this.state === 'play') {
        const hb = CB.heartbeat(CB.time);
        if (hb > 0.7 && !this._pulsed) { this._pulsed = true; P.vx -= 260; for (let i = 0; i < 6; i++) CB.FX.add({ x: this.camX + W, y: U.rand(90, 450), vx: -900, vy: 0, life: 0.5, size: 3, col: 'rgba(255,230,220,0.8)', type: 'spark' }); }
        if (hb < 0.3) this._pulsed = false;
      }
      // vena: válvulas que se abren y se cierran
      for (const vl of this.valves) {
        vl.t += dt; const k = (vl.t % vl.period) / vl.period;
        vl.open = k < 0.55 ? 1 : k < 0.65 ? 1 - (k - 0.55) / 0.1 : k < 0.9 ? 0 : (k - 0.9) / 0.1;
        const mid = (this.wallTop() + this.wallBot()) / 2, gap = vl.open * 220;
        vl.topR = { x: vl.x - 14, y: this.wallTop(), w: 28, h: mid - gap / 2 - this.wallTop() };
        vl.botR = { x: vl.x - 14, y: mid + gap / 2, w: 28, h: this.wallBot() - (mid + gap / 2) };
        if (this.state === 'play' && !P.dead && (U.overlap(P.box, vl.topR) || U.overlap(P.box, vl.botR))) P.hurt();
      }
      this.valves = this.valves.filter((vl) => vl.x > this.camX - 80);
      // linfático: los linfocitos aliados disparan anticuerpos
      if (v === 'lymph' && this.state === 'play') {
        this.allyT -= dt;
        if (this.allyT <= 0) { this.allyT = 4.5; for (let i = 0; i < 3; i++) this.pShots.push({ x: this.camX - 10, y: 140 + i * 130, vx: 420, vy: 0, r: 9, dmg: 4, life: 3, kind: 'homing', vis: 'antibody', mark: 2, hits: new Set(), t: 0 }); CB.FX.text('¡Linfocitos aliados!', this.camX + 140, 120, '#fff6c8', 16); }
      }
    }
    startBoss() {
      const def = CB.FLIGHT_BOSSES[this.def.guardian]; if (!def) return;
      this.boss = new CB.Boss(Object.assign({}, def, { x: this.camX + W + 160, y: 270 }), this);
      this.boss.tx = this.camX + 740; this.boss.ty = 270; this.boss.follow = def.noFollow ? 0 : 1.5; this.boss.wait = 1.6;
      CB.Save.markSeen(def.id);
      this.banner(def.name.toUpperCase(), 1.8); CB.Audio.play('boss'); CB.Audio.sfx('roar');
    }
    updateCamera(dt) {
      this.scrollV = this.boss ? 0 : this.baseScroll;
      this.camX += this.scrollV * dt;
      this.narrow = U.lerp(this.narrow, Math.max(this.narrowBase, this.narrowTarget), Math.min(1, dt * 1.6));
      if (this.narrowTarget < 0.15 && this.narrow < this.narrowBase + 0.2) this.wallHurt = false;
      this.updateVessel(dt);
      if (this.state === 'play' && !this.boss) {
        this.ft += dt;
        if (this.ft > 0.5 && this.ft < 4 && !this.hinted) { this.hinted = true; this.banner('ESQUIVE = encogerte (disparo corto) · SALTO = parry', 2.4); }
        if (this.ft > 3.2 && !this.hinted2) { this.hinted2 = true; this.banner(this.V.rule, 2.6); }
        while (this.wi < this.waves.length && this.waves[this.wi].t <= this.ft) this.spawnWave(this.waves[this.wi++]);
        if ((this.ft >= this.duration && this.countAlive() === 0) || this.ft >= this.duration + 6) this.startBoss();
      }
    }
    draw(ctx) {
      const sh = CB.FX.shakeOffset(), t = CB.time, th = this.lvl.theme;
      ctx.save(); ctx.translate(sh.x, sh.y);
      CB.drawBackground(ctx, this.lvl, this.camX, t);
      this.drawLumen(ctx, t);
      ctx.save(); ctx.translate(-Math.round(this.camX), 0);
      this.drawWorld(ctx, t, th);
      ctx.restore();
      this.drawWalls(ctx, t);
      this.drawValves(ctx, t);
      ctx.restore();
      this.drawHUD(ctx, t);
      if (this.paused) this.drawPause(ctx);
    }
    drawValves(ctx, t) {
      const A = CB.Art;
      for (const vl of this.valves) {
        const x = vl.x - this.camX; if (x < -60 || x > W + 60 || !vl.topR) continue;
        for (const [r, side] of [[vl.topR, 1], [vl.botR, -1]]) {
          const tipY = side > 0 ? r.y + r.h : r.y, baseY = side > 0 ? r.y : r.y + r.h;
          ctx.fillStyle = vl.open > 0.5 ? '#c48aa8' : '#e8574a';
          ctx.beginPath(); ctx.moveTo(x - 22, baseY); ctx.quadraticCurveTo(x - 30, (baseY + tipY) / 2, x, tipY); ctx.quadraticCurveTo(x + 30, (baseY + tipY) / 2, x + 22, baseY); ctx.closePath(); ctx.fill();
          A.volume(ctx, x, (baseY + tipY) / 2, Math.abs(tipY - baseY) / 2 + 10, 0.7);
          ctx.strokeStyle = A.INK; ctx.lineWidth = 3.5; ctx.stroke();
        }
        if (vl.open < 0.3) A.text(ctx, '!', x, (vl.topR.y + vl.topR.h + vl.botR.y) / 2, 22, '#ffd84a');
      }
    }
    drawLumen(ctx) {
      // brillo central del vaso (sensación de túnel)
      const g = ctx.createLinearGradient(0, this.wallTop(), 0, this.wallBot());
      g.addColorStop(0, 'rgba(0,0,0,0.25)'); g.addColorStop(0.5, 'rgba(255,220,200,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
      ctx.fillStyle = g; ctx.fillRect(0, this.wallTop(), W, this.wallBot() - this.wallTop());
    }
    drawWalls(ctx, t) {
      const A = CB.Art, th = this.lvl.theme, hb = this.lvl.vein ? 0 : CB.heartbeat(t);
      const off = this.camX;
      for (const side of [-1, 1]) {
        const base = side < 0 ? this.wallTop() : this.wallBot();
        const edge = (x) => base + side * (-Math.sin((x + off) * 0.018) * 7 - hb * 8);
        ctx.fillStyle = th.wall; ctx.beginPath();
        ctx.moveTo(0, side < 0 ? 0 : H);
        for (let x = 0; x <= W; x += 16) ctx.lineTo(x, edge(x));
        ctx.lineTo(W, side < 0 ? 0 : H); ctx.closePath(); ctx.fill();
        // capa interna (endotelio)
        ctx.strokeStyle = th.wallTop; ctx.lineWidth = 10; ctx.beginPath(); for (let x = 0; x <= W; x += 16) ctx.lineTo(x, edge(x) - side * 6); ctx.stroke();
        ctx.strokeStyle = A.INK; ctx.lineWidth = 4; ctx.beginPath(); for (let x = 0; x <= W; x += 16) ctx.lineTo(x, edge(x)); ctx.stroke();
        // células endoteliales
        ctx.fillStyle = 'rgba(26,16,8,0.18)';
        const sp = 70, start = -((off) % sp);
        for (let x = start; x < W + sp; x += sp) { ctx.beginPath(); ctx.ellipse(x, edge(x) + side * 22, 20, 7, 0, 0, TAU); ctx.fill(); }
        // placas de grasa al estrecharse la arteria
        if (this.narrow > 0.05) { for (let x = start; x < W + sp; x += sp * 1.5) { ctx.fillStyle = '#f7dc6f'; A.blob(ctx, x, edge(x) - side * 4, 26 * this.narrow + 6, 14 * this.narrow + 4, t + x, '#f7dc6f', 0.1, 5, 2); } }
        if (this.wallHurt && this.narrow > 0.2) { ctx.strokeStyle = `rgba(232,87,74,${0.5 + Math.sin(t * 12) * 0.3})`; ctx.lineWidth = 4; ctx.beginPath(); for (let x = 0; x <= W; x += 16) ctx.lineTo(x, edge(x) - side * 3); ctx.stroke(); }
      }
    }
  }
  CB.FlightScene = FlightScene;
})(window.CB);
