// Enemigos: definiciones, comportamientos y dibujo estilo caricatura.
(function (CB) {
  const U = CB.U, TAU = Math.PI * 2;

  // beh: walk | hop | fly | turret | charge | spawner | pod | hider | confused | block
  CB.ENEMY_TYPES = {
    virus_fly:   { name: 'Virión volador', look: 'virus', beh: 'fly', hp: 6, r: 15, speed: 110, col: '#7fb069', enc: 'Partícula viral completa (virión). Flota hasta encontrar una célula a la que entrar.' },
    virus_hop:   { name: 'Virión saltarín', look: 'virus', beh: 'hop', hp: 8, r: 16, speed: 170, col: '#a3c45a', enc: 'Los virus no se mueven solos: viajan con el aire, los líquidos y la sangre. ¡Aquí saltan para la caricatura!' },
    infected:    { name: 'Célula infectada', look: 'infected', beh: 'spawner', hp: 34, r: 30, spawn: 'virus_fly', col: '#e3a9a0', enc: 'Célula propia secuestrada por un virus: fabrica copias nuevas hasta que se rompe. Los linfocitos T citotóxicos y las NK la eliminan.' },
    bact_walk:   { name: 'Bacilo marchante', look: 'bacteria', beh: 'walk', hp: 10, r: 16, speed: 90, multiply: true, col: '#6fa8dc', enc: 'Bacteria con forma de bastón. Se divide en dos (fisión binaria) cada vez que tiene alimento suficiente.' },
    bact_shoot:  { name: 'Coco artillero', look: 'coccus', beh: 'turret', hp: 14, r: 18, rate: 2.1, col: '#5d8ec7', enc: 'Bacteria esférica (coco). Algunas liberan toxinas que dañan a las células vecinas.' },
    bact_charge: { name: 'Espirilo embestidor', look: 'spiral', beh: 'charge', hp: 12, r: 17, speed: 70, col: '#4f7fbf', enc: 'Bacteria en espiral que avanza girando gracias a sus flagelos.' },
    fung_walk:   { name: 'Hongo caminante', look: 'mushroom', beh: 'walk', hp: 11, r: 17, speed: 70, col: '#b5a642', enc: 'Los hongos crecen formando hilos (hifas). Algunos invaden piel, uñas o mucosas.' },
    fung_hop:    { name: 'Espora brincadora', look: 'spore', beh: 'hop', hp: 7, r: 13, speed: 190, col: '#c8b85a', enc: 'Las esporas son la forma de dispersión de los hongos: resistentes, ligeras y viajeras.' },
    spore_pod:   { name: 'Cápsula de esporas', look: 'pod', beh: 'pod', hp: 18, r: 22, rate: 2.8, col: '#9a8a2a', enc: 'Estructura que libera nubes de esporas. Respirarlas o tocarlas propaga la infección.' },
    spore_fly:   { name: 'Nube fúngica', look: 'spore', beh: 'fly', hp: 6, r: 13, speed: 90, col: '#c8b85a', enc: 'Esporas que flotan en el aire hasta encontrar un lugar húmedo donde crecer.' },
    worm_fly:    { name: 'Merozoíto', look: 'worm', beh: 'fly', hp: 9, r: 14, speed: 130, col: '#b07cc6', enc: 'Forma del parásito de la malaria que invade glóbulos rojos.' },
    rbc_hider:   { name: 'Glóbulo rojo parasitado', look: 'worm', beh: 'hider', hp: 12, r: 18, speed: 180, col: '#d64541', enc: 'Algunos parásitos se esconden dentro de los glóbulos rojos para escapar del sistema inmune.' },
    para_charge: { name: 'Gusano embestidor', look: 'worm', beh: 'charge', hp: 13, r: 17, speed: 70, col: '#9b59b6', enc: 'Los gusanos parásitos son demasiado grandes para ser fagocitados: los eosinófilos los atacan con gránulos tóxicos.' },
    cytokine:    { name: 'Citocina alborotada', look: 'cytokine', beh: 'fly', hp: 6, r: 12, speed: 150, shoots: true, col: '#f39c12', enc: 'Las citocinas son mensajeros químicos del sistema inmune. En exceso provocan una "tormenta" que daña al propio cuerpo.' },
    hot_walk:    { name: 'Foco inflamado', look: 'sludge', beh: 'walk', hp: 13, r: 17, speed: 75, col: '#e67e22', enc: 'Tejido hinchado, caliente y enrojecido: los signos clásicos de la inflamación.' },
    toxin_turret:{ name: 'Torreta de toxinas', look: 'toxin', beh: 'turret', hp: 16, r: 19, rate: 2.2, col: '#7d9a3a', enc: 'Cuando un órgano falla, se acumulan sustancias de desecho que deberían eliminarse.' },
    sludge_walk: { name: 'Lodo de desechos', look: 'sludge', beh: 'walk', hp: 14, r: 18, speed: 60, col: '#8d6e63', enc: 'Desechos acumulados en un órgano que ya no logra filtrar o limpiar como antes.' },
    debris_fly:  { name: 'Cristal flotante', look: 'crystal', beh: 'fly', hp: 8, r: 13, speed: 120, col: '#9fb3c8', enc: 'Depósitos y fragmentos que se forman cuando un tejido está dañado.' },
    scar_block:  { name: 'Muro de cicatriz', look: 'scar', beh: 'block', hp: 46, r: 30, col: '#c9a38e', enc: 'La fibrosis es tejido cicatricial rígido que reemplaza al tejido sano.' },
    tumor_split: { name: 'Célula tumoral', look: 'tumor', beh: 'walk', hp: 16, r: 19, speed: 55, split: true, col: '#a569bd', enc: 'Célula propia con mutaciones que se divide sin control. Al golpearla en el juego, se parte en dos.' },
    tumor_turret:{ name: 'Masa tumoral', look: 'tumor', beh: 'turret', hp: 22, r: 22, rate: 2.3, col: '#884ea0', enc: 'Un tumor forma vasos sanguíneos propios para alimentarse (angiogénesis).' },
    tumor_fly:   { name: 'Célula metastásica', look: 'tumor', beh: 'fly', hp: 9, r: 13, speed: 110, col: '#bb8fce', enc: 'En la metástasis, células del tumor viajan por la sangre o la linfa a otros órganos.' },
    confused:    { name: 'Linfocito confundido', look: 'immune', beh: 'confused', hp: 14, r: 17, speed: 60, col: '#f4d03f', enc: 'En la autoinmunidad, células de defensa reconocen por error al propio cuerpo como enemigo.' },
    antibody_fly:{ name: 'Autoanticuerpo', look: 'antibody', beh: 'fly', hp: 7, r: 13, speed: 140, col: '#f7dc6f', enc: 'Anticuerpo que se une por error a tejidos propios, como en el lupus.' },
    plaque:      { name: 'Placa de proteína', look: 'plaque', beh: 'block', hp: 50, r: 30, col: '#aab7b8', enc: 'Agregados de proteínas mal plegadas, como la beta-amiloide en el Alzheimer.' },
    plaque_turret:{ name: 'Ovillo disparador', look: 'tangle', beh: 'turret', hp: 18, r: 19, rate: 2.4, col: '#85929e', enc: 'Los ovillos de proteína tau se acumulan dentro de las neuronas y alteran su funcionamiento.' },
    tangle_fly:  { name: 'Hebra de tau', look: 'tangle', beh: 'fly', hp: 9, r: 13, speed: 115, col: '#99a3a4', enc: 'Fragmentos de proteína que, en exceso, se enredan y dañan a las neuronas.' },
    blast_walk:  { name: 'Blasto anormal', look: 'blast', beh: 'walk', hp: 13, r: 17, speed: 85, col: '#d98880', enc: 'Célula sanguínea inmadura. En la leucemia se acumulan sin madurar.' },
    clot_fly:    { name: 'Coágulo errante', look: 'clot', beh: 'fly', hp: 9, r: 14, speed: 100, col: '#922b21', enc: 'Las plaquetas y la fibrina forman coágulos para frenar sangrados; fuera de lugar pueden obstruir vasos.' },
    cage:        { name: 'Jaula de fibrina', look: 'cage', beh: 'dummy', hp: 16, r: 30, harmless: true, col: '#8a6d4a', enc: 'En los niveles Run and Save, los microbios encierran a células amigas en jaulas de fibrina. Dispárales para liberarlas: cada una te da 1 ATP.' },
    tdummy:      { name: 'Diana de práctica', look: 'dummy', beh: 'dummy', hp: 10, r: 22, harmless: true, col: '#e8cfa0', enc: 'Saco relleno de la Academia de la Médula Ósea. No hace daño: sirve para practicar la puntería.' },
    tsack:       { name: 'Saco de entrenamiento', look: 'dummy', beh: 'dummy', hp: 70, r: 34, harmless: true, col: '#d9b98a', enc: 'Saco grande y resistente: golpearlo llena las cartas de habilidad. ¡Perfecto para practicar el EX!' },
    rbc_friend:  { name: 'Glóbulo rojo (aliado)', look: 'rbc', beh: 'wave', hp: 999, r: 18, friendly: true, col: '#d64541', enc: 'Los glóbulos rojos llevan oxígeno. En los capilares pasan en fila y bloquean el paso: ¡no son enemigos, esquívalos!' },
        corona_fly:  { name: 'Virión SARS-CoV-2', look: 'corona', beh: 'fly', hp: 9, r: 16, speed: 135, col: '#d35454', enc: 'Virus de ARN con envoltura. Sus proteínas Spike forman una "corona" y se unen al receptor ACE2.' },
    corona_hop:  { name: 'Virión saltarín', look: 'corona', beh: 'hop', hp: 10, r: 16, speed: 200, col: '#c0392b', enc: 'El SARS-CoV-2 se transmite sobre todo por gotitas y aerosoles al respirar, hablar o toser.' },
    infected_c:  { name: 'Neumocito infectado', look: 'infected', beh: 'spawner', hp: 40, r: 30, spawn: 'corona_fly', col: '#e8b8b0', enc: 'Célula del alvéolo con receptores ACE2 que el SARS-CoV-2 usa como puerta de entrada.' }
  };

  // v2.9: enemigos más grandes (como en Cuphead). La zona de golpe crece un 18 % y el dibujo un 25 % más.
  for (const k in CB.ENEMY_TYPES) { const d = CB.ENEMY_TYPES[k]; if (!d.harmless && !d.friendly && d.beh !== 'block') d.r = Math.round(d.r * 1.18); }

  // Conjuntos de enemigos por categoría: suelo, aire, torreta, especial
  CB.ENEMY_POOLS = {
    viral:        { ground: ['virus_hop'], air: ['virus_fly'], turret: ['bact_shoot'], special: ['infected'] },
    bacterial:    { ground: ['bact_walk', 'bact_charge'], air: ['virus_fly'], turret: ['bact_shoot'], special: ['bact_charge'] },
    fungal:       { ground: ['fung_walk', 'fung_hop'], air: ['spore_fly'], turret: ['spore_pod'], special: ['spore_pod'] },
    parasitic:    { ground: ['para_charge'], air: ['worm_fly'], turret: ['toxin_turret'], special: ['rbc_hider'] },
    inflammatory: { ground: ['hot_walk'], air: ['cytokine'], turret: ['toxin_turret'], special: ['cytokine'] },
    organ:        { ground: ['sludge_walk'], air: ['debris_fly'], turret: ['toxin_turret'], special: ['scar_block'] },
    tumor:        { ground: ['tumor_split'], air: ['tumor_fly'], turret: ['tumor_turret'], special: ['tumor_split'] },
    autoimmune:   { ground: ['confused'], air: ['antibody_fly'], turret: ['toxin_turret'], special: ['confused'] },
    neuro:        { ground: ['sludge_walk'], air: ['tangle_fly'], turret: ['plaque_turret'], special: ['plaque'] },
    hematologic:  { ground: ['blast_walk'], air: ['clot_fly'], turret: ['toxin_turret'], special: ['blast_walk'] },
    covid:        { ground: ['corona_hop'], air: ['corona_fly'], turret: ['toxin_turret'], special: ['infected_c'] }
  };
  // Algunos enemigos según la categoría secundaria
  CB.ENEMY_POOLS.viral.ground.push('virus_hop');
  CB.ENEMY_POOLS.parasitic.ground.push('para_charge');

  class Enemy {
    constructor(type, x, y, L, opts) {
      const d = CB.ENEMY_TYPES[type];
      this.type = type; this.d = d; this.L = L;
      opts = opts || {};
      const D = L.D || 0;
      this.x = x; this.y = y; this.r = (opts.r || d.r);
      this.maxHp = this.hp = Math.round((opts.hp || d.hp) * (1 + D * 0.9));
      this.speed = (d.speed || 0) * (1 + D * 0.45);
      this.rate = (d.rate || 2) * (1 - D * 0.4);
      this.dir = opts.dir || -1; this.vx = 0; this.vy = 0;
      this.t = Math.random() * 10; this.timer = U.rand(0.5, 1.5) + (opts.delay || 0);
      this.flash = 0; this.dead = false; this.onGround = false; this.gen = opts.gen || 0;
      this.baseY = y; this.state = 'idle'; this.slow = 0; this.mark = 0; this.active = false;
      this.col = opts.col || d.col; this.children = 0; this.parent = opts.parent || null;
      this.revealed = d.beh !== 'hider'; this.angry = 0; this.mood = 'angry';
      this.multT = U.rand(5, 8);
      this.beh = opts.beh || d.beh; this.float = !!opts.float;
      if (this.beh === 'wave') { // movimiento en formación (niveles de vuelo)
        this.wvx = opts.vx != null ? opts.vx : -200; this.wvy = opts.vy || 0; this.wamp = opts.amp || 0; this.wf = opts.freq || 3; this.wph = opts.ph || 0;
        this.wdive = !!opts.dive; this.wshoot = !!opts.shoot; this.timer = U.rand(0.8, 2); this.active = true;
      }
      if (d.beh === 'block') {
        this.solid = { x: x - this.r, y: y - this.r * 2.4 + this.r, w: this.r * 2, h: this.r * 2.4, block: true };
        this.y = this.solid.y + this.solid.h / 2;
        L.solids.push(this.solid);
      }
    }
    get box() { return { x: this.x - this.r, y: this.y - this.r, w: this.r * 2, h: this.r * 2 }; }
    hurt(dmg) {
      if (this.dead) return;
      if (this.lockedBy && !this.lockedBy.dead) { this.flash = 0.04; if (!(this.clinkT > 0)) { this.clinkT = 0.5; CB.FX.sparks(this.x, this.y, '#ffd84a', 3); CB.FX.text('🔑 ¡Tiene candado!', this.x, this.y - 64, '#ffd84a', 13); } return; } // jaula con candado (Run and Save)
      if (this.mark > 0) dmg *= 1.35;
      if (this.L.dmgK && !this.d.harmless) { dmg *= this.L.dmgK; this.L.muFx && this.L.muFx(this.x, this.y - this.r - 22); } // ventaja / desventaja de tu célula
      this.hp -= dmg; this.flash = 0.08;
      if (this.d.beh === 'confused') this.angry = 4;
      if (this.d.beh === 'hider' && !this.revealed) this.reveal();
      if (this.hp <= 0) this.die();
    }
    reveal() { this.revealed = true; this.state = 'dive'; this.timer = 0.4; CB.FX.burst(this.x, this.y, 10, '#d64541', 220); CB.Audio.sfx('pop'); }
    die() {
      if (this.dead) return;
      this.dead = true;
      const L = this.L;
      CB.FX.explosion(this.x, this.y, this.r * 1.3, this.col);
      CB.Audio.sfx('pop');
      if (this.solid) { const i = L.solids.indexOf(this.solid); if (i >= 0) L.solids.splice(i, 1); }
      if (this.parent) this.parent.children--;
      if (this.d.split && this.gen < 2) {
        for (const s of [-1, 1]) {
          const e = L.spawnEnemy(this.type, this.x + s * 10, this.y - 10, { r: this.r * 0.72, hp: this.d.hp * 0.45, gen: this.gen + 1, dir: s, col: this.col });
          e.vx = s * 160; e.vy = -300; e.active = true;
        }
      }
      L.onEnemyKilled(this);
    }
    update(dt) {
      const L = this.L, P = L.player, d = this.d;
      this.t += dt; if (this.flash > 0) this.flash -= dt; if (this.mark > 0) this.mark -= dt;
      const slowK = this.slow > 0 ? 0.4 : 1; if (this.slow > 0) this.slow -= dt;
      const sdt = dt * slowK;
      const near = Math.abs(P.x - this.x) < 620;
      if (!this.active) { if (this.x < L.camX + CB.W + 80 && this.x > L.camX - 200) this.active = true; else return; }
      if (this.burn) { // ácido de los Gránulos ácidos del Eosinófilo
        const b = this.burn; b.t -= dt; b.tick -= dt;
        if (b.tick <= 0) { b.tick = 0.45; CB.FX.sparks(this.x, this.y - this.r * 0.4, '#9be36a', 3); this.hurt(b.dmg); if (this.dead) return; }
        if (b.t <= 0) this.burn = null;
      }
      if (this.stun > 0) { this.stun -= dt; this.mood = this.stun > 0 ? 'sleepy' : 'angry'; return; } // dormido por la Señal de calma
      if (this.x < L.camX - 500 && this.beh !== 'fly' && this.beh !== 'wave') { this.dead = true; return; } // quedó muy atrás
      const px = P.x, py = P.y - 26;
      this.timer -= sdt;
      switch (this.beh) {
        case 'wave': {
          if (this.wdive && !this.dived && this.t > 0.6) { this.dived = true; const a = Math.atan2(py - this.y, px - this.x); const sp = Math.hypot(this.wvx, this.wvy) + 80; this.wvx = Math.cos(a) * sp; this.wvy = Math.sin(a) * sp; this.wamp = 0; }
          this.x += this.wvx * sdt; this.baseY += this.wvy * sdt;
          this.y = this.baseY + Math.sin(this.t * this.wf + this.wph) * this.wamp;
          this.dir = this.wvx < 0 ? -1 : 1;
          if (this.wshoot && this.timer <= 0 && this.x < L.camX + CB.W - 40) { this.timer = U.rand(1.8, 3) * (1 - L.D * 0.3); L.aimShot(this.x, this.y, px, py, 230 + L.D * 80, this.col); }
          if (this.x < L.camX - 140 || this.y < -120 || this.y > CB.H + 120) { this.dead = true; this.escaped = true; }
          break;
        }
        case 'walk': {
          this.vx = this.dir * this.speed * (this.state === 'knock' ? 0 : 1);
          this.vy += 1800 * sdt;
          this.L.moveActor(this, sdt, this.r * 0.8, this.r, this.r);
          if (this.hitWall) this.dir *= -1;
          if (this.onGround && !L.solidAt(this.x + this.dir * (this.r + 4), this.y + this.r + 6)) this.dir *= -1;
          if (d.multiply && near) {
            this.multT -= sdt;
            if (this.multT <= 0) {
              this.multT = U.rand(6, 9) * (1 - L.D * 0.3);
              if (L.countAlive(this.type) < 10 && this.gen < 2) {
                const e = L.spawnEnemy(this.type, this.x, this.y - 6, { gen: this.gen + 1, dir: -this.dir, hp: d.hp * 0.8 });
                e.active = true; CB.FX.puff(this.x, this.y, 14, this.col);
              }
            }
          }
          if (d.shootsWalk && this.timer <= 0 && near) { this.timer = this.rate; L.aimShot(this.x, this.y, px, py, 260, this.col); }
          break;
        }
        case 'hop': {
          this.vy += 1800 * sdt;
          if (this.onGround) { this.vx = U.approach(this.vx, 0, 900 * sdt); if (this.timer <= 0 && near) { this.timer = U.rand(0.7, 1.3) * (1 - L.D * 0.3); this.dir = px < this.x ? -1 : 1; this.vx = this.dir * this.speed; this.vy = -U.rand(480, 640); } }
          this.L.moveActor(this, sdt, this.r * 0.8, this.r, this.r);
          if (this.hitWall) this.vx = -this.vx;
          break;
        }
        case 'fly': {
          const tx = px + Math.sin(this.t * 0.7) * 120;
          this.dir = tx < this.x ? -1 : 1;
          this.x += U.clamp(tx - this.x, -1, 1) * this.speed * sdt;
          this.baseY = U.lerp(this.baseY, U.clamp(py - 60, 120, 400), sdt * 0.5);
          this.y = this.baseY + Math.sin(this.t * 3) * 40;
          if (d.shoots && this.timer <= 0 && near) { this.timer = U.rand(1.6, 2.6) * (1 - L.D * 0.35); L.aimShot(this.x, this.y, px, py, 240, this.col, Math.random() < 0.2); }
          break;
        }
        case 'turret': {
          this.dir = px < this.x ? -1 : 1;
          if (this.timer <= 0 && near) {
            this.timer = this.rate + U.rand(0, 0.6);
            this.state = 'fire'; this.fireT = 0.25;
            const n = L.D > 0.55 ? 3 : 1;
            for (let i = 0; i < n; i++) {
              const a = Math.atan2(py - this.y, px - this.x) + (i - (n - 1) / 2) * 0.22;
              L.eShot({ x: this.x, y: this.y - 4, vx: Math.cos(a) * (230 + L.D * 90), vy: Math.sin(a) * (230 + L.D * 90), r: 8, col: this.col, pink: L.pinkRoll() });
            }
            CB.Audio.sfx('hit');
          }
          if (this.fireT > 0) this.fireT -= dt;
          break;
        }
        case 'charge': {
          this.vy += 1800 * sdt;
          if (this.state === 'idle') {
            this.vx = this.dir * this.speed;
            if (near && Math.abs(px - this.x) < 360 && Math.abs(P.y - (this.y + this.r)) < 60 && this.timer <= 0) { this.state = 'wind'; this.timer = 0.45; this.dir = px < this.x ? -1 : 1; this.vx = 0; }
          } else if (this.state === 'wind') { this.vx = 0; if (this.timer <= 0) { this.state = 'go'; this.timer = 0.75; CB.Audio.sfx('dash'); } }
          else if (this.state === 'go') { this.vx = this.dir * (430 + L.D * 160); if (this.timer <= 0 || this.hitWall) { this.state = 'idle'; this.timer = 1.4; } }
          this.L.moveActor(this, sdt, this.r * 0.8, this.r, this.r);
          if (this.state === 'idle') { if (this.hitWall) this.dir *= -1; if (this.onGround && !L.solidAt(this.x + this.dir * (this.r + 4), this.y + this.r + 6)) this.dir *= -1; }
          if (this.state === 'go' && this.onGround && !L.solidAt(this.x + this.dir * (this.r + 4), this.y + this.r + 6)) { this.state = 'idle'; this.timer = 1; this.dir *= -1; }
          break;
        }
        case 'spawner': {
          if (this.timer <= 0 && near && this.children < 3) {
            this.timer = U.rand(2.4, 3.4) * (1 - L.D * 0.3);
            const e = L.spawnEnemy(d.spawn, this.x, this.y - this.r, { parent: this }); e.active = true; e.baseY = this.y - 60;
            this.children++; CB.FX.puff(this.x, this.y - this.r, 12, '#fff'); this.squash = 0.3;
          }
          break;
        }
        case 'pod': {
          if (this.timer <= 0 && near) {
            this.timer = this.rate;
            for (let i = 0; i < 3; i++) L.eShot({ x: this.x + U.rand(-10, 10), y: this.y - this.r, vx: U.rand(-90, 90), vy: U.rand(-150, -80), r: 16, col: 'rgba(200,184,90,0.75)', kind: 'cloud', life: 2.6, grav: 40 });
            this.squash = 0.4; CB.Audio.sfx('dash');
          }
          break;
        }
        case 'hider': {
          if (!this.revealed) {
            this.y = this.baseY + Math.sin(this.t * 1.5) * 10; this.x += Math.sin(this.t * 0.8) * 20 * dt;
            if (Math.abs(px - this.x) < 210 && Math.abs(py - this.y) < 220) this.reveal();
          } else if (this.state === 'dive') {
            if (this.timer <= 0) { const a = Math.atan2(py - this.y, px - this.x); this.vx = Math.cos(a) * this.speed * 1.6; this.vy = Math.sin(a) * this.speed * 1.6; this.state = 'dash'; this.timer = 0.9; }
          } else if (this.state === 'dash') {
            this.x += this.vx * sdt; this.y += this.vy * sdt;
            if (this.timer <= 0) { this.state = 'dive'; this.timer = 0.8; }
          }
          break;
        }
        case 'confused': {
          this.vy += 1800 * sdt;
          if (this.angry > 0) { this.angry -= dt; this.dir = px < this.x ? -1 : 1; this.vx = this.dir * this.speed * 3.2; this.mood = 'angry'; }
          else {
            this.mood = 'dizzy';
            if (Math.abs(px - this.x) < 200 && Math.abs(P.y - this.y) < 120) this.angry = 2.5;
            if (this.timer <= 0) { this.timer = U.rand(1, 2.5); this.dir = Math.random() < 0.5 ? -1 : 1; }
            this.vx = this.dir * this.speed * 0.6;
          }
          this.L.moveActor(this, sdt, this.r * 0.8, this.r, this.r);
          if (this.hitWall) this.dir *= -1;
          if (this.onGround && !L.solidAt(this.x + this.dir * (this.r + 4), this.y + this.r + 6)) { this.dir *= -1; this.vx = 0; }
          if (this.angry > 0 && this.timer <= 0 && near) { this.timer = 1.2; L.aimShot(this.x, this.y, px, py, 260, '#f7dc6f'); }
          break;
        }
        case 'block': break;
        case 'dummy': { if (this.clinkT > 0) this.clinkT -= dt; this.y = this.baseY + (this.float ? Math.sin(this.t * 2) * (this.bobA || 8) : 0); this.mood = this.flash > 0 ? 'scared' : 'happy'; break; } // diana de práctica: no se mueve ni ataca
      }
      if (this.squash != null && this.squash > 0) this.squash -= dt;
      if (this.y > CB.H + 200) this.dead = true;
    }
    draw(ctx) {
      if (!this.active) return;
      const o = { dir: this.dir, mood: this.mood, flash: this.flash > 0, t: this.t, state: this.state, squash: this.squash > 0 ? this.squash : 0, revealed: this.revealed, gen: this.gen, float: this.float, captive: this.captive, golden: this.golden, lockedBy: this.lockedBy };
      if (this.d.beh === 'charge' && this.state === 'wind') { o.mood = 'angry'; ctx.save(); ctx.translate(U.rand(-2, 2), 0); }
      const dance = CB.Toon && CB.Toon.on('beat') && !this.dying; // baila al ritmo de la música
      // TAMAÑO Y ANIMACIÓN (v2.9): se dibujan más grandes (los pies siguen en el suelo), botan al andar,
      // se inflan antes de disparar y se aplastan al recibir un golpe.
      const d = this.d, vk = d.vk || (d.harmless || d.friendly || d.beh === 'block' ? 1 : 1.25), ground = GROUNDED[d.beh];
      const r = this.r * vk, look = this.revealed ? d.look : 'rbc', cx = this.x, cy = this.y - (ground ? this.r * (vk - 1) : 0);
      const shoots = d.beh === 'turret' || d.shoots || d.shootsWalk || d.beh === 'pod' || d.beh === 'spawner';
      const charge = shoots && this.timer > 0 && this.timer < 0.45 && !this.stun ? 1 - this.timer / 0.45 : 0;
      o.charge = charge; if (charge > 0.4) o.mood = 'angry';
      let sx = 1, sy = 1, oy = 0, rot = 0;
      if (ground && (d.beh === 'walk' || d.beh === 'confused' || (d.beh === 'charge' && this.state !== 'wind'))) { const w = Math.abs(Math.sin(this.t * (this.state === 'go' ? 16 : 9))); oy -= w * this.r * 0.14; sy += w * 0.05; sx -= w * 0.04; rot = Math.sin(this.t * 9) * 0.06; }
      else { const b0 = Math.sin(this.t * 6 + this.x * 0.01) * 0.035; sx += b0; sy -= b0; }
      if (charge) { sx += charge * 0.14 + Math.sin(this.t * 60) * 0.02 * charge; sy += charge * 0.1; }
      if (this.state === 'wind') { sx += 0.12; sy -= 0.12; rot = -this.dir * 0.15; }
      if (o.flash) { sx += 0.08; sy -= 0.08; }
      if (ground && this.onGround !== false && !d.harmless) CB.Ink.floorShadow(ctx, cx, this.y + this.r + 2, this.r * 1.05, 0);
      const A2 = CB.Art; A2.rich = true; A2.lidCol = CB.U.tint(this.col || '#c9a38e', -0.15);
      // tinta y volumen (js/art/ink.js): sombra propia, brillo de borde y contorno grueso
      CB.Ink.render(ctx, { x: cx - r * 2.3, y: cy - r * 2.5, w: r * 4.6, h: r * 4.5 }, (c) => {
        const fy = cy + r; c.translate(cx, fy + oy); c.rotate(rot); c.scale(sx, sy); c.translate(-cx, -fy);
        if (dance) { c.save(); CB.Toon.dance(c, cx, cy + r, r | 0, 0.9); }
        CB.drawLook(c, look, cx, cy, r, this.t, this.col, o);
        if (dance) c.restore();
      }, { flash: o.flash, key: this, every: 3 });
      A2.rich = false;
      if (this.d.beh === 'charge' && this.state === 'wind') ctx.restore();
      if (this.mark > 0) { ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(this.x, this.y, this.r + 6, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
      if (this.stun > 0) CB.Art.text(ctx, 'Zzz', this.x + this.r * 0.7, this.y - this.r - 12 - (this.t * 18) % 8, 14, '#9fd3e8', 'center', CB.Art.INK);
      if (this.slow > 0) { ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(this.x - this.r, this.y - this.r + i * this.r * 0.6); ctx.lineTo(this.x + this.r, this.y - this.r * 0.4 + i * this.r * 0.6); ctx.stroke(); } }
      if (this.d.beh === 'block' || this.maxHp > 30) {
        const w = this.r * 1.6; ctx.fillStyle = '#1a1008'; ctx.fillRect(this.x - w / 2, this.y - this.r - 16, w, 6);
        ctx.fillStyle = '#e8574a'; ctx.fillRect(this.x - w / 2 + 1, this.y - this.r - 15, (w - 2) * Math.max(0, this.hp / this.maxHp), 4);
      }
    }
  }
  CB.Enemy = Enemy;

  // ---------- Dibujo de "looks" (usado por enemigos, focos y algunos jefes) ----------
  const GROUNDED = { walk: 1, hop: 1, charge: 1, turret: 1, spawner: 1, pod: 1, confused: 1, block: 1, hider: 0 };
  CB.drawLook = function (ctx, look, x, y, r, t, col, o) {
    const A = CB.Art, INK = A.INK;
    o = o || {};
    const dir = o.dir || -1, mood = o.mood || 'angry';
    const fill = o.flash ? '#fff' : col;
    const sq = o.squash ? 1 + Math.sin(o.squash * 20) * 0.15 : 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(1 / sq, sq);
    const legs = (n) => { // piernas de manguera con zapatos
      const ph = Math.sin(t * 10);
      A.hose(ctx, -r * 0.35, r * 0.6, -r * 0.35 + ph * 5, r + 2, 3, 3.5, INK);
      A.hose(ctx, r * 0.35, r * 0.6, r * 0.35 - ph * 5, r + 2, -3, 3.5, INK);
      A.shoe(ctx, -r * 0.35 + ph * 5, r + 8, dir, '#3a2a1a'); A.shoe(ctx, r * 0.35 - ph * 5, r + 8, dir, '#3a2a1a');
    };
    switch (look) {
      case 'virus': case 'corona': {
        const sp = look === 'corona';
        A.spikes(ctx, 0, 0, r, sp ? 12 : 9, r * (sp ? 0.5 : 0.4), t * 0.6, sp ? '#e8574a' : A.INK, sp ? '#f5b041' : fill);
        A.blob(ctx, 0, 0, r, r, t, fill, 0.04);
        if (sp) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(Math.cos(i * 1.3) * r * 0.5, Math.sin(i * 1.3) * r * 0.5, r * 0.1, 0, TAU); ctx.fill(); } }
        A.face(ctx, dir * r * 0.15, 0, r * 0.95, { mood, lx: dir }); break;
      }
      case 'infected': {
        A.blob(ctx, 0, 0, r, r * 0.9, t, fill, 0.1, 5);
        ctx.fillStyle = '#7fb069'; for (let i = 0; i < 6; i++) { const a = i * 1.05 + t * 0.3; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.45, r * 0.13, 0, TAU); ctx.fill(); ctx.stroke(); }
        ctx.fillStyle = 'rgba(120,40,60,0.5)'; ctx.beginPath(); ctx.arc(0, r * 0.1, r * 0.3, 0, TAU); ctx.fill();
        A.face(ctx, 0, -r * 0.1, r * 0.75, { mood: 'scared' }); break;
      }
      case 'bacteria': case 'spiral': {
        if (o.legs !== false) legs();
        ctx.strokeStyle = INK; ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-dir * r * 1.1, (i - 1) * 6); for (let k = 0; k < 5; k++) ctx.lineTo(-dir * (r * 1.1 + k * 5), (i - 1) * 6 + Math.sin(t * 15 + k + i) * 4); ctx.stroke(); }
        ctx.fillStyle = fill; A.roundRect(ctx, -r * 1.2, -r * 0.75, r * 2.4, r * 1.5, r * 0.75); ctx.fill(); A.volume(ctx, 0, 0, r * 1.2); ctx.lineWidth = 3; ctx.stroke();
        if (look === 'spiral') { ctx.strokeStyle = 'rgba(26,16,8,0.4)'; ctx.lineWidth = 2; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * r * 0.4 - 4, -r * 0.7); ctx.lineTo(i * r * 0.4 + 4, r * 0.7); ctx.stroke(); } }
        A.shine(ctx, 0, 0, r); A.face(ctx, dir * r * 0.45, -r * 0.05, r * 0.8, { mood, lx: dir });
        if (o.hat) A.hat(ctx, o.hat, dir * r * 0.3, -r * 0.7, r * 1.2); else A.hat(ctx, 'bowler', dir * r * 0.3, -r * 0.7, r * 1.1, '#2b2b2b');
        break;
      }
      case 'coccus': {
        for (const dx of [-r * 0.55, r * 0.55]) { A.blob(ctx, dx, 0, r * 0.75, r * 0.75, t + dx, fill, 0.03); }
        A.face(ctx, dir * r * 0.4, 0, r * 0.8, { mood, lx: dir });
        if (o.state === 'fire') { ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(dir * r * 1.3, 0, 6, 0, TAU); ctx.fill(); }
        break;
      }
      case 'mushroom': {
        legs();
        ctx.fillStyle = '#f3e7cf'; A.roundRect(ctx, -r * 0.45, -r * 0.2, r * 0.9, r * 0.95, 6); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
        ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(0, -r * 0.25, r * 1.15, r * 0.75, 0, Math.PI, TAU); ctx.closePath(); ctx.fill(); A.volume(ctx, 0, -r * 0.4, r * 1.1); ctx.stroke();
        ctx.fillStyle = '#fff6e0'; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(i * r * 0.5, -r * 0.6 + Math.abs(i) * r * 0.15, r * 0.14, 0, TAU); ctx.fill(); }
        A.face(ctx, dir * r * 0.1, r * 0.3, r * 0.6, { mood, lx: dir }); break;
      }
      case 'spore': {
        A.blob(ctx, 0, 0, r, r, t, fill, 0.15, 6);
        ctx.fillStyle = 'rgba(26,16,8,0.3)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(Math.cos(i * 2) * r * 0.5, Math.sin(i * 2) * r * 0.5, 2, 0, TAU); ctx.fill(); }
        A.face(ctx, dir * r * 0.15, 0, r * 0.85, { mood, lx: dir }); break;
      }
      case 'pod': {
        ctx.fillStyle = '#6b5a1a'; ctx.fillRect(-r * 0.25, 0, r * 0.5, r); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(-r * 0.25, 0, r * 0.5, r);
        A.blob(ctx, 0, -r * 0.2, r, r * 0.85, t, fill, 0.08, 7);
        ctx.fillStyle = '#e8dc8a'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(Math.cos(i) * r * 0.6, -r * 0.2 + Math.sin(i * 1.7) * r * 0.5, 3, 0, TAU); ctx.fill(); }
        A.face(ctx, 0, -r * 0.2, r * 0.7, { mood: 'smug' }); break;
      }
      case 'worm': {
        ctx.lineCap = 'round';
        ctx.beginPath(); for (let i = 0; i <= 8; i++) { const px = -dir * i * r * 0.22, py = Math.sin(t * 10 - i * 0.8) * r * 0.25; if (!i) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
        ctx.strokeStyle = INK; ctx.lineWidth = r * 0.9 + 5; ctx.stroke(); ctx.strokeStyle = fill; ctx.lineWidth = r * 0.9; ctx.stroke();
        A.blob(ctx, 0, 0, r * 0.75, r * 0.75, t, fill, 0.05);
        A.face(ctx, dir * r * 0.15, 0, r * 0.7, { mood, lx: dir }); break;
      }
      case 'cage': { // jaula de fibrina con una célula amiga atrapada (Run and Save)
        const sk = CB.skinById(o.captive || 'linfoT');
        if (o.float) { // jaula en globo: dos globos atados al techo de la jaula
          for (const [bx, bc] of [[-r * 0.55, o.golden ? '#ffd84a' : '#ff9ec7'], [r * 0.55, o.golden ? '#ffe98a' : '#8fd3ff']]) {
            ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx * 0.4, -r * 1.05); ctx.quadraticCurveTo(bx * 1.3, -r * 1.6, bx, -r * 2.05); ctx.stroke();
            A.blob(ctx, bx, -r * 2.5 + Math.sin(t * 3 + bx) * 3, r * 0.45, r * 0.55, t, bc, 0.03);
            ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(bx - r * 0.15, -r * 2.68, r * 0.1, r * 0.16, -0.4, 0, TAU); ctx.fill();
          }
        } else { ctx.fillStyle = 'rgba(30,10,5,0.35)'; ctx.beginPath(); ctx.ellipse(0, r, r * 1.1, r * 0.22, 0, 0, TAU); ctx.fill(); }
        if (o.golden) { ctx.save(); ctx.globalAlpha = 0.35 + Math.sin(t * 5) * 0.15; ctx.fillStyle = '#fff3a0'; ctx.beginPath(); ctx.arc(0, 0, r * 1.7, 0, TAU); ctx.fill(); ctx.restore(); for (let i = 0; i < 4; i++) { const a = t * 1.5 + i * TAU / 4; A.star(ctx, Math.cos(a) * r * 1.5, Math.sin(a) * r * 1.2, 6, 3, 4, '#fff6c8'); } }
        ctx.save(); ctx.translate(Math.sin(t * 9) * 1.5, r - 2); ctx.scale(0.62, 0.62); CB.drawCell(ctx, sk, 0, 0, { t, dir: 1, mood: 'scared', squash: 1 + Math.sin(t * 6) * 0.03, aimX: 0, aimY: -1 }); ctx.restore();
        ctx.strokeStyle = o.flash ? '#fff' : fill; ctx.lineWidth = 4;
        for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * r * 0.28, r); ctx.lineTo(i * r * 0.28, -r * 0.55 - Math.cos(i / 3 * 1.2) * r * 0.35); ctx.stroke(); }
        ctx.strokeStyle = INK; ctx.lineWidth = 2; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * r * 0.28 - 2, r); ctx.lineTo(i * r * 0.28 - 2, -r * 0.55 - Math.cos(i / 3 * 1.2) * r * 0.35); ctx.stroke(); }
        ctx.fillStyle = o.flash ? '#fff' : fill; ctx.beginPath(); ctx.ellipse(0, -r * 0.75, r * 1.0, r * 0.38, 0, Math.PI, TAU); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillRect(-r * 1.0, r - 6, r * 2, 8); ctx.strokeRect(-r * 1.0, r - 6, r * 2, 8);
        const locked = o.lockedBy && !o.lockedBy.dead;
        if (locked) { // candado grande con cadenas cruzadas
          ctx.strokeStyle = '#6b6b6b'; ctx.lineWidth = 5; ctx.setLineDash([7, 4]); ctx.beginPath(); ctx.moveTo(-r, -r * 0.6); ctx.lineTo(r, r * 0.8); ctx.moveTo(r, -r * 0.6); ctx.lineTo(-r, r * 0.8); ctx.stroke(); ctx.setLineDash([]);
          ctx.save(); ctx.translate(0, r * 0.05 + Math.sin(t * 7) * 1.5);
          ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, -8, 11, Math.PI, TAU); ctx.stroke(); ctx.strokeStyle = '#b8b8b8'; ctx.lineWidth = 3; ctx.stroke();
          ctx.fillStyle = '#e0a83a'; A.roundRect(ctx, -16, -8, 32, 26, 5); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
          ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 2, 4, 0, TAU); ctx.fill(); ctx.fillRect(-1.5, 2, 3, 9); ctx.restore();
        } else { ctx.fillStyle = '#ffd84a'; A.roundRect(ctx, -9, -r * 0.2, 18, 15, 3); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -r * 0.2, 6, Math.PI, TAU); ctx.stroke(); }
        A.text(ctx, o.golden ? '★ BONUS ★' : locked ? '🔑' : 'SOS', 0, -r * 1.05 + Math.sin(t * 5) * 2, 11, o.golden ? '#c88a00' : '#e8574a', 'center', INK);
        break;
      }
      case 'dummy': { // diana de práctica: saco cosido con una diana pintada (en globo si flota, si no sobre un poste)
        if (o.float) { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -r); ctx.quadraticCurveTo(r * 0.3, -r * 1.6, 0, -r * 2.1); ctx.stroke(); A.blob(ctx, 0, -r * 2.6, r * 0.55, r * 0.65, t, '#ff9ec7', 0.03); }
        else { ctx.fillStyle = '#8b5a2b'; ctx.fillRect(-4, r * 0.6, 8, r * 0.6); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(-4, r * 0.6, 8, r * 0.6); }
        ctx.save(); ctx.rotate(Math.sin(t * 3) * 0.06);
        A.blob(ctx, 0, 0, r, r * 0.95, t * 0.4, fill, 0.03);
        for (const [k, c] of [[0.62, '#e8574a'], [0.42, '#fff6e0'], [0.22, '#e8574a']]) { ctx.fillStyle = o.flash ? '#fff' : c; ctx.beginPath(); ctx.arc(0, r * 0.15, r * k, 0, TAU); ctx.fill(); }
        ctx.strokeStyle = 'rgba(26,16,8,0.55)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(0, 0, r * 0.88, -2.6, -0.5); ctx.stroke(); ctx.setLineDash([]);
        A.pieEye(ctx, -r * 0.28, -r * 0.42, r * 0.11, r * 0.16, 0, 0, false); A.pieEye(ctx, r * 0.28, -r * 0.42, r * 0.11, r * 0.16, 0, 0, false);
        ctx.restore();
        break;
      }
      case 'rbc': {
        ctx.fillStyle = o.flash ? '#fff' : '#d64541'; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.1, r * 0.8, 0, 0, TAU); ctx.fill(); A.volume(ctx, 0, 0, r * 1.1); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = '#a93226'; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.55, r * 0.35, 0, 0, TAU); ctx.fill();
        if (!o.revealed && look === 'rbc' && o.hidden !== false) { A.pieEye(ctx, -r * 0.3, -r * 0.1, r * 0.12, r * 0.18, Math.sin(t), 0, Math.sin(t * 2) > 0.9); A.pieEye(ctx, r * 0.3, -r * 0.1, r * 0.12, r * 0.18, Math.sin(t), 0, Math.sin(t * 2) > 0.9); }
        break;
      }
      case 'cytokine': {
        A.star(ctx, 0, 0, r * 1.2, r * 0.6, 6, fill);
        A.face(ctx, 0, 0, r * 0.8, { mood: 'grin', lx: dir }); break;
      }
      case 'sludge': {
        legs();
        A.blob(ctx, 0, 0, r * 1.05, r * 0.85, t, fill, 0.18, 4);
        ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.arc(-r * 0.4, -r * 0.3, r * 0.15, 0, TAU); ctx.fill();
        A.face(ctx, dir * r * 0.15, 0, r * 0.75, { mood, lx: dir }); break;
      }
      case 'toxin': {
        ctx.fillStyle = '#4a3a2a'; A.roundRect(ctx, -r * 0.7, r * 0.2, r * 1.4, r * 0.8, 4); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
        A.blob(ctx, 0, -r * 0.1, r, r * 0.8, t, fill, 0.06, 6);
        ctx.fillStyle = INK; ctx.fillRect(dir > 0 ? r * 0.5 : -r * 1.4, -r * 0.3, r * 0.9, r * 0.35);
        A.face(ctx, -dir * r * 0.1, -r * 0.15, r * 0.7, { mood: o.state === 'fire' ? 'angry' : 'smug', lx: dir }); break;
      }
      case 'crystal': {
        ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(0, -r * 1.2); ctx.lineTo(r * 0.8, 0); ctx.lineTo(0, r * 1.2); ctx.lineTo(-r * 0.8, 0); ctx.closePath(); ctx.fill(); A.volume(ctx, 0, 0, r * 1.1); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.moveTo(0, -r * 1.1); ctx.lineTo(r * 0.3, -r * 0.2); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
        A.face(ctx, 0, 0, r * 0.6, { mood, lx: dir }); break;
      }
      case 'scar': case 'plaque': {
        const h = r * 2.4;
        ctx.fillStyle = fill; A.roundRect(ctx, -r, -h / 2, r * 2, h, 10); ctx.fill(); A.volume(ctx, 0, 0, h * 0.55, 0.8); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke();
        ctx.strokeStyle = 'rgba(26,16,8,0.35)'; ctx.lineWidth = 2;
        for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-r + 4, -h / 2 + 10 + i * h / 5); ctx.quadraticCurveTo(0, -h / 2 + 18 + i * h / 5 + (look === 'plaque' ? 8 : 0), r - 4, -h / 2 + 8 + i * h / 5); ctx.stroke(); }
        A.face(ctx, 0, -h * 0.15, r * 0.9, { mood: 'sleepy' }); break;
      }
      case 'tumor': {
        if (!o.noLegs && r > 15 && o.state !== 'fire' && look === 'tumor' && o.legs !== false) legs();
        for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + t * 0.4; A.blob(ctx, Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.4, r * 0.55, r * 0.5, t + i, fill, 0.08); }
        A.blob(ctx, 0, 0, r * 0.8, r * 0.75, t, fill, 0.06);
        ctx.fillStyle = 'rgba(60,20,80,0.4)'; ctx.beginPath(); ctx.arc(-r * 0.2, r * 0.15, r * 0.25, 0, TAU); ctx.fill();
        A.face(ctx, dir * r * 0.1, -r * 0.05, r * 0.75, { mood, lx: dir }); break;
      }
      case 'immune': {
        legs();
        A.blob(ctx, 0, 0, r, r, t, fill, 0.05);
        ctx.globalAlpha = 0.5; ctx.fillStyle = '#7d6608'; ctx.beginPath(); ctx.arc(-dir * r * 0.3, r * 0.2, r * 0.4, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
        A.face(ctx, dir * r * 0.15, -r * 0.05, r * 0.85, { mood, lx: dir });
        A.hat(ctx, 'helmet', 0, -r * 0.8, r * 1.0, '#c9a227'); break;
      }
      case 'antibody': {
        ctx.save(); ctx.rotate(Math.sin(t * 3) * 0.4);
        ctx.lineCap = 'round';
        const seg = (x1, y1, x2, y2) => { ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.strokeStyle = fill; ctx.lineWidth = 5; ctx.stroke(); };
        seg(0, r, 0, 0); seg(0, 0, -r * 0.8, -r); seg(0, 0, r * 0.8, -r);
        ctx.restore();
        A.face(ctx, 0, r * 0.2, r * 0.55, { mood, lx: dir }); break;
      }
      case 'tangle': {
        ctx.lineCap = 'round';
        for (let k = 0; k < 2; k++) {
          ctx.beginPath();
          for (let i = 0; i <= 30; i++) { const a = i / 30 * TAU * 2 + t * (k ? 1 : -1); const rr = r * (0.6 + 0.4 * Math.sin(i * 1.7 + k)); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
          ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke(); ctx.strokeStyle = fill; ctx.lineWidth = 3.5; ctx.stroke();
        }
        A.face(ctx, 0, 0, r * 0.7, { mood: o.state === 'fire' ? 'angry' : mood, lx: dir }); break;
      }
      case 'blast': {
        legs();
        A.blob(ctx, 0, 0, r, r, t, fill, 0.05);
        ctx.fillStyle = 'rgba(90,30,60,0.55)'; ctx.beginPath(); ctx.arc(0, r * 0.1, r * 0.62, 0, TAU); ctx.fill();
        A.face(ctx, dir * r * 0.15, -r * 0.05, r * 0.8, { mood, lx: dir }); break;
      }
      case 'clot': {
        ctx.strokeStyle = '#f5cba7'; ctx.lineWidth = 2;
        for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(Math.cos(i) * r * 1.3, Math.sin(i * 2) * r * 1.2); ctx.lineTo(-Math.cos(i) * r * 1.3, -Math.sin(i * 2) * r); ctx.stroke(); }
        A.blob(ctx, 0, 0, r, r * 0.85, t, fill, 0.12, 5);
        A.face(ctx, dir * r * 0.15, 0, r * 0.8, { mood, lx: dir }); break;
      }
      default: A.blob(ctx, 0, 0, r, r, t, fill); A.face(ctx, 0, 0, r * 0.8, { mood });
    }
    if (A.rich && CB.lookExtras) CB.lookExtras(ctx, look, r, t, o, dir, fill); // detalles «estilo Cuphead» (js/art/enemyart.js)
    ctx.restore();
  };
})(window.CB);
