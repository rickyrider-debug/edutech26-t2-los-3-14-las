// Escena de juego: niveles Run & Gun, combates contra jefes, Boss Rush y el mundo COVID-19 (una sola vida).
(function (CB) {
  const U = CB.U, W = CB.W, H = CB.H, TAU = Math.PI * 2;

  class LevelScene {
    // ctx: { id, mode: 'normal' | 'rush' | 'covid', carry: { hp, meter, time, idx, list } }
    constructor(c) {
      this.c = c; this.touch = true;
      this.def = CB.stageById(c.id);
      this.isBoss = this.def.kind === 'boss';
      this.isCovid = c.mode === 'covid';
      this.D = CB.stageDifficulty(c.id);
    }
    enter() {
      const c = this.c, def = this.def;
      if (this.lvl) { CB.Audio.play(this.isBoss ? (def.music || 'boss') : (this.D > 0.5 ? 'level2' : 'level')); return; } // volver de la configuración
      this.lvl =this.isBoss ? CB.LevelGen.arena(def) : CB.LevelGen.build(def, this.D, this.isCovid);
      const lv = this.lvl;
      this.solids = lv.solids; this.movers = lv.movers; this.hazards = lv.hazards;
      this.coins = lv.coins; this.antigens = lv.antigens; this.drippers = lv.drippers; this.crushers = lv.crushers; this.core = lv.core;
      this.minX = 0; this.maxX = lv.len; this.camX = 0;
      this.enemies = []; this.pShots = []; this.eShots = []; this.beams = []; this.warns = []; this.floorHaz = []; this.temps = [];
      this.fog = 0; this.fogTarget = 0; this.bannerTxt = null;
      this.stats = { time: 0, hits: 0, parries: 0, ex: 0, supers: 0, coins: 0, kills: 0 };
      this.pinkN = 0;
      this.player = new CB.Player(this.isBoss ? 150 : 120, 470, this);
      const P = this.player;
      this.initMatchup();
      if (c.carry) { P.hp = Math.min(P.maxHp, c.carry.hp); P.meter = c.carry.meter || 0; this.stats.time = 0; }
      if (P.special === 'memory' && (CB.Save.isCleared(c.id))) P.meter = Math.max(P.meter, 200);
      for (const s of lv.spawns) this.spawnEnemy(s.type, s.x, s.y);
      if (this.isBoss) { this.boss = new CB.Boss(def, this); CB.Save.markSeen(def.id); }
      this.state = 'intro'; this.stateT = 0; this.paused = false; this.pauseSel = 0;
      P.frozen = true;
      this.setupInjection();
      const music = this.isBoss ? (def.music || 'boss') : (this.D > 0.5 ? 'level2' : 'level');
      CB.Audio.play(music);
      if (!(this.isBoss && CB.Stage)) CB.Audio.sfx('ready'); // en los jefes suena el golpe de orquesta de la presentación (art/stage.js)
      CB.Save.data.lastIsland = (CB.islandOf(c.id) || { id: 1 }).id;
    }
    // Ventaja / desventaja de tu célula contra la enfermedad del nivel (data/attacks.js)
    initMatchup() {
      this.mu = CB.matchup(this.player.skin, this.isCovid ? 'covid' : this.def.cat);
      const ch = CB.PHARMACY ? CB.PHARMACY.charmId() : null; // medallones de la Farmacia
      this.dmgK = this.mu.k * (ch === 'vitc' ? 0.9 : 1); this.meterK = this.mu.meterK * (ch === 'zinc' ? 1.25 : 1); this.muT = this.mu.kind === 'neutral' ? 0 : 5.5;
    }
    muFx(x, y) { // aviso «¡EFICAZ!» / «poco eficaz…» (como mucho cada 1,4 s)
      const m = this.mu; if (!m || m.kind === 'neutral' || this.muFxT > CB.time) return;
      this.muFxT = CB.time + 1.4; CB.FX.text(m.kind === 'strong' ? '¡EFICAZ! ▲' : 'poco eficaz… ▼', x, y, m.col, 14);
    }
    // ---------- API usada por jugador, enemigos y jefes ----------
    spawnEnemy(type, x, y, opts) { const e = new CB.Enemy(type, x, y, this, opts); this.enemies.push(e); return e; }
    countAlive(type) { let n = 0; for (const e of this.enemies) if (!e.dead && (!type || e.type === type)) n++; return n; }
    pinkRoll() { this.pinkN++; return this.pinkN % 5 === 0; }
    eShot(o) { o.t = 0; o.life = o.life || 6; o.kind = o.kind || 'blob'; this.eShots.push(o); return o; }
    aimShot(x, y, tx, ty, spd, col, pink) { const a = Math.atan2(ty - y, tx - x); this.eShot({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 8, col, pink: pink == null ? this.pinkRoll() : pink }); }
    warnMark(x, t) { this.warns.push({ x, t, max: t }); }
    banner(s, t) { this.bannerTxt = { s, t: t || 1.2, max: t || 1.2 }; }
    floorHazard(x, w, warn, active) { this.floorHaz.push({ x, w, warn, active, t: 0 }); }
    clearEnemyShots(frac) { for (const s of this.eShots) if (Math.random() < (frac || 1)) { s.dead = true; CB.FX.sparks(s.x, s.y, '#fff', 2); } }
    solidAt(x, y) { for (const s of this.solids) { if (s.disabled > 0) continue; if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) return s; } return null; }
    // Para PROYECTILES: las plataformas flotantes (de un solo sentido) se atraviesan; el suelo, los muros y las puertas no.
    shotSolidAt(x, y) { for (const s of this.solids) { if (s.disabled > 0 || s.oneWay) continue; if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) return s; } return null; }
    // Movimiento con colisiones AABB (hw: media anchura, top/bot: extensión arriba/abajo de "y")
    moveActor(a, dt, hw, top, bot) {
      const box = () => ({ x: a.x - hw, y: a.y - top, w: hw * 2, h: top + bot });
      a.hitWall = false;
      a.x += a.vx * dt;
      let b = box();
      for (const s of this.solids) {
        if (s.oneWay || s.disabled > 0) continue;
        if (U.overlap(b, s) && a.y + bot > s.y + 4) {
          if (a.x < s.x + s.w / 2) a.x = s.x - hw - 0.01; else a.x = s.x + s.w + hw + 0.01;
          a.hitWall = true; b = box();
        }
      }
      const pb = a.y + bot, ptop = a.y - top;
      a.y += a.vy * dt;
      b = box(); a.onGround = false; a.ground = null;
      for (const s of this.solids) {
        if (s.disabled > 0 || !U.overlap(b, s)) continue;
        if (s.oneWay) {
          if (a.vy >= 0 && pb <= s.y + 4 && !(a.dropT > 0)) { a.y = s.y - bot; a.vy = 0; a.onGround = true; a.ground = s; b = box(); }
          continue;
        }
        if (a.vy >= 0 && pb <= s.y + 10) { a.y = s.y - bot; a.vy = 0; a.onGround = true; a.ground = s; }
        else if (a.vy < 0 && ptop >= s.y + s.h - 2) { a.y = s.y + s.h + top; a.vy = 0; }
        else { // empuje lateral de emergencia
          if (a.x < s.x + s.w / 2) a.x = s.x - hw - 0.01; else a.x = s.x + s.w + hw + 0.01;
        }
        b = box();
      }
    }
    tryParry(P) {
      const b = P.box, pad = CB.PHARMACY && CB.PHARMACY.charmId() === 'omega' ? 34 : 16; // Omega-3: parry más fácil
      const zone = { x: b.x - pad, y: b.y - pad, w: b.w + pad * 2, h: b.h + pad * 2 };
      for (const s of this.eShots) {
        if (!s.pink || s.dead || s.delay > 0) continue;
        if (U.circRect(s.x, s.y, s.r + 4, zone)) { s.dead = true; this.parried(P, s.x, s.y); return true; }
      }
      for (const a of this.antigens) {
        if (a.cd > 0) continue;
        if (U.circRect(a.x, a.y, a.r + 4, zone)) { a.cd = 3; this.parried(P, a.x, a.y); return true; }
      }
      return false;
    }
    parried(P, x, y) {
      // IMPULSO DEL PARRY: sube más que un salto (≈ 1,4×) y, si mantienes una dirección, te lanza más lejos
      if (P.isPlane) P.vy = -760;
      else {
        P.vy = -1000; P.parryLift = 0.35; P.parryCarry = 0.9; P.onGround = false;
        const ax = (CB.Input.down('right') ? 1 : 0) - (CB.Input.down('left') ? 1 : 0);
        if (ax) { P.dir = ax; P.vx = ax * 300 * 1.45; }
        CB.FX.text('¡IMPULSO!', x, y + 26, '#fff6c8', 16);
      }
      P.canParry = true; P.airDash = true; P.addMeter(100); this.stats.parries++;
      if (CB.Toon) CB.Toon.word(x, y - 40, 'parry', true);
      P.parryT = 0.42; P.cardGlow = 0.9; P.inv = Math.max(P.inv, 0.3); P.squash = 1.3;
      // congelación breve (sensación de impacto), destello y temblor
      CB.FX.hitstop = 0.14; CB.Audio.sfx('parry');
      CB.FX.flash('#ff7eb6', 0.2); CB.FX.shake(7, 0.2);
      // estallido "¡PAF!", anillos y estrellas
      CB.FX.add({ x, y, vx: 0, vy: 0, life: 0.22, size: 26, col: '#ff7eb6', type: 'impact' });
      CB.FX.add({ x, y, vx: 0, vy: 0, life: 0.45, size: 52, col: '#ff7eb6', type: 'ring' });
      CB.FX.add({ x, y, vx: 0, vy: 0, life: 0.3, size: 30, col: '#fff', type: 'ring' });
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; CB.FX.add({ x, y, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, life: U.rand(0.35, 0.55), size: U.rand(6, 9), col: i % 2 ? '#ff9ec7' : '#fff6c8', type: 'star', drag: 3, vr: U.rand(-12, 12) }); }
      CB.FX.burst(x, y, 10, '#ff9ec7', 260);
      CB.FX.text('¡PARRY!', x, y - 40, '#ff9ec7', 28, { pop: true });
    }
    phagocytose(P) {
      const b = P.box;
      for (const e of this.enemies) {
        if (e.dead || !e.active || e.d.beh === 'block' || e.maxHp > 28) continue;
        if (U.circRect(e.x, e.y, e.r, b)) { e.die(); CB.FX.text('¡ÑAM!', e.x, e.y - 20, '#ffd84a', 18); P.addMeter(15); }
      }
    }
    superBurst(P) {
      const cx = P.cx, cy = P.cy;
      for (let i = 0; i < 4; i++) CB.FX.add({ x: cx, y: cy, vx: 0, vy: 0, life: 0.5 + i * 0.15, size: 200 + i * 120, col: i % 2 ? '#fff6c8' : '#ffd84a', type: 'ring' });
      for (const s of this.eShots) if (Math.abs(s.x - this.camX - W / 2) < W) s.dead = true;
      for (const e of this.enemies) if (!e.dead && e.active && !e.d.friendly && e.x > this.camX - 50 && e.x < this.camX + W + 50) e.hurt(45);
      if (this.core && this.core.active) this.hitCore(70, 'super');
      if (this.boss) for (let i = 0; i < 3; i++) setTimeout(() => { if (this.boss && !this.boss.dying) { this.boss.damage(32, 'super'); CB.FX.explosion(this.boss.x + U.rand(-40, 40), this.boss.y + U.rand(-40, 40), 40, '#fff6c8'); } }, 250 + i * 220);
    }
    onEnemyKilled(e) {
      this.stats.kills++;
      if (CB.Toon) CB.Toon.word(e.x, e.y - e.r - 20, 'kill');
      this.player.addMeter(6);
      if (CB.Save.markSeen(e.type)) CB.FX.text('¡Nuevo en la enciclopedia!', e.x, e.y - 40, '#fff6c8', 15);
    }
    onPlayerDeath() {
      this.state = 'dead'; this.stateT = 0;
      CB.Audio.stop();
    }
    onBossDefeated(b) {
      if (this.state !== 'play') return;
      b.dying = true; this.state = 'win'; this.stateT = 0;
      for (const e of this.enemies) if (!e.dead) e.die();
      this.clearEnemyShots(1); this.beams = []; this.floorHaz = [];
      CB.Audio.sfx('bigboom'); CB.FX.flash('#fff', 0.4); CB.FX.shake(14, 1);
      this.player.win(); CB.Audio.stop();
    }
    hitCore(d, kind) {
      const c = this.core; if (!c || c.hp <= 0) return;
      d *= this.dmgK || 1; this.muFx(c.x, c.y - c.r * 2 - 20);
      c.hp -= d; c.flash = 0.06;
      if (c.hp <= 0) {
        c.hp = 0; this.state = 'win'; this.stateT = 0;
        CB.FX.explosion(c.x, c.y - c.r, 90, '#fff6c8'); CB.Audio.sfx('bigboom'); CB.FX.flash('#fff', 0.4);
        for (const e of this.enemies) if (!e.dead && e.active) e.die();
        this.clearEnemyShots(1); this.player.win(); CB.Audio.stop();
      }
    }
    // ---------- Inyección inicial (la jeringa "inyecta" al protagonista en el órgano) ----------
    setupInjection() {
      const P = this.player;
      this.inj = { x: P.x, y: 255, ang: Math.PI / 2, rel: 1.0, done: false };
      P.hold = true; P.hidden = true; P.y = this.inj.y + 20; P.vy = 0;
    }
    introTime() { return this.isBoss ? 2.4 : 1.8; }
    updateIntro() {
      if (this.state !== 'intro') return;
      if (this.isBoss && CB.Stage) CB.Stage.events(this); // sonidos de la presentación del jefe, en su momento exacto
      const inj = this.inj, P = this.player;
      if (inj && !inj.done && this.stateT >= inj.rel) this.releaseInjection();
      if (this.stateT > this.introTime()) { this.state = 'play'; P.frozen = false; P.hold = false; P.hidden = false; }
    }
    releaseInjection() {
      const P = this.player, inj = this.inj; inj.done = true;
      P.hold = false; P.hidden = false; P.vy = 160; P.squash = 1.45;
      CB.Audio.sfx('inject');
      const tx = inj.x + Math.cos(inj.ang) * 4, ty = inj.y + Math.sin(inj.ang) * 4;
      for (let i = 0; i < 14; i++) { const a = inj.ang + U.rand(-0.9, 0.9); CB.FX.add({ x: tx, y: ty, vx: Math.cos(a) * U.rand(120, 320), vy: Math.sin(a) * U.rand(120, 320), life: U.rand(0.3, 0.6), size: U.rand(3, 6), col: i % 2 ? '#ff9ec7' : '#bfe3f2', type: 'dot', grav: 600 }); }
      CB.FX.add({ x: tx, y: ty, vx: 0, vy: 0, life: 0.3, size: 30, col: '#fff6c8', type: 'ring' });
      CB.FX.shake(4, 0.15);
    }
    drawInjection(ctx) {
      const inj = this.inj; if (!inj) return;
      const s = this.stateT, end = inj.rel + 0.7;
      if (this.state !== 'intro' && s > end) return;
      // entrada (0–0.35 s), empuje del émbolo (hasta rel), retirada
      let off, push;
      if (s < 0.35) { off = (1 - U.easeOut(s / 0.35)) * 260; push = 0; }
      else if (s < inj.rel) { off = 0; push = (s - 0.35) / (inj.rel - 0.35); }
      else { off = U.easeOut(Math.min(1, (s - inj.rel) / 0.6)) * 300; push = 1; }
      const tipX = inj.x - Math.cos(inj.ang) * off, tipY = inj.y - Math.sin(inj.ang) * off;
      ctx.globalAlpha = s > inj.rel ? Math.max(0, 1 - (s - inj.rel) / 0.7) : 1;
      const P = this.player;
      CB.Art.syringe(ctx, tipX, tipY, inj.ang, push, (wx, wy) => {
        if (inj.done) return;
        ctx.save(); ctx.translate(wx, wy); ctx.scale(0.5, 0.5 * (1 - push * 0.25)); ctx.translate(-wx, -wy);
        if (this.isFlight) CB.drawPlane(ctx, P, wx, wy, { t: CB.time, bank: 0 });
        else CB.drawCell(ctx, P.skin, wx, wy + 30, { t: CB.time, dir: 1, mood: push > 0.6 ? 'scared' : 'happy', air: true, vy: 0, squash: 1 });
        ctx.restore();
      });
      ctx.globalAlpha = 1;
    }
    updateCamera(dt, P) {
      if (this.isBoss) return;
      // con controles táctiles el personaje va más al centro, lejos del pulgar que maneja el joystick
      const k = CB.Touch && CB.Touch.visible ? 0.47 : 0.38;
      const target = U.clamp(P.x - W * k + P.dir * 40, 0, this.lvl.len - W);
      this.camX = U.lerp(this.camX, target, Math.min(1, dt * 5));
      if (this.core && P.x > this.core.x - 700) this.core.active = true;
    }
    progress() { return this.isBoss ? (this.boss ? 1 - this.boss.frac : 0) : U.clamp(this.player.x / (this.lvl.len - 260), 0, 1); }
    // ---------- Actualización ----------
    update(dt) {
      const I = CB.Input, P = this.player;
      if (this.paused) { this.updatePause(); return; }
      if (I.hit('pause') && (this.state === 'play' || this.state === 'intro')) { this.paused = true; this.pauseSel = 0; CB.Audio.sfx('select'); return; }
      if (CB.FX.hitstop > 0) { CB.FX.hitstop -= dt; return; }
      this.stateT += dt;
      this.updateIntro(dt);
      if (this.state === 'play') { this.stats.time += dt; if (this.muT > 0) this.muT -= dt; }
      if (this.bannerTxt) { this.bannerTxt.t -= dt; if (this.bannerTxt.t <= 0) this.bannerTxt = null; }
      this.fog = U.lerp(this.fog, this.fogTarget, dt * 1.5);

      // plataformas móviles (arrastran al jugador)
      for (const m of this.movers) {
        const ox = m.x, oy = m.y;
        const k = Math.sin(CB.time * m.sp + m.ph);
        m.x = m.bx + k * m.ax; m.y = m.by + k * m.ay;
        m.dx = m.x - ox; m.dy = m.y - oy;
        if (P.ground === m && P.onGround) { P.x += m.dx; P.y = m.y; }
      }
      for (const s of this.solids) if (s.disabled > 0) s.disabled -= dt;
      for (let i = this.temps.length - 1; i >= 0; i--) { const tp = this.temps[i]; tp.life -= dt; if (tp.life <= 0) { const j = this.solids.indexOf(tp.s); if (j >= 0) this.solids.splice(j, 1); this.temps.splice(i, 1); CB.FX.puff(tp.s.x + tp.s.w / 2, tp.s.y + 10, 20, '#aab7b8'); } }

      P.update(dt);
      this.updateCamera(dt, P);
      if (this.boss) this.boss.update(dt);
      for (const e of this.enemies) if (!e.dead) e.update(dt);
      if (this.enemies.length > 60) this.enemies = this.enemies.filter((e) => !e.dead);
      this.updateCore(dt);
      this.updateObstacles(dt);
      this.updatePShots(dt);
      this.updateEShots(dt);
      this.updateBeams(dt);
      for (const a of this.antigens) { a.t += dt; if (a.cd > 0) a.cd -= dt; }
      for (let i = this.warns.length - 1; i >= 0; i--) { this.warns[i].t -= dt; if (this.warns[i].t <= 0) this.warns.splice(i, 1); }
      // monedas
      for (const c of this.coins) {
        if (c.taken || c.got) continue;
        if (U.circRect(c.x, c.y, 16, P.box)) { c.got = true; this.stats.coins++; CB.Audio.sfx('coin'); CB.FX.burst(c.x, c.y, 10, '#ffd84a', 200); CB.FX.text('+1 ATP', c.x, c.y - 20, '#ffd84a', 18); }
      }
      // contacto con enemigos
      if (this.state === 'play' && !P.dead) {
        const pb = P.box;
        for (const e of this.enemies) {
          if (e.dead || !e.active || e.d.beh === 'block') continue;
          if ((e.d.beh === 'hider' && !e.revealed) || e.d.friendly || e.d.harmless) continue;
          if (U.circRect(e.x, e.y, e.r * 0.85, pb)) { if (P.dashT > 0 && P.special === 'phago' && e.maxHp <= 28) continue; P.hurt(); }
        }
        if (this.boss && this.boss.contact && !this.boss.dying) for (const t of this.boss.targets()) if (U.circRect(t.x, t.y, t.r * 0.8, pb)) P.hurt();
        if (this.core && this.core.hp > 0 && U.circRect(this.core.x, this.core.y - this.core.r, this.core.r * 0.8, pb)) P.hurt();
      }
      // estados finales
      if (this.state === 'win' && this.stateT > 3.0) this.finish(true);
      if (this.state === 'dead' && this.stateT > 2.4) this.finish(false);
    }
    updateCore(dt) {
      const c = this.core; if (!c || !c.active || c.hp <= 0 || this.state !== 'play') return;
      c.t += dt; if (c.flash > 0) c.flash -= dt;
      c.fireT -= dt; c.spawnT -= dt;
      const P = this.player;
      if (c.fireT <= 0) {
        c.fireT = 2.2 - this.D * 0.9;
        const n = 3 + Math.round(this.D * 3), base = Math.atan2(P.cy - (c.y - c.r), P.cx - c.x);
        for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * 0.22; this.eShot({ x: c.x - 20, y: c.y - c.r, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, r: 9, col: (CB.CATS[c.cat] || { col: '#c0392b' }).col, pink: i === 0 }); }
        CB.Audio.sfx('hit');
      }
      if (c.spawnT <= 0 && this.countAlive() < 4) {
        c.spawnT = 4.5 - this.D * 1.5;
        const pool = CB.ENEMY_POOLS[c.cat] || CB.ENEMY_POOLS.viral;
        const e = this.spawnEnemy(U.pick(pool.air.concat(pool.ground)), c.x - 40, c.y - c.r * 2, {}); e.active = true; e.baseY = 250;
      }
    }
    updateObstacles(dt) {
      const P = this.player, pb = P.box, th = this.lvl.theme;
      for (const h of this.hazards) if (this.state === 'play' && U.overlap(pb, { x: h.x + 4, y: h.y + 6, w: h.w - 8, h: h.h })) P.hurt();
      for (const d of this.drippers) {
        if (Math.abs(d.x - P.x) > 700) continue;
        d.t += dt;
        if (d.t >= d.period) { d.t = 0; this.eShot({ x: d.x, y: 30, vx: 0, vy: 0, grav: 800, r: 9, col: th.liquid, kind: 'drip' }); }
      }
      for (const c of this.crushers) {
        if (Math.abs(c.x - P.x) > 900) { c.cur = 60; continue; }
        c.t = (c.t + dt) % c.period;
        const k = c.t / c.period;
        let bot;
        if (k < 0.45) bot = 60; else if (k < 0.6) bot = 60 + Math.sin(CB.time * 60) * 3; else if (k < 0.66) bot = U.lerp(60, c.bot, (k - 0.6) / 0.06); else if (k < 0.8) bot = c.bot; else bot = U.lerp(c.bot, 60, (k - 0.8) / 0.2);
        if (c.cur < c.bot - 5 && bot >= c.bot - 1) { CB.FX.shake(5, 0.15); CB.Audio.sfx('land'); CB.FX.puff(c.x + c.w / 2, c.bot, 14, '#f3e7cf'); }
        c.cur = bot;
        if (this.state === 'play' && bot > 80 && U.overlap(pb, { x: c.x + 4, y: 0, w: c.w - 8, h: bot })) P.hurt();
      }
      for (const f of this.floorHaz) {
        f.t += dt;
        if (f.t > f.warn && f.t < f.warn + f.active && P.onGround && P.y >= 465 && P.x > f.x && P.x < f.x + f.w) P.hurt();
      }
      this.floorHaz = this.floorHaz.filter((f) => f.t < f.warn + f.active);
    }
    damageTargets(s) {
      // devuelve true si el disparo impactó (y debe destruirse)
      const hitE = (e) => {
        if (s.hits.has(e)) return false;
        if (e.d.friendly) { s.hits.add(e); CB.FX.sparks(s.x, s.y, '#ffd1d1', 2); return !s.pierce; } // los glóbulos rojos aliados bloquean el disparo
        const dmg = s.dmg;
        e.hurt(dmg); s.hits.add(e);
        if (this.player.special === 'opson' || s.mark) e.mark = Math.max(e.mark, s.mark || 3);
        if (s.kind === 'net') { e.slow = 2.5; }
        if (s.st) this.shotEffects(s, e);
        this.player.addMeter(dmg * 0.9 * (this.meterK || 1));
        CB.Audio.sfx('hit'); CB.FX.sparks(s.x, s.y, '#fff6c8', 3);
        return !s.pierce;
      };
      for (const e of this.enemies) {
        if (e.dead || !e.active) continue;
        if (e.d.beh === 'block') { if (U.circRect(s.x, s.y, s.r, e.solid)) { if (hitE(e)) return true; } continue; }
        if (U.dist(s.x, s.y, e.x, e.y) < s.r + e.r) { if (hitE(e)) return true; }
      }
      const c = this.core;
      if (c && c.active && c.hp > 0 && U.dist(s.x, s.y, c.x, c.y - c.r) < s.r + c.r) {
        if (!s.hits.has(c)) { s.hits.add(c); this.hitCore(s.dmg, s.kind); this.player.addMeter(s.dmg * 0.9 * (this.meterK || 1)); CB.Audio.sfx('hit'); CB.FX.sparks(s.x, s.y, '#fff6c8', 3); }
        return !s.pierce;
      }
      const b = this.boss;
      if (b && !b.dying) {
        for (const t of b.targets()) {
          if (U.dist(s.x, s.y, t.x, t.y) < s.r + t.r) {
            if (s.hits.has(t.ref || b) && s.kind !== 'net') continue;
            s.hits.add(t.ref || b);
            const kind = s.dmgKind || (s.kind === 'granule' ? 'granule' : s.kind === 'spread' ? 'spread' : s.kind === 'net' ? 'net' : 'ally');
            const dealt = b.damage(s.dmg, kind, t.ref);
            if (dealt > 0) this.player.addMeter(s.dmg * 0.8 * (this.meterK || 1));
            CB.Audio.sfx('hit'); CB.FX.sparks(s.x, s.y, dealt > 0 ? '#fff6c8' : '#aab7b8', 3);
            return !s.pierce;
          }
        }
      }
      // los disparos destruyen proyectiles "homing" (destructibles)
      for (const e of this.eShots) {
        if (e.kind === 'homing' && !e.dead && U.dist(s.x, s.y, e.x, e.y) < s.r + e.r) { e.hp -= s.dmg; if (e.hp <= 0) { e.dead = true; CB.FX.explosion(e.x, e.y, 18, e.col); } return true; }
      }
      return false;
    }
    // Efectos al impactar del disparo propio de cada personaje
    shotEffects(s, e) {
      const st = s.st;
      if (st.burn) e.burn = { t: 2, tick: 0.45, dmg: st.burn };
      if (st.slow) e.slow = Math.max(e.slow, st.slow);
      if (s.stun && !e.d.harmless && !e.dead) { e.stun = Math.max(e.stun || 0, s.stun); CB.FX.text('Zzz', e.x, e.y - e.r - 14, '#9fd3e8', 14); }
      if (st.splash) { CB.FX.burst(s.x, s.y, 8, st.col, 160); for (const o of this.enemies) if (o !== e && !o.dead && o.active && !o.d.friendly && U.dist(o.x, o.y, s.x, s.y) < st.splash + o.r) o.hurt(s.dmg * 0.5); }
      if (st.split && !s.child) { const a0 = Math.atan2(s.vy, s.vx), sp = Math.hypot(s.vx, s.vy); for (const da of [-0.55, 0.55]) this.pShots.push({ x: s.x, y: s.y, vx: Math.cos(a0 + da) * sp, vy: Math.sin(a0 + da) * sp, r: 5, dmg: s.dmg * 0.5, life: 0.35, kind: 'granule', st, child: true, pierce: false, hits: new Set([e]), t: 0 }); }
    }
    // objetivo más cercano para los proyectiles teledirigidos
    nearestTarget(x, y) {
      let best = null, bd = 1e9;
      const consider = (tx, ty) => { const d = (tx - x) * (tx - x) + (ty - y) * (ty - y); if (d < bd) { bd = d; best = { x: tx, y: ty }; } };
      for (const e of this.enemies) if (!e.dead && e.active && !e.d.friendly && e.x > this.camX - 20 && e.x < this.camX + W + 20 && (e.d.beh !== 'hider' || e.revealed)) consider(e.x, e.y);
      if (this.core && this.core.active && this.core.hp > 0) consider(this.core.x, this.core.y - this.core.r);
      if (this.boss && !this.boss.dying) for (const t of this.boss.targets()) consider(t.x, t.y);
      return best;
    }
    updatePShots(dt) {
      for (const s of this.pShots) {
        s.t += dt; s.life -= dt;
        if (s.life <= 0 && s.onEnd && !s.ended) { s.ended = true; s.onEnd(this, s); continue; }
        // ---- ataques especiales por skin ----
        if (s.kind === 'area') {
          if (s.vx || s.vy) { s.x += s.vx * dt; s.y += (s.vy || 0) * dt; }
          if (s.follow) { s.x = s.follow.cx + (s.fo || 0) * (s.follow.dir || 1); s.y = s.follow.cy; } // ataques que te rodean (Kupffer, T regulador)
          s.tick = (s.tick == null ? 0 : s.tick) - dt;
          if (s.tick <= 0) {
            s.tick = s.tickRate || 99; s.hits = new Set(); s.pierce = true; this.damageTargets(s);
            if (s.slow) for (const e of this.enemies) if (!e.dead && U.dist(e.x, e.y, s.x, s.y) < s.r + e.r) e.slow = 0.5;
            if (s.stun) for (const e of this.enemies) if (!e.dead && !e.d.friendly && U.dist(e.x, e.y, s.x, s.y) < s.r + e.r) e.stun = s.stun;
            if (s.eat) for (const e of this.eShots) if (!e.dead && U.dist(e.x, e.y, s.x, s.y) < s.r) { e.dead = true; CB.FX.sparks(e.x, e.y, '#fff', 2); }
          }
          continue;
        }
        if (s.kind === 'homing') { const tg = this.nearestTarget(s.x, s.y); if (tg) { const a = Math.atan2(tg.y - s.y, tg.x - s.x); s.vx = U.lerp(s.vx, Math.cos(a) * 560, Math.min(1, dt * 5)); s.vy = U.lerp(s.vy, Math.sin(a) * 560, Math.min(1, dt * 5)); } }
        if (s.grav) s.vy += s.grav * dt;
        if (s.kind === 'boomerang') {
          const P = this.player; s.spin = (s.spin || 0) + dt * 22;
          if (!s.ret && s.t > 0.35) { s.ret = true; s.hits = new Set(); }
          if (s.ret) { const a = Math.atan2(P.cy - s.y, P.cx - s.x); s.vx = U.lerp(s.vx, Math.cos(a) * 980, Math.min(1, dt * 6)); s.vy = U.lerp(s.vy, Math.sin(a) * 980, Math.min(1, dt * 6)); if (U.dist(s.x, s.y, P.cx, P.cy) < 34) { s.life = 0; CB.FX.sparks(s.x, s.y, '#9fd3ff', 4); } }
          s.x += s.vx * dt; s.y += s.vy * dt; this.damageTargets(s);
          continue;
        }
        if (s.kind === 'grenade' || s.kind === 'orb') {
          s.x += s.vx * dt; s.y += s.vy * dt;
          if (this.damageTargets(s) || this.shotSolidAt(s.x, s.y) || s.y > H + 20) { s.life = 0; if (!s.ended) { s.ended = true; s.onEnd(this, s); } }
          continue;
        }
        if (s.kind === 'ally' && s.homing) { const b = s.homing; const a = Math.atan2(b.y - s.y, b.x - s.x); s.vx = U.lerp(s.vx, Math.cos(a) * 420, dt * 4); s.vy = U.lerp(s.vy, Math.sin(a) * 420, dt * 4); if (b.dying) s.life = 0; }
        if (s.kind === 'net' && s.netT == null) {
          s.x += s.vx * dt; s.y += s.vy * dt;
          if (s.life <= 0.0 || this.damageTargets(s) || (this.shotSolidAt(s.x, s.y) && !(this.shotSolidAt(s.x, s.y).block))) { s.netT = 1.3; s.r = 75; s.life = 1.3; s.vx = s.vy = 0; s.hits = new Set(); s.tick = 0; CB.Audio.sfx('boom'); CB.FX.shake(4, 0.15); }
          continue;
        }
        if (s.netT != null) { // red expandida: daño periódico + ralentiza
          s.netT -= dt; s.tick -= dt;
          if (s.tick <= 0) { s.tick = 0.2; s.hits = new Set(); s.dmg = 3; s.pierce = true; this.damageTargets(s); }
          if (s.netT <= 0) s.life = 0;
          continue;
        }
        if (s.st) { // movimiento propio de cada disparo personalizado
          const st = s.st;
          if (st.seek && s.t > 0.05) { const tg = this.nearestTarget(s.x, s.y); if (tg) { const a = Math.atan2(tg.y - s.y, tg.x - s.x); s.vx = U.lerp(s.vx, Math.cos(a) * st.speed, Math.min(1, dt * 5)); s.vy = U.lerp(s.vy, Math.sin(a) * st.speed, Math.min(1, dt * 5)); } }
          if (st.wave) { const sp = Math.hypot(s.vx, s.vy) || 1, w = Math.cos(s.t * 16 + s.ph) * st.wave * 16 * dt; s.x += -s.vy / sp * w; s.y += s.vx / sp * w; }
          if (st.eat && !(s.eaten >= 2)) for (const e of this.eShots) if (!e.dead && U.dist(e.x, e.y, s.x, s.y) < s.r + (e.r || 6)) { e.dead = true; s.eaten = (s.eaten || 0) + 1; CB.FX.sparks(e.x, e.y, st.col, 3); }
        }
        s.x += s.vx * dt; s.y += s.vy * dt;
        if (s.x < this.camX - 60 || s.x > this.camX + W + 60 || s.y < -60 || s.y > H + 60) s.life = 0;
        if (s.kind === 'bolt' && s.life > 0) { if (this.damageTargets(s)) s.life = 0; continue; }
        if (s.life > 0 && this.damageTargets(s)) s.life = 0;
        if (s.life > 0 && s.kind !== 'ally' && this.shotSolidAt(s.x, s.y)) { s.life = 0; CB.FX.sparks(s.x, s.y, '#fff6c8', 2); }
      }
      this.pShots = this.pShots.filter((s) => s.life > 0);
    }
    updateEShots(dt) {
      const P = this.player, pb = P.box;
      for (const s of this.eShots) {
        if (s.dead) continue;
        if (s.delay > 0) { s.delay -= dt; continue; }
        s.t += dt; s.life -= dt;
        if (s.life <= 0) {
          if (s.kind === 'cluster') { for (let i = 0; i < s.split; i++) { const a = i / s.split * TAU + s.t; this.eShot({ x: s.x, y: s.y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, r: 7, col: s.col, pink: i === 0 }); } CB.FX.puff(s.x, s.y, 14, s.col); }
          s.dead = true; continue;
        }
        if (s.grav) s.vy += s.grav * dt;
        switch (s.kind) {
          case 'homing': { const a = Math.atan2(P.cy - s.y, P.cx - s.x); s.vx = U.lerp(s.vx, Math.cos(a) * s.spd, dt * 2); s.vy = U.lerp(s.vy, Math.sin(a) * s.spd, dt * 2); break; }
          case 'bubble': s.vy = U.lerp(s.vy, -50, dt); s.vx *= 0.99; s.x += Math.sin(s.t * 4) * 30 * dt; break;
          case 'cloud': s.vx *= 1 - dt * 0.6; s.vy *= 1 - dt * 0.6; break;
          case 'bounce': if (s.y + s.r > 470 && s.vy > 0) { s.y = 470 - s.r; s.vy = -620; CB.Audio.sfx('land'); } if (s.x < s.r || s.x > W - s.r) s.vx = -s.vx; break;
        }
        s.x += s.vx * dt; s.y += s.vy * dt;
        // impactos contra el suelo
        if ((s.kind === 'drop' || s.kind === 'drip' || s.kind === 'plaque' || s.kind === 'seed') && this.shotSolidAt(s.x, s.y + s.r)) {
          s.dead = true;
          if (s.kind === 'plaque') { const so = { x: s.x - 28, y: s.y + s.r - 56, w: 56, h: 56, block: true, ground: true }; if (!U.overlap(so, pb)) { this.solids.push(so); this.temps.push({ s: so, life: 6 }); } CB.FX.shake(5, 0.15); }
          else if (s.kind === 'seed') { const e = this.spawnEnemy('tumor_turret', s.x, s.y - 10, { hp: 12 }); e.active = true; CB.FX.puff(s.x, s.y, 16, s.col); }
          else CB.FX.puff(s.x, s.y + s.r, 8, s.col);
          continue;
        }
        if (s.x < this.camX - 300 || s.x > this.camX + W + 300 || s.y > H + 80 || s.y < -400) { s.dead = true; continue; }
        if (this.state === 'play' && U.circRect(s.x, s.y, s.r * (s.kind === 'cloud' ? 0.7 : 0.85), pb)) {
          if (P.hurt()) { if (s.kind !== 'cloud' && s.kind !== 'shock') s.dead = true; }
        }
      }
      this.eShots = this.eShots.filter((s) => !s.dead);
    }
    updateBeams(dt) {
      const P = this.player;
      for (const b of this.beams) {
        b.t += dt;
        if (b.src && !b.src.dead) { b.x1 = b.src.x; b.y1 = b.src.y; }
        if (b.t > b.warn && !b.fired) { b.fired = true; CB.Audio.sfx('laser'); CB.FX.shake(5, 0.2); if (b.onFire) b.onFire(); }
        if (b.fired && b.sweep) b.ang += b.sweep * dt / b.active;
        b.x2 = b.x1 + Math.cos(b.ang) * b.len; b.y2 = b.y1 + Math.sin(b.ang) * b.len;
        if (b.fired && b.t < b.warn + b.active && this.state === 'play' && U.segDist(P.cx, P.cy, b.x1, b.y1, b.x2, b.y2) < b.w / 2 + 12) P.hurt();
      }
      this.beams = this.beams.filter((b) => b.t < b.warn + b.active);
    }
    // ---------- Pausa ----------
    pauseItems() { return ['Continuar', 'Reiniciar', 'Configuración de controles', this.c.mode === 'covid' ? 'Abandonar (vuelve al inicio)' : 'Salir al mapa']; }
    updatePause() {
      const I = CB.Input, items = this.pauseItems();
      if (I.hit('up')) { this.pauseSel = (this.pauseSel + items.length - 1) % items.length; CB.Audio.sfx('select'); }
      if (I.hit('down')) { this.pauseSel = (this.pauseSel + 1) % items.length; CB.Audio.sfx('select'); }
      if (I.hit('back') || I.hit('pause')) { this.paused = false; return; }
      if (I.hit('confirm')) this.pauseAction(this.pauseSel);
    }
    pauseAction(i) {
      CB.Audio.sfx('confirm');
      if (i === 0) this.paused = false;
      else if (i === 1) { const c = this.c.mode === 'covid' ? CB.Game.covidStart() : this.c; CB.Engine.go(() => LevelScene.create(c)); }
      else if (i === 2) { const self = this; CB.Engine.go(() => new CB.ControlsScene(() => { self.paused = true; return self; })); }
      else { CB.Engine.go(() => new CB.OverworldScene({ island: (CB.islandOf(this.c.id) || { id: 1 }).id, focus: this.c.mode === 'normal' ? this.c.id : undefined })); }
    }
    onPointer(x, y, type) {
      if (type !== 'down') return;
      if (this.paused) {
        this.pauseItems().forEach((s, i) => { const r = { x: 85, y: 210 + i * 62, w: 340, h: 48 }; if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { this.pauseSel = i; this.pauseAction(i); } });
      }
    }
    finish(won) {
      if (this.finished) return; this.finished = true;
      CB.Game.stageEnded(this, won);
    }
    // ---------- Dibujo ----------
    draw(ctx) {
      const sh = CB.FX.shakeOffset();
      const t = CB.time, th = this.lvl.theme;
      // Arenas de jefe (art/stage.js): planos de profundidad detrás del juego y, en la presentación, acercamiento de
      // cámara con paralaje por capas. Solo cambia el dibujo: la física y las zonas de golpe no se tocan.
      const ST = this.isBoss && CB.Stage ? CB.Stage : null, cam = ST ? ST.camera(this) : null;
      const plane = (k, fn) => { if (!cam) { fn(); return; } ctx.save(); ST.zoom(ctx, cam, k); fn(); ctx.restore(); };
      ctx.save(); ctx.translate(sh.x, sh.y);
      plane(0.35, () => { CB.drawBackground(ctx, this.lvl, this.camX, t); if (ST) ST.drawBack(ctx, this, t); });
      if (ST) plane(0.7, () => ST.drawMid(ctx, this, t));
      plane(1, () => {
        ctx.save(); ctx.translate(-Math.round(this.camX), 0);
        this.drawWorld(ctx, t, th);
        ctx.restore();
      });
      plane(1.25, () => CB.drawForeground(ctx, this.lvl, this.camX, t));
      // niebla del olvido (La Gran Maraña)
      if (this.fog > 0.02) {
        const P = this.player, px = P.cx - this.camX, py = P.cy;
        const g = ctx.createRadialGradient(px, py, 70, px, py, 260);
        g.addColorStop(0, 'rgba(40,40,55,0)'); g.addColorStop(1, `rgba(40,40,55,${this.fog})`);
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
      if (ST) ST.drawOverlay(ctx, this); // foco y franjas de cine (solo en la presentación)
      this.drawHUD(ctx, t);
      if (this.paused) this.drawPause(ctx);
    }
    drawWorld(ctx, t, th) {
      const A = CB.Art, INK = A.INK, cx0 = this.camX - 60, cx1 = this.camX + W + 60;
      // líquido en los fosos
      if (!this.isFlight) {
      ctx.fillStyle = th.liquid;
      ctx.beginPath(); ctx.moveTo(cx0, H); for (let x = cx0; x <= cx1; x += 20) ctx.lineTo(x, H - 26 + Math.sin(x * 0.03 + t * 3) * 5); ctx.lineTo(cx1, H); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); for (let x = cx0; x <= cx1; x += 20) ctx.lineTo(x, H - 26 + Math.sin(x * 0.03 + t * 3) * 5); ctx.stroke();
      }
      // válvulas aplastantes (detrás)
      for (const c of this.crushers) {
        if (c.x + c.w < cx0 || c.x > cx1) continue;
        const bot = c.cur || 60;
        ctx.fillStyle = th.mid; A.roundRect(ctx, c.x, -20, c.w, bot + 20, 14); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke();
        ctx.fillStyle = 'rgba(26,16,8,0.25)'; for (let y = 10; y < bot - 10; y += 26) ctx.fillRect(c.x + 8, y, c.w - 16, 6);
        ctx.fillStyle = '#e8574a'; ctx.beginPath(); for (let i = 0; i < 4; i++) { ctx.moveTo(c.x + i * c.w / 4, bot); ctx.lineTo(c.x + i * c.w / 4 + c.w / 8, bot + 12); ctx.lineTo(c.x + (i + 1) * c.w / 4, bot); } ctx.fill(); ctx.stroke();
      }
      // goteros
      for (const d of this.drippers) { if (d.x < cx0 || d.x > cx1) continue; ctx.fillStyle = th.mid; ctx.beginPath(); ctx.moveTo(d.x - 22, 0); ctx.quadraticCurveTo(d.x, 70, d.x + 22, 0); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); const k = d.t / d.period; ctx.fillStyle = th.liquid; ctx.beginPath(); ctx.arc(d.x, 40 + k * 8, 3 + k * 6, 0, TAU); ctx.fill(); ctx.stroke(); }
      // sólidos
      for (const s of this.solids) {
        if (s.x + s.w < cx0 || s.x > cx1) continue;
        if (s.disabled > 0) ctx.globalAlpha = 0.25;
        if (s.mover) this.drawMover(ctx, s, t);
        else if (s.oneWay) this.drawPlatform(ctx, s, th, t);
        else if (s.block) {
          if (s.temp !== false && this.temps.some((tp) => tp.s === s)) CB.drawLook(ctx, 'plaque', s.x + s.w / 2, s.y + s.h / 2, s.w / 2, t, '#aab7b8', { mood: 'sleepy' });
        } else this.drawGround(ctx, s, th, t);
        ctx.globalAlpha = 1;
      }
      // espinas / cristales
      for (const h of this.hazards) {
        if (h.x + h.w < cx0 || h.x > cx1) continue;
        const n = Math.max(2, Math.round(h.w / 18));
        for (let i = 0; i < n; i++) {
          const bx = h.x + i * h.w / n, bw = h.w / n;
          ctx.fillStyle = '#f3e7cf'; ctx.beginPath(); ctx.moveTo(bx, h.y + h.h); ctx.lineTo(bx + bw / 2, h.y - 4 + Math.sin(t * 4 + i) * 2); ctx.lineTo(bx + bw, h.y + h.h); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
        }
      }
      // suelo inflamado (jefe)
      for (const f of this.floorHaz) {
        const on = f.t > f.warn;
        ctx.fillStyle = on ? 'rgba(231,76,60,0.85)' : (Math.sin(t * 25) > 0 ? 'rgba(255,216,74,0.5)' : 'rgba(231,76,60,0.25)');
        ctx.fillRect(f.x, 456, f.w, 16);
        if (on) for (let x = f.x + 10; x < f.x + f.w; x += 40) { ctx.fillStyle = '#f5b041'; ctx.beginPath(); ctx.moveTo(x - 10, 470); ctx.quadraticCurveTo(x, 440 - Math.sin(t * 20 + x) * 10, x + 10, 470); ctx.fill(); }
      }
      // antígenos rosas (parry)
      for (const a of this.antigens) {
        if (a.x < cx0 || a.x > cx1) continue;
        ctx.globalAlpha = a.cd > 0 ? 0.25 : 1;
        const y = a.y + Math.sin(a.t * 3) * 6;
        A.star(ctx, a.x, y, a.r, a.r * 0.55, 6, '#ff7eb6'); A.face(ctx, a.x, y, a.r * 0.6, { mood: 'happy' });
        ctx.globalAlpha = 1;
      }
      // monedas ATP
      for (const c of this.coins) {
        if (c.got || c.x < cx0 || c.x > cx1) continue;
        const s = Math.abs(Math.cos(t * 3 + c.x));
        ctx.save(); ctx.translate(c.x, c.y + Math.sin(t * 2 + c.x) * 4); ctx.scale(Math.max(0.15, s), 1);
        ctx.fillStyle = c.taken ? 'rgba(200,200,200,0.6)' : '#ffd84a'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
        A.text(ctx, 'ATP', 0, 1, 9, INK, 'center', false);
        ctx.restore();
      }
      // foco de la enfermedad
      const c = this.core;
      if (c && c.hp > 0 && c.x > cx0 - 100 && c.x < cx1 + 100) this.drawCore(ctx, c, t);
      // marcas de advertencia
      for (const w of this.warns) { ctx.globalAlpha = 0.5 + Math.sin(t * 30) * 0.3; ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.moveTo(w.x - 14, 0); ctx.lineTo(w.x + 14, 0); ctx.lineTo(w.x, 24); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); A.text(ctx, '!', w.x, 9, 14, INK, 'center', false); ctx.globalAlpha = 1; }
      // sombras en el suelo (dan sensación de volumen)
      if (A.hiQ()) {
        const P = this.player;
        if (!P.hidden && !P.dead) this.drawShadow(ctx, P.x, P.y - 4, 22);
        for (const e of this.enemies) if (!e.dead && e.active && e.x > cx0 && e.x < cx1 && e.d.beh !== 'block') this.drawShadow(ctx, e.x, e.y + e.r * 0.5, e.r);
        if (this.boss && !this.boss.dying) for (const tg of this.boss.targets()) this.drawShadow(ctx, tg.x, tg.y + tg.r * 0.6, tg.r * 0.9);
      }
      // enemigos y jefe
      for (const e of this.enemies) if (!e.dead && e.x > cx0 - 60 && e.x < cx1 + 60) e.draw(ctx);
      if (this.boss) this.boss.draw(ctx);
      // rayos (advertencia)
      for (const b of this.beams) {
        if (!b.fired) { ctx.globalAlpha = 0.35 + Math.sin(t * 30) * 0.2; ctx.strokeStyle = '#e8574a'; ctx.lineWidth = 3; ctx.setLineDash([12, 8]); ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2 || b.x1 + Math.cos(b.ang) * b.len, b.y2 || b.y1 + Math.sin(b.ang) * b.len); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
      }
      this.drawInjection(ctx);
      this.player.draw(ctx);
      // disparos del jugador
      for (const s of this.pShots) this.drawPShot(ctx, s, t);
      // disparos enemigos
      for (const s of this.eShots) if (!(s.delay > 0)) this.drawEShot(ctx, s, t);
      // rayos activos
      for (const b of this.beams) {
        if (!b.fired) continue;
        const k = 1 - Math.abs(((b.t - b.warn) / b.active) * 2 - 1) * 0.3;
        ctx.lineCap = 'round';
        if (b.lightning) { ctx.strokeStyle = INK; ctx.lineWidth = b.w * 0.6 + 5; ctx.beginPath(); let x = b.x1, y = 0; ctx.moveTo(x, y); while (y < 470) { y += 40; x = b.x1 + U.rand(-16, 16); ctx.lineTo(x, y); } ctx.stroke(); ctx.strokeStyle = b.col; ctx.lineWidth = b.w * 0.6; ctx.stroke(); continue; }
        ctx.strokeStyle = INK; ctx.lineWidth = b.w * k + 6; ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
        ctx.strokeStyle = b.col; ctx.lineWidth = b.w * k; ctx.stroke();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = b.w * k * 0.35; ctx.stroke();
      }
      CB.FX.draw(ctx);
    }
    // Suelo orgánico: degradado de luz, textura de células, labio carnoso iluminado
    drawGround(ctx, s, th, t) {
      const A = CB.Art, INK = A.INK, hq = A.hiQ();
      const bot = Math.min(H + 20, s.y + s.h);
      if (hq) { const g = ctx.createLinearGradient(0, s.y, 0, bot); g.addColorStop(0, th.ground); g.addColorStop(1, 'rgba(40,15,8,1)'); ctx.fillStyle = th.ground; ctx.fillRect(s.x, s.y, s.w, bot - s.y); ctx.globalAlpha = 0.45; ctx.fillStyle = g; ctx.fillRect(s.x, s.y, s.w, bot - s.y); ctx.globalAlpha = 1; }
      else { ctx.fillStyle = th.ground; ctx.fillRect(s.x, s.y, s.w, bot - s.y); }
      // textura: células del tejido (posiciones fijas por bloque)
      if (!s._tex) { const r = CB.U.rng(Math.floor(s.x * 7 + s.y)); s._tex = []; for (let x = s.x + 14; x < s.x + s.w - 10; x += 26 + r() * 18) for (let y = s.y + 34; y < Math.min(H, s.y + s.h); y += 24 + r() * 14) s._tex.push([x + r() * 10, y, 6 + r() * 8, r()]); }
      for (const [x, y, rr, v] of s._tex) {
        ctx.fillStyle = 'rgba(26,16,8,0.12)'; ctx.beginPath(); ctx.ellipse(x, y, rr, rr * 0.7, v, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.beginPath(); ctx.arc(x - rr * 0.3, y - rr * 0.25, rr * 0.35, 0, TAU); ctx.fill();
      }
      // labio superior carnoso
      ctx.fillStyle = th.top; ctx.beginPath(); ctx.moveTo(s.x, s.y + 18);
      for (let x = s.x; x <= s.x + s.w; x += 12) ctx.lineTo(x, s.y + 15 + Math.sin(x * 0.18 + t * 1.5) * 3 + Math.sin(x * 0.05) * 2);
      ctx.lineTo(s.x + s.w, s.y - 2); ctx.quadraticCurveTo(s.x + s.w / 2, s.y - 6, s.x, s.y - 2); ctx.closePath(); ctx.fill();
      if (hq) { const g2 = ctx.createLinearGradient(0, s.y - 4, 0, s.y + 18); g2.addColorStop(0, 'rgba(255,255,255,0.45)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g2; ctx.fill(); }
      // gotitas que cuelgan del labio
      ctx.fillStyle = th.top; for (let x = s.x + 30; x < s.x + s.w - 20; x += 70) { const d = 4 + Math.sin(x + t * 2) * 2; ctx.beginPath(); ctx.ellipse(x, s.y + 18 + d, 3.5, d, 0, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(s.x, bot); ctx.lineTo(s.x, s.y - 2); ctx.quadraticCurveTo(s.x + s.w / 2, s.y - 6, s.x + s.w, s.y - 2); ctx.lineTo(s.x + s.w, bot); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.x + 6, s.y + 1); ctx.quadraticCurveTo(s.x + s.w / 2, s.y - 3, s.x + s.w - 6, s.y + 1); ctx.stroke();
    }
    drawPlatform(ctx, s, th, t) {
      const A = CB.Art, INK = A.INK;
      // entorno que reacciona: la plataforma se hunde un poco cuando la pisas y tiene carita
      const TC = CB.Toon ? CB.Toon.cfg() : {}, onIt = TC.react && this.player && this.player.onGround && this.player.ground === s;
      if (onIt || TC.faces) { ctx.save(); if (onIt) { ctx.translate(s.x + s.w / 2, s.y); ctx.scale(1.02, 0.86); ctx.translate(-(s.x + s.w / 2), -s.y + 3); } this._drawPlatform(ctx, s, th, t); if (TC.faces && s.w > 90 && this.player) CB.Toon.eyes(ctx, s.x + s.w / 2, s.y + s.h * 0.55, 6, this.player.x, this.player.cy, s.x); ctx.restore(); return; }
      this._drawPlatform(ctx, s, th, t);
    }
    _drawPlatform(ctx, s, th, t) {
      const A = CB.Art, INK = A.INK;
      // sombra suave debajo
      if (A.hiQ()) { ctx.fillStyle = 'rgba(30,10,5,0.22)'; ctx.beginPath(); ctx.ellipse(s.x + s.w / 2, s.y + s.h + 10, s.w * 0.45, 7, 0, 0, TAU); ctx.fill(); }
      ctx.fillStyle = th.top; A.roundRect(ctx, s.x, s.y, s.w, s.h + 4, 10); ctx.fill();
      A.volume(ctx, s.x + s.w / 2, s.y + 6, s.w * 0.5, 0.7);
      ctx.strokeStyle = INK; ctx.lineWidth = 3; A.roundRect(ctx, s.x, s.y, s.w, s.h + 4, 10); ctx.stroke();
      ctx.fillStyle = 'rgba(26,16,8,0.16)'; for (let x = s.x + 14; x < s.x + s.w - 8; x += 22) { ctx.beginPath(); ctx.ellipse(x, s.y + 13, 4, 2.5, 0, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.x + 10, s.y + 4); ctx.lineTo(s.x + s.w - 10, s.y + 4); ctx.stroke();
    }
    // Sombra elíptica sobre el suelo más cercano bajo (x, y)
    drawShadow(ctx, x, y, r) {
      let gy = null;
      for (const s of this.solids) { if (s.disabled > 0 || x < s.x || x > s.x + s.w || s.y < y - 2) continue; if (gy === null || s.y < gy) gy = s.y; }
      if (gy === null || gy - y > 320) return;
      const k = Math.max(0.25, 1 - (gy - y) / 320);
      ctx.fillStyle = `rgba(30,10,5,${0.28 * k})`; ctx.beginPath(); ctx.ellipse(x, gy + 1, r * 1.1 * k, r * 0.28 * k + 2, 0, 0, TAU); ctx.fill();
    }
    drawMover(ctx, s, t) {
      // Plataforma móvil: un glóbulo rojo aplanado
      const A = CB.Art;
      ctx.fillStyle = '#d64541'; A.roundRect(ctx, s.x, s.y, s.w, s.h + 6, 12); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#a93226'; A.roundRect(ctx, s.x + 18, s.y + 6, s.w - 36, 8, 4); ctx.fill();
      A.pieEye(ctx, s.x + s.w / 2 - 12, s.y + 12, 4, 6, Math.sign(s.dx || 0), 0, false); A.pieEye(ctx, s.x + s.w / 2 + 12, s.y + 12, 4, 6, Math.sign(s.dx || 0), 0, false);
    }
    drawCore(ctx, c, t) {
      const A = CB.Art, cat = CB.CATS[c.cat] || { col: '#c0392b', short: 'VIRUS' };
      const pool = CB.ENEMY_POOLS[c.cat] || CB.ENEMY_POOLS.viral;
      const look = CB.ENEMY_TYPES[pool.ground[0]].look;
      const cy = c.y - c.r;
      // base / nido
      ctx.fillStyle = cat.col; ctx.globalAlpha = 0.85; A.blob(ctx, c.x, c.y - 12, c.r * 1.6, 26, t, cat.col, 0.15, 6); ctx.globalAlpha = 1;
      CB.drawLook(ctx, look, c.x, cy - 10 + Math.sin(t * 3) * 4, c.r, t, c.flash > 0 ? '#fff' : cat.col, { mood: c.active ? 'angry' : 'sleepy', dir: -1, legs: false, noLegs: true });
      A.hat(ctx, 'crown', c.x, cy - c.r - 14, 34);
      if (c.active) { const w = 120; ctx.fillStyle = A.INK; ctx.fillRect(c.x - w / 2, cy - c.r - 54, w, 10); ctx.fillStyle = '#e8574a'; ctx.fillRect(c.x - w / 2 + 2, cy - c.r - 52, (w - 4) * c.hp / c.maxHp, 6); A.text(ctx, this.def.kind === 'save' ? 'CARCELERO: ' + this.def.jailer : 'FOCO: ' + this.def.name, c.x, cy - c.r - 68, 13, '#fff6e0'); }
    }
    // Proyectiles propios de cada personaje (forma y color según data/attacks.js)
    drawSkinShot(ctx, s, t) {
      const A = CB.Art, INK = A.INK, st = s.st, a = Math.atan2(s.vy, s.vx), r = s.r || 7;
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a); if (s.echoShot) ctx.globalAlpha = 0.6;
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.fillStyle = st.col;
      switch (st.look) {
        case 'bite': { const op = Math.abs(Math.sin(s.t * 18)) * 0.7; ctx.beginPath(); ctx.arc(0, 0, r, op, TAU - op); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-r * 0.2, -r * 0.5, 2, 0, TAU); ctx.fill(); break; }
        case 'twin': ctx.fillStyle = 'rgba(159,198,255,0.45)'; ctx.fillRect(-20, -2, 16, 4); ctx.fillStyle = st.col; A.roundRect(ctx, -6, -4, 14, 8, 4); ctx.fill(); ctx.stroke(); break;
        case 'Y': ctx.rotate(Math.PI / 2); ctx.lineCap = 'round'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, r); ctx.lineTo(0, 0); ctx.lineTo(-r * 0.8, -r); ctx.moveTo(0, 0); ctx.lineTo(r * 0.8, -r); ctx.stroke(); ctx.strokeStyle = st.col; ctx.lineWidth = 3; ctx.stroke(); break;
        case 'needle': ctx.fillStyle = 'rgba(255,158,199,0.5)'; ctx.fillRect(-28, -2, 22, 4); ctx.fillStyle = st.col; ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-9, -5); ctx.lineTo(-9, 5); ctx.closePath(); ctx.fill(); ctx.stroke(); break;
        case 'drop': ctx.beginPath(); ctx.moveTo(r + 4, 0); ctx.quadraticCurveTo(0, -r, -r, 0); ctx.quadraticCurveTo(0, r, r + 4, 0); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(-1, -2, 2, 0, TAU); ctx.fill(); break;
        case 'bubble': ctx.globalAlpha *= 0.85; ctx.beginPath(); ctx.arc(0, 0, r + 1, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.35, r * 0.3, 0, TAU); ctx.fill(); break;
        case 'ring': ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); ctx.strokeStyle = s.stun ? '#ffffff' : st.col; ctx.lineWidth = 3; ctx.stroke(); if (s.stun) A.text(ctx, 'z', 0, 0, 10, '#9fd3e8', 'center', false); break;
        case 'strand': ctx.lineCap = 'round'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-18, Math.sin(s.t * 30 + (s.ph || 0)) * 4); ctx.quadraticCurveTo(-8, -5, r, 0); ctx.stroke(); ctx.strokeStyle = st.col; ctx.lineWidth = 3.5; ctx.stroke(); ctx.fillStyle = st.col; ctx.beginPath(); ctx.arc(r, 0, 4, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke(); break;
        case 'capsule': case 'pill': { // cápsula o píldora de la Farmacia (dos colores)
          if (st.look === 'capsule') ctx.rotate(s.t * 9);
          ctx.save(); ctx.beginPath(); A.roundRect(ctx, -r * 1.4, -r * 0.75, r * 2.8, r * 1.5, r * 0.75); ctx.clip();
          ctx.fillStyle = st.col; ctx.fillRect(-r * 1.4, -r, r * 1.4, r * 2); ctx.fillStyle = st.col2 || '#fff'; ctx.fillRect(0, -r, r * 1.4, r * 2); ctx.restore();
          ctx.beginPath(); A.roundRect(ctx, -r * 1.4, -r * 0.75, r * 2.8, r * 1.5, r * 0.75); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(-r * 0.9, -r * 0.45, r * 1.4, r * 0.22);
          if (r > 14) { ctx.fillStyle = INK; ctx.font = CB.Art.font(Math.round(r * 0.7)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('IBU', r * 0.7, 1); }
          break;
        }
        case 'beam': { // pulso del súper Interferón
          ctx.globalAlpha *= 0.85; const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.6); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, st.col); g.addColorStop(1, 'rgba(159,211,255,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, r * 2.2, r, 0, 0, TAU); ctx.fill(); break;
        }
        default: ctx.beginPath(); ctx.ellipse(0, 0, r * 1.3, r * 0.85, 0, 0, TAU); ctx.fill(); ctx.stroke();
      }
      ctx.restore(); ctx.globalAlpha = 1;
    }
    drawPShot(ctx, s, t) {
      const A = CB.Art;
      // ---- efectos de los ataques especiales ----
      if (s.kind === 'area') {
        const k = Math.max(0, s.life);
        if (s.vis === 'bite') { // boca de pseudópodos que se cierra
          const open = Math.min(1, k / 0.32) * 0.9;
          ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a || 0);
          ctx.fillStyle = 'rgba(236,199,155,0.85)'; ctx.strokeStyle = A.INK; ctx.lineWidth = 4;
          for (const sg of [-1, 1]) { ctx.beginPath(); ctx.arc(-20, 0, s.r * 0.9, sg * open, sg * (Math.PI - 0.3), sg < 0); ctx.lineTo(-20, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
          ctx.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { const xx = -20 + 18 + i * 12; ctx.beginPath(); ctx.moveTo(xx, -s.r * 0.1 * open * 4); ctx.lineTo(xx + 5, 0); ctx.lineTo(xx + 10, -s.r * 0.1 * open * 4); ctx.fill(); }
          ctx.restore();
        } else if (s.vis === 'boom') {
          ctx.globalAlpha = Math.min(1, k * 3); ctx.fillStyle = '#e8673a'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * (1.2 - k * 2), 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
          for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(s.x + Math.cos(a) * s.r * 0.7, s.y + Math.sin(a) * s.r * 0.7, 5, 0, TAU); ctx.fill(); }
        } else if (s.vis === 'fibrin') { // malla de fibrina pegajosa
          ctx.globalAlpha = Math.min(0.9, k * 1.5); ctx.strokeStyle = '#f3dcbc'; ctx.lineWidth = 3;
          for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI + Math.sin(t + i) * 0.05; ctx.beginPath(); ctx.moveTo(s.x + Math.cos(a) * s.r, s.y + Math.sin(a) * s.r * 0.6); ctx.lineTo(s.x - Math.cos(a) * s.r, s.y - Math.sin(a) * s.r * 0.6); ctx.stroke(); }
          ctx.strokeStyle = '#d9822b'; ctx.lineWidth = 2; for (const rr of [0.35, 0.7, 1]) { ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r * rr, s.r * rr * 0.6, 0, 0, TAU); ctx.stroke(); }
          ctx.fillStyle = '#d9822b'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(s.x + Math.cos(i * 1.3 + t) * s.r * 0.5, s.y + Math.sin(i * 2.1) * s.r * 0.3, 5, 0, TAU); ctx.fill(); }
          ctx.globalAlpha = 1;
        } else if (s.vis === 'filter') { // remolino filtrante alrededor de la Kupffer
          ctx.save(); ctx.translate(s.x, s.y); ctx.globalAlpha = Math.min(0.85, k * 2);
          for (let i = 0; i < 3; i++) { ctx.rotate(t * 4 + i * 2.1); ctx.strokeStyle = i % 2 ? '#c27a4a' : '#f3dcbc'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, s.r * (0.6 + i * 0.18), 0, Math.PI * 1.2); ctx.stroke(); }
          ctx.restore(); ctx.globalAlpha = 1;
        } else if (s.vis === 'calm') { // onda de calma del T regulador
          const g = 1 - k / 0.55; ctx.globalAlpha = Math.max(0, k * 1.6); ctx.strokeStyle = '#9fd3e8'; ctx.lineWidth = 10 * (1 - g) + 2;
          ctx.beginPath(); ctx.arc(s.x, s.y, s.r * g, 0, TAU); ctx.stroke();
          A.text(ctx, 'Zzz', s.x, s.y - s.r * g - 10, 18, '#9fd3e8', 'center', A.INK); ctx.globalAlpha = 1;
        } else if (s.vis === 'hcloud') {
          ctx.globalAlpha = Math.min(0.75, k); A.blob(ctx, s.x, s.y, s.r, s.r * 0.7, t * 2 + s.x, 'rgba(126,87,194,0.55)', 0.15, 5, 2);
          ctx.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(s.x + Math.cos(t * 2 + i) * s.r * 0.6, s.y + Math.sin(t * 3 + i * 2) * s.r * 0.4, 3, 0, TAU); ctx.fill(); }
          ctx.globalAlpha = 1;
        }
        return;
      }
      if (s.kind === 'bolt') {
        const a = Math.atan2(s.vy, s.vx); ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a);
        if (s.vis === 'lance') { ctx.fillStyle = '#ff9ec7'; ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-18, -4); ctx.lineTo(-18, 4); ctx.closePath(); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 2; ctx.stroke(); }
        else if (s.vis === 'tendril') { ctx.strokeStyle = '#e0c47c'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-26, Math.sin(t * 30) * 4); ctx.quadraticCurveTo(-10, -6, 8, 0); ctx.stroke(); }
        else if (s.vis === 'torpedo') { ctx.fillStyle = '#4a7bd0'; A.roundRect(ctx, -20, -7, 34, 14, 7); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 2.5; ctx.stroke(); ctx.fillStyle = '#f5b041'; ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(-32, -6 - Math.random() * 3); ctx.lineTo(-32, 6 + Math.random() * 3); ctx.closePath(); ctx.fill(); }
        else { ctx.fillStyle = 'rgba(159,211,255,0.5)'; ctx.beginPath(); ctx.ellipse(-16, 0, 24, 9, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#9fd3ff'; ctx.beginPath(); ctx.ellipse(0, 0, 16, 10, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 2.5; ctx.stroke(); A.star(ctx, 0, 0, 7, 3, 4, '#fff'); }
        ctx.restore(); return;
      }
      if (s.kind === 'homing') {
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.atan2(s.vy, s.vx) + Math.PI / 2);
        ctx.strokeStyle = A.INK; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 9); ctx.lineTo(0, 0); ctx.lineTo(-6, -8); ctx.moveTo(0, 0); ctx.lineTo(6, -8); ctx.stroke();
        ctx.strokeStyle = this.player.skin.accCol || '#ffd84a'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); return;
      }
      if (s.kind === 'grenade') { A.blob(ctx, s.x, s.y, s.r, s.r, t * 4, '#e8673a', 0.1); ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(s.x + 3, s.y - 3, 3, 0, TAU); ctx.fill(); return; }
      if (s.kind === 'orb') { A.blob(ctx, s.x, s.y, s.r, s.r, t * 3, '#c9b8e8', 0.08); ctx.globalAlpha = 0.6; ctx.fillStyle = '#6a5a8f'; ctx.beginPath(); ctx.ellipse(s.x, s.y + 2, 8, 5, 0.3, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; return; }
      if (s.kind === 'boomerang') { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.spin || 0); A.star(ctx, 0, 0, s.r, s.r * 0.45, 4, s.col || '#9fd3ff'); A.star(ctx, 0, 0, s.r * 0.45, s.r * 0.2, 4, '#fff'); ctx.restore(); return; }
      if (s.vis === 'mast') { ctx.fillStyle = '#e85a8a'; ctx.strokeStyle = A.INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.x, s.y, 7, 0, TAU); ctx.fill(); ctx.stroke(); return; }
      if (s.kind === 'granule' && s.st && s.st.look !== 'oval') { this.drawSkinShot(ctx, s, t); return; }
      if (s.kind === 'granule') {
        const a = Math.atan2(s.vy, s.vx);
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a);
        ctx.fillStyle = 'rgba(255,246,200,0.5)'; ctx.beginPath(); ctx.ellipse(-12, 0, 14, 4, 0, 0, TAU); ctx.fill();
        const k = (s.r || 7) / 7; ctx.scale(k, k);
        ctx.fillStyle = s.st ? s.st.col : this.player.special === 'perforin' ? '#ff9ec7' : '#fff6c8'; ctx.beginPath(); ctx.ellipse(0, 0, 9, 6, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 2; ctx.stroke();
        ctx.restore();
      } else if (s.kind === 'spread') {
        ctx.fillStyle = '#f5b041'; ctx.strokeStyle = A.INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.x, s.y, 6, 0, TAU); ctx.fill(); ctx.stroke();
      } else if (s.kind === 'net') {
        const r = s.netT != null ? s.r * (0.85 + Math.sin(t * 10) * 0.05) : 14;
        ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = 2;
        ctx.globalAlpha = s.netT != null ? Math.min(1, s.netT * 2) : 1;
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI; ctx.beginPath(); ctx.moveTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r); ctx.lineTo(s.x - Math.cos(a) * r, s.y - Math.sin(a) * r); ctx.stroke(); }
        for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.arc(s.x, s.y, r * k / 3, 0, TAU); ctx.stroke(); }
        ctx.globalAlpha = 1;
        if (s.netT == null) { ctx.fillStyle = '#8f6db5'; ctx.beginPath(); ctx.arc(s.x, s.y, 8, 0, TAU); ctx.fill(); ctx.strokeStyle = A.INK; ctx.stroke(); }
      } else if (s.kind === 'ally') {
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.atan2(s.vy, s.vx) + Math.PI / 2);
        ctx.strokeStyle = A.INK; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, 0); ctx.lineTo(-6, -8); ctx.moveTo(0, 0); ctx.lineTo(6, -8); ctx.stroke();
        ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
      }
    }
    drawEShot(ctx, s, t) {
      const A = CB.Art, INK = A.INK;
      const col = s.pink ? '#ff7eb6' : s.col;
      switch (s.kind) {
        case 'shock': ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(s.x - 22, 470); ctx.quadraticCurveTo(s.x, 470 - 50 - Math.sin(t * 30) * 6, s.x + 22, 470); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); break;
        case 'cloud': ctx.globalAlpha = Math.min(1, s.life); A.blob(ctx, s.x, s.y, s.r, s.r * 0.8, t + s.x, col, 0.15, 5, 2); ctx.globalAlpha = 1; break;
        case 'bubble': ctx.fillStyle = s.pink ? '#ff9ec7' : 'rgba(240,248,255,0.7)'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); A.shine(ctx, s.x, s.y, s.r); break;
        case 'homing': CB.drawLook(ctx, 'tangle', s.x, s.y, s.r, t * 2 + s.x, col, { mood: 'angry' }); break;
        case 'plaque': CB.drawLook(ctx, 'plaque', s.x, s.y, s.r, t, col, {}); break;
        case 'seed': A.blob(ctx, s.x, s.y, s.r, s.r, t, col, 0.1); break;
        case 'spike': case 'dart': {
          const a = Math.atan2(s.vy, s.vx);
          ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a);
          ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -7); ctx.lineTo(-4, 0); ctx.lineTo(-8, 7); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
          ctx.restore(); break;
        }
        case 'cluster': A.blob(ctx, s.x, s.y, s.r, s.r, t * 3, col, 0.2, 5); A.face(ctx, s.x, s.y, s.r * 0.8, { mood: 'grin' }); break;
        default:
          if (A.hiQ()) { ctx.globalAlpha = 0.25 + Math.sin(t * 12 + s.x) * 0.08; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 1.9, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
          ctx.fillStyle = col; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill(); A.volume(ctx, s.x, s.y, s.r); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(s.x - s.r * 0.3, s.y - s.r * 0.3, s.r * 0.3, 0, TAU); ctx.fill();
          if (s.r > 14) A.face(ctx, s.x, s.y, s.r * 0.8, { mood: 'grin' });
      }
    }
    // Tarjeta al empezar: «¡VENTAJA! El Neutrófilo es fuerte contra las Bacterias»
    drawMatchupCard(ctx, P) {
      const A = CB.Art, m = this.mu, strong = m.kind === 'strong', a = Math.min(1, this.muT / 0.5), cat = CB.catShort(this.isCovid ? 'covid' : this.def.cat);
      const best = strong ? null : CB.bestAgainst(this.isCovid ? 'covid' : this.def.cat).filter((k) => CB.Save.hasSkin(k.id)).map((k) => k.name)[0];
      ctx.save(); ctx.globalAlpha = a;
      A.panel(ctx, W / 2 - 230, 62, 460, best ? 66 : 50, strong ? '#e6f7e9' : '#fbe4df', 10);
      A.text(ctx, (strong ? '▲ ¡VENTAJA! ' : '▼ DESVENTAJA · ') + P.skin.name + (strong ? ' es fuerte contra ' : ' es débil contra ') + cat, W / 2, 80, 14, strong ? '#2e7d4a' : '#c8322b', 'center', false);
      A.text(ctx, strong ? '+35 % de daño y las cartas se llenan más rápido' : '−25 % de daño y las cartas se llenan más lento', W / 2, 100, 12, '#5a4632', 'center', false);
      if (best) A.text(ctx, '💡 Mejor opción aquí: ' + best, W / 2, 118, 12, '#2e5e8a', 'center', false);
      ctx.restore();
    }
    drawHUD(ctx, t) {
      const A = CB.Art, INK = A.INK, P = this.player;
      // Vida
      const low = P.hp <= 1;
      const hh = this.hudHurt; if (hh) { hh.t -= 1 / 60; if (hh.t <= 0) this.hudHurt = null; }
      const shk = hh ? Math.sin(hh.t * 70) * 6 * hh.t : 0;
      const hx = 16 + shk, hy = H - 62;
      A.panel(ctx, hx, hy, 92, 46, low && Math.sin(t * 10) > 0 ? '#e8574a' : '#fff6e0', 8);
      A.text(ctx, 'HP ' + P.hp, hx + 46, hy + 24, 26, low ? '#fff' : INK, 'center', low ? INK : false);
      for (let i = 0; i < P.maxHp; i++) {
        const x = hx + 112 + i * 26, y = hy + 22, full = i < P.hp;
        ctx.fillStyle = full ? '#e8574a' : 'rgba(26,16,8,0.25)';
        ctx.beginPath(); ctx.moveTo(x, y + 9); ctx.bezierCurveTo(x - 14, y - 2, x - 6, y - 14, x, y - 5); ctx.bezierCurveTo(x + 6, y - 14, x + 14, y - 2, x, y + 9); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      }
      // corazón que se rompe y cae
      if (hh) {
        const k = 1 - hh.t / 0.8, x = 16 + 112 + hh.lost * 26, y = hy + 22 + k * k * 60;
        ctx.globalAlpha = Math.max(0, 1 - k);
        for (const side of [-1, 1]) {
          ctx.save(); ctx.translate(x + side * (3 + k * 14), y); ctx.rotate(side * k * 0.9);
          ctx.fillStyle = '#e8574a'; ctx.beginPath();
          if (side < 0) { ctx.moveTo(0, 9); ctx.bezierCurveTo(-14, -2, -6, -14, 0, -5); ctx.lineTo(-3, 1); ctx.lineTo(1, 4); }
          else { ctx.moveTo(0, -5); ctx.bezierCurveTo(6, -14, 14, -2, 0, 9); ctx.lineTo(1, 4); ctx.lineTo(-3, 1); }
          ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
      // Cartas de habilidad
      const cx = hx + 112 + P.maxHp * 26 + 14;
      for (let i = 0; i < 5; i++) {
        const fill = U.clamp((P.meter - i * 100) / 100, 0, 1), x = cx + i * 24, y = hy + 4;
        ctx.fillStyle = '#fff6e0'; A.roundRect(ctx, x, y, 18, 36, 4); ctx.fill();
        if (fill > 0) { ctx.fillStyle = fill >= 1 ? (P.meter >= 500 ? (Math.sin(t * 12) > 0 ? '#ffd84a' : '#ff7eb6') : '#ffd84a') : '#c9b8a0'; ctx.fillRect(x + 2, y + 2 + 32 * (1 - fill), 14, 32 * fill); }
        ctx.strokeStyle = INK; ctx.lineWidth = 2.5; A.roundRect(ctx, x, y, 18, 36, 4); ctx.stroke();
        // brillo de la carta recién llenada por un parry
        if (P.cardGlow > 0 && i === Math.min(4, Math.ceil(P.meter / 100) - 1)) {
          const g = P.cardGlow / 0.9;
          ctx.fillStyle = `rgba(255,126,182,${0.5 * g})`; A.roundRect(ctx, x - 4, y - 4, 26, 44, 6); ctx.fill();
          A.star(ctx, x + 9, y - 8 - (1 - g) * 10, 8 * g + 2, 3.5 * g + 1, 5, '#ff9ec7');
        }
      }
      const exA = CB.exFor(P.skin);
      A.text(ctx, P.meter >= 500 ? '¡SÚPER LISTA!' : 'EX: ' + (P.isPlane ? exA.plane : exA.name), cx + 58, hy - 8, 13, P.meter >= 500 ? '#ffd84a' : '#fff6e0');
      // Arma
      const wx = cx + 134;
      A.text(ctx, CB.weaponName(P) + (CB.Input.autofire ? '  · AUTO' : ''), wx, hy + 22, 15, '#fff6e0', 'left');
      if (this.mu && this.mu.kind !== 'neutral') { ctx.font = A.font(15); const mx = wx + ctx.measureText(CB.weaponName(P) + (CB.Input.autofire ? '  · AUTO' : '')).width + 14; A.text(ctx, (this.mu.kind === 'strong' ? '▲ Ventaja ×' : '▼ Desventaja ×') + this.mu.k, mx, hy + 22, 12, this.mu.col, 'left'); }
      // (en la presentación del jefe la tarjeta de ventaja espera: sale al empezar el combate, con su tiempo completo)
      if (this.muT > 0 && this.mu && this.state !== 'win' && !(this.isBoss && this.state === 'intro' && CB.Stage)) this.drawMatchupCard(ctx, P);
      const ch = CB.PHARMACY.charm(), sup = CB.PHARMACY.sup();
      A.text(ctx, [P.skin.special ? '★ ' + P.skin.special.name : null, ch ? '◉ ' + ch.name : null, sup.price ? '✦ ' + sup.name : null].filter(Boolean).join('   '), wx, hy + 42, 12, '#ffd84a', 'left');
      if (P.chargeT > 0) { const sx = P.x - this.camX, sy = P.y - 84, k = P.chargeT / 0.9; ctx.fillStyle = A.INK; ctx.fillRect(sx - 26, sy, 52, 9); ctx.fillStyle = k >= 1 && Math.sin(t * 30) > 0 ? '#fff' : '#ff9e40'; ctx.fillRect(sx - 24, sy + 2, 48 * k, 5); }
      // Nombre de la etapa
      const cat = CB.CATS[this.def.cat] || CB.CATS.viral;
      A.text(ctx, this.isBoss ? this.def.name : this.def.name, 16, 22, 18, '#fff6e0', 'left');
      if (!this.isBoss) { ctx.font = A.font(18); const w = ctx.measureText(this.def.name).width; ctx.fillStyle = cat.col; A.roundRect(ctx, 24 + w, 12, ctx.measureText(cat.short).width * 0.7 + 18, 20, 6); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); A.text(ctx, cat.short, 33 + w, 23, 12, '#fff', 'left', false); }
      // Modo
      if (this.c.mode === 'covid') A.text(ctx, '☠ UNA SOLA VIDA · ETAPA ' + (this.c.carry.idx + 1) + '/' + CB.COVID.order.length, W - 16, 22, 15, '#ff9ec7', 'right');
      else if (this.c.mode === 'rush') A.text(ctx, 'BOSS RUSH ' + (this.c.carry.idx + 1) + '/' + this.c.carry.list.length + ' · ' + U.fmtTime(this.c.carry.time + this.stats.time), W - 16, 22, 15, '#ffd84a', 'right');
      else if (!this.isBoss && !this.isTutorial) { A.text(ctx, '⚡ ' + (this.coins.filter((c) => c.got || c.taken).length) + '/5', W - 16, 22, 18, '#ffd84a', 'right'); }
      // Progreso del nivel
      if (!this.isBoss) {
        const k = this.progress();
        ctx.fillStyle = 'rgba(26,16,8,0.5)'; A.roundRect(ctx, W / 2 - 150, 12, 300, 10, 5); ctx.fill();
        ctx.fillStyle = '#fff6e0'; A.roundRect(ctx, W / 2 - 150, 12, 300 * k, 10, 5); ctx.fill();
        ctx.fillStyle = P.skin.body; ctx.beginPath(); ctx.arc(W / 2 - 150 + 300 * k, 17, 9, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = '#e8574a'; ctx.beginPath(); ctx.arc(W / 2 + 150, 17, 7, 0, TAU); ctx.fill(); ctx.stroke();
      }
      // Barra de vida del jefe
      const b = this.boss;
      if (b && this.state !== 'intro') {
        const bw = 420, bx = W / 2 - bw / 2, by = 22;
        A.text(ctx, b.def.name.toUpperCase(), W / 2, by - 2, 16, '#fff6e0');
        A.panel(ctx, bx, by + 10, bw, 18, '#3a2a1a', 6);
        ctx.fillStyle = b.dying ? '#7d705f' : '#e8574a'; A.roundRect(ctx, bx + 3, by + 13, (bw - 6) * b.frac, 12, 4); ctx.fill();
        ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = 2;
        for (const p of b.def.phases.slice(1)) { const x = bx + bw * p; ctx.beginPath(); ctx.moveTo(x, by + 11); ctx.lineTo(x, by + 27); ctx.stroke(); }
        if (b.shield > 0) { ctx.fillStyle = '#d6c4a1'; A.roundRect(ctx, bx + 3, by + 30, (bw - 6) * b.shield / b.shieldMax, 6, 3); ctx.fill(); A.text(ctx, b.def.shieldName || 'ESCUDO', bx + bw + 8, by + 33, 11, '#d6c4a1', 'left'); }
        A.text(ctx, 'FASE ' + (b.phase + 1), bx + bw + 8, by + 19, 13, '#fff6e0', 'left');
      }
      // Intro
      if (this.state === 'intro') {
        const k = this.stateT;
        if (this.isBoss && CB.Stage) CB.Stage.drawIntro(ctx, this); // tarjeta de película y sello «¡A DESINFECTAR!»
        else if (this.isBoss) {
          const e = U.easeOutBack(Math.min(1, k / 0.5));
          A.panel(ctx, W / 2 - 260, 150 - (1 - e) * 200, 520, 130, '#fff6e0', 16);
          A.text(ctx, this.def.name, W / 2, 190 - (1 - e) * 200, 38, '#c8322b', 'center', A.INK, 'title');
          A.text(ctx, this.def.title, W / 2, 228 - (1 - e) * 200, 18, INK, 'center', false);
          A.text(ctx, '«' + this.def.quote + '»', W / 2, 256 - (1 - e) * 200, 14, '#5a4632', 'center', false);
          if (k > 1.4) A.text(ctx, '¡A DESINFECTAR!', W / 2, 360, 54 + Math.sin(k * 20) * 2, '#ffd84a', 'center', INK, 'title', 8);
        } else {
          A.text(ctx, !(this.inj && this.inj.done) ? '¿LISTO?' : '¡A LA CARGA!', W / 2, H / 2 - 30, 64, '#ffd84a', 'center', INK, 'title', 9);
          A.text(ctx, this.def.name + ' · ' + this.lvl.organ.name, W / 2, H / 2 + 30, 22, '#fff6e0');
        }
      }
      if (this.bannerTxt) { const b2 = this.bannerTxt; ctx.globalAlpha = Math.min(1, b2.t * 3); A.text(ctx, b2.s, W / 2, 120, 34, '#ffd84a', 'center', INK, 'title', 7); ctx.globalAlpha = 1; }
      if (this.state === 'win') {
        const s = Math.min(1, this.stateT * 2);
        A.text(ctx, this.isTutorial ? '¡CLASE APROBADA!' : this.isBoss ? '¡K.O.!' : '¡FOCO ELIMINADO!', W / 2, H / 2 - 40, (this.isBoss ? 110 : 60) * U.easeOutBack(s), '#ffd84a', 'center', INK, 'title', 10);
      }
      if (this.state === 'dead') {
        const s = Math.min(1, this.stateT * 1.5);
        ctx.fillStyle = `rgba(20,10,4,${0.4 * s})`; ctx.fillRect(0, 0, W, H);
        A.text(ctx, '¡DERROTA!', W / 2, H / 2 - 40, 72 * U.easeOutBack(s), '#e8574a', 'center', INK, 'title', 10);
      }
      // aviso de mando
    }
    drawPause(ctx) {
      const A = CB.Art;
      ctx.fillStyle = 'rgba(20,10,4,0.65)'; ctx.fillRect(0, 0, W, H);
      A.panel(ctx, 40, 110, 430, 380, '#f6ead0', 18);
      A.text(ctx, 'PAUSA', 255, 160, 44, '#c8322b', 'center', A.INK, 'title');
      this.pauseItems().forEach((s, i) => A.button(ctx, 85, 210 + i * 62, 340, 48, s, i === this.pauseSel, { size: 20 }));
      // Ficha de anatomía del lugar donde estás
      const org = this.lvl.organ, an = CB.ANATOMY_ORGANS[Object.keys(CB.ORGANS).find((k) => CB.ORGANS[k] === org)] || {};
      A.panel(ctx, 490, 70, 440, 440, '#fff6e0', 18);
      A.text(ctx, 'ANATOMÍA', 710, 102, 26, '#2e5e8a', 'center', A.INK, 'title', 5);
      A.text(ctx, '📍 ' + org.name, 710, 134, 20, '#c8322b', 'center', false);
      A.text(ctx, org.sys, 710, 156, 14, '#5a4632', 'center', false);
      const paras = [an.where || ''].concat((an.fn || []).map((f) => '• ' + f), ['💡 ' + (an.fact || '')]);
      let size = 15, y0 = 176;
      for (; size > 11; size--) { ctx.save(); ctx.globalAlpha = 0; let yy = y0; for (const p of paras) yy = A.wrap(ctx, p, 510, yy, 400, size, A.INK, size * 1.3) + 6; ctx.restore(); if (yy < 470) break; }
      let y = y0; for (const p of paras) y = A.wrap(ctx, p, 510, y, 400, size, p.startsWith('💡') ? '#2e5e8a' : A.INK, size * 1.3) + 6;
      A.text(ctx, this.def.name + (this.isBoss ? '' : ' · ' + (CB.CATS[this.def.cat] || {}).name), 710, 488, 13, '#5a4632', 'center', false);
    }
  }
  // Crea la escena adecuada: nivel normal / jefe, o nivel de vuelo
  LevelScene.create = (c) => { const d = CB.stageById(c.id); if (d && d.kind === 'save' && CB.SaveScene) return new CB.SaveScene(c); if (d && d.tutorial) return d.kind === 'flight' ? new CB.TutorialFlightScene(c) : new CB.TutorialScene(c); return d && d.kind === 'flight' ? new CB.FlightScene(c) : new LevelScene(c); };
  CB.LevelScene = LevelScene;
})(window.CB);
