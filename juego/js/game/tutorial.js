// TUTORIAL DE LA ISLA MÉDULA (Academia de la Médula Ósea)
// Clases cortas al estilo del tutorial de Cuphead: un recorrido con carteles donde cada "estación" enseña una
// acción. Una barrera de fibrina cierra el paso hasta que el jugador hace el ejercicio; entonces se abre con un
// «¡MUY BIEN!» y aparece el siguiente cartel. Las instrucciones muestran siempre los botones del dispositivo
// que se está usando (teclado, mando o pantalla táctil). En la Academia nunca se pierde la vida.
//
// Para añadir un ejercicio: crea una entrada en STATIONS (ancho, cartel, construcción y condición) y pon su
// nombre en la lista "stations" de una clase en js/data/tutorial.js.
(function (CB) {
  const U = CB.U, W = CB.W, H = CB.H, TAU = Math.PI * 2, GY = 470;

  // ---------- Botones según el dispositivo ----------
  const DIRS = { up: '↑', down: '↓', left: '←', right: '→' };
  const usingTouch = () => CB.Input.lastDevice === 'touch' || (CB.Touch && CB.Touch.visible);
  const usingPad = () => CB.Input.lastDevice === 'pad' && CB.Input.padConnected;
  const keyLabel = (a) => {
    if (DIRS[a]) return usingTouch() ? 'joystick ' + DIRS[a] : usingPad() ? 'stick ' + DIRS[a] : CB.Input.label(a);
    return CB.Input.label(a) || a.toUpperCase();
  };
  const fill = (s) => s.replace(/\{(\w+)\}/g, (m, a) => keyLabel(a));
  // Dibuja una combinación de botones (p. ej. ['up', 'shoot']) y devuelve el ancho usado
  const promptW = (ctx, a, size) => {
    if (usingPad()) { const b = (CB.Input.pb()[a] || [])[0]; return (CB.PAD_COLORS[CB.Input.padType] || {})[b] ? size * 1.8 : size * 2.2; }
    ctx.font = CB.Art.font(size * 0.85); return Math.max(size * 1.6, ctx.measureText(CB.Input.label(a)).width + 12);
  };
  const drawCombo = (ctx, combo, x, y, size) => {
    const A = CB.Art; let cx = x;
    combo.forEach((a, i) => {
      if (i) { A.text(ctx, '+', cx + 2, y, size, A.INK, 'left', false); cx += size * 1.1; }
      if (DIRS[a]) {
        const lab = usingTouch() ? '🕹' + DIRS[a] : usingPad() ? 'L' + DIRS[a] : CB.Input.label(a);
        ctx.font = A.font(size * 0.85); const w = Math.max(size * 1.6, ctx.measureText(lab).width + 12);
        ctx.fillStyle = usingPad() ? '#222' : A.CREAM; A.roundRect(ctx, cx, y - size * 0.75, w, size * 1.5, 5); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 2; ctx.stroke();
        A.text(ctx, lab, cx + w / 2, y, size * 0.85, usingPad() ? '#fff' : A.INK, 'center', false); cx += w + 6;
      } else { const w = promptW(ctx, a, size); CB.drawPrompt(ctx, a, cx + w / 2, y, size); cx += w + 6; }
    });
    return cx - x;
  };

  // ---------- Construcción del recorrido ----------
  function Builder(L) {
    const B = {
      L, solids: [], hazards: [], antigens: [],
      ground(x, w, y) { const s = { x, y: y == null ? GY : y, w, h: H + 200 - (y == null ? GY : y), ground: true }; B.solids.push(s); return s; },
      wall(x, w, h) { const s = { x, y: GY - h, w, h: h + 4, ground: true, step: true }; B.solids.push(s); return s; },
      plat(x, y, w) { const s = { x, y, w, h: 18, oneWay: true, plat: true }; B.solids.push(s); return s; },
      antigen(x, y) { const a = { x, y, r: 16, t: Math.random() * 6, cd: 0 }; B.antigens.push(a); return a; },
      spikes(x, w) { const h = { x, y: GY - 22, w, h: 22, kind: 'spikes' }; B.hazards.push(h); return h; }
    };
    return B;
  }
  // Diana de práctica (de pie sobre un poste o flotando con un globo)
  const dummy = (L, st, x, y, o) => { o = o || {}; const e = L.spawnEnemy(o.type || 'tdummy', x, y, { hp: o.hp, r: o.r, float: !!o.float }); e.baseY = y; st.ens.push(e); return e; };
  const standY = (r) => GY - r * 1.2;

  // Cañón de práctica: dispara bolitas hacia la izquierda
  const cannon = (st, x, y, o) => { st.cannon = Object.assign({ x, y, t: 0.8, rate: 1.3, speed: 300, r: 9, pink: false, col: '#e8673a' }, o || {}); };
  const tickCannon = (L, st, dt) => {
    const c = st.cannon; if (!c) return;
    c.t -= dt; c.recoil = Math.max(0, (c.recoil || 0) - dt * 4);
    if (c.t <= 0) {
      c.t = c.rate; c.recoil = 1;
      const s = L.eShot({ x: c.x - 34, y: c.y, vx: -c.speed, vy: 0, r: c.r, col: c.col, pink: c.pink, life: 8 }); s.tut = st;
      CB.Audio.sfx('shoot'); CB.FX.puff(c.x - 34, c.y, 8, '#fff6e0');
    }
  };
  const allDead = (st) => st.ens.length > 0 && st.ens.every((e) => e.dead);

  // ---------- Biblioteca de ejercicios ----------
  // title/text: cartel ({jump}, {shoot}… se cambian por el botón real); keys: combinaciones que se dibujan;
  // build(B, x, st): crea el terreno; start/tick/check(L, st): lógica; gate: barrera al final (por defecto sí)
  const STATIONS = {
    // ===== Clase 1: moverse y saltar =====
    walk: { w: 620, gate: false, icon: '→', title: 'Camina', text: 'Muévete con {left} y {right}. ¡Ve hacia la derecha!', keys: [['left'], ['right']],
      build(B, x) { B.ground(x, 620); }, check: (L, st) => L.player.x > st.x + 420 },
    jump: { w: 540, gate: false, icon: '⤴', title: 'Salta', text: 'Pulsa {jump} para saltar el obstáculo.', keys: [['jump']],
      build(B, x, st) { B.ground(x, 540); st.wallX = x + 300; B.wall(x + 300, 60, 64); }, check: (L, st) => L.player.x > st.wallX + 70 },
    bigjump: { w: 580, gate: false, icon: '⇈', title: 'Salto alto', text: 'Mantén {jump} más tiempo para saltar más alto. Si lo sueltas pronto, harás un saltito.', keys: [['jump']],
      build(B, x, st) { B.ground(x, 580); st.wallX = x + 320; B.wall(x + 320, 70, 132); }, check: (L, st) => L.player.x > st.wallX + 80 },
    duck: { w: 760, icon: '⤵', title: 'Agáchate', text: 'Mantén {down} para agacharte: los disparos bajos pasan por encima. Esquiva 3 disparos.', keys: [['down']],
      build(B, x, st) { B.ground(x, 760); cannon(st, x + 640, GY - 44, { rate: 1.25, speed: 280 }); st.dodged = 0; },
      tick(L, st) {
        const P = L.player;
        for (const s of L.eShots) if (s.tut === st && !s.dead && !s.passed && s.x < P.x - 28) { s.passed = true; if (P.hurtT <= 0) { st.dodged++; CB.FX.text('¡Esquivado! ' + st.dodged + '/3', P.x, P.y - 90, '#fff6e0', 16); } }
      },
      check: (L, st) => st.dodged >= 3, progress: (L, st) => st.dodged / 3 },
    drop: { w: 680, icon: '⇣', title: 'Plataformas', text: 'Sube a la plataforma con {jump}. Para bajar a través de ella pulsa {down} + {jump}.', keys: [['down', 'jump']],
      build(B, x, st) { B.ground(x, 680); st.plat = B.plat(x + 220, GY - 112, 230); },
      tick(L, st) { const P = L.player; if (P.onGround && P.ground === st.plat) st.stood = true; if (st.stood && P.dropT > 0) st.dropped = true; },
      check: (L, st) => st.dropped },

    // ===== Clase 2: puntería =====
    shoot: { w: 720, icon: '✦', title: 'Dispara', text: 'Mantén {shoot} para disparar tus gránulos. ¡Derriba las 3 dianas!', keys: [['shoot']],
      build(B, x, st) { B.ground(x, 720); }, start(L, st) { for (let i = 0; i < 3; i++) dummy(L, st, st.x + 360 + i * 90, standY(22)); },
      check: (L, st) => allDead(st), progress: (L, st) => st.ens.filter((e) => e.dead).length / 3 },
    aimup: { w: 680, icon: '↑', title: 'Apunta arriba', text: 'Mantén {up} mientras disparas para apuntar hacia arriba. Con {up} + {right} disparas en diagonal.', keys: [['up', 'shoot']],
      build(B, x) { B.ground(x, 680); }, start(L, st) { [[230, 180], [360, 150], [490, 180]].forEach(([dx, y]) => dummy(L, st, st.x + dx, y, { float: true })); },
      check: (L, st) => allDead(st), progress: (L, st) => st.ens.filter((e) => e.dead).length / 3 },
    lockaim: { w: 820, icon: '✥', title: 'Fijar posición', text: 'Mantén {lock}: te quedas quieto y apuntas en 8 direcciones con {up} {right}… Derriba las dianas sin pisar las espinas.', keys: [['lock', 'up', 'right']],
      build(B, x, st) { B.ground(x, 820); st.spk = B.spikes(x + 380, 340); }, start(L, st) { dummy(L, st, st.x + 560, 230, { float: true }); dummy(L, st, st.x + 650, 150, { float: true }); },
      onDone(L, st) { const i = L.hazards.indexOf(st.spk); if (i >= 0) L.hazards.splice(i, 1); CB.FX.puff(st.spk.x + st.spk.w / 2, GY - 10, 30, '#f3e7cf'); },
      check: (L, st) => allDead(st), progress: (L, st) => st.ens.filter((e) => e.dead).length / 2 },
    swap: { w: 700, icon: '⇄', title: 'Cambia de arma', text: 'Pulsa {swap} para cambiar a la Ráfaga enzimática: 3 disparos en abanico, muy fuerte de cerca. ¡Rompe el racimo!', keys: [['swap']],
      build(B, x) { B.ground(x, 700); },
      start(L, st) { [[400, 0], [440, -26], [480, 0], [440, 24], [520, -26]].forEach(([dx, dy]) => dummy(L, st, st.x + dx, 418 + dy, { float: true, r: 15, hp: 8 })); },
      tick(L, st) { if (L.player.weapon !== st.w0) st.swapped = true; },
      check: (L, st) => st.swapped && allDead(st), progress: (L, st) => (st.swapped ? 0.3 : 0) + 0.7 * st.ens.filter((e) => e.dead).length / 5 },
    autofire: { w: 560, icon: '⟳', title: 'Disparo continuo', text: 'Pulsa {autofire} para disparar sin mantener el botón (vuelve a pulsarlo para quitarlo). ¡Pruébalo!', keys: [['autofire']],
      build(B, x) { B.ground(x, 560); }, start(L, st) { st.a0 = CB.Input.autofire; }, tick(L, st) { if (CB.Input.autofire !== st.a0) st.toggled = true; },
      check: (L, st) => st.toggled },

    // ===== Clase 3: esquive =====
    dash: { w: 620, icon: '»', title: 'Esquiva', text: 'Pulsa {dash} para hacer un esquive: un impulso rápido hacia delante. Hazlo 2 veces.', keys: [['dash']],
      build(B, x) { B.ground(x, 620); }, check: (L, st) => L.since(st, 'dash') >= 2, progress: (L, st) => L.since(st, 'dash') / 2 },
    airdash: { w: 780, gate: false, icon: '»', title: 'Esquive aéreo', text: 'Este foso es muy ancho. SALTA con {jump} y, en el aire, pulsa {dash} para llegar al otro lado.', keys: [['jump'], ['dash']],
      build(B, x, st) { B.ground(x, 200); B.ground(x + 520, 260); st.landX = x + 530; }, check: (L, st) => L.player.x > st.landX && L.player.onGround },
    curtain: { w: 660, gate: false, icon: '★', title: '¡Invulnerable!', text: 'Mientras esquivas eres INVULNERABLE. Atraviesa la cortina de citocinas con {dash}.', keys: [['dash']],
      build(B, x, st) { B.ground(x, 660); st.cur = { x: x + 330, w: 80 }; },
      tick(L, st) {
        const P = L.player, c = st.cur; if (st.passed) return;
        if (P.x + 13 > c.x && P.x - 13 < c.x + c.w) {
          if (P.dashT > 0) return; // atravesando con el esquive
          P.x = c.x - 70; P.vx = -260; P.dashT = 0; CB.Audio.sfx('deny'); CB.FX.shake(4, 0.15);
          CB.FX.text('¡Necesitas el ESQUIVE!', P.x, P.y - 90, '#e8574a', 18);
        }
        if (P.x - 13 > c.x + c.w) { st.passed = true; CB.FX.text('¡Invulnerable!', P.x, P.y - 90, '#ffd84a', 20); }
      },
      check: (L, st) => st.passed,
      draw(ctx, L, st, t) {
        const c = st.cur, A = CB.Art;
        ctx.save(); ctx.globalAlpha = st.passed ? 0.35 : 0.85;
        for (let i = 0; i < 6; i++) { const xx = c.x + 6 + i * 13; ctx.strokeStyle = i % 2 ? '#f39c12' : '#f7dc6f'; ctx.lineWidth = 7; ctx.beginPath(); for (let y = 0; y <= GY; y += 20) ctx.lineTo(xx + Math.sin(y * 0.05 + t * 6 + i) * 5, y); ctx.stroke(); }
        for (let i = 0; i < 8; i++) { const yy = (t * 140 + i * 60) % GY; A.star(ctx, c.x + 10 + (i * 37) % (c.w - 20), yy, 7, 3, 5, '#fff6c8'); }
        ctx.restore();
      } },

    // ===== Clase 4: parry =====
    parry: { w: 660, icon: '✿', title: 'El parry', text: 'Todo lo ROSA se puede parar. SALTA y, en el aire, pulsa {jump} OTRA VEZ cuando toques la estrella rosa.', keys: [['jump']],
      build(B, x, st) { B.ground(x, 660); B.antigen(x + 340, 330); }, check: (L, st) => L.since(st, 'parries') >= 1 },
    parryup: { w: 660, gate: false, icon: '⇑', title: 'Parry para subir', text: 'Ese escalón es demasiado alto. Haz parry en la estrella rosa: ¡el impulso te lanza más alto que un salto!', keys: [['jump']],
      build(B, x, st) { B.ground(x, 380); st.ledge = B.ground(x + 380, 280, GY - 175); B.antigen(x + 360, 305); },
      check: (L, st) => L.player.x > st.ledge.x + 30 && L.player.onGround && L.player.y <= st.ledge.y + 2 },
    parrychain: { w: 920, gate: false, icon: '✿✿', title: 'Cadena de parrys', text: 'Cruza el foso rebotando: cada parry te impulsa hacia arriba (y más lejos si mantienes la dirección) y te devuelve el esquive aéreo ({dash}).', keys: [['jump'], ['dash']],
      build(B, x, st) { B.ground(x, 180); B.ground(x + 700, 220); [300, 450, 600].forEach((dx) => B.antigen(x + dx, 335)); st.landX = x + 710; },
      check: (L, st) => L.player.x > st.landX && L.player.onGround },
    parryshot: { w: 740, icon: '●', title: 'Parry a disparos', text: 'Los disparos ROSAS también se pueden parar. Salta hacia ellos y pulsa {jump} en el aire. Haz 2 parrys.', keys: [['jump']],
      build(B, x, st) { B.ground(x, 740); cannon(st, x + 620, GY - 60, { rate: 1.6, speed: 170, r: 13, pink: true, col: '#ff7eb6' }); },
      check: (L, st) => L.since(st, 'parries') >= 2, progress: (L, st) => L.since(st, 'parries') / 2 },

    // ===== Clase 5: EX y Súper =====
    meter: { w: 700, icon: '▮', title: 'Las cartas', text: 'Abajo a la izquierda están tus CARTAS. Se llenan al disparar a los enemigos y con cada parry. ¡Golpea el saco hasta llenar una!', keys: [['shoot']], cards: true,
      build(B, x) { B.ground(x, 700); }, start(L, st) { L.player.meter = 0; dummy(L, st, st.x + 430, standY(34), { type: 'tsack', r: 34 }); },
      tick(L, st) { if (allDead(st)) { st.ens = []; dummy(L, st, st.x + 430, standY(34), { type: 'tsack', r: 34 }); } },
      check: (L) => L.player.meter >= 100, progress: (L) => L.player.meter / 100 },
    ex: { w: 700, icon: '⚡', title: 'Ataque EX', text: '', keys: [['ex']], cards: true,
      build(B, x) { B.ground(x, 700); },
      start(L, st) { const P = L.player; if (P.meter < 100) { P.meter = 100; CB.FX.text('¡Te damos una carta!', P.x, P.y - 90, '#ffd84a', 18); } dummy(L, st, st.x + 450, standY(34), { type: 'tsack', r: 34, hp: 140 }); },
      text2: (L) => { const ex = CB.exFor(L.player.skin); return 'Pulsa {ex} para gastar 1 carta en tu ataque especial: «' + ex.name + '». ' + ex.desc; },
      check: (L, st) => L.since(st, 'ex') >= 1 },
    super: { w: 820, icon: '✸', title: '¡SÚPER!', text: 'Llena las 5 CARTAS (parry en las estrellas y disparos). Con las 5 llenas, {ex} lanza tu SÚPER: el Estallido respiratorio.', keys: [['ex']], cards: true,
      build(B, x) { B.ground(x, 820); [260, 400, 540].forEach((dx) => B.antigen(x + dx, 330)); },
      start(L, st) { dummy(L, st, st.x + 690, standY(34), { type: 'tsack', r: 34, hp: 160 }); },
      tick(L, st) { if (allDead(st)) { st.ens = []; dummy(L, st, st.x + 690, standY(34), { type: 'tsack', r: 34, hp: 160 }); } },
      check: (L, st) => L.since(st, 'supers') >= 1, progress: (L) => Math.min(1, L.player.meter / 500) },
    passive: { w: 600, gate: false, icon: '★', title: 'Tu célula', text: '', keys: [],
      build(B, x) { B.ground(x, 600); },
      text2: (L) => { const sk = L.player.skin; return sk.special ? 'Tu ' + sk.name + ' tiene una habilidad propia: ★ ' + sk.special.name + '. ' + (sk.special.desc || '') : 'Cada célula que desbloquees en «Personajes y skins» tiene su propio ataque EX, y algunas una habilidad biológica. ¡Coleccionalas!'; },
      check: (L, st) => L.player.x > st.x + 360 }
  };
  CB.TUT_STATIONS = STATIONS;

  // ---------- Panel de instrucciones (compartido por las clases a pie y la de vuelo) ----------
  function drawLessonPanel(ctx, L, t) {
    const A = CB.Art, st = L.curStation();
    // lista de ejercicios (derecha)
    const list = L.tstations, lx = W - 214, ly = 40;
    A.panel(ctx, lx, ly, 200, 30 + list.length * 21, '#fff6e0', 10);
    A.text(ctx, 'CLASE ' + (L.def.n || ''), lx + 100, ly + 15, 13, '#2e5e8a', 'center', false);
    list.forEach((s, i) => {
      const y = ly + 34 + i * 21, cur = s === st;
      A.text(ctx, s.done ? '✔' : cur ? '▶' : '•', lx + 16, y, 14, s.done ? '#2e7d32' : cur ? '#c8322b' : '#8a8073', 'center', false);
      A.text(ctx, s.def.title, lx + 30, y, 13, s.done ? '#2e7d32' : cur ? A.INK : '#8a8073', 'left', false);
    });
    if (!st || L.state !== 'play') return;
    // cartel actual (arriba al centro)
    const pw = 600, px = W / 2 - pw / 2 - 100, py = 34, ph = 92;
    const k = U.easeOutBack(Math.min(1, (L.stateT - (st.shownAt || 0)) * 3));
    ctx.save(); ctx.translate(px + pw / 2, py); ctx.scale(k, k); ctx.translate(-(px + pw / 2), -py);
    A.panel(ctx, px, py, pw, ph, '#fff6e0', 14);
    ctx.fillStyle = '#c8322b'; ctx.beginPath(); ctx.arc(px + 30, py + 30, 18, 0, TAU); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 3; ctx.stroke();
    A.text(ctx, st.def.icon || '!', px + 30, py + 31, 16, '#fff', 'center', false);
    A.text(ctx, st.def.title.toUpperCase(), px + 58, py + 22, 19, '#c8322b', 'left', false, 'title');
    const txt = fill(st.def.text2 ? st.def.text2(L) : st.def.text);
    let size = 14; for (; size > 11; size--) { ctx.save(); ctx.globalAlpha = 0; const yy = A.wrap(ctx, txt, px + 58, py + 36, 370, size, A.INK, size * 1.25); ctx.restore(); if (yy < py + ph - 4) break; }
    A.wrap(ctx, txt, px + 58, py + 36, 370, size, A.INK, size * 1.25);
    // botones
    const keys = st.def.keys || [];
    keys.forEach((combo, i) => { drawCombo(ctx, combo, px + 448, py + 26 + i * 32 + (keys.length === 1 ? 16 : 0), 15); });
    // barra de avance del ejercicio
    if (st.def.progress) { const p = U.clamp(st.def.progress(L, st), 0, 1); ctx.fillStyle = 'rgba(26,16,8,0.2)'; A.roundRect(ctx, px + 58, py + ph - 12, pw - 80, 6, 3); ctx.fill(); ctx.fillStyle = '#2e7d32'; A.roundRect(ctx, px + 58, py + ph - 12, (pw - 80) * p, 6, 3); ctx.fill(); }
    ctx.restore();
    // flecha que señala las cartas
    if (st.def.cards) {
      const P = L.player, cx = 16 + 112 + P.maxHp * 26 + 14 + 58, cy = H - 62 - 26 + Math.sin(t * 6) * 6;
      ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.moveTo(cx - 14, cy - 22); ctx.lineTo(cx + 14, cy - 22); ctx.lineTo(cx, cy); ctx.closePath(); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 3; ctx.stroke();
      A.text(ctx, 'CARTAS', cx, cy - 34, 14, '#ffd84a');
    }
  }
  // Lógica común: contadores de acciones y avance de ejercicios
  const Mixin = {
    initTutorial(names) {
      this.isTutorial = true; this.safe = true;
      this.ev = { dash: 0, airdash: 0, drop: 0 };
      this.tstations = names.map((n, i) => ({ id: n, i, def: STATIONS[n] || FLIGHT_STEPS[n], ens: [], done: false, started: false }));
    },
    curStation() { return this.tstations.find((s) => !s.done) || null; },
    since(st, k) { const now = k in this.ev ? this.ev[k] : this.stats[k]; return now - ((st.base || {})[k] || 0); },
    trackEvents(pre) {
      const P = this.player;
      if (P.dashT > 0 && pre.dashT <= 0 && !P.isPlane) { this.ev.dash++; if (!pre.onGround) this.ev.airdash++; }
      if (P.dropT > 0 && pre.dropT <= 0) this.ev.drop++;
    },
    stepTutorial(dt) {
      const st = this.curStation(); if (!st) return;
      const P = this.player;
      if (!st.started && (st.x == null || P.x >= st.x - 10)) {
        st.started = true; st.shownAt = this.stateT; st.w0 = P.weapon;
        st.base = Object.assign({}, this.ev, { parries: this.stats.parries, ex: this.stats.ex, supers: this.stats.supers });
        if (st.def.start) st.def.start(this, st);
        CB.Audio.sfx('select');
      }
      if (!st.started) return;
      if (st.def.tick) st.def.tick(this, st, dt);
      if (st.def.check(this, st)) this.completeStation(st);
    },
    completeStation(st) {
      const P = this.player;
      st.done = true; st.doneAt = this.stateT;
      if (st.def.onDone) st.def.onDone(this, st);
      if (st.gate) st.gate.opening = 0.001;
      for (const s of this.eShots) if (s.tut === st) s.dead = true;
      st.cannon = null;
      if (P.hp < P.maxHp) P.hp = P.maxHp;
      CB.Audio.sfx('unlock');
      CB.FX.text(U.pick(['¡MUY BIEN!', '¡EXCELENTE!', '¡ASÍ SE HACE!', '¡PERFECTO!']), P.cx, P.cy - 70, '#ffd84a', 28, { pop: true });
      CB.FX.burst(P.cx, P.cy - 20, 16, '#ffd84a', 280);
      if (!this.curStation()) this.allDone();
    }
  };

  // ---------- Escena de clase a pie ----------
  class TutorialScene extends CB.LevelScene {
    constructor(c) { super(c); this.D = 0; }
    enter() {
      const def = this.def;
      if (this.lvl) { CB.Audio.play('level'); return; }
      this.enemies = []; this.pShots = []; this.eShots = []; this.beams = []; this.warns = []; this.floorHaz = []; this.temps = [];
      this.initTutorial(def.stations);
      // recorrido: los ejercicios uno detrás de otro, cada uno con su barrera
      const B = Builder(this); let x = 0;
      for (const st of this.tstations) {
        st.x = x; st.w = st.def.w; st.def.build(B, x, st);
        if (st.def.gate !== false) { st.gate = { x: x + st.w - 52, y: -200, w: 34, h: GY + 200, block: true, gate: true, temp: false }; B.solids.push(st.gate); }
        x += st.w;
      }
      // salida
      B.ground(x, 640); this.exitX = x + 330;
      const organ = CB.ORGANS[def.organ] || CB.ORGANS.medula, th = CB.THEMES[organ.theme] || CB.THEMES.marrow;
      const len = x + 640;
      this.lvl = { len, solids: B.solids, movers: [], hazards: B.hazards, spawns: [], coins: [], antigens: B.antigens, drippers: [], crushers: [], theme: th, organ, decor: CB.LevelGen.makeDecor(U.rng(U.hash(def.id)), th, len), core: null };
      const lv = this.lvl;
      this.solids = lv.solids; this.movers = lv.movers; this.hazards = lv.hazards; this.coins = lv.coins; this.antigens = lv.antigens; this.drippers = lv.drippers; this.crushers = lv.crushers; this.core = null;
      this.minX = 0; this.maxX = len; this.camX = 0;
      this.fog = 0; this.fogTarget = 0; this.bannerTxt = null;
      this.stats = { time: 0, hits: 0, parries: 0, ex: 0, supers: 0, coins: 0, kills: 0 };
      this.pinkN = 0;
      this.player = new CB.Player(120, 470, this);
      this.state = 'intro'; this.stateT = 0; this.paused = false; this.pauseSel = 0;
      this.player.frozen = true;
      this.setupInjection();
      CB.Audio.play('level'); CB.Audio.sfx('ready');
      CB.Save.data.lastIsland = 0;
    }
    update(dt) {
      const P = this.player, pre = { dashT: P.dashT, dropT: P.dropT, onGround: P.onGround };
      super.update(dt);
      if (this.paused || this.state !== 'play') return;
      this.trackEvents(pre);
      for (const st of this.tstations) {
        if (st.cannon && st.started && !st.done) tickCannon(this, st, dt);
        if (st.gate && st.gate.opening) { st.gate.opening += dt; if (st.gate.opening > 0.45 && !st.gate.gone) { st.gate.gone = true; const i = this.solids.indexOf(st.gate); if (i >= 0) this.solids.splice(i, 1); CB.FX.puff(st.gate.x + 17, 300, 40, '#f3e7cf'); CB.FX.shake(4, 0.2); } }
      }
      this.stepTutorial(dt);
      if (!this.curStation() && P.x > this.exitX - 20 && this.state === 'play') this.graduate();
    }
    allDone() { this.banner('¡A LA SALIDA! →', 2); }
    graduate() {
      this.state = 'win'; this.stateT = 0; this.player.win(); CB.Audio.stop(); CB.Audio.sfx('win');
      CB.FX.flash('#fff6c8', 0.3); for (let i = 0; i < 30; i++) CB.FX.add({ x: this.exitX + U.rand(-120, 120), y: U.rand(100, 300), vx: U.rand(-60, 60), vy: U.rand(40, 140), life: 2, size: U.rand(4, 7), col: U.pick(['#ffd84a', '#ff9ec7', '#9fd3ff', '#fff6e0']), type: 'star', vr: U.rand(-8, 8) });
    }
    progress() { const n = this.tstations.length; return U.clamp(this.tstations.filter((s) => s.done).length / (n + 1) + (this.state === 'win' ? 1 : 0), 0, 1); }
    // Accesorios del recorrido (detrás del protagonista)
    draw(ctx) {
      const sh = CB.FX.shakeOffset(), t = CB.time, th = this.lvl.theme;
      ctx.save(); ctx.translate(sh.x, sh.y);
      CB.drawBackground(ctx, this.lvl, this.camX, t);
      ctx.save(); ctx.translate(-Math.round(this.camX), 0);
      this.drawProps(ctx, t);
      this.drawWorld(ctx, t, th);
      ctx.restore();
      CB.drawForeground(ctx, this.lvl, this.camX, t);
      ctx.restore();
      this.drawHUD(ctx, t);
      if (this.paused) this.drawPause(ctx);
    }
    drawProps(ctx, t) {
      const A = CB.Art, INK = A.INK, cx0 = this.camX - 300, cx1 = this.camX + W + 300;
      for (const st of this.tstations) {
        if (st.x > cx1 || st.x + st.w < cx0) continue;
        // cartel de madera con el número y el ícono del ejercicio
        const sx = st.x + 90, sy = GY;
        ctx.fillStyle = '#8b5a2b'; ctx.fillRect(sx - 5, sy - 120, 10, 120); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(sx - 5, sy - 120, 10, 120);
        ctx.save(); ctx.translate(sx, sy - 128); ctx.rotate(Math.sin(t * 1.5 + st.i) * 0.03);
        ctx.fillStyle = st.done ? '#cfe8c0' : '#f3dcbc'; A.roundRect(ctx, -70, -40, 140, 70, 8); ctx.fill(); A.volume(ctx, 0, -5, 70, 0.5); ctx.strokeStyle = INK; ctx.lineWidth = 3; A.roundRect(ctx, -70, -40, 140, 70, 8); ctx.stroke();
        A.text(ctx, st.def.icon || '!', -40, -5, 26, '#c8322b', 'center', false);
        A.text(ctx, (st.i + 1) + '', 42, -22, 13, '#5a4632', 'center', false);
        A.text(ctx, st.def.title, 18, 2, st.def.title.length > 12 ? 11 : 14, INK, 'center', false);
        if (st.done) A.text(ctx, '✔', 48, 16, 20, '#2e7d32', 'center', false);
        ctx.restore();
        if (st.def.draw) st.def.draw(ctx, this, st, t);
        // cañón de práctica
        const c = st.cannon;
        if (c) {
          ctx.save(); ctx.translate(c.x + (c.recoil || 0) * 8, c.y);
          ctx.fillStyle = '#5a4632'; ctx.fillRect(-6, 0, 12, GY - c.y); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(-6, 0, 12, GY - c.y);
          ctx.fillStyle = c.pink ? '#ff9ec7' : '#7a8a99'; A.roundRect(ctx, -36, -14, 52, 28, 12); ctx.fill(); A.volume(ctx, -10, 0, 26); ctx.strokeStyle = INK; ctx.lineWidth = 3; A.roundRect(ctx, -36, -14, 52, 28, 12); ctx.stroke();
          ctx.fillStyle = '#1a1008'; ctx.beginPath(); ctx.ellipse(-36, 0, 5, 11, 0, 0, TAU); ctx.fill();
          A.pieEye(ctx, 2, -4, 4, 6, -1, 0, false);
          ctx.restore();
        }
        // barrera de fibrina
        const g = st.gate;
        if (g && !g.gone) {
          const k = g.opening ? Math.min(1, g.opening / 0.45) : 0;
          ctx.save(); ctx.globalAlpha = 1 - k * 0.8; ctx.translate(0, -k * 120);
          ctx.strokeStyle = '#f3e7cf'; ctx.lineWidth = 6;
          for (let i = 0; i < 9; i++) { const y = 30 + i * 50; ctx.beginPath(); ctx.moveTo(g.x, y); ctx.quadraticCurveTo(g.x + 17, y + 25 + Math.sin(t * 3 + i) * 6, g.x + g.w, y + 50); ctx.stroke(); ctx.beginPath(); ctx.moveTo(g.x + g.w, y); ctx.quadraticCurveTo(g.x + 17, y + 25, g.x, y + 50); ctx.stroke(); }
          ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(g.x - 4, -10, 8, GY + 10); ctx.strokeRect(g.x + g.w - 4, -10, 8, GY + 10);
          ctx.fillStyle = '#d9a679'; ctx.fillRect(g.x - 4, -10, 8, GY + 10); ctx.fillRect(g.x + g.w - 4, -10, 8, GY + 10);
          ctx.strokeRect(g.x - 4, -10, 8, GY + 10); ctx.strokeRect(g.x + g.w - 4, -10, 8, GY + 10);
          A.panel(ctx, g.x - 10, 300, 54, 36, '#fff6e0', 8); A.text(ctx, '🔒', g.x + 17, 318, 18, INK, 'center', false);
          ctx.restore();
        }
      }
      // puerta de salida (arco de hueso)
      const ex = this.exitX;
      if (ex > cx0 && ex < cx1) {
        const open = !this.curStation();
        ctx.fillStyle = '#2b1a10'; ctx.beginPath(); ctx.ellipse(ex, GY, 70, 150, 0, Math.PI, TAU); ctx.closePath(); ctx.fill();
        if (open) { ctx.fillStyle = `rgba(255,246,200,${0.5 + Math.sin(t * 4) * 0.2})`; ctx.beginPath(); ctx.ellipse(ex, GY, 58, 136, 0, Math.PI, TAU); ctx.closePath(); ctx.fill(); }
        ctx.strokeStyle = '#f3e7cf'; ctx.lineWidth = 22; ctx.beginPath(); ctx.ellipse(ex, GY, 80, 160, 0, Math.PI, TAU); ctx.stroke();
        ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(ex, GY, 91, 171, 0, Math.PI, TAU); ctx.stroke(); ctx.beginPath(); ctx.ellipse(ex, GY, 69, 149, 0, Math.PI, TAU); ctx.stroke();
        A.panel(ctx, ex - 70, GY - 210, 140, 36, open ? '#ffd84a' : '#bfb3a0', 8); A.text(ctx, open ? 'SALIDA →' : 'SALIDA 🔒', ex, GY - 192, 16, INK, 'center', false);
      }
    }
    drawHUD(ctx, t) { super.drawHUD(ctx, t); drawLessonPanel(ctx, this, t); }
  }
  Object.assign(TutorialScene.prototype, Mixin);
  CB.TutorialScene = TutorialScene;

  // ---------- Clase de vuelo ----------
  const FLIGHT_STEPS = {
    fmove: { icon: '✈', title: 'Pilota', text: 'Mueve el avioncito en 8 direcciones con {up} {down} {left} {right}.', keys: [['up'], ['down']],
      tick(L, st, dt) { const P = L.player; st.dist = (st.dist || 0) + Math.hypot(P.vx, P.vy) * dt; }, check: (L, st) => st.dist > 700, progress: (L, st) => (st.dist || 0) / 700 },
    fshoot: { icon: '✦', title: 'Dispara', text: 'Mantén {shoot} para disparar hacia delante. ¡Derriba las 3 dianas!', keys: [['shoot']],
      start(L, st) { for (let i = 0; i < 3; i++) flyDummy(L, st, i); },
      tick(L, st) { st.ens.forEach((e, i) => { if (e.dead && e.escaped) st.ens[i] = flyDummy(L, null, i); }); },
      check: (L, st) => allDead(st), progress: (L, st) => st.ens.filter((e) => e.dead).length / 3 },
    fshrink: { icon: '•', title: 'Encógete', text: 'Mantén {dash}: el avión se encoge, es más pequeño y más rápido. Sigue disparando, pero gránulos pequeños: menos daño y menos alcance. ¡Pasa entre las burbujas!', keys: [['dash']],
      tick(L, st, dt) { if (L.player.small) st.held = (st.held || 0) + dt; st.bt = (st.bt || 0) - dt; if (st.bt <= 0) { st.bt = 0.5; const gap = 270 + Math.sin(L.stateT) * 80; for (const y of [gap - 60, gap + 60]) { const s = L.eShot({ x: L.camX + W + 20, y, vx: -260, vy: 0, r: 10, col: '#bfe3f2', kind: 'bubble', life: 6 }); s.tut = st; } } },
      check: (L, st) => (st.held || 0) >= 1.6, progress: (L, st) => (st.held || 0) / 1.6 },
    fparry: { icon: '✿', title: 'Parry en vuelo', text: 'Pulsa {jump} al tocar algo ROSA para hacer parry y llenar tus cartas.', keys: [['jump']],
      tick(L, st, dt) { st.pt = (st.pt || 0) - dt; if (!L.eShots.some((s) => s.tut === st && !s.dead) && st.pt <= 0) { st.pt = 0.6; const s = L.eShot({ x: L.camX + W + 20, y: U.rand(180, 360), vx: -120, vy: 0, r: 15, col: '#ff7eb6', pink: true, life: 12 }); s.tut = st; } },
      check: (L, st) => L.since(st, 'parries') >= 1 },
    fex: { icon: '⚡', title: 'EX del avión', text: '', keys: [['ex']],
      start(L, st) { const P = L.player; if (P.meter < 100) P.meter = 100; flyDummy(L, st, 1, 'tsack'); },
      tick(L, st) { if (allDead(st)) { st.ens = []; flyDummy(L, st, 1, 'tsack'); } },
      text2: (L) => { const ex = CB.exFor(L.player.skin); return 'Pulsa {ex} para gastar 1 carta en el EX de tu avión: «' + ex.plane + '». Cada célula tiene uno distinto.'; },
      check: (L, st) => L.since(st, 'ex') >= 1 }
  };
  CB.TUT_FLIGHT_STEPS = FLIGHT_STEPS;
  const flyDummy = (L, st, i, type) => {
    const e = L.spawnEnemy(type || 'tdummy', L.camX + W + 40 + i * 70, 200 + i * 100, { beh: 'wave', vx: type ? 60 : 30, amp: 22, freq: 2, ph: i, float: true, hp: type ? 60 : 8, r: type ? 30 : 20 });
    e.active = true; e.baseY = 200 + i * 100; if (st) st.ens.push(e); return e;
  };

  class TutorialFlightScene extends CB.FlightScene {
    enter() {
      const first = !this.lvl;
      super.enter();
      if (!first) return;
      this.initTutorial(['fmove', 'fshoot', 'fshrink', 'fparry', 'fex']);
      this.waves = []; this.duration = 1e9; this.hinted = this.hinted2 = true;
      this.coins = this.lvl.coins = []; this.baseScroll = 120;
      CB.Save.data.lastIsland = 0;
    }
    update(dt) {
      const P = this.player, pre = { dashT: P.dashT, dropT: P.dropT, onGround: true };
      super.update(dt);
      if (this.paused || this.state !== 'play') return;
      this.trackEvents(pre);
      this.stepTutorial(dt);
    }
    allDone() {
      this.state = 'win'; this.stateT = 0; this.player.win(); CB.Audio.stop(); CB.Audio.sfx('win');
      this.banner('¡PILOTO GRADUADO!', 2.5);
    }
    progress() { return U.clamp(this.tstations.filter((s) => s.done).length / this.tstations.length, 0, 1); }
    drawHUD(ctx, t) { super.drawHUD(ctx, t); drawLessonPanel(ctx, this, t); }
  }
  Object.assign(TutorialFlightScene.prototype, Mixin);
  CB.TutorialFlightScene = TutorialFlightScene;
})(window.CB);
