// Protagonista: caminar, saltar (altura variable), disparar en 8 direcciones, agacharse, esquivar con invulnerabilidad,
// parry sobre objetos rosas, habilidad EX, súper habilidad, recibir daño, morir y celebrar.
(function (CB) {
  const U = CB.U;
  CB.WEAPONS = [
    { id: 'granulos', name: 'Gránulos', desc: 'Disparo recto y rápido de largo alcance.', rate: 0.11, dmg: 4, speed: 950 },
    { id: 'enzimas', name: 'Ráfaga enzimática', desc: 'Tres proyectiles en abanico: mucho daño de cerca.', rate: 0.17, dmg: 2.7, speed: 720 }
  ];
  CB.weaponName = (P) => P.weapon === 0 ? CB.shotFor(P.skin).name : CB.PHARMACY.w2().name; // arma 2: la que equipaste en la Farmacia
  const GRAV = 2200, JUMP_V = -840, RUN = 300, DASH_V = 640, DASH_T = 0.24, METER_MAX = 500;

  class Player {
    constructor(x, y, L) {
      this.L = L; this.x = x; this.y = y; this.vx = 0; this.vy = 0;
      this.w = 26; this.h = 52; this.dir = 1; this.onGround = false;
      this.skin = CB.skinById(CB.Save.data.skin);
      this.maxHp = CB.Save.maxHp(); this.hp = this.maxHp;
      this.inv = 0; this.dashT = 0; this.dashCd = 0; this.airDash = true;
      this.coyote = 0; this.jumpBuf = 0; this.jumpHeld = false; this.fireCd = 0; this.weapon = 0;
      this.meter = 0; this.t = 0; this.squash = 1; this.aimX = 1; this.aimY = 0; this.ducking = false;
      this.dead = false; this.deadT = 0; this.victory = false; this.vicT = 0; this.hurtT = 0; this.exT = 0; this.superT = 0;
      this.shootT = 0; this.lastSafe = { x, y }; this.canParry = true; this.dropT = 0; this.frozen = false; this.blink = 0;
      this.ghostY = 0; this.wasGround = false;
      this.runPh = 0; this.lean = 0; this.parryT = 0; this.skidT = 0; this.cardGlow = 0; this.idleT = 0;
    }
    get special() { return this.skin.special ? this.skin.special.id : null; }
    get box() { const h = this.ducking ? 30 : this.h; return { x: this.x - this.w / 2, y: this.y - h, w: this.w, h }; }
    get cx() { return this.x; }
    get cy() { return this.y - (this.ducking ? 15 : 26); }
    addMeter(v) { const before = Math.floor(this.meter / 100); this.meter = Math.min(METER_MAX, this.meter + v); if (Math.floor(this.meter / 100) > before) CB.Audio.sfx('select'); }

    update(dt) {
      const I = CB.Input, L = this.L;
      this.t += dt;
      if (this.inv > 0) this.inv -= dt;
      if (this.hurtT > 0) this.hurtT -= dt;
      if (this.shootT > 0) this.shootT -= dt;
      if (this.parryT > 0) this.parryT -= dt;
      if (this.parryLift > 0) { this.parryLift -= dt; if (Math.random() < 0.7) CB.FX.add({ x: this.x + U.rand(-8, 8), y: this.y - 10, vx: U.rand(-30, 30), vy: 120, life: 0.35, size: U.rand(4, 7), col: Math.random() < 0.5 ? '#ff9ec7' : '#fff6c8', type: 'star', drag: 2, vr: U.rand(-8, 8) }); } // estela rosa del impulso
      if (this.parryCarry > 0) { this.parryCarry -= dt; if (this.onGround && !(this.parryLift > 0)) this.parryCarry = 0; }
      if (this.skidT > 0) this.skidT -= dt;
      if (this.cardGlow > 0) this.cardGlow -= dt;
      if (this.epiT > 0) { this.epiT -= dt; this.inv = Math.max(this.inv, Math.min(this.epiT, 0.2)); if (Math.random() < 0.4) CB.FX.add({ x: this.x + U.rand(-14, 14), y: this.y - U.rand(10, 50), vx: 0, vy: -60, life: 0.4, size: 4, col: '#ff8a7a', type: 'dot' }); } // Súper Epinefrina
      this.squash = U.lerp(this.squash, 1, Math.min(1, dt * 12));
      if (Math.random() < 0.005) this.blink = 0.12; if (this.blink > 0) this.blink -= dt;
      if (this.dead) { this.deadT += dt; this.ghostY -= 60 * dt; return; }
      if (this.hold) return; // dentro de la jeringa
      this.tickExQ(dt);
      if (this.victory) { this.vicT += dt; this.vx = 0; this.vy += GRAV * dt; L.moveActor(this, dt, this.w / 2, this.h, 0); if (this.onGround && Math.floor(this.vicT * 2) % 2 === 0 && this.vicT % 0.5 < 0.02) this.vy = -380; return; }
      if (this.frozen) { this.vx = 0; this.vy += GRAV * dt; L.moveActor(this, dt, this.w / 2, this.h, 0); return; }
      if (this.superT > 0) { this.superT -= dt; this.vx = 0; this.vy = 0; if (this.superT <= 0) this.inv = Math.max(this.inv, 0.5); return; }

      const left = I.down('left'), right = I.down('right'), up = I.down('up'), down = I.down('down'), lock = I.down('lock');
      let ax = (right ? 1 : 0) - (left ? 1 : 0), ay = (down ? 1 : 0) - (up ? 1 : 0);
      if (ax && this.dashT <= 0) this.dir = ax;
      if (I.hit('swap')) { this.weapon ^= 1; CB.Audio.sfx('select'); CB.FX.text(CB.weaponName(this), this.x, this.y - 80, '#ffd84a', 18); }
      if (I.hit('autofire')) { I.autofire = !I.autofire; CB.FX.text(I.autofire ? 'Disparo continuo: SÍ' : 'Disparo continuo: NO', this.x, this.y - 80, '#fff6e0', 16); CB.Touch.applyLayout(); }

      // agacharse solo si no se está pulsando izquierda/derecha (abajo + dirección = seguir corriendo)
      this.ducking = this.onGround && down && !lock && this.dashT <= 0 && !ax;
      // Dirección de apuntado
      if (lock) { if (ax || ay) { this.aimX = ax; this.aimY = ay; } else { this.aimX = this.dir; this.aimY = 0; } }
      else if (this.ducking) { this.aimX = this.dir; this.aimY = 0; }
      else if (up) { this.aimX = ax ? ax : 0; this.aimY = -1; }
      else if (down && !this.onGround) { this.aimX = ax ? ax : 0; this.aimY = 1; }
      else { this.aimX = this.dir; this.aimY = 0; }

      // Salto con búfer y "coyote time"
      if (I.hit('jump')) {
        if (!this.onGround && this.coyote <= 0 && this.canParry && L.tryParry(this)) { /* parry hecho */ }
        else this.jumpBuf = 0.13;
      }
      if (this.jumpBuf > 0) this.jumpBuf -= dt;
      if (this.coyote > 0) this.coyote -= dt;
      if (this.dropT > 0) this.dropT -= dt;
      if (this.jumpBuf > 0 && this.coyote > 0) {
        if (down && this.ground && this.ground.oneWay && !lock) { this.dropT = 0.25; this.y += 2; }
        else { this.vy = JUMP_V; this.jumpHeld = true; this.squash = 1.35; CB.Audio.sfx('jump'); CB.FX.puff(this.x, this.y, 8, '#f3e7cf'); }
        this.jumpBuf = 0; this.coyote = 0; this.onGround = false; this.canParry = true;
      }
      if (!I.down('jump')) this.jumpHeld = false;

      // Esquive (con invulnerabilidad)
      if (this.dashCd > 0) this.dashCd -= dt;
      if (I.hit('dash') && this.dashCd <= 0 && (this.onGround || this.airDash) && this.dashT <= 0) {
        const fe = CB.PHARMACY.charmId() === 'hierro'; // Sulfato ferroso: esquive más seguro
        this.dashT = DASH_T; this.dashCd = fe ? 0.3 : 0.42; if (!this.onGround) this.airDash = false; if (L.stats) L.stats.dashes = (L.stats.dashes || 0) + 1; if (CB.Toon && Math.random() < 0.35) CB.Toon.word(this.x - this.dir * 40, this.y - 70, 'dash');
        this.inv = Math.max(this.inv, DASH_T + (fe ? 0.22 : 0.04)); CB.Audio.sfx('dash'); CB.FX.puff(this.x - this.dir * 10, this.y - 20, 12, '#f3e7cf');
        this.ducking = false;
      }
      if (this.dashT > 0) {
        this.dashT -= dt; this.vx = this.dir * DASH_V; this.vy = 0;
        if (Math.random() < 0.6) CB.FX.add({ x: this.x - this.dir * 12, y: this.y - 26 + U.rand(-10, 10), vx: -this.dir * 60, vy: 0, life: 0.2, size: 4, col: '#fff6e0', type: 'dot' });
        if (this.special === 'phago') L.phagocytose(this);
      } else {
        const target = (lock || this.ducking) ? 0 : ax * RUN * (this.epiT > 0 ? 1.3 : 1) * (this.parryCarry > 0 && !this.onGround ? 1.45 : 1); // tras un parry vuelas más lejos
        this.vx = U.approach(this.vx, target, (this.onGround ? 3200 : this.parryCarry > 0 ? 3600 : 2200) * dt);
        let g = GRAV; if (this.vy < 0 && !this.jumpHeld && !(this.parryLift > 0)) g *= 2.6; if (this.vy > 0) g *= 1.15; // el impulso del parry no se corta al soltar SALTO
        this.vy = Math.min(this.vy + g * dt, 1100);
      }

      const wasGround = this.onGround; this.landV = this.vy;
      L.moveActor(this, dt, this.w / 2, this.h, 0);
      if (this.onGround) {
        if (!wasGround) { this.squash = 0.72; CB.Audio.sfx('land'); CB.FX.puff(this.x, this.y, 7, '#f3e7cf'); if (CB.Toon && CB.Toon.on('react') && this.landV > 650) { for (const s of [-1, 1]) CB.FX.add({ x: this.x + s * 14, y: this.y - 4, vx: s * 140, vy: -60, life: 0.35, size: 7, col: '#f3e7cf', type: 'puff', drag: 4 }); CB.FX.add({ x: this.x, y: this.y, life: 0.4, size: 30, col: 'rgba(255,246,224,0.8)', type: 'ghostring' }); CB.Toon.word(this.x, this.y - 70, 'land'); } }
        this.coyote = 0.1; this.airDash = true; this.canParry = true;
        if (this.ground && !this.ground.mover && !this.ground.block && L.solidAt(this.x - 20, this.y + 4) && L.solidAt(this.x + 20, this.y + 4)) this.lastSafe = { x: this.x, y: this.y };
      }
      // ----- Animación de movimiento -----
      const spd = Math.abs(this.vx);
      if (this.onGround && spd > 30 && this.dashT <= 0) {
        const prev = this.runPh;
        this.runPh += spd * dt / 19;                    // la zancada avanza según la velocidad real
        if (Math.floor(prev / Math.PI) !== Math.floor(this.runPh / Math.PI)) {
          CB.FX.add({ x: this.x - this.dir * 10, y: this.y - 3, vx: -this.dir * U.rand(20, 50), vy: -U.rand(10, 30), life: 0.28, size: U.rand(3.5, 5.5), col: '#f3e7cf', type: 'puff' });
        }
      } else if (this.onGround) {
        this.runPh = U.lerp(this.runPh, Math.round(this.runPh / Math.PI) * Math.PI, Math.min(1, dt * 10));
      }
      // derrape al cambiar de dirección
      if (this.onGround && ax && Math.sign(this.vx) === -ax && spd > 110 && this.dashT <= 0) {
        if (this.skidT <= 0.05) CB.FX.puff(this.x + this.dir * 8, this.y - 4, 7, '#f3e7cf');
        this.skidT = 0.12;
      }
      // inclinación del cuerpo y estiramiento en el aire
      const leanT = this.dashT > 0 ? this.dir * 0.28 : this.skidT > 0 ? -this.dir * 0.16 : (this.onGround ? this.vx / RUN * 0.13 : this.vx / RUN * 0.07);
      this.lean = U.lerp(this.lean, leanT, Math.min(1, dt * 14));
      if (!this.onGround && this.dashT <= 0) this.squash = U.lerp(this.squash, 1 + U.clamp(-this.vy / 3200, -0.1, 0.2), Math.min(1, dt * 10));

      // límites del nivel
      if (this.x < L.minX + 14) { this.x = L.minX + 14; this.vx = Math.max(0, this.vx); }
      if (this.x > L.maxX - 14) { this.x = L.maxX - 14; this.vx = Math.min(0, this.vx); }

      // Caída a un foso
      if (this.y > CB.H + 90) {
        if (L.stats) L.stats.falls = (L.stats.falls || 0) + 1;
        this.x = this.lastSafe.x; this.y = this.lastSafe.y - 10; this.vx = 0; this.vy = 0;
        if (this.special === 'clot' && !this.clotUsed) { this.clotUsed = true; this.inv = Math.max(this.inv, 1.2); CB.FX.text('¡Tapón! Sin daño', this.x, this.y - 80, '#ffd84a', 18); CB.Audio.sfx('heal'); } // plaqueta
        else if (this.inv <= 0) this.hurt(true); else this.inv = Math.max(this.inv, 1.0);
      }

      // Disparo
      if (this.fireCd > 0) this.fireCd -= dt;
      if (this.exT > 0) this.exT -= dt;
      const shooting = (I.down('shoot') || I.autofire) && this.dashT <= 0 && this.exT <= 0;
      if (this.weapon === 1 && CB.PHARMACY.w2().charge) this.updateCharge(I, dt, shooting);
      else if (shooting && this.fireCd <= 0) this.fire();
      // EX / Súper
      if (I.hit('ex') && this.dashT <= 0) {
        if (this.meter >= METER_MAX) this.doSuper();
        else if (this.meter >= 100) this.doEx();
        else CB.Audio.sfx('deny');
      }
    }
    gunPos() {
      const al = Math.hypot(this.aimX, this.aimY) || 1;
      const base = this.ducking ? 18 : 36;
      return { x: this.x + this.aimX / al * 30 + this.dir * 4, y: this.y - base + this.aimY / al * 22, ax: this.aimX / al, ay: this.aimY / al };
    }
    fire() {
      const L = this.L, g = this.gunPos(), w = CB.WEAPONS[this.weapon];
      this.fireCd = w.rate; this.shootT = 0.06;
      if (this.weapon === 0) { // disparo principal PROPIO de cada personaje (ver data/attacks.js)
        const sp = CB.shotFor(this.skin), n = this.shotN = (this.shotN || 0) + 1;
        this.fireCd = sp.rate;
        const mk = (ox, oy, o) => { const s = Object.assign({ x: g.x + ox, y: g.y + oy, vx: g.ax * sp.speed, vy: g.ay * sp.speed, r: sp.r || 7, dmg: sp.dmg, life: sp.seek ? 1.25 : 855 / sp.speed, kind: 'granule', st: sp, ph: Math.random() * 6, pierce: !!sp.pierce || this.special === 'perforin', hits: new Set(), t: 0 }, o); L.pShots.push(s); return s; };
        const jit = (Math.random() - 0.5) * 6;
        if (sp.twin) { mk(-g.ay * 8, g.ax * 8); mk(g.ay * 8, -g.ax * 8); }
        else if (sp.bigEvery && n % sp.bigEvery === 0) mk(0, 0, { r: 15, dmg: sp.dmg * 2.6, big: true });
        else { const s = mk(-g.ay * jit, g.ax * jit); if (sp.stunEvery && n % sp.stunEvery === 0) { s.stun = 0.9; s.big = true; s.r = 10; } }
        if (sp.echo) this.queueEx(0.09, () => { const g2 = this.gunPos(); L.pShots.push({ x: g2.x, y: g2.y, vx: g2.ax * sp.speed, vy: g2.ay * sp.speed, r: (sp.r || 7) * 0.85, dmg: sp.dmg * sp.echo, life: 855 / sp.speed, kind: 'granule', st: sp, echoShot: true, pierce: this.special === 'perforin', hits: new Set(), t: 0, mini: this.small }); });
        CB.Audio.sfx('shoot');
      } else if (CB.PHARMACY.w2().id !== 'enzimas') { // armas de la Farmacia
        this.firePharm(L, g, CB.PHARMACY.w2());
      } else {
        const base = Math.atan2(g.ay, g.ax);
        for (const da of [-0.22, 0, 0.22]) {
          const a = base + da + U.rand(-0.03, 0.03);
          L.pShots.push({ x: g.x, y: g.y, vx: Math.cos(a) * w.speed, vy: Math.sin(a) * w.speed, r: 6, dmg: w.dmg, life: 0.34, kind: 'spread', pierce: false, hits: new Set(), t: 0 });
        }
        CB.Audio.sfx('spread');
      }
      CB.FX.add({ x: g.x, y: g.y, vx: 0, vy: 0, life: 0.06, size: 9, col: '#fff6c8', type: 'flashball' });
    }
    // Armas de la Farmacia (data/pharmacy.js). Cada medicamento hace +50 % contra su tipo de microbio.
    firePharm(L, g, w, charge) {
      const cat = L.isCovid ? 'covid' : L.def && L.def.cat, k = CB.PHARMACY.medK(w, cat);
      if (k < 1 && !L.medWarned) { L.medWarned = true; CB.FX.text('¡' + w.name + ' no sirve bien contra ' + CB.catShort(cat) + '!', this.cx, this.cy - 90, '#ff8a7a', 15); }
      if (k > 1 && !L.medWarned) { L.medWarned = true; CB.FX.text('¡' + w.name + ' es ideal aquí! ×1,5', this.cx, this.cy - 90, '#7fe0a0', 15); }
      const base = { hits: new Set(), t: 0, kind: 'granule', med: w, ph: Math.random() * 6 };
      const push = (o) => { const s = Object.assign({}, base, o); s.hits = new Set(); L.pShots.push(s); return s; };
      switch (w.id) {
        case 'amoxicilina': { // cápsula en arco que estalla
          this.fireCd = 0.3;
          push({ x: g.x, y: g.y, vx: g.ax * 560 + (g.ay ? 0 : 0), vy: g.ay * 560 - (g.ay < 0 ? 0 : 380), grav: 1400, r: 9, dmg: 6.2 * k, life: 1.4, st: { look: 'capsule', col: w.col, col2: w.col2, splash: 54, speed: 560 } });
          break;
        }
        case 'aciclovir': this.fireCd = 0.13; push({ x: g.x, y: g.y, vx: g.ax * 700, vy: g.ay * 700, r: 7, dmg: 2.7 * k, life: 1.3, st: { look: 'drop', col: '#9fc6ff', seek: true, speed: 700 } }); break;
        case 'fluconazol': this.fireCd = 0.16; push({ x: g.x, y: g.y, vx: g.ax * 1350, vy: g.ay * 1350, r: 7, dmg: 3.3 * k, life: 0.7, pierce: true, st: { look: 'needle', col: '#b5d36a', speed: 1350 } }); break;
        case 'albendazol': this.fireCd = 0.3; push({ x: g.x, y: g.y, vx: g.ax * 900, vy: g.ay * 900, r: 14, dmg: 4.6 * k, life: 1.2, kind: 'boomerang', col: '#d9b3ec' }); break;
        case 'ibuprofeno': { // píldora: pequeña si no cargas, gigante si cargas del todo
          const c = Math.max(0, Math.min(1, charge || 0)), big = c >= 0.99;
          this.fireCd = 0.18;
          push({ x: g.x, y: g.y, vx: g.ax * (big ? 900 : 1000), vy: g.ay * (big ? 900 : 1000), r: 7 + c * 15, dmg: (3 + c * 19) * k, life: big ? 1.1 : 0.8, pierce: big, st: { look: 'pill', col: w.col, col2: w.col2, speed: 900 } });
          if (big) { CB.FX.shake(4, 0.12); CB.Audio.sfx('boom'); }
          break;
        }
      }
      CB.Audio.sfx('shoot');
    }
    // Ibuprofeno: mantener DISPARO carga la píldora; al soltar (o al llenarse con disparo continuo) se lanza
    updateCharge(I, dt, shooting) {
      const holding = shooting && this.fireCd <= 0;
      if (holding) { this.chargeT = Math.min(0.9, (this.chargeT || 0) + dt); if (this.chargeT >= 0.9 && !this.chargeFull) { this.chargeFull = true; CB.Audio.sfx('select'); } }
      const release = (this.chargeT > 0 && !shooting) || (I.autofire && this.chargeT >= 0.9);
      if (release) { const c = this.chargeT / 0.9; this.chargeT = 0; this.chargeFull = false; this.shootT = 0.1; this.firePharm(this.L, this.gunPos(), CB.PHARMACY.w2(), c); }
    }
    // EX: Red NET (trampa extracelular de neutrófilo) — atrapa, ralentiza y daña
    // EX: ataque especial propio de cada skin (ver specials.js)
    doEx() {
      if (CB.Toon) CB.Toon.word(this.cx + this.dir * 40, this.cy - 60, 'ex', true);
      const L = this.L, g = this.gunPos();
      this.meter -= 100; this.exT = 0.3; L.stats.ex++;
      if (!this.isPlane) this.vx = -this.dir * 120;
      const ex = CB.exFor(this.skin);
      ex.fire(this, L, g);
      CB.FX.text(this.isPlane ? ex.plane : ex.name, this.cx, this.cy - 60, '#ffd84a', 16);
      CB.Audio.sfx('ex'); CB.FX.shake(4, 0.15);
    }
    get isPlane() { return false; }
    queueEx(delay, fn) { (this.exQ || (this.exQ = [])).push({ t: delay, fn }); }
    tickExQ(dt) {
      if (!this.exQ || !this.exQ.length) return;
      for (const q of this.exQ) q.t -= dt;
      const ready = this.exQ.filter((q) => q.t <= 0); this.exQ = this.exQ.filter((q) => q.t > 0);
      for (const q of ready) q.fn();
    }
    // Súper: Estallido respiratorio (especies reactivas de oxígeno)
    doSuper() {
      if (CB.Toon) CB.Toon.word(this.cx, this.cy - 90, 'super', true);
      const L = this.L;
      const sup = CB.PHARMACY.sup(); // súper equipado en la Farmacia
      this.meter = 0; this.superT = sup.id === 'respiratorio' ? 1.1 : 0.5; this.inv = Math.max(this.inv, 1.6); L.stats.supers++;
      CB.Audio.sfx('super'); CB.FX.flash(sup.id === 'epinefrina' ? '#ffd1c8' : '#fff6c8', 0.5); CB.FX.shake(10, 0.6);
      CB.FX.text(sup.name.toUpperCase() + '!', this.cx, this.cy - 110, '#ffd84a', 22);
      if (sup.id === 'epinefrina') { this.epiT = 4; this.inv = Math.max(this.inv, 4); for (const s of L.eShots) if (U.dist(s.x, s.y, this.cx, this.cy) < 220) s.dead = true; }
      else if (sup.id === 'interferon') { // rayo gigante: una ráfaga de pulsos enormes que atraviesan todo
        const tg = L.nearestTarget(this.cx, this.cy - 30), g0 = this.gunPos(); // apunta solo al enemigo más cercano
        const ang = tg ? Math.atan2(tg.y - g0.y, tg.x - g0.x) : (this.isPlane || this.dir > 0 ? 0 : Math.PI);
        for (let i = 0; i < 20; i++) this.queueEx(0.25 + i * 0.05, () => { const g = this.gunPos(); L.pShots.push({ x: g.x, y: g.y + U.rand(-6, 6), vx: Math.cos(ang) * 1500, vy: Math.sin(ang) * 1500, r: 34, dmg: 5, life: 0.8, kind: 'granule', dmgKind: 'super', pierce: true, st: { look: 'beam', col: '#9fd3ff', speed: 1500 }, hits: new Set(), t: 0 }); });
        for (const s of L.eShots) if (U.dist(s.x, s.y, this.cx, this.cy) < 260) s.dead = true;
      }
      else L.superBurst(this);
    }
    hurt(force) {
      if (this.dead || this.victory) return false;
      if (!force && (this.inv > 0 || this.superT > 0 || this.epiT > 0)) return false;
      const lost = this.hp - 1;
      this.hp--; this.inv = 1.7; this.hurtT = 0.6; this.L.stats.hits++;
      this.vy = -400; this.vx = -this.dir * 180; this.dashT = 0; this.squash = 0.6;
      // animación de daño: destello, estallido, "¡AY!", corazón que se rompe en el HUD
      CB.Audio.sfx('hurt'); CB.Audio.sfx('ouch');
      CB.FX.shake(7, 0.25); CB.FX.hitstop = 0.1; CB.FX.flash('#e8574a', 0.16);
      CB.FX.add({ x: this.cx, y: this.cy, vx: 0, vy: 0, life: 0.25, size: 30, col: '#e8574a', type: 'impact' });
      CB.FX.burst(this.cx, this.cy, 12, '#fff', 280);
      for (let i = 0; i < 3; i++) CB.FX.add({ x: this.cx + U.rand(-10, 10), y: this.cy - 20, vx: U.rand(-90, 90), vy: -U.rand(120, 220), life: 0.6, size: 4, col: '#9fd3ff', type: 'dot', grav: 700 });
      CB.FX.text(U.pick(['¡AY!', '¡OUCH!', '¡UF!', '¡AUCH!']), this.cx, this.cy - 52, '#e8574a', 26, { pop: true });
      this.L.hudHurt = { lost: Math.max(0, lost), t: 0.8 };
      if (this.hp <= 0 && !this.L.safe && CB.PHARMACY.charmId() === 'suero' && !this.sueroUsed) { // Suero oral: te salva una vez
        this.sueroUsed = true; this.hp = 1; this.inv = 2.2; CB.FX.text('¡SUERO ORAL! Sigues en pie', this.cx, this.cy - 84, '#7fe0a0', 18); CB.FX.burst(this.cx, this.cy, 20, '#7fe0a0', 260); CB.Audio.sfx('heal');
      }
      if (this.hp <= 0) {
        if (this.L.safe) { this.hp = 1; CB.FX.text('En la Academia no se pierde: ¡sigue intentándolo!', this.cx, this.cy - 84, '#fff6e0', 15); } // tutorial: nunca se muere
        else this.die();
      }
      return true;
    }
    die() { this.dead = true; this.deadT = 0; this.ghostY = 0; this.hp = 0; CB.Audio.sfx('die'); CB.FX.explosion(this.cx, this.cy, 30, this.skin.body); this.L.onPlayerDeath(); }
    win() { this.victory = true; this.vicT = 0; this.inv = 99; }

    // Parpadeo de invulnerabilidad tras un golpe (como en Cuphead): el personaje se ve SEMITRANSPARENTE a ratos,
    // pero nunca desaparece del todo (antes se volvía invisible 20 veces por segundo y parecía que se borraba).
    blinking() { return this.inv > 0 && !this.victory && !this.dead && !this.hidden && !(this.dashT > 0) && !(this.superT > 0) && !(this.parryT > 0) && !(this.hurtT > 0) && !(this.epiT > 0) && Math.floor(this.t * 10) % 2 === 0; }
    draw(ctx) {
      if (!this.blinking()) return this.drawBody(ctx);
      const bb = this.blinkBox || { w: 260, h: 230, ox: 130, oy: 180 }, res = Math.min(2, (CB.Engine && CB.Engine.res) || 1);
      let c = Player.blinkCanvas; if (!c) { try { c = Player.blinkCanvas = document.createElement('canvas'); } catch (e) { return this.drawBody(ctx); } }
      const cw = Math.ceil(bb.w * res), ch = Math.ceil(bb.h * res); if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
      const o = c.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, cw, ch);
      o.setTransform(res, 0, 0, res, (bb.ox - this.x) * res, (bb.oy - this.y) * res);
      this.drawBody(o);
      ctx.save(); ctx.globalAlpha *= 0.42; ctx.drawImage(c, this.x - bb.ox, this.y - bb.oy, bb.w, bb.h); ctx.restore();
    }
    drawBody(ctx) {
      if (this.hidden) return;
      if (this.dead) {
        // Cuerpo desinflado + fantasma que sube (animación de derrota)
        const A = CB.Art;
        ctx.save(); ctx.translate(this.x, this.y); ctx.scale(1.3, 0.35);
        A.blob(ctx, 0, -10, 22, 22, this.t, this.skin.body, 0.05); ctx.restore();
        const gy = this.y - 60 + this.ghostY, gx = this.x + Math.sin(this.deadT * 3) * 14;
        ctx.globalAlpha = Math.max(0, 0.85 - this.deadT * 0.25);
        ctx.fillStyle = '#eaf2ff'; ctx.strokeStyle = A.INK; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(gx, gy, 18, Math.PI, 0); ctx.lineTo(gx + 18, gy + 18);
        for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(gx + 13 - i * 9, gy + 26 + (i % 2) * 6, gx + 9 - i * 9, gy + 18);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        A.face(ctx, gx, gy + 2, 16, { mood: 'dead' });
        ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(gx, gy - 26, 14, 5, 0, 0, 6.28); ctx.stroke();
        ctx.globalAlpha = 1;
        return;
      }
      let mood = 'happy';
      if (this.hurtT > 0) mood = 'hurt'; else if (this.shootT > 0 || this.exT > 0) mood = 'angry'; else if (this.victory) mood = 'grin';
      const run = this.onGround && Math.abs(this.vx) > 30 && !this.victory && this.dashT <= 0;
      if (this.superT > 0) {
        const k = this.superT;
        ctx.fillStyle = 'rgba(255,246,200,0.35)'; ctx.beginPath(); ctx.arc(this.cx, this.cy, 60 + Math.sin(k * 30) * 8, 0, 6.28); ctx.fill();
      }
      if (this.dashT > 0) { for (let i = 1; i <= 2; i++) { ctx.globalAlpha = 0.28 / i; CB.drawCell(ctx, this.skin, this.x - this.dir * 20 * i, this.y, { t: this.t, dir: this.dir, squash: 0.85, mood, lean: this.dir * 0.28, air: !this.onGround, vy: 0 }); } ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(255,246,224,0.8)'; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { const yy = this.y - 18 - i * 14; ctx.beginPath(); ctx.moveTo(this.x - this.dir * 28, yy); ctx.lineTo(this.x - this.dir * (60 + i * 10), yy); ctx.stroke(); } }
      let sq = this.squash; if (this.dashT > 0) sq = 0.8;
      // estilo caricaturesco: estirar y aplastar exagerado, rebote al correr y baile al ritmo cuando está quieto
      const TC = CB.Toon ? CB.Toon.cfg() : {};
      if (TC.squash) { sq = 1 + (sq - 1) * 1.9; if (this.onGround && Math.abs(this.vx) > 40) sq *= 1 + Math.sin(this.runPh * 2) * 0.07; }
      if (TC.beat && this.onGround && Math.abs(this.vx) < 30 && !this.victory) sq *= 1 - CB.Toon.beat().k * 0.08;
      if (TC.lines && this.onGround && Math.abs(this.vx) > 220 && this.dashT <= 0) { ctx.strokeStyle = 'rgba(255,246,224,0.55)'; ctx.lineWidth = 2.5; for (let i = 0; i < 2; i++) { const yy = this.y - 10 - i * 22, ln = 22 + ((this.t * 40 + i * 13) % 18); ctx.beginPath(); ctx.moveTo(this.x - this.dir * 26, yy); ctx.lineTo(this.x - this.dir * (26 + ln), yy); ctx.stroke(); } }
      if (TC.lines && this.dashT > 0) { for (let i = 3; i <= 4; i++) { ctx.globalAlpha = 0.16; CB.drawCell(ctx, this.skin, this.x - this.dir * 20 * i, this.y, { t: this.t, dir: this.dir, squash: 0.8, lean: this.dir * 0.28, air: !this.onGround, vy: 0 }); } ctx.globalAlpha = 1; }
      const parry = this.parryT > 0;
      const spin = parry ? (1 - this.parryT / 0.42) * Math.PI * 2 * this.dir : 0;
      if (parry) {
        // halo rosa y estela de imágenes del giro
        const k = this.parryT / 0.42;
        ctx.fillStyle = `rgba(255,126,182,${0.35 * k})`; ctx.beginPath(); ctx.arc(this.cx, this.y - 32, 44 + (1 - k) * 18, 0, 6.28); ctx.fill();
        for (let i = 1; i <= 2; i++) { ctx.globalAlpha = 0.22 * k / i; CB.drawCell(ctx, this.skin, this.x, this.y + i * 10, { t: this.t, dir: this.dir, air: true, vy: -500, spin: spin - this.dir * i * 0.7, parry: true, squash: 1 }); }
        ctx.globalAlpha = 1;
        for (let i = 0; i < 4; i++) { const a = this.t * 14 + i * 1.57; CB.Art.star(ctx, this.cx + Math.cos(a) * 34, this.y - 32 + Math.sin(a) * 34, 6, 2.6, 5, '#ff9ec7'); }
      }
      if (this.hurtT > 0) {
        for (let i = 0; i < 3; i++) { const a = this.t * 9 + i * 2.09; CB.Art.star(ctx, this.x + Math.cos(a) * 22, this.y - 72 + Math.sin(a) * 6, 6, 2.6, 5, '#ffd84a'); }
      }
      const pose = { hurt: this.hurtT > 0 ? this.hurtT / 0.6 : 0, t: this.t, dir: this.dir, run, ph: this.runPh, air: !this.onGround, vy: this.vy, duck: this.ducking, aimX: this.victory ? this.dir * 0.3 : this.aimX, aimY: this.victory ? -1 : this.aimY, mood, squash: sq, shootT: this.shootT, blink: this.blink > 0, lean: this.victory ? 0 : this.lean, spin, parry, skid: this.skidT > 0 };
      if (this.victory) { ctx.save(); ctx.translate(this.x, this.y - 30); ctx.rotate(Math.sin(this.vicT * 6) * 0.15); ctx.translate(-this.x, -(this.y - 30)); CB.drawCell(ctx, this.skin, this.x, this.y, pose); ctx.restore(); }
      else CB.drawCell(ctx, this.skin, this.x, this.y, pose);
    }
  }
  CB.Player = Player;
  CB.METER_MAX = METER_MAX;
})(window.CB);
