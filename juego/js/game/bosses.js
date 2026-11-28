// Jefes: cada uno con nombre, diseño, fases, patrones y una mecánica propia.
// La IA usa generadores: cada "yield n" espera n segundos.
(function (CB) {
  const U = CB.U, TAU = Math.PI * 2, FLOOR = 470;
  const A = () => CB.Art;

  class Boss {
    constructor(def, L) {
      this.def = def; this.L = L; this.id = def.id;
      this.x = def.x || 740; this.y = def.y || 260; this.r = def.r || 70;
      this.maxHp = this.hp = def.hp; this.phase = 0; this.t = 0; this.flash = 0;
      this.pose = 'idle'; this.poseT = 0; this.mood = 'angry';
      this.tx = this.x; this.ty = this.y; this.follow = 3.5; this.vx = 0; this.vy = 0;
      this.parts = []; this.dying = false; this.dieT = 0; this.wait = 0.8; this.hidden = false;
      this.shield = 0; this.shieldMax = 0; this.dmgBy = { granule: 0, spread: 0, net: 0, super: 0 }; this.resist = null; this.resistT = 0;
      this.contact = true; this.scale = 1; this.v = {}; this.bodyOn = true;
      if (def.init) def.init(this, L);
      // TAMAÑO (v2.9): los jefes se ven y miden más grandes, como en Cuphead. Los que reparten piezas por la arena no.
      this.r0 = this.r; this.vk = def.vk != null ? def.vk : (this.parts.length || def.wide ? 1 : (L && CB.FlightScene && L instanceof CB.FlightScene ? 1.2 : 1.32));
      this.r = this.r0 * this.vk; if (def.ground) { this.y = 470 - this.r; this.ty = this.y; }
      this.poseAt = -9; this.hitT = 0;
      this.gen = def.ai(this, L);
    }
    get frac() { return this.hp / this.maxHp; }
    // zona de dibujo del jefe (para el post-proceso de tinta). Los que reparten piezas por la arena usan toda la pantalla.
    vbox() {
      if (this.def.wide || this.parts.length) { const cx = (this.L && this.L.camX) || 0; return { x: cx - 20, y: -20, w: CB.W + 40, h: CB.H + 40 }; }
      const r = this.r * (this.def.boxK || 2.3);
      return { x: this.x - r, y: this.y - r * 1.15, w: r * 2, h: r * 2.2 };
    }
    setPose(p, t) { if (p !== this.pose) this.poseAt = this.t; this.pose = p; this.poseT = t || 0.4; }
    targets() {
      const out = [];
      if (this.bodyOn && !this.hidden) out.push({ x: this.x, y: this.y, r: this.r * this.scale, ref: null });
      for (const p of this.parts) if (p.hit !== false && !p.dead) out.push({ x: p.x, y: p.y, r: p.r, ref: p });
      return out;
    }
    damage(d, kind, part) {
      if (this.dying || this.L.state !== 'play') return 0;
      d *= this.L.dmgK || 1; if (this.L.muFx) this.L.muFx(this.x, this.y - (this.r || 80) - 20); // ventaja / desventaja de tu célula
      if (this.def.onHit) { const r = this.def.onHit(this, this.L, d, kind, part); if (r === false) return 0; if (typeof r === 'number') d = r; }
      if (this.shield > 0) { this.shield -= d; CB.Audio.sfx('shield'); if (this.shield <= 0) { this.shield = 0; CB.FX.explosion(this.x, this.y, 60, '#d5c4a1'); CB.Audio.sfx('boom'); } return 0; }
      if (this.resist && this.resist === kind) d *= 0.4;
      this.dmgBy[kind] = (this.dmgBy[kind] || 0) + d;
      this.hp -= d; this.hitT = 0.1; if (!(this.flashCd > 0)) { this.flash = 0.05; this.flashCd = 0.16; }
      if (this.hp <= 0) { this.hp = 0; this.L.onBossDefeated(this); }
      return d;
    }
    update(dt) {
      const L = this.L; this.t += dt;
      if (this.flash > 0) this.flash -= dt;
      if (this.flashCd > 0) this.flashCd -= dt;
      if (this.hitT > 0) this.hitT -= dt;
      if (this.poseT > 0) { this.poseT -= dt; if (this.poseT <= 0) this.pose = 'idle'; }
      if (this.dying) {
        this.dieT += dt;
        if (Math.random() < 0.25 && this.dieT < 2.4) { CB.FX.explosion(this.x + U.rand(-this.r, this.r), this.y + U.rand(-this.r, this.r), U.rand(25, 50), this.def.col); CB.Audio.sfx('boom'); }
        this.y += Math.max(0, this.dieT - 1.2) * 60 * dt; return;
      }
      if (L.state !== 'play') return;
      // movimiento suave hacia el objetivo
      if (this.follow > 0) { this.x = U.lerp(this.x, this.tx, Math.min(1, dt * this.follow)); this.y = U.lerp(this.y, this.ty, Math.min(1, dt * this.follow)); }
      if (this.def.tick) this.def.tick(this, L, dt);
      // cambio de fase
      const ph = this.def.phases;
      if (this.phase < ph.length - 1 && this.frac <= ph[this.phase + 1]) {
        this.phase++;
        this.setPose('phase', 1.1); this.wait = 1.2; CB.Audio.sfx('roar'); CB.FX.shake(10, 0.6); CB.FX.flash('#fff', 0.3);
        L.banner('¡FASE ' + (this.phase + 1) + '!', 1.2);
        L.clearEnemyShots(0.5);
        if (this.def.onPhase) this.def.onPhase(this, L, this.phase);
        this.gen = this.def.ai(this, L);
      }
      if (this.wait > 0) { this.wait -= dt; return; }
      const r = this.gen.next();
      this.wait = r.done ? 0.5 : (r.value || 0);
      if (r.done) this.gen = this.def.ai(this, L);
    }
    draw(ctx) {
      ctx.save();
      if (this.dying) { ctx.translate(U.rand(-4, 4), U.rand(-4, 4)); this.mood = 'dizzy'; }
      // ANIMACIÓN (v2.9): rebote de goma, anticipación antes de atacar, estirón, golpe, transformación y KO.
      const t = this.t, A2 = CB.Art, k = t - this.poseAt, L = this.L;
      let sx = 1, sy = 1, rot = 0, ox = 0, oy = 0;
      const b0 = Math.sin(t * 6.4) * 0.028; sx += b0; sy -= b0;                         // rebote de goma
      if (this.pose !== 'idle' && this.pose !== 'phase') {
        if (k < 0.2) { const q = Math.sin(k / 0.2 * Math.PI); sx += q * 0.14; sy -= q * 0.12; }            // anticipación (se aplasta)
        else if (k < 0.42) { const q = Math.sin((k - 0.2) / 0.22 * Math.PI); sx -= q * 0.08; sy += q * 0.1; } // estirón al atacar
      }
      if (this.pose === 'phase') { ox += U.rand(-5, 5); oy += U.rand(-3, 3); rot = Math.sin(t * 38) * 0.05; const q = Math.min(1, k * 3); sx += Math.sin(q * Math.PI) * 0.2; sy -= Math.sin(q * Math.PI) * 0.12; }
      if (this.hitT > 0) { ox += U.rand(-2.5, 2.5); sx += 0.025; sy -= 0.025; }
      if (L && L.state === 'intro') { const q = Math.abs(Math.sin(t * 13)); sy += q * 0.05; sx -= q * 0.03; this.mood = 'grin'; } // risa de presentación
      if (this.dying) rot = Math.sin(this.dieT * 9) * 0.12 * Math.min(1, this.dieT);
      const r0 = this.r0, vk = this.vk, x = this.x, y = this.y, foot = y + this.r;
      A2.rich = true; A2.lidCol = this.def.lid || CB.U.tint(this.def.col || '#c9a38e', -0.12);
      CB.Ink.render(ctx, this.vbox(), (c) => {
        c.translate(x + ox, foot + oy); c.rotate(rot); c.scale(sx, sy); c.translate(-x, -foot);
        c.translate(x, y); c.scale(vk, vk); c.translate(-x, -y);
        const rr = this.r; this.r = r0;
        try { this.def.draw(c, this, t); if (!this.def.noDecals) this.decals(c, t); } finally { this.r = rr; }
      }, { flash: this.flash > 0, key: this, every: 2, ax: x + ox, ay: foot + oy, sig: this.pose + '|' + this.phase + (this.dying ? '|ko' : '') + (L && L.state === 'intro' ? '|i' : '') });
      A2.rich = false;
      if (this.shield > 0 && !this.def.customShield) {
        ctx.globalAlpha = 0.85; ctx.strokeStyle = '#1a1008'; ctx.lineWidth = 5; ctx.fillStyle = 'rgba(214,196,160,0.55)';
        ctx.beginPath(); ctx.arc(this.x, this.y, this.r * 1.25, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(26,16,8,0.4)'; ctx.lineWidth = 2;
        for (let i = 0; i < 8; i++) { const a = i * 0.8; ctx.beginPath(); ctx.arc(this.x + Math.cos(a) * this.r * 0.7, this.y + Math.sin(a) * this.r * 0.7, this.r * 0.35, 0, TAU); ctx.stroke(); }
        ctx.globalAlpha = 1;
      }
      if (this.dying && this.dieT > 0.3) {
        for (let i = 0; i < 4; i++) { const a = this.t * 4 + i * 1.57; A().star(ctx, this.x + Math.cos(a) * this.r * 0.8, this.y - this.r * 0.9 + Math.sin(a) * 12, 9, 4, 5, '#ffd84a'); }
      }
      ctx.restore();
      if (this.L && this.L.state === 'intro' && this.def.quote && !this.hidden) this.drawTaunt(ctx);
    }
    // Daño visible según la fase (como los jefes de Cuphead): curita y sudor → grietas, vapor y vena de enfado
    decals(c, t) {
      const A2 = CB.Art, r = this.r0, x = this.x, y = this.y, d = this.def.decal || {}, ph = this.dying ? 3 : this.phase;
      if (ph >= 1) {
        A2.bandage(c, x + r * (d.bx != null ? d.bx : -0.55), y + r * (d.by != null ? d.by : -0.5), r * 0.36, -0.3);
        A2.sweat(c, x + r * (d.sx != null ? d.sx : 0.7), y + r * (d.sy != null ? d.sy : -0.35) + ((t * 26) % 16), r * 0.07);
      }
      if (ph >= 2) {
        A2.crack(c, x + r * (d.cx != null ? d.cx : 0.15), y + r * (d.cy != null ? d.cy : 0.35), r * 0.5, 3);
        A2.vein(c, x + r * (d.vx != null ? d.vx : 0.5), y + r * (d.vy != null ? d.vy : -0.72), r * 0.16, t);
        A2.steam(c, x + r * (d.tx || 0), y - r * (d.ty != null ? d.ty : 1.05), r * 0.35, t);
      }
    }
    // Presentación: el jefe se ríe a carcajadas mientras aparece su tarjeta (la frase ya sale en la tarjeta del nivel)
    drawTaunt(ctx) {
      const A2 = CB.Art, k = Math.abs(Math.sin(this.t * 13));
      A2.text(ctx, '¡JA, JA, JA!', this.x + this.r * 0.55, this.y - this.r * 1.05 - k * 10, 18 + k * 3, '#ffd84a', 'center', A2.INK);
    }
  }
  CB.Boss = Boss;

  // ---------- Utilidades de ataque ----------
  const P = (L) => L.player;
  const aimAng = (L, x, y) => Math.atan2(P(L).cy - y, P(L).cx - x);
  function fan(L, x, y, ang, n, spread, spd, col, opts) {
    for (let i = 0; i < n; i++) {
      const a = ang + (n === 1 ? 0 : (i / (n - 1) - 0.5) * spread);
      L.eShot(Object.assign({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 9, col, pink: opts && opts.pinkIdx === i }, opts || {}));
    }
  }
  function ring(L, x, y, n, spd, col, off, opts) {
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + (off || 0); L.eShot(Object.assign({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 9, col, pink: opts && opts.pinkEvery && i % opts.pinkEvery === 0 }, opts || {})); }
  }
  function rain(L, n, spd, col, opts) {
    for (let i = 0; i < n; i++) { const x = U.rand(40, CB.W - 40); L.warnMark(x, 0.6); L.eShot(Object.assign({ x, y: -20 - i * 30, vx: 0, vy: 0, grav: spd, r: 10, col, delay: 0.6 + i * 0.08, kind: 'drop' }, opts || {})); }
  }
  function shock(L, x, dir, spd, col) { L.eShot({ x, y: FLOOR - 16, vx: dir * spd, vy: 0, r: 16, col: col || '#fff6e0', kind: 'shock', life: 3 }); }
  function bouncer(L, x, y, vx, col, pink) { L.eShot({ x, y, vx, vy: -200, r: 18, col, pink, kind: 'bounce', life: 7, grav: 900 }); }
  function homing(L, x, y, col, hp) { L.eShot({ x, y, vx: 0, vy: -120, r: 13, col, kind: 'homing', life: 6, hp: hp || 6, spd: 170 }); }
  function cluster(L, x, y, vx, vy, col) { L.eShot({ x, y, vx, vy, r: 13, col, kind: 'cluster', life: 0.9, split: 5 }); }
  function beam(L, o) { CB.Audio.sfx('warn'); L.beams.push(Object.assign({ t: 0, warn: 0.8, active: 0.55, w: 26, col: '#fff6c8' }, o)); }
  function toward(b, x, y, sp) { b.tx = x; b.ty = y; b.follow = sp || 3.5; }
  const sides = () => (Math.random() < 0.5 ? 220 : 740);

  // ---------- Definiciones de jefes ----------
  const B = CB.BOSSES = {};

  // ISLA 1 ─ Capitán Catarro: rinovirus marinero. Estornudos en abanico, mocos que rebotan y marineros virales.
  B.b1 = {
    id: 'b1', name: 'Capitán Catarro', title: 'Rinovirus al mando', island: 1, cat: 'viral', organ: 'nariz', theme: 'mucosa',
    col: '#8cc068', hp: 560, r: 62, x: 740, y: 230, phases: [1, 0.62, 0.3], music: 'boss',
    quote: '¡Achís! ¡Todos a bordo del tren del moco, marineros!',
    personality: 'Bravucón y teatral. Estornuda cuando se emociona.',
    enc: 'Basado en el rinovirus, la causa más común del resfriado. Se multiplica en la nariz, donde la temperatura es un poco más baja que en el resto del cuerpo.',
    *ai(b, L) {
      let k = 0;
      while (true) {
        toward(b, U.rand(560, 820), U.rand(170, 300)); yield 0.9;
        b.setPose('inhale', 0.7); CB.Audio.sfx('warn'); yield 0.7;
        b.setPose('sneeze', 0.4); CB.FX.shake(6, 0.2);
        fan(L, b.x - 40, b.y + 10, aimAng(L, b.x, b.y), 6 + b.phase * 2, 0.9, 250 + b.phase * 40, '#b7d98b', { pinkIdx: 2 }); yield 1.0;
        bouncer(L, b.x - 30, b.y, -170 - b.phase * 40, '#c6e09a', k % 2 === 0); if (b.phase > 0) bouncer(L, b.x - 30, b.y, -260, '#c6e09a'); yield 0.9;
        if (k % 2 === 0 && L.countAlive() < 3 + b.phase) { b.setPose('call', 0.5); for (let i = 0; i < 1 + b.phase; i++) L.spawnEnemy('virus_fly', b.x, b.y, { hp: 4 }).active = true; yield 0.7; }
        if (b.phase >= 1) { ring(L, b.x, b.y, 10 + b.phase * 2, 190, '#9ccc65', k * 0.3, { pinkEvery: 6 }); yield 0.9; }
        if (b.phase >= 2) { // en picada a través de la pantalla, goteando
          toward(b, b.x > 480 ? 160 : 800, 150, 1.6); for (let i = 0; i < 6; i++) { L.eShot({ x: b.x, y: b.y + 40, vx: 0, vy: 60, grav: 700, r: 9, col: '#b7d98b' }); yield 0.18; }
        }
        k++; yield 0.5 - b.phase * 0.1;
      }
    },
    draw(ctx, b, t) {
      const a = A(), r = b.r;
      const inh = b.pose === 'inhale' ? 1.12 + Math.sin(t * 40) * 0.02 : (b.pose === 'sneeze' ? 0.88 : 1);
      ctx.save(); ctx.translate(b.x, b.y + Math.sin(t * 2) * 6); ctx.scale(inh, 1 / inh);
      a.spikes(ctx, 0, 0, r, 14, 14, t * 0.4, a.INK, b.flash > 0 ? '#fff' : '#c6e09a');
      a.blob(ctx, 0, 0, r, r, t, b.flash > 0 ? '#fff' : b.def.col, 0.04);
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(Math.cos(i) * r * 0.55, Math.sin(i * 1.4) * r * 0.5, 7, 0, TAU); ctx.fill(); }
      // nariz roja
      ctx.fillStyle = '#e8574a'; ctx.beginPath(); ctx.arc(-r * 0.22, r * 0.12, r * 0.18, 0, TAU); ctx.fill(); ctx.strokeStyle = a.INK; ctx.lineWidth = 3; ctx.stroke();
      a.face(ctx, -r * 0.15, -r * 0.05, r * 0.9, { mood: b.pose === 'sneeze' ? 'hurt' : (b.dying ? 'dizzy' : (b.pose === 'inhale' ? 'scared' : 'smug')), lx: -1 });
      // bigote
      ctx.strokeStyle = a.INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-r * 0.5, r * 0.28); ctx.quadraticCurveTo(-r * 0.22, r * 0.18, -r * 0.05, r * 0.3); ctx.quadraticCurveTo(r * 0.12, r * 0.18, r * 0.2, r * 0.3); ctx.stroke();
      a.hat(ctx, 'captain', 0, -r * 0.85, r * 0.9);
      // pipa
      ctx.fillStyle = '#6b3d1f'; ctx.fillRect(-r * 0.7, r * 0.32, r * 0.35, 8); ctx.strokeRect(-r * 0.7, r * 0.32, r * 0.35, 8);
      ctx.fillRect(-r * 0.78, r * 0.18, 14, 20); ctx.strokeRect(-r * 0.78, r * 0.18, 14, 20);
      ctx.restore();
      // guantes
      const hy = b.y + 20 + Math.sin(t * 3) * 8;
      a.glove(ctx, b.x - r - 10, hy, 14, Math.PI + (b.pose === 'call' ? -0.8 : 0.2), '#fff', b.pose !== 'call');
      a.glove(ctx, b.x + r + 10, hy, 14, 0.3, '#fff', true);
    }
  };

  // ISLA 2 ─ Reina Plasmodia: se esconde dentro de glóbulos rojos (juego de los vasos) y lanza merozoítos que se dividen.
  B.b2 = {
    id: 'b2', name: 'Reina Plasmodia', title: 'Soberana de la malaria', island: 2, cat: 'parasitic', organ: 'sangre', theme: 'blood',
    col: '#b07cc6', hp: 820, r: 50, x: 740, y: 230, phases: [1, 0.6, 0.3], music: 'boss',
    quote: '¿En qué glóbulo estoy? Adivina, pequeño glóbulo blanco...',
    personality: 'Astuta y burlona. Le encanta esconderse y jugar al despiste.',
    enc: 'Inspirada en Plasmodium, el parásito de la malaria. Se multiplica dentro de los glóbulos rojos, los rompe y libera merozoítos que invaden nuevos glóbulos.',
    *ai(b, L) {
      while (true) {
        // Juego de los glóbulos
        const n = 3 + b.phase;
        b.hidden = true; b.parts = [];
        const correct = U.randi(0, n - 1);
        for (let i = 0; i < n; i++) b.parts.push({ x: b.x, y: b.y, r: 34, hx: 150 + i * (660 / (n - 1)), hy: U.rand(160, 300), real: i === correct, t: Math.random() * 6, rbc: true });
        CB.Audio.sfx('pop'); yield 0.3;
        for (let s = 0; s < 3 + b.phase; s++) { // barajar
          for (const p of b.parts) { p.hx = U.rand(130, 830); p.hy = U.rand(140, 320); }
          yield 0.9 - b.phase * 0.15;
        }
        b.v.reveal = 4.5 - b.phase * 0.8; b.v.revealed = false;
        while (b.v.reveal > 0 && !b.v.revealed) { yield 0.25; b.v.reveal -= 0.25; if (Math.random() < 0.18 + b.phase * 0.08) { const p = U.pick(b.parts.filter((q) => !q.dead)); if (p) fan(L, p.x, p.y, aimAng(L, p.x, p.y), 1, 0, 260, '#d64541'); } }
        const real = b.parts.find((p) => p.real) || b.parts[0];
        b.x = b.tx = real.x; b.y = b.ty = real.y; b.hidden = false; b.parts = [];
        b.setPose('burst', 0.5); CB.FX.explosion(b.x, b.y, 50, '#d64541'); CB.Audio.sfx('roar'); yield 0.5;
        for (let i = 0; i < 2 + b.phase; i++) { const a = aimAng(L, b.x, b.y) + (i - 1) * 0.35; cluster(L, b.x, b.y, Math.cos(a) * 280, Math.sin(a) * 280, '#c39bd3'); yield 0.35; }
        if (b.phase >= 1) { toward(b, P(L).x < 480 ? 800 : 160, 380, 2.2); yield 0.8; fan(L, b.x, b.y, aimAng(L, b.x, b.y), 3, 0.3, 330, '#b07cc6', { pinkIdx: 1 }); yield 0.6; }
        if (b.phase >= 2) { ring(L, b.x, b.y, 14, 210, '#d7bde2', b.t, { pinkEvery: 7 }); yield 0.7; toward(b, U.rand(300, 660), 160, 3); yield 0.6; }
        toward(b, U.rand(500, 800), U.rand(180, 260)); yield 1.0 - b.phase * 0.2;
      }
    },
    tick(b, L, dt) { for (const p of b.parts) { p.t += dt; p.x = U.lerp(p.x, p.hx, Math.min(1, dt * 4)); p.y = U.lerp(p.y, p.hy + Math.sin(p.t * 2) * 8, Math.min(1, dt * 4)); } },
    onHit(b, L, d, kind, part) {
      if (part && part.rbc) {
        if (part.real) { b.v.revealed = true; return d * 1.5; }
        part.dead = true; CB.FX.explosion(part.x, part.y, 30, '#d64541'); CB.Audio.sfx('pop');
        b.parts = b.parts.filter((p) => p !== part);
        cluster(L, part.x, part.y, 0, -120, '#e6b0aa');
        return false;
      }
    },
    draw(ctx, b, t) {
      const a = A();
      for (const p of b.parts) { CB.drawLook(ctx, 'rbc', p.x, p.y, p.r, p.t, '#d64541', { hidden: false, flash: false }); if (p.real && b.v.reveal < 1.2 && Math.sin(t * 20) > 0) { ctx.fillStyle = '#b07cc6'; ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, TAU); ctx.fill(); } }
      if (b.hidden) return;
      const r = b.r;
      ctx.save(); ctx.translate(b.x, b.y);
      // cola ondulante
      ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i < 10; i++) ctx.lineTo(i * 8, r * 0.6 + i * 6 + Math.sin(t * 6 - i * 0.7) * 8);
      ctx.strokeStyle = a.INK; ctx.lineWidth = 16; ctx.stroke(); ctx.strokeStyle = b.def.col; ctx.lineWidth = 10; ctx.stroke();
      // cuerpo en lágrima
      ctx.fillStyle = b.flash > 0 ? '#fff' : b.def.col; ctx.beginPath(); ctx.moveTo(0, -r * 1.2); ctx.bezierCurveTo(r * 1.2, -r * 0.2, r * 0.9, r, 0, r); ctx.bezierCurveTo(-r * 0.9, r, -r * 1.2, -r * 0.2, 0, -r * 1.2); ctx.fill(); a.volume(ctx, 0, 0, r); ctx.strokeStyle = a.INK; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.fillStyle = 'rgba(80,30,100,0.45)'; ctx.beginPath(); ctx.arc(r * 0.2, r * 0.35, r * 0.22, 0, TAU); ctx.fill();
      a.face(ctx, -r * 0.05, -r * 0.05, r * 0.8, { mood: b.dying ? 'dizzy' : (b.pose === 'burst' ? 'grin' : 'smug'), lx: -1 });
      // pestañas
      ctx.strokeStyle = a.INK; ctx.lineWidth = 2; for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-r * 0.05 + sx * r * 0.24 + (i - 1) * 4, -r * 0.33); ctx.lineTo(-r * 0.05 + sx * r * 0.24 + (i - 1) * 7, -r * 0.45); ctx.stroke(); }
      a.hat(ctx, 'crown', 0, -r * 0.95, r * 0.9);
      ctx.restore();
      a.glove(ctx, b.x - r - 8, b.y + 10 + Math.sin(t * 3) * 6, 12, Math.PI - 0.3, '#f5eef8');
    }
  };

  // ISLA 2 ─ Lord Tisis: bacilo aristócrata. Golpes de bastón con ondas, tos en nube y escudo de granuloma.
  B.b3 = {
    id: 'b3', name: 'Lord Tisis', title: 'El inquilino que nunca se va', island: 2, cat: 'bacterial', organ: 'pulmon', theme: 'lung',
    col: '#8fb3d9', hp: 980, r: 58, x: 760, y: FLOOR - 58, ground: true, phases: [1, 0.6, 0.3], music: 'boss',
    shieldName: 'GRANULOMA',
    quote: 'Mi querido glóbulo, tengo todo el tiempo del mundo. Literalmente.',
    personality: 'Elegante, lento y paciente. Se encierra en su fortaleza cuando se siente amenazado.',
    enc: 'Basado en Mycobacterium tuberculosis, una bacteria de crecimiento lento con una pared cerosa muy resistente. El cuerpo la encierra en granulomas, pero puede sobrevivir allí durante años.',
    *ai(b, L) {
      let k = 0;
      while (true) {
        // camina hacia una posición
        toward(b, U.rand(300, 820), FLOOR - b.r, 1.2); yield 1.2;
        b.setPose('cane', 0.6); yield 0.55; CB.FX.shake(9, 0.3); CB.Audio.sfx('boom');
        shock(L, b.x - 40, -1, 300 + b.phase * 60); if (b.phase >= 1) shock(L, b.x + 40, 1, 300 + b.phase * 60); yield 0.9;
        b.setPose('cough', 0.6); yield 0.4;
        for (let i = 0; i < 3; i++) L.eShot({ x: b.x - 30, y: b.y - 30, vx: Math.cos(aimAng(L, b.x, b.y) + (i - 1) * 0.3) * 160, vy: Math.sin(aimAng(L, b.x, b.y) + (i - 1) * 0.3) * 160, r: 20, col: 'rgba(210,220,230,0.8)', kind: 'cloud', life: 2.4 });
        yield 0.8;
        if (b.phase >= 1 && k % 2 === 0) { // granuloma: escudo + bacilos aliados
          b.shieldMax = b.shield = 70 + b.phase * 30; b.setPose('shield', 1); CB.Audio.sfx('shield');
          for (let i = 0; i < 2; i++) { const e = L.spawnEnemy('bact_walk', b.x + (i ? 60 : -60), FLOOR - 40, { hp: 8, dir: i ? 1 : -1 }); e.active = true; }
          let tt = 0; while (b.shield > 0 && tt < 6) { yield 0.5; tt += 0.5; if (tt % 1.5 === 0) fan(L, b.x, b.y - 20, aimAng(L, b.x, b.y), 3, 0.5, 220, '#aed6f1', { pinkIdx: 1 }); }
          b.shield = 0;
        }
        if (b.phase >= 2) { b.vy = -900; b.v.jump = true; b.follow = 0; yield 1.0; }
        ring(L, b.x, b.y - 10, 8 + b.phase * 3, 200, '#aed6f1', k * 0.4, { pinkEvery: 5 }); yield 0.9;
        k++;
      }
    },
    tick(b, L, dt) {
      if (b.v.jump) {
        b.vy += 2000 * dt; b.y += b.vy * dt; b.x = U.lerp(b.x, P(L).x, dt * 1.5);
        if (b.y >= FLOOR - b.r) { b.y = FLOOR - b.r; b.v.jump = false; b.follow = 1.2; b.tx = b.x; b.ty = b.y; CB.FX.shake(14, 0.4); CB.Audio.sfx('bigboom'); shock(L, b.x - 50, -1, 420); shock(L, b.x + 50, 1, 420); }
      }
    },
    draw(ctx, b, t) {
      const a = A(), r = b.r, walk = Math.abs(b.tx - b.x) > 5;
      ctx.save(); ctx.translate(b.x, b.y);
      // piernas
      const ph = walk ? Math.sin(t * 8) : 0;
      a.hose(ctx, -r * 0.4, r * 0.4, -r * 0.4 + ph * 10, r - 4, 4, 7, '#2c3e50'); a.hose(ctx, r * 0.4, r * 0.4, r * 0.4 - ph * 10, r - 4, -4, 7, '#2c3e50');
      a.shoe(ctx, -r * 0.4 + ph * 10, r + 4, -1, '#111'); a.shoe(ctx, r * 0.4 - ph * 10, r + 4, -1, '#111');
      // cuerpo bacilo vertical con capa cerosa
      ctx.fillStyle = '#d5c4a1'; a.roundRect(ctx, -r * 0.82, -r * 1.12, r * 1.64, r * 1.84, r * 0.8); ctx.fill(); ctx.strokeStyle = a.INK; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = b.flash > 0 ? '#fff' : b.def.col; a.roundRect(ctx, -r * 0.7, -r, r * 1.4, r * 1.6, r * 0.7); ctx.fill(); a.volume(ctx, 0, -r * 0.2, r); ctx.stroke();
      // chaleco
      ctx.fillStyle = '#7b241c'; ctx.beginPath(); ctx.moveTo(-r * 0.45, r * 0.05); ctx.lineTo(0, r * 0.5); ctx.lineTo(r * 0.45, r * 0.05); ctx.lineTo(r * 0.45, r * 0.5); ctx.lineTo(-r * 0.45, r * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
      a.face(ctx, -r * 0.1, -r * 0.45, r * 0.75, { mood: b.dying ? 'dizzy' : (b.pose === 'cough' ? 'hurt' : (b.pose === 'cane' ? 'angry' : 'smug')), lx: -1 });
      // monóculo
      ctx.strokeStyle = '#d4ac0d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-r * 0.32, -r * 0.5, r * 0.2, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-r * 0.32, -r * 0.3); ctx.lineTo(-r * 0.4, r * 0.1); ctx.stroke();
      a.hat(ctx, 'tophat', 0, -r * 1.05, r * 0.85);
      ctx.restore();
      // bastón
      const up = b.pose === 'cane' && b.poseT > 0.2;
      const cx = b.x - r - 14, cy = b.y + (up ? -60 : 10);
      ctx.strokeStyle = a.INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx - 4, cy + r + 10); ctx.stroke();
      ctx.strokeStyle = '#6e2c00'; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = '#d4ac0d'; ctx.beginPath(); ctx.arc(cx, cy, 8, 0, TAU); ctx.fill(); ctx.strokeStyle = a.INK; ctx.lineWidth = 2; ctx.stroke();
      a.glove(ctx, cx + 4, cy + 12, 12, Math.PI, '#fff', true);
    }
  };

  // ISLA 3 ─ Hidra Resistente: tres cabezas; se vuelve RESISTENTE al arma que más usas (¡cambia de arma!).
  B.b4 = {
    id: 'b4', name: 'Hidra Resistente', title: 'La superbacteria de tres cabezas', island: 3, cat: 'bacterial', organ: 'piel', theme: 'skin',
    col: '#5d8ec7', hp: 1150, r: 64, x: 740, y: 300, phases: [1, 0.6, 0.3], music: 'boss',
    quote: '¿Antibióticos? ¡Ja! Ya conocemos ese truco.',
    personality: 'Tres cabezas que discuten entre sí. Aprenden de tus ataques.',
    enc: 'Representa la resistencia a los antibióticos: las bacterias que sobreviven a un tratamiento transmiten esa resistencia. En el juego, la Hidra se adapta al arma que más usas.',
    init(b) { b.v.heads = [0, 1, 2].map((i) => ({ ang: -2.0 + i * 0.6, x: 0, y: 0, r: 30, hit: true, open: 0 })); b.parts = b.v.heads; },
    *ai(b, L) {
      let k = 0;
      while (true) {
        toward(b, U.rand(620, 820), U.rand(260, 330), 2); yield 0.7;
        for (let i = 0; i < 3; i++) { const h = b.v.heads[(k + i) % 3]; h.open = 0.4; fan(L, h.x, h.y, aimAng(L, h.x, h.y), 1 + b.phase, 0.25, 300, '#85c1e9', { pinkIdx: i === 1 ? 0 : -1 }); yield 0.35 - b.phase * 0.05; }
        yield 0.5;
        // láser de la cabeza central
        const h = b.v.heads[1]; h.open = 1.4;
        const ang = aimAng(L, h.x, h.y);
        beam(L, { x1: h.x, y1: h.y, ang, len: 1200, sweep: b.phase >= 2 ? (Math.random() < 0.5 ? -0.5 : 0.5) : 0, src: h, col: '#d6eaf8' });
        if (b.phase >= 2) beam(L, { x1: b.v.heads[0].x, y1: b.v.heads[0].y, ang: ang - 0.5, len: 1200, sweep: 0.3, src: b.v.heads[0], col: '#d6eaf8' });
        yield 1.5;
        if (b.phase >= 1 && k % 2 === 0 && L.countAlive() < 4) { for (let i = 0; i < 2; i++) L.spawnEnemy('bact_charge', 880, FLOOR - 30, { hp: 8 }).active = true; yield 0.6; }
        ring(L, b.x, b.y, 10, 210, '#aed6f1', k * 0.5, { pinkEvery: 5 }); yield 0.8;
        k++;
      }
    },
    tick(b, L, dt) {
      b.v.heads.forEach((h, i) => { h.ang = -2.3 + i * 0.75 + Math.sin(b.t * 2 + i) * 0.12; h.x = b.x + Math.cos(h.ang) * b.r * 1.7; h.y = b.y + Math.sin(h.ang) * b.r * 1.7; if (h.open > 0) h.open -= dt; });
      b.resistT -= dt;
      if (b.resistT <= 0) {
        b.resistT = 9;
        const best = Object.keys(b.dmgBy).filter((k) => k !== 'super').sort((x, y) => b.dmgBy[y] - b.dmgBy[x])[0];
        if (b.dmgBy[best] > 30) { b.resist = best; for (const k in b.dmgBy) b.dmgBy[k] = 0; L.banner('¡RESISTENTE A ' + { granule: 'GRÁNULOS', spread: 'ENZIMAS', net: 'RED NET' }[best] + '!', 1.6); CB.Audio.sfx('shield'); }
      }
    },
    draw(ctx, b, t) {
      const a = A(), r = b.r;
      for (const h of b.v.heads) { a.hose(ctx, b.x, b.y, h.x, h.y, 20 * Math.sin(t * 2 + h.ang), 18, b.def.col); }
      ctx.save(); ctx.translate(b.x, b.y);
      ctx.strokeStyle = a.INK; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(r * 0.8, i * 10 - 10); for (let k = 0; k < 6; k++) ctx.lineTo(r * 0.8 + k * 9, i * 10 - 10 + Math.sin(t * 12 + k + i) * 5); ctx.stroke(); }
      ctx.fillStyle = b.flash > 0 ? '#fff' : b.def.col; a.roundRect(ctx, -r * 1.1, -r * 0.7, r * 2.2, r * 1.4, r * 0.7); ctx.fill(); a.volume(ctx, 0, 0, r * 1.1); ctx.strokeStyle = a.INK; ctx.lineWidth = 3.5; ctx.stroke();
      // placas de "armadura"
      ctx.fillStyle = '#34495e'; for (let i = -1; i <= 1; i++) { a.roundRect(ctx, i * r * 0.6 - 16, -r * 0.65, 32, r * 1.3, 10); ctx.fill(); ctx.stroke(); }
      ctx.restore();
      b.v.heads.forEach((h, i) => {
        ctx.save(); ctx.translate(h.x, h.y);
        ctx.fillStyle = b.flash > 0 ? '#fff' : ['#5d8ec7', '#4a7bb8', '#6a9ad0'][i]; ctx.beginPath(); ctx.ellipse(0, 0, h.r * 1.15, h.r * 0.9, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = a.INK; ctx.lineWidth = 3; ctx.stroke();
        a.face(ctx, -h.r * 0.2, -h.r * 0.15, h.r * 0.8, { mood: b.dying ? 'dizzy' : (h.open > 0 ? 'angry' : ['smug', 'angry', 'happy'][i]), lx: -1 });
        if (h.open > 0) { ctx.fillStyle = '#5b1010'; ctx.beginPath(); ctx.ellipse(-h.r * 0.2, h.r * 0.45, h.r * 0.35, h.r * 0.2, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
        ctx.restore();
      });
      if (b.resist) {
        const lab = { granule: 'GRÁNULOS', spread: 'ENZIMAS', net: 'RED NET' }[b.resist];
        a.panel(ctx, b.x - 80, b.y + r + 16, 160, 30, '#d6eaf8', 8); a.text(ctx, '🛡 ' + lab, b.x, b.y + r + 32, 16, a.INK, 'center', false);
      }
    }
  };

  // ISLA 3 ─ Conde Séptico: nube de tormenta inflamatoria. El suelo se "inflama": hay que subir a las plataformas.
  B.b5 = {
    id: 'b5', name: 'Conde Séptico', title: 'La tormenta que no se calma', island: 3, cat: 'inflammatory', organ: 'sangre', theme: 'blood',
    col: '#c0392b', hp: 1200, r: 70, x: 480, y: 130, phases: [1, 0.6, 0.3], music: 'boss', plats: [[90, 340, 190], [385, 300, 190], [680, 340, 190]],
    quote: '¡Más fiebre! ¡Más inflamación! ¡Que tiemble todo el cuerpo!',
    personality: 'Exagerado y caótico. Cuanto más le pegas, más se descontrola.',
    enc: 'Representa la sepsis: una respuesta del cuerpo a una infección tan desregulada que inflama y daña los propios órganos. No es un microbio, sino una reacción descontrolada.',
    *ai(b, L) {
      let k = 0;
      while (true) {
        toward(b, U.rand(200, 760), U.rand(100, 150), 2); yield 0.7;
        rain(L, 6 + b.phase * 3, 650, '#f5b041', { pinkIdx: 0 }); yield 1.2;
        // suelo inflamado
        const half = b.phase >= 2 ? (k % 2 ? 'L' : 'R') : 'all';
        L.floorHazard(half === 'L' ? 0 : half === 'R' ? 480 : 0, half === 'all' ? CB.W : 480, 1.1, 2.2);
        b.setPose('storm', 1); CB.Audio.sfx('warn'); yield 1.4;
        for (let i = 0; i < 2 + b.phase; i++) { const x = P(L).x + U.rand(-80, 80); beam(L, { x1: x, y1: 0, ang: Math.PI / 2, len: 600, warn: 0.7, active: 0.35, w: 30, col: '#fff6c8', lightning: true }); yield 0.45; }
        yield 0.6;
        if (b.phase >= 1) { for (let i = 0; i < 2; i++) homing(L, b.x + (i ? 50 : -50), b.y + 30, '#f39c12', 5); yield 0.8; }
        ring(L, b.x, b.y, 12 + b.phase * 2, 180, '#f8c471', k * 0.3, { pinkEvery: 6 }); yield 0.9;
        k++;
      }
    },
    draw(ctx, b, t) {
      const a = A(), r = b.r;
      ctx.save(); ctx.translate(b.x, b.y + Math.sin(t * 2) * 5);
      const c = b.flash > 0 ? '#fff' : (b.pose === 'storm' ? '#e74c3c' : b.def.col);
      for (let i = 0; i < 6; i++) { const a2 = i / 6 * TAU; a.blob(ctx, Math.cos(a2) * r * 0.75, Math.sin(a2) * r * 0.35, r * 0.5, r * 0.45, t + i, c, 0.06); }
      a.blob(ctx, 0, 0, r, r * 0.7, t, c, 0.05);
      // termómetro de fiebre
      ctx.fillStyle = '#fff'; a.roundRect(ctx, r * 0.9, -r * 0.6, 14, r * 0.9, 7); ctx.fill(); ctx.strokeStyle = a.INK; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#e74c3c'; ctx.fillRect(r * 0.9 + 4, -r * 0.6 + r * 0.9 * (1 - (1 - b.frac) * 0.8) - 4, 6, r * 0.9 * (1 - b.frac) * 0.8 + 4); ctx.beginPath(); ctx.arc(r * 0.9 + 7, r * 0.33, 10, 0, TAU); ctx.fill(); ctx.stroke();
      a.face(ctx, 0, -r * 0.05, r * 0.9, { mood: b.dying ? 'dizzy' : (b.pose === 'storm' ? 'grin' : 'angry'), lx: (P(b.L).x - b.x) / 500 });
      // bigote de conde
      ctx.strokeStyle = a.INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-r * 0.45, r * 0.12); ctx.quadraticCurveTo(-r * 0.2, r * 0.25, 0, r * 0.12); ctx.quadraticCurveTo(r * 0.2, r * 0.25, r * 0.45, r * 0.12); ctx.stroke();
      a.hat(ctx, 'tophat', 0, -r * 0.6, r * 0.7, '#4a0e0e');
      ctx.restore();
      // rayos decorativos
      if (b.pose === 'storm' && Math.random() < 0.4) { ctx.strokeStyle = '#fff6c8'; ctx.lineWidth = 3; ctx.beginPath(); let x = b.x + U.rand(-r, r), y = b.y + r * 0.5; ctx.moveTo(x, y); for (let i = 0; i < 4; i++) { x += U.rand(-20, 20); y += 25; ctx.lineTo(x, y); } ctx.stroke(); }
    }
  };

  // ISLA 3 ─ Lyssa la Furiosa: virus en forma de bala. Embestidas de pared a pared, burbujas de espuma y saltos aplastantes.
  B.b6 = {
    id: 'b6', name: 'Lyssa la Furiosa', title: 'Viajera de los nervios', island: 3, cat: 'viral', organ: 'nervio', theme: 'neuron',
    col: '#a04000', hp: 1250, r: 52, x: 760, y: FLOOR - 52, ground: true, phases: [1, 0.6, 0.3], music: 'boss', plats: [[180, 330, 160], [620, 330, 160]],
    quote: '¡GRRR! ¡Nadie me detiene cuando corro por los nervios!',
    personality: 'Impulsiva y muy veloz. Corre antes de pensar.',
    enc: 'Basada en el virus de la rabia, que tiene forma de bala y viaja por los nervios hasta el cerebro. Es prevenible con vacunación, incluso después de una mordedura sospechosa.',
    *ai(b, L) {
      while (true) {
        // embestida
        const n = 1 + (b.phase >= 1 ? 1 : 0);
        for (let i = 0; i < n; i++) {
          b.v.dir = P(L).x < b.x ? -1 : 1; b.setPose('wind', 0.6); CB.Audio.sfx('warn'); yield 0.6 - b.phase * 0.1;
          b.v.charge = true; b.follow = 0; CB.Audio.sfx('dash');
          while (b.v.charge) yield 0.05;
          yield 0.3;
        }
        // burbujas de espuma
        b.setPose('foam', 0.6);
        for (let i = 0; i < 5 + b.phase * 2; i++) L.eShot({ x: b.x + U.rand(-30, 30), y: b.y - 20, vx: U.rand(-140, 140), vy: U.rand(-160, -60), r: 12, col: 'rgba(240,248,255,0.9)', kind: 'bubble', life: 4, pink: i % 4 === 0 });
        yield 1.0;
        // salto aplastante
        if (b.phase >= 1) { b.v.jump = true; b.vy = -1050; b.follow = 0; while (b.v.jump) yield 0.05; yield 0.4; }
        if (b.phase >= 2) { b.setPose('howl', 0.7); ring(L, b.x, b.y - 20, 16, 230, '#e59866', b.t, { pinkEvery: 8 }); yield 0.5; ring(L, b.x, b.y - 20, 16, 230, '#e59866', b.t + 0.2); yield 0.7; }
        fan(L, b.x, b.y - 10, aimAng(L, b.x, b.y), 5, 0.6, 290, '#e59866', { pinkIdx: 2 }); yield 0.8;
      }
    },
    tick(b, L, dt) {
      if (b.v.charge) {
        b.x += b.v.dir * (720 + b.phase * 140) * dt; b.y = FLOOR - b.r;
        if (Math.random() < 0.5) CB.FX.puff(b.x - b.v.dir * b.r, FLOOR - 5, 10, '#f3e7cf');
        if (b.x < b.r + 10 || b.x > CB.W - b.r - 10) { b.x = U.clamp(b.x, b.r + 10, CB.W - b.r - 10); b.v.charge = false; b.tx = b.x; b.ty = b.y; b.follow = 3; CB.FX.shake(10, 0.3); CB.Audio.sfx('boom'); fan(L, b.x, b.y, b.v.dir > 0 ? Math.PI : 0, 3 + b.phase, 1.0, 260, '#e59866'); }
      }
      if (b.v.jump) {
        b.vy += 2200 * dt; b.y += b.vy * dt; b.x = U.lerp(b.x, P(L).x, dt * 2);
        if (b.y >= FLOOR - b.r && b.vy > 0) { b.y = FLOOR - b.r; b.v.jump = false; b.tx = b.x; b.ty = b.y; b.follow = 3; CB.FX.shake(14, 0.4); CB.Audio.sfx('bigboom'); shock(L, b.x - 40, -1, 460); shock(L, b.x + 40, 1, 460); }
      }
    },
    draw(ctx, b, t) {
      const a = A(), r = b.r, dir = b.v.dir || -1;
      ctx.save(); ctx.translate(b.x, b.y);
      if (b.pose === 'wind') ctx.translate(U.rand(-3, 3), 0);
      ctx.scale(-dir, 1);
      // patas
      const ph = b.v.charge ? Math.sin(t * 30) : Math.sin(t * 4) * 0.3;
      for (const lx of [-r * 0.6, r * 0.5]) { a.hose(ctx, lx, r * 0.4, lx + ph * 12, r, 3, 6, '#6e2c00'); a.shoe(ctx, lx + ph * 12, r + 6, -1, '#2b1a0e'); }
      // cuerpo bala: plano atrás, redondo adelante
      ctx.fillStyle = b.flash > 0 ? '#fff' : b.def.col; ctx.beginPath(); ctx.moveTo(r * 1.1, -r * 0.6); ctx.lineTo(-r * 0.4, -r * 0.6); ctx.arc(-r * 0.4, 0, r * 0.6, -Math.PI / 2, Math.PI / 2, true); ctx.lineTo(r * 1.1, r * 0.6); ctx.closePath(); ctx.fill(); a.volume(ctx, 0, 0, r * 1.1); ctx.strokeStyle = a.INK; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.strokeStyle = 'rgba(26,16,8,0.3)'; ctx.lineWidth = 2; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-r * 0.3 + i * r * 0.25, -r * 0.6); ctx.lineTo(-r * 0.3 + i * r * 0.25, r * 0.6); ctx.stroke(); }
      // espículas
      for (let i = 0; i < 7; i++) { ctx.strokeStyle = a.INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-r * 0.3 + i * r * 0.22, -r * 0.6); ctx.lineTo(-r * 0.3 + i * r * 0.22, -r * 0.82); ctx.stroke(); }
      ctx.save(); ctx.scale(-1, 1);
      a.face(ctx, r * 0.45, -r * 0.08, r * 0.75, { mood: b.dying ? 'dizzy' : 'angry', lx: 1 });
      ctx.restore();
      // colmillos y espuma
      ctx.fillStyle = '#fff'; for (const fx of [-r * 0.65, -r * 0.4]) { ctx.beginPath(); ctx.moveTo(fx, r * 0.22); ctx.lineTo(fx + 6, r * 0.42); ctx.lineTo(fx + 12, r * 0.22); ctx.fill(); ctx.strokeStyle = a.INK; ctx.lineWidth = 2; ctx.stroke(); }
      if (b.pose === 'foam' || b.pose === 'howl') { for (let i = 0; i < 4; i++) { ctx.fillStyle = '#f8f9f9'; ctx.beginPath(); ctx.arc(-r * 0.9 + i * 8, r * 0.4 + Math.sin(t * 10 + i) * 3, 6, 0, TAU); ctx.fill(); ctx.stroke(); } }
      ctx.restore();
    }
  };

  // ISLA 4 ─ Coloso Mitótico: masa tumoral que se DIVIDE en 2 y luego en 4 cuerpos (mitosis descontrolada).
  B.b7 = {
    id: 'b7', name: 'El Coloso Mitótico', title: 'División sin control', island: 4, cat: 'tumor', organ: 'medula', theme: 'marrow',
    col: '#a569bd', hp: 1450, r: 80, x: 720, y: FLOOR - 80, phases: [1, 0.66, 0.33], music: 'boss',
    quote: 'Uno... dos... cuatro... ¡nadie me dijo cuándo parar!',
    personality: 'Torpe, enorme e imparable. Se multiplica cuando lo presionas.',
    enc: 'Representa un tumor maligno: células propias que se dividen una y otra vez sin respetar las señales de "alto". El cáncer no es contagioso ni una infección.',
    init(b) { b.bodyOn = false; b.parts = [{ x: b.x, y: b.y, r: 80, vx: 0, vy: 0, t: 0, ground: true }]; },
    *ai(b, L) {
      let k = 0;
      while (true) {
        const alive = b.parts.filter((p) => !p.dead);
        const hopper = alive[k % alive.length];
        if (hopper) { hopper.vy = -700 - Math.random() * 200; hopper.vx = U.clamp((P(L).x - hopper.x) * 1.2, -420, 420); hopper.ground = false; hopper.pose = 'jump'; }
        yield 0.9 - b.phase * 0.15;
        for (const p of alive) if (p !== hopper && Math.random() < 0.6) fan(L, p.x, p.y - p.r * 0.3, aimAng(L, p.x, p.y), 1 + b.phase, 0.3, 250, '#d2b4de', { pinkIdx: 0 });
        yield 0.6;
        if (k % 3 === 2) { const p = U.pick(alive); bouncer(L, p.x, p.y - p.r, P(L).x < p.x ? -220 : 220, '#bb8fce', true); yield 0.4; }
        if (b.phase >= 2 && k % 4 === 3 && L.countAlive() < 3) { L.spawnEnemy('tumor_split', U.pick(alive).x, FLOOR - 40, { hp: 8 }).active = true; }
        k++; yield 0.3;
      }
    },
    onPhase(b, L) { // mitosis
      const nw = [];
      for (const p of b.parts) { if (p.dead) continue; const r = p.r * 0.74; nw.push({ x: p.x - r * 0.6, y: p.y, r, vx: -260, vy: -500, t: 0, ground: false }, { x: p.x + r * 0.6, y: p.y, r, vx: 260, vy: -500, t: 0, ground: false }); CB.FX.explosion(p.x, p.y, 70, '#d2b4de'); }
      b.parts = nw; L.banner('¡MITOSIS!', 1.2);
    },
    tick(b, L, dt) {
      let sx = 0;
      for (const p of b.parts) {
        p.t += dt;
        if (!p.ground) { p.vy += 1700 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.x < p.r) { p.x = p.r; p.vx = Math.abs(p.vx); } if (p.x > CB.W - p.r) { p.x = CB.W - p.r; p.vx = -Math.abs(p.vx); } if (p.y >= FLOOR - p.r) { p.y = FLOOR - p.r; p.ground = true; p.vx = 0; p.pose = 'land'; p.squash = 0.4; CB.FX.shake(p.r / 8, 0.25); CB.Audio.sfx('boom'); if (p.r > 45) { shock(L, p.x - p.r, -1, 320); shock(L, p.x + p.r, 1, 320); } } }
        if (p.squash > 0) p.squash -= dt;
        sx += p.x;
      }
      b.x = sx / Math.max(1, b.parts.length); b.y = FLOOR - 80;
    },
    draw(ctx, b, t) {
      for (const p of b.parts) {
        ctx.save(); ctx.translate(p.x, p.y);
        const s = p.squash > 0 ? 1 + p.squash * 0.6 : (p.ground ? 1 : 0.9);
        ctx.scale(s, 1 / s); ctx.translate(-p.x, -p.y);
        CB.drawLook(ctx, 'tumor', p.x, p.y, p.r, p.t + p.x * 0.01, b.flash > 0 ? '#fff' : b.def.col, { mood: b.dying ? 'dizzy' : (p.ground ? 'angry' : 'grin'), dir: P(b.L).x < p.x ? -1 : 1, legs: false });
        ctx.restore();
        if (p.r > 60) A().hat(ctx, 'crown', p.x, p.y - p.r * 0.95, p.r * 0.5);
      }
    }
  };

  // ISLA 4 ─ Lupina la Desorientada: célula inmune confundida. Te imita como un espejo y ataca las plataformas (tejido propio).
  B.b8 = {
    id: 'b8', name: 'Lupina la Desorientada', title: 'La defensa que olvidó a quién defender', island: 4, cat: 'autoimmune', organ: 'rinon', theme: 'kidney',
    col: '#f4d03f', hp: 1350, r: 48, x: 700, y: 220, phases: [1, 0.6, 0.3], music: 'boss', plats: [[110, 340, 170], [395, 260, 170], [680, 340, 170]],
    quote: '¿Tú eres el enemigo? ¿O lo soy yo? ¿O es esa plataforma?',
    personality: 'Confundida pero muy poderosa. Copia lo que ve.',
    enc: 'Representa la autoinmunidad, como en el lupus: el sistema inmune pierde la "tolerancia" y ataca tejidos sanos. Por eso dispara contra el propio escenario.',
    *ai(b, L) {
      let k = 0;
      while (true) {
        // espejo: se coloca en el lado opuesto y repite tus disparos
        b.v.mirror = 3.5; b.setPose('mirror', 0.5); yield 3.5;
        b.v.mirror = 0;
        // ataca plataformas (tejido propio)
        const plats = L.solids.filter((s) => s.plat && !s.disabled);
        if (plats.length) { const s = U.pick(plats); b.setPose('point', 0.8); beam(L, { x1: b.x, y1: b.y, ang: Math.atan2(s.y - b.y, s.x + s.w / 2 - b.x), len: 900, warn: 0.6, active: 0.3, w: 22, col: '#f9e79f', onFire: () => { s.disabled = 4.5; CB.FX.explosion(s.x + s.w / 2, s.y, 40, '#f9e79f'); } }); yield 1.1; }
        toward(b, U.rand(150, 810), U.rand(140, 260), 6); CB.FX.puff(b.x, b.y, 30, '#f9e79f'); yield 0.5;
        if (b.phase >= 1) { for (let i = 0; i < 2 + b.phase; i++) homing(L, b.x, b.y, '#f7dc6f', 4); yield 0.8; }
        fan(L, b.x, b.y, aimAng(L, b.x, b.y), 5 + b.phase, 0.8, 270, '#f7dc6f', { pinkIdx: 2, kind: 'dart' }); yield 0.8;
        if (b.phase >= 2) { b.v.dir = P(L).x < b.x ? -1 : 1; toward(b, b.v.dir < 0 ? 80 : 880, P(L).cy, 2.5); for (let i = 0; i < 6; i++) { ring(L, b.x, b.y, 6, 200, '#f9e79f', i * 0.5); yield 0.22; } }
        k++; yield 0.4;
      }
    },
    tick(b, L, dt) {
      if (b.v.mirror > 0) {
        b.v.mirror -= dt;
        const p = P(L); b.tx = CB.W - p.x; b.ty = U.clamp(p.cy - 120, 110, 330); b.follow = 5;
        if (CB.Input.down('shoot') || CB.Input.autofire) { b.v.mt = (b.v.mt || 0) - dt; if (b.v.mt <= 0) { b.v.mt = 0.45 - b.phase * 0.08; const a = aimAng(L, b.x, b.y); L.eShot({ x: b.x, y: b.y, vx: Math.cos(a) * 330, vy: Math.sin(a) * 330, r: 8, col: '#f7dc6f', kind: 'dart' }); } }
      }
    },
    draw(ctx, b, t) {
      const a = A(), r = b.r;
      ctx.save(); ctx.translate(b.x, b.y + Math.sin(t * 3) * 5);
      if (b.v.mirror > 0) { ctx.globalAlpha = 0.25; a.blob(ctx, 0, 0, r * 1.4, r * 1.4, t, '#fff', 0.1); ctx.globalAlpha = 1; }
      a.blob(ctx, 0, 0, r, r, t, b.flash > 0 ? '#fff' : b.def.col, 0.07);
      ctx.globalAlpha = 0.5; ctx.fillStyle = '#7d6608'; ctx.beginPath(); ctx.arc(r * 0.25, r * 0.25, r * 0.4, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      a.face(ctx, -r * 0.1, -r * 0.05, r * 0.85, { mood: b.dying ? 'dead' : (b.pose === 'point' ? 'angry' : 'dizzy') });
      // anticuerpos como cabello
      for (let i = -2; i <= 2; i++) { const x = i * r * 0.32, y = -r * 0.9 + Math.abs(i) * 6; ctx.strokeStyle = a.INK; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 10); ctx.moveTo(x, y - 10); ctx.lineTo(x - 7, y - 18); ctx.moveTo(x, y - 10); ctx.lineTo(x + 7, y - 18); ctx.stroke(); ctx.strokeStyle = '#f9e79f'; ctx.lineWidth = 3; ctx.stroke(); }
      // signos de interrogación
      a.text(ctx, '?', r * 0.9, -r * 0.9 + Math.sin(t * 4) * 5, 26, '#f9e79f');
      ctx.restore();
      a.glove(ctx, b.x - r - 6, b.y + 6, 12, b.pose === 'point' ? Math.atan2(260 - b.y, -1) : Math.PI - 0.4, '#fff', b.pose !== 'point');
      a.glove(ctx, b.x + r + 6, b.y + 6, 12, 0.4, '#fff', true);
    }
  };

  // ISLA 4 ─ La Gran Maraña: ovillo de proteínas. Niebla del olvido, placas que caen y se quedan, y tentáculos-láser.
  B.b9 = {
    id: 'b9', name: 'La Gran Maraña', title: 'Señora de los ovillos', island: 4, cat: 'neuro', organ: 'cerebro', theme: 'brain',
    col: '#85929e', hp: 1450, r: 70, x: 480, y: 170, phases: [1, 0.6, 0.3], music: 'boss',
    quote: '¿Quién eres? ¿Ya nos vimos? Mmm... lo olvidé.',
    personality: 'Lenta, nebulosa y olvidadiza. Llena el escenario de obstáculos.',
    enc: 'Inspirada en las enfermedades neurodegenerativas: proteínas mal plegadas (como beta-amiloide y tau) se acumulan y alteran a las neuronas. No son infecciones.',
    *ai(b, L) {
      let k = 0;
      while (true) {
        toward(b, U.rand(260, 700), U.rand(130, 200), 1.5); yield 1.0;
        // placas que caen y quedan como obstáculo temporal
        for (let i = 0; i < 2 + b.phase; i++) { const x = U.rand(60, 900); L.warnMark(x, 0.8); L.eShot({ x, y: -40, vx: 0, vy: 0, grav: 900, r: 26, col: '#aab7b8', kind: 'plaque', delay: 0.8 + i * 0.25, life: 5 }); }
        yield 1.3;
        for (let i = 0; i < 3 + b.phase; i++) { homing(L, b.x + U.rand(-40, 40), b.y + 30, '#99a3a4', 3); yield 0.25; }
        yield 0.6;
        // tentáculo-láser que barre
        beam(L, { x1: b.x, y1: b.y, ang: Math.PI * (k % 2 ? 0.15 : 0.85), len: 1100, sweep: k % 2 ? 0.75 : -0.75, warn: 0.9, active: 0.9, w: 24, src: b, col: '#d5dbdb' }); yield 2.0;
        if (b.phase >= 2) { rain(L, 8, 600, '#aab7b8'); yield 1.0; }
        fan(L, b.x, b.y, aimAng(L, b.x, b.y), 4 + b.phase, 0.7, 240, '#bfc9ca', { pinkIdx: 1 }); yield 0.8;
        k++;
      }
    },
    onPhase(b, L, ph) { if (ph >= 1) L.fogTarget = ph === 1 ? 0.75 : 0.9; },
    draw(ctx, b, t) {
      const a = A(), r = b.r;
      ctx.save(); ctx.translate(b.x, b.y);
      ctx.lineCap = 'round';
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) { const an = i / 60 * TAU * 3 + t * (k % 2 ? 0.6 : -0.5) + k; const rr = r * (0.55 + 0.45 * Math.sin(i * 0.9 + k * 2 + t)); ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr * 0.85); }
        ctx.strokeStyle = a.INK; ctx.lineWidth = 11; ctx.stroke(); ctx.strokeStyle = b.flash > 0 ? '#fff' : ['#85929e', '#99a3a4', '#aab7b8', '#7f8c8d'][k]; ctx.lineWidth = 6; ctx.stroke();
      }
      // tentáculos
      for (let i = 0; i < 5; i++) { const an = Math.PI * 0.2 + i * 0.15 * Math.PI; a.hose(ctx, Math.cos(an) * r * 0.6, Math.sin(an) * r * 0.6, Math.cos(an) * r * 1.4 + Math.sin(t * 2 + i) * 10, Math.sin(an) * r * 1.5, 15 * Math.sin(t + i), 6, '#99a3a4'); }
      a.blob(ctx, 0, 0, r * 0.5, r * 0.45, t, b.flash > 0 ? '#fff' : '#d5dbdb', 0.05);
      a.face(ctx, 0, 0, r * 0.5, { mood: b.dying ? 'dizzy' : (b.pose === 'phase' ? 'angry' : 'sleepy') });
      ctx.restore();
    }
  };

  // ISLA 4 (final) ─ Metástasis Prime: siembra semillas que crecen como torretas, se teletransporta y lanza satélites.
  B.b10 = {
    id: 'b10', name: 'Metástasis Prime', title: 'El que viaja para crecer', island: 4, cat: 'tumor', organ: 'pancreas', theme: 'pancreas',
    col: '#6c3483', hp: 1900, r: 66, x: 740, y: 220, phases: [1, 0.65, 0.3], music: 'final', plats: [[150, 340, 160], [650, 340, 160]],
    quote: 'Si me vences aquí, apareceré allá. ¿Me alcanzarás?',
    personality: 'Frío y estratégico. Nunca está donde lo buscas.',
    enc: 'Representa la metástasis: células de un tumor que viajan por la sangre o la linfa y forman nuevos tumores en otros órganos. Detectar el cáncer a tiempo ayuda a evitarla.',
    init(b) { b.v.sats = []; },
    *ai(b, L) {
      let k = 0;
      while (true) {
        // teletransporte
        b.setPose('vanish', 0.4); yield 0.35; CB.FX.puff(b.x, b.y, 40, '#bb8fce');
        b.x = b.tx = U.rand(140, 820); b.y = b.ty = U.rand(130, 260); CB.FX.puff(b.x, b.y, 40, '#bb8fce'); yield 0.5;
        // siembra (metástasis)
        if (L.countAlive('tumor_turret') < 2 + b.phase) { for (let i = 0; i < 1 + (b.phase > 0 ? 1 : 0); i++) L.eShot({ x: b.x, y: b.y, vx: U.rand(-260, 260), vy: -300, grav: 900, r: 10, col: '#d2b4de', kind: 'seed', life: 4 }); yield 0.7; }
        fan(L, b.x, b.y, aimAng(L, b.x, b.y), 3 + b.phase * 2, 0.6 + b.phase * 0.2, 280, '#c39bd3', { pinkIdx: 1 }); yield 0.8;
        if (b.phase >= 1) { beam(L, { x1: b.x, y1: b.y, ang: aimAng(L, b.x, b.y) - 0.6, len: 1200, sweep: 1.2, warn: 0.8, active: 0.8, w: 26, src: b, col: '#e8daef' }); yield 1.8; }
        if (b.phase >= 2) { rain(L, 6, 700, '#c39bd3', {}); yield 0.6; for (let i = 0; i < 2; i++) cluster(L, b.x, b.y, Math.cos(aimAng(L, b.x, b.y) + (i - 0.5) * 0.6) * 300, Math.sin(aimAng(L, b.x, b.y) + (i - 0.5) * 0.6) * 300, '#bb8fce'); yield 0.8; }
        ring(L, b.x, b.y, 12 + b.phase * 3, 200, '#d7bde2', k * 0.4, { pinkEvery: 6 }); yield 0.7;
        k++;
      }
    },
    onPhase(b, L, ph) { const n = ph === 1 ? 3 : 5; b.v.sats = []; for (let i = 0; i < n; i++) b.v.sats.push({ a: i / n * TAU, r: 18, x: b.x, y: b.y, hit: true, hp: 30, fireT: U.rand(1, 3) }); b.parts = b.v.sats; },
    onHit(b, L, d, kind, part) { if (part && part.hp != null) { part.hp -= d; b.flash = 0.04; if (part.hp <= 0) { part.dead = true; CB.FX.explosion(part.x, part.y, 30, '#bb8fce'); CB.Audio.sfx('pop'); } return d * 0.5; } },
    tick(b, L, dt) {
      for (const s of b.v.sats) { if (s.dead) continue; s.a += dt * (1.2 + b.phase * 0.3); s.x = b.x + Math.cos(s.a) * (b.r + 50); s.y = b.y + Math.sin(s.a) * (b.r + 50); s.fireT -= dt; if (s.fireT <= 0) { s.fireT = U.rand(1.8, 3); fan(L, s.x, s.y, aimAng(L, s.x, s.y), 1, 0, 240, '#d2b4de'); } }
    },
    draw(ctx, b, t) {
      const a = A(), r = b.r;
      if (b.pose === 'vanish') ctx.globalAlpha = Math.max(0.1, b.poseT / 0.4);
      // venas hacia fuera (angiogénesis)
      ctx.strokeStyle = '#922b21'; ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) { const an = i / 8 * TAU + Math.sin(t + i) * 0.1; ctx.beginPath(); ctx.moveTo(b.x + Math.cos(an) * r * 0.8, b.y + Math.sin(an) * r * 0.8); ctx.quadraticCurveTo(b.x + Math.cos(an + 0.3) * r * 1.3, b.y + Math.sin(an + 0.3) * r * 1.3, b.x + Math.cos(an) * r * 1.55, b.y + Math.sin(an) * r * 1.55); ctx.stroke(); }
      CB.drawLook(ctx, 'tumor', b.x, b.y, r, t, b.flash > 0 ? '#fff' : b.def.col, { mood: b.dying ? 'dizzy' : 'smug', dir: P(b.L).x < b.x ? -1 : 1, legs: false });
      a.hat(ctx, 'crown', b.x, b.y - r * 0.92, r * 0.6);
      // capa
      ctx.globalAlpha = 1;
      for (const s of b.v.sats) if (!s.dead) CB.drawLook(ctx, 'tumor', s.x, s.y, s.r, t + s.a, '#bb8fce', { mood: 'angry', legs: false });
    }
  };

  // MUNDO SECRETO ─ Corona Rex: SARS-CoV-2. Lanza espículas, se replica en células con ACE2, cambia de VARIANTE en cada fase.
  // En la última fase llegan anticuerpos de memoria (vacunación) para ayudarte.
  B.b11 = {
    id: 'b11', name: 'Corona Rex', title: 'SARS-CoV-2', island: 5, cat: 'viral', organ: 'alveolo', theme: 'alveoli',
    col: '#d35454', hp: 2100, r: 72, x: 700, y: 210, phases: [1, 0.66, 0.33], music: 'final', plats: [[120, 350, 150], [405, 290, 150], [690, 350, 150]],
    quote: 'Una llave Spike... una cerradura ACE2... y todo el pulmón es mío.',
    personality: 'Vanidoso y adaptable. Cambia de "variante" cuando se siente acorralado.',
    enc: 'SARS-CoV-2 es un VIRUS de ARN con envoltura, de la familia de los coronavirus. Su proteína Spike se une al receptor ACE2 de las células para entrar. Las vacunas entrenan al sistema inmune para reconocer la Spike.',
    *ai(b, L) {
      let k = 0;
      const vcol = () => ['#d35454', '#e67e22', '#8e44ad'][b.phase];
      while (true) {
        toward(b, U.rand(420, 820), U.rand(150, 260), 2.2); yield 0.8;
        // ráfaga de espículas
        b.setPose('spike', 0.5); yield 0.4;
        ring(L, b.x, b.y, 14 + b.phase * 4, 230 + b.phase * 30, vcol(), b.t, { pinkEvery: 7, kind: 'spike' }); yield 0.8;
        // aerosoles: nubes que flotan
        for (let i = 0; i < 3 + b.phase; i++) L.eShot({ x: b.x - 40, y: b.y + 20, vx: -U.rand(80, 170), vy: U.rand(-40, 60), r: 22, col: 'rgba(230,230,240,0.7)', kind: 'cloud', life: 4 });
        yield 0.8;
        // replicación: invade una célula con receptor ACE2 en el suelo
        if (L.countAlive('infected_c') < 1 + b.phase) { b.setPose('spike', 0.6); const x = U.rand(120, 840); L.warnMark(x, 0.8); yield 0.8; L.spawnEnemy('infected_c', x, FLOOR - 30, { hp: 22 }).active = true; yield 0.4; }
        fan(L, b.x, b.y, aimAng(L, b.x, b.y), 5 + b.phase, 0.7, 300, vcol(), { pinkIdx: 2, kind: 'spike' }); yield 0.7;
        if (b.phase >= 1) { beam(L, { x1: b.x, y1: b.y, ang: Math.PI * 0.95, len: 1200, sweep: -0.7, warn: 0.8, active: 0.8, w: 24, src: b, col: '#fadbd8' }); yield 1.7; }
        if (b.phase >= 2) { rain(L, 7, 700, vcol(), {}); yield 0.7; for (let i = 0; i < 3; i++) homing(L, b.x, b.y, vcol(), 4); yield 0.8; }
        k++;
      }
    },
    onPhase(b, L, ph) { L.banner(ph === 1 ? '¡NUEVA VARIANTE!' : '¡VARIANTE FINAL!', 1.4); if (ph === 2) { L.banner('¡LLEGA LA MEMORIA INMUNOLÓGICA!', 2); b.v.allies = true; } },
    tick(b, L, dt) {
      if (b.v.allies) { b.v.at = (b.v.at || 0) - dt; if (b.v.at <= 0) { b.v.at = 0.9; L.pShots.push({ x: -10, y: U.rand(120, 420), vx: 0, vy: 0, homing: b, r: 9, dmg: 3, life: 3, kind: 'ally', hits: new Set(), t: 0 }); } }
    },
    draw(ctx, b, t) {
      const a = A(), r = b.r;
      const col = b.flash > 0 ? '#fff' : ['#d35454', '#e67e22', '#8e44ad'][b.phase];
      ctx.save(); ctx.translate(b.x, b.y + Math.sin(t * 2) * 6);
      const n = 18;
      for (let i = 0; i < n; i++) {
        const an = i / n * TAU + t * 0.25, x1 = Math.cos(an) * r * 0.92, y1 = Math.sin(an) * r * 0.92, len = b.pose === 'spike' ? 34 : 24;
        const x2 = Math.cos(an) * (r + len), y2 = Math.sin(an) * (r + len);
        ctx.strokeStyle = a.INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = '#e8574a'; ctx.lineWidth = 4; ctx.stroke();
        ctx.save(); ctx.translate(x2, y2); ctx.rotate(an); ctx.fillStyle = '#f5b041'; ctx.beginPath(); ctx.moveTo(-4, -9); ctx.lineTo(8, -7); ctx.lineTo(8, 7); ctx.lineTo(-4, 9); ctx.closePath(); ctx.fill(); ctx.strokeStyle = a.INK; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
      }
      a.blob(ctx, 0, 0, r, r, t, col === '#fff' ? '#fff' : '#cfd8dc', 0.03);
      // proteínas de membrana y envoltura
      ctx.fillStyle = col; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(Math.cos(i * 0.7) * r * 0.62, Math.sin(i * 1.3) * r * 0.55, 6, 0, TAU); ctx.fill(); }
      a.face(ctx, 0, -r * 0.05, r * 0.85, { mood: b.dying ? 'dizzy' : (b.pose === 'spike' ? 'grin' : 'smug'), lx: (P(b.L).x - b.x) / 400 });
      a.hat(ctx, 'crown', 0, -r - 8, r * 0.55);
      ctx.restore();
      a.text(ctx, ['VARIANTE α', 'VARIANTE β', 'VARIANTE Ω'][b.phase], b.x, b.y + r + 40, 15, '#fff6e0');
    }
  };

  // Herramientas de ataque reutilizables (niveles de vuelo)
  CB.BossKit = { fan, ring, rain, shock, bouncer, homing, cluster, beam, toward, aimAng, P };

  // Orden de Boss Rush global
  CB.RUSH_ALL = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'b9', 'b10'];
})(window.CB);
