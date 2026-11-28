// Mapa principal: archipiélago del cuerpo humano. Cada isla es el organismo de una persona.
// Vista "mundo" (elegir isla) y vista "isla" (elegir enfermedad o jefe sobre la silueta del cuerpo).
(function (CB) {
  const U = CB.U, W = CB.W, H = CB.H, TAU = Math.PI * 2;

  // Silueta humana estilizada. Devuelve nada; dibuja contorno, arena y piel.
  CB.drawBody = function (ctx, cx, top, h, col, opts) {
    opts = opts || {};
    const A = CB.Art;
    const shapes = (pass) => {
      const lw = pass === 0 ? h * 0.075 : pass === 1 ? h * 0.03 : 0;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const fill = pass === 0 ? (opts.sand || '#f0d9a0') : pass === 1 ? A.INK : col;
      ctx.fillStyle = fill; ctx.strokeStyle = fill;
      // cabeza
      ctx.beginPath(); ctx.arc(cx, top + h * 0.075, h * 0.07 + lw / 2, 0, TAU); ctx.fill();
      // cuello
      ctx.fillRect(cx - h * 0.03 - lw / 2, top + h * 0.13 - lw / 2, h * 0.06 + lw, h * 0.06 + lw);
      // torso
      ctx.beginPath();
      ctx.moveTo(cx - h * 0.13, top + h * 0.18);
      ctx.quadraticCurveTo(cx - h * 0.16, top + h * 0.33, cx - h * 0.11, top + h * 0.47);
      ctx.lineTo(cx - h * 0.13, top + h * 0.56);
      ctx.lineTo(cx + h * 0.13, top + h * 0.56);
      ctx.lineTo(cx + h * 0.11, top + h * 0.47);
      ctx.quadraticCurveTo(cx + h * 0.16, top + h * 0.33, cx + h * 0.13, top + h * 0.18);
      ctx.closePath(); ctx.fill(); if (lw) { ctx.lineWidth = lw; ctx.stroke(); }
      // brazos
      ctx.lineWidth = h * 0.055 + lw;
      ctx.beginPath(); ctx.moveTo(cx - h * 0.13, top + h * 0.2); ctx.quadraticCurveTo(cx - h * 0.22, top + h * 0.35, cx - h * 0.22, top + h * 0.53); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + h * 0.13, top + h * 0.2); ctx.quadraticCurveTo(cx + h * 0.22, top + h * 0.35, cx + h * 0.22, top + h * 0.53); ctx.stroke();
      // manos
      ctx.beginPath(); ctx.arc(cx - h * 0.22, top + h * 0.555, h * 0.032 + lw / 2, 0, TAU); ctx.arc(cx + h * 0.22, top + h * 0.555, h * 0.032 + lw / 2, 0, TAU); ctx.fill();
      // piernas
      ctx.lineWidth = h * 0.075 + lw;
      ctx.beginPath(); ctx.moveTo(cx - h * 0.065, top + h * 0.55); ctx.lineTo(cx - h * 0.08, top + h * 0.95); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + h * 0.065, top + h * 0.55); ctx.lineTo(cx + h * 0.08, top + h * 0.95); ctx.stroke();
      // pies
      ctx.beginPath(); ctx.ellipse(cx - h * 0.1, top + h * 0.965, h * 0.045 + lw / 2, h * 0.022 + lw / 2, 0, 0, TAU); ctx.ellipse(cx + h * 0.1, top + h * 0.965, h * 0.045 + lw / 2, h * 0.022 + lw / 2, 0, 0, TAU); ctx.fill();
    };
    if (!opts.noSand) shapes(0);
    shapes(1); shapes(2);
    // detalles: palmeras (vello) y rubor
    if (opts.face) { A.face(ctx, cx, top + h * 0.078, h * 0.06, { mood: opts.mood || 'happy' }); }
  };

  const TUT_POS = [86, 142]; // Isla Médula (tutorial) en el archipiélago
  const ORDER_NAME = (id) => { const d = CB.stageById(id); return d ? d.name : id; };

  class MapScene {
    constructor(o) { o = o || {}; this.mode = o.island != null ? 'island' : 'world'; this.island = o.island != null ? o.island : (CB.Save.data.lastIsland != null ? CB.Save.data.lastIsland : 1); this.focus = o.focus; this.touch = false; this.t = 0; this.selIsland = this.island - 1; }
    enter() {
      CB.Audio.play('map');
      if (this.mode === 'island') this.openIsland(this.island, this.focus);
      this.waves = []; for (let i = 0; i < 40; i++) this.waves.push({ x: Math.random() * W, y: Math.random() * H, s: U.rand(8, 18) });
    }
    islands() { return CB.ISLANDS.concat([CB.COVID]); }
    worldPos(i) { return [[170, 315], [390, 245], [610, 315], [820, 245], [495, 400]][i]; }
    openIsland(n, focus) {
      const isl = CB.islandById(n);
      if (!isl || !CB.islandUnlocked(n)) { CB.Audio.sfx('deny'); return; }
      this.mode = 'island'; this.isl = isl; this.island = n; CB.Save.data.lastIsland = n;
      // nodos en la silueta
      const cx = 250, top = 40, h = 470;
      this.body = { cx, top, h };
      const nodes = isl.order.map((id) => {
        const d = CB.stageById(id), org = CB.ORGANS[d.mapOrgan || d.organ] || CB.ORGANS.pulmon;
        const ox = cx + org.pos[0] * h, oy = top + org.pos[1] * h;
        return { id, d, ox, oy, x: ox, y: oy, boss: d.kind === 'boss' };
      });
      // relajación para separar nodos superpuestos
      for (let it = 0; it < 80; it++) {
        for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i], b = nodes[j]; let dx = b.x - a.x, dy = b.y - a.y; let d = Math.hypot(dx, dy);
          const min = (a.boss || b.boss) ? 46 : 34;
          if (d < min) { if (d < 0.01) { dx = Math.cos(i + j); dy = Math.sin(i + j); d = 1; } const p = (min - d) / 2; a.x -= dx / d * p; a.y -= dy / d * p; b.x += dx / d * p; b.y += dy / d * p; }
        }
        for (const n2 of nodes) { n2.x = U.clamp(n2.x, 40, 470); n2.y = U.clamp(n2.y, 30, 515); }
      }
      this.nodes = nodes;
      let s = focus ? isl.order.indexOf(focus) : -1;
      if (s < 0) { s = isl.order.findIndex((id) => CB.stageUnlocked(id) && !CB.Save.isCleared(id)); if (s < 0) s = 0; }
      this.sel = s;
      if (!CB.Save.data.seenStory[n]) { this.story = true; CB.Save.data.seenStory[n] = true; CB.Save.save(); }
      this.buildButtons();
    }
    buildButtons() {
      const isl = this.isl, btns = [];
      if (isl.id === 5) btns.push({ label: '¡INICIAR! (una vida)', x: 560, y: 452, w: 360, h: 54, act: () => this.playCovid() });
      else {
        btns.push({ label: '¡JUGAR!', x: 560, y: 452, w: 200, h: 54, act: () => this.play() });
        const rushOk = CB.Save.data.opts.debugUnlock || isl.bosses.every((b) => CB.Save.isCleared(b));
        if (isl.bosses.length) btns.push({ label: 'BOSS RUSH', x: 776, y: 452, w: 150, h: 54, act: () => this.rush(), disabled: !rushOk });
      }
      btns.push({ label: '🚶 EXPLORAR LA ISLA', x: 560, y: 396, w: 366, h: 46, act: () => { CB.Audio.sfx('confirm'); this.explore(isl.id, isl.order[this.sel]); } });
      this.btns = btns;
    }
    onCheat() { if (this.mode === 'island') { this.buildButtons(); } }
    // Entrar caminando a la isla (mundo 2.5D)
    explore(n, focus) { CB.Save.data.lastIsland = n; CB.Save.save(); CB.Engine.go(() => new CB.OverworldScene({ island: n, focus })); }
    play() {
      const id = this.isl.order[this.sel];
      if (!CB.stageUnlocked(id)) { CB.Audio.sfx('deny'); return; }
      CB.Audio.sfx('confirm');
      const n = this.nodes[this.sel];
      CB.Engine.go(() => CB.LevelScene.create({ id, mode: 'normal' }), n.x, n.y);
    }
    playCovid() { CB.Audio.sfx('confirm'); CB.Engine.go(() => new CB.LevelScene(CB.Game.covidStart())); }
    rush() {
      if (!this.isl.bosses.length) return;
      if (!CB.Save.data.opts.debugUnlock && !this.isl.bosses.every((b) => CB.Save.isCleared(b))) { CB.Audio.sfx('deny'); return; }
      CB.Audio.sfx('confirm'); CB.Engine.go(() => CB.Game.rushStart(this.isl.bosses.slice()));
    }
    worldButtons() {
      const b = [
        { label: 'Personajes', x: 20, y: H - 64, w: 170, h: 46, act: () => CB.Engine.go(() => new CB.SkinsScene(() => new MapScene({}))) },
        { label: 'Enciclopedia', x: 200, y: H - 64, w: 180, h: 46, act: () => CB.Engine.go(() => new CB.EncyclopediaScene(() => new MapScene({}))) },
        { label: 'Menú', x: W - 150, y: H - 64, w: 130, h: 46, act: () => CB.Engine.go(() => new CB.TitleScene(true)) }
      ];
      if (CB.Save.data.opts.debugUnlock || CB.RUSH_ALL.every((id) => CB.Save.isCleared(id))) b.push({ label: 'BOSS RUSH TOTAL', x: W - 380, y: H - 64, w: 220, h: 46, act: () => CB.Engine.go(() => CB.Game.rushStart(CB.RUSH_ALL.slice())) });
      return b;
    }
    update(dt) {
      this.t += dt;
      const I = CB.Input;
      if (this.story) { if (I.hit('confirm') || I.hit('back')) { this.story = false; CB.Audio.sfx('confirm'); } return; }
      if (this.mode === 'world') {
        // -1 = Isla Médula (tutorial), 0..4 = islas 1..5
        if (I.hit('left') || I.hit('up')) { this.selIsland = this.selIsland <= -1 ? 4 : this.selIsland - 1; CB.Audio.sfx('select'); }
        if (I.hit('right') || I.hit('down')) { this.selIsland = this.selIsland >= 4 ? -1 : this.selIsland + 1; CB.Audio.sfx('select'); }
        if (I.hit('confirm')) { if (CB.islandUnlocked(this.selIsland + 1)) { CB.Audio.sfx('confirm'); this.explore(this.selIsland + 1); } else CB.Audio.sfx('deny'); }
        if (I.hit('back')) CB.Engine.go(() => new CB.TitleScene(true));
      } else {
        const n = this.isl.order.length;
        if (this.isl.id !== 5) {
          if (I.hit('left') || I.hit('up')) { this.sel = (this.sel + n - 1) % n; CB.Audio.sfx('select'); }
          if (I.hit('right') || I.hit('down')) { this.sel = (this.sel + 1) % n; CB.Audio.sfx('select'); }
          if (I.hit('confirm')) this.play();
          if (I.hit('swap')) this.rush();
        } else if (I.hit('confirm')) this.playCovid();
        if (I.hit('back')) { this.mode = 'world'; this.selIsland = this.island - 1; CB.Audio.sfx('back'); }
      }
    }
    onPointer(x, y, type) {
      if (type !== 'down') return;
      if (this.story) { this.story = false; return; }
      if (this.mode === 'world') {
        if (U.dist(x, y, TUT_POS[0], TUT_POS[1] + 10) < 58) { this.selIsland = -1; CB.Audio.sfx('confirm'); this.explore(0); return; }
        for (let i = 0; i < 5; i++) { const [px, py] = this.worldPos(i); if (U.dist(x, y, px, py - 20) < 80) { this.selIsland = i; if (CB.islandUnlocked(i + 1)) { CB.Audio.sfx('confirm'); this.explore(i + 1); } else CB.Audio.sfx('deny'); return; } }
        for (const b of this.worldButtons()) if (CB.inRect(x, y, b)) { CB.Audio.sfx('confirm'); b.act(); return; }
      } else {
        if (CB.hitBack(x, y)) { this.mode = 'world'; this.selIsland = this.island - 1; CB.Audio.sfx('back'); return; }
        for (let i = 0; i < this.nodes.length; i++) { const nd = this.nodes[i]; if (U.dist(x, y, nd.x, nd.y) < (nd.boss ? 24 : 18)) { if (this.isl.id === 5) return; if (this.sel === i) this.play(); else { this.sel = i; CB.Audio.sfx('select'); } return; } }
        for (const b of this.btns) if (CB.inRect(x, y, b)) { if (b.disabled) CB.Audio.sfx('deny'); else b.act(); return; }
      }
    }
    // ---------- Dibujo ----------
    drawSea(ctx) {
      const t = CB.time;
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#7fb8c9'); g.addColorStop(1, '#4f8ea3');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // "plasma": células flotando
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2;
      for (const w of this.waves) { const x = (w.x + t * 10) % (W + 40) - 20, y = w.y + Math.sin(t + w.x) * 4; ctx.beginPath(); ctx.arc(x, y, w.s, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    }
    draw(ctx) {
      const A = CB.Art;
      this.drawSea(ctx);
      if (this.mode === 'world') this.drawWorld(ctx); else this.drawIsland(ctx);
      if (this.story) this.drawStory(ctx);
    }
    drawWorld(ctx) {
      const A = CB.Art, t = CB.time;
      A.text(ctx, 'ARCHIPIÉLAGO DEL CUERPO HUMANO', W / 2, 38, 30, '#fff6e0', 'center', A.INK, 'title', 6);
      A.text(ctx, 'Cada isla es el organismo de una persona', W / 2, 72, 15, '#fff6e0');
      // rutas
      ctx.strokeStyle = 'rgba(255,246,224,0.7)'; ctx.lineWidth = 3; ctx.setLineDash([8, 10]);
      ctx.beginPath(); for (let i = 0; i < 4; i++) { const [x, y] = this.worldPos(i); if (i === 0) ctx.moveTo(x, y + 60); else ctx.lineTo(x, y + 60); } ctx.stroke(); ctx.setLineDash([]);
      for (let i = 0; i < 5; i++) {
        const isl = this.islands()[i], [x, y] = this.worldPos(i), un = CB.islandUnlocked(i + 1), sel = this.selIsland === i;
        const bob = Math.sin(t * 1.5 + i) * 3;
        if (i === 4 && !un) {
          // isla secreta oculta en niebla
          ctx.fillStyle = 'rgba(60,70,80,0.55)'; A.blob(ctx, x, y + 10 + bob, 70, 34, t, 'rgba(60,70,80,0.55)', 0.1, 5, 0.1);
          A.text(ctx, '???', x, y + 10, 26, '#d5dbdb'); A.text(ctx, 'Mundo secreto', x, y + 52, 13, '#d5dbdb');
          if (sel) { ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y + 10, 88, 46, 0, 0, TAU); ctx.stroke(); }
          continue;
        }
        ctx.save(); if (!un) ctx.globalAlpha = 0.55;
        ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.ellipse(x, y + 66 + bob, 70, 14, 0, 0, TAU); ctx.fill();
        CB.drawBody(ctx, x, y - 78 + bob, 140, i === 4 ? '#b8c7d6' : isl.col, { face: true, mood: un ? 'happy' : 'sleepy' });
        ctx.restore();
        if (sel) { ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 4; ctx.setLineDash([10, 6]); ctx.beginPath(); ctx.ellipse(x, y - 8 + bob, 70, 88, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
        A.text(ctx, i === 4 ? 'COVID-19' : isl.name, x, y + 80, 18, sel ? '#ffd84a' : '#fff6e0');
        if (!un) { A.text(ctx, '🔒', x, y - 10, 34, A.INK, 'center', false); }
        else {
          const p = CB.islandProgress(isl), n = isl.order.length;
          A.text(ctx, i === 4 ? (CB.Save.data.covid.done ? '¡Completado!' : 'Una sola vida') : p + '/' + n + ' · ' + isl.diff, x, y + 98, 13, '#fff6e0');
        }
      }
      // Isla Médula: la Academia (tutorial)
      {
        const [x, y] = TUT_POS, sel = this.selIsland === -1, bob = Math.sin(t * 1.5 + 7) * 3, done = CB.tutorialDone();
        ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.ellipse(x, y + 40 + bob, 56, 12, 0, 0, TAU); ctx.fill();
        A.blob(ctx, x, y + 26 + bob, 58, 20, t * 0.3, '#f3dcbc', 0.05, 5);
        ctx.save(); ctx.translate(x, y + 18 + bob);
        ctx.fillStyle = '#f3dcbc'; ctx.fillRect(-24, -40, 48, 40); ctx.strokeStyle = A.INK; ctx.lineWidth = 3; ctx.strokeRect(-24, -40, 48, 40);
        ctx.fillStyle = '#2e5e8a'; ctx.beginPath(); ctx.moveTo(-32, -38); ctx.lineTo(0, -68); ctx.lineTo(32, -38); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#6b3d1f'; ctx.fillRect(-7, -20, 14, 20); ctx.strokeRect(-7, -20, 14, 20);
        A.hat(ctx, 'graduate', 0, -66, 22);
        ctx.restore();
        if (sel) { ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 4; ctx.setLineDash([10, 6]); ctx.beginPath(); ctx.ellipse(x, y + 4 + bob, 62, 50, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
        A.text(ctx, 'Isla Médula', x, y + 56, 15, sel ? '#ffd84a' : '#fff6e0');
        A.text(ctx, done ? '🎓 Graduado' : 'Tutorial: ¡empieza aquí!', x + 8, y + 72, 11, '#fff6e0');
      }
      // ficha de la isla seleccionada
      if (this.selIsland === -1) {
        const T = CB.TUTORIAL, p = CB.islandProgress(T);
        A.panel(ctx, W / 2 - 300, 94, 600, 32, '#fff6e0', 10); A.text(ctx, 'Academia de la Médula Ósea: aprende a jugar · ' + p + '/' + T.order.length + ' clases — Pulsa para entrar', W / 2, 111, 15, A.INK, 'center', false);
        for (const b of this.worldButtons()) A.button(ctx, b.x, b.y, b.w, b.h, b.label, false, { size: 17 });
        A.text(ctx, '⚡ ' + CB.Save.data.atp + ' ATP', W - 20, 30, 20, '#ffd84a', 'right');
        return;
      }
      const isl = this.islands()[this.selIsland], un = CB.islandUnlocked(this.selIsland + 1);
      const msg = un ? (isl.person + (isl.age ? ', ' + isl.age + ' años, ' + isl.job : '') + ' — Pulsa para entrar') : (this.selIsland === 4 ? 'Se desbloquea al completar las cuatro islas principales.' : 'Derrota al último jefe de la isla anterior para desbloquearla.');
      A.panel(ctx, W / 2 - 300, 94, 600, 32, '#fff6e0', 10); A.text(ctx, msg, W / 2, 111, 15, A.INK, 'center', false);
      for (const b of this.worldButtons()) A.button(ctx, b.x, b.y, b.w, b.h, b.label, false, { size: 17 });
      A.text(ctx, '⚡ ' + CB.Save.data.atp + ' ATP', W - 20, 30, 20, '#ffd84a', 'right');
    }
    drawIsland(ctx) {
      const A = CB.Art, t = CB.time, isl = this.isl, b = this.body;
      // isla
      ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.beginPath(); ctx.ellipse(b.cx, b.top + b.h * 0.98, 160, 22, 0, 0, TAU); ctx.fill();
      CB.drawBody(ctx, b.cx, b.top, b.h, isl.id === 5 ? '#d5dde6' : isl.col, { face: true });
      // órganos (puntos reales) y caminos
      ctx.strokeStyle = 'rgba(26,16,8,0.6)'; ctx.lineWidth = 2.5; ctx.setLineDash([5, 6]);
      ctx.beginPath(); this.nodes.forEach((n, i) => { if (i === 0) ctx.moveTo(n.x, n.y); else ctx.lineTo(n.x, n.y); }); ctx.stroke(); ctx.setLineDash([]);
      for (const n of this.nodes) { if (Math.hypot(n.x - n.ox, n.y - n.oy) > 6) { ctx.strokeStyle = 'rgba(26,16,8,0.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(n.ox, n.oy); ctx.lineTo(n.x, n.y); ctx.stroke(); ctx.fillStyle = '#c8322b'; ctx.beginPath(); ctx.arc(n.ox, n.oy, 3, 0, TAU); ctx.fill(); } }
      this.nodes.forEach((n, i) => {
        const un = isl.id === 5 ? (i === 0) : CB.stageUnlocked(n.id), done = CB.Save.isCleared(n.id), sel = i === this.sel;
        const r = n.boss ? 20 : 14, cat = CB.CATS[n.d.cat] || CB.CATS.viral;
        const bob = sel ? Math.sin(t * 6) * 3 : 0;
        ctx.fillStyle = !un ? '#8a8073' : done ? '#ffd84a' : (n.d.kind === 'flight' ? '#2e5e8a' : n.d.kind === 'save' ? '#e8574a' : cat.col);
        if (n.boss) A.star(ctx, n.x, n.y + bob, r + 4, r * 0.7, 8, ctx.fillStyle);
        else { ctx.beginPath(); ctx.arc(n.x, n.y + bob, r, 0, TAU); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 3; ctx.stroke(); }
        if (!un) A.text(ctx, '🔒', n.x, n.y + bob + 1, n.boss ? 16 : 12, A.INK, 'center', false);
        else if (n.boss) A.text(ctx, '☠', n.x, n.y + bob + 1, 16, done ? A.INK : '#fff', 'center', false);
        else if (n.d.kind === 'flight') A.text(ctx, '✈', n.x, n.y + bob + 1, 14, done ? A.INK : '#fff', 'center', false);
        else if (n.d.kind === 'save') A.text(ctx, '🆘', n.x, n.y + bob + 1, 11, '#fff', 'center', false);
        else A.text(ctx, String(isl.levels.findIndex((l) => l.id === n.id) + 1), n.x, n.y + bob + 1, 13, done ? A.INK : '#fff', 'center', false);
        if (sel) { ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(n.x, n.y + bob, r + 8, 0, TAU); ctx.stroke(); }
      });
      // célula del jugador junto al nodo seleccionado
      const sn = this.nodes[this.sel];
      ctx.save(); ctx.translate(sn.x + 28, sn.y + 14); ctx.scale(0.6, 0.6); CB.drawCell(ctx, CB.skinById(CB.Save.data.skin), 0, 0, { t, dir: -1, mood: 'happy', squash: 1 + Math.sin(t * 6) * 0.04 }); ctx.restore();
      // panel de información
      CB.drawBack(ctx, 'Islas');
      A.text(ctx, isl.name.toUpperCase(), 740, 34, isl.id === 5 ? 22 : 30, '#fff6e0', 'center', A.INK, 'title', 6);
      A.text(ctx, isl.person + (isl.age ? ', ' + isl.age + ' años' : '') + ' · Dificultad: ' + isl.diff, 740, 66, 14, '#fff6e0');
      A.panel(ctx, 520, 86, 420, 350, '#fff6e0', 14);
      const id = isl.order[this.sel], d = CB.stageById(id), un = isl.id === 5 ? true : CB.stageUnlocked(id);
      const cat = CB.CATS[d.cat] || CB.CATS.viral, org = CB.ORGANS[d.organ] || CB.ORGANS.pulmon;
      let y = 106;
      if (isl.id === 5) {
        A.text(ctx, 'RECORRIDO DE ' + isl.order.length + ' ETAPAS', 730, y + 6, 18, '#c8322b', 'center', false); y += 30;
        isl.order.forEach((sid, i) => { const sd = CB.stageById(sid); A.text(ctx, (i + 1) + '. ' + sd.name, 540, y + i * 22, 15, i < CB.Save.data.covid.best ? '#2e7d32' : A.INK, 'left', false); });
        y += isl.order.length * 22 + 8;
        y = A.wrap(ctx, 'Regla: UNA SOLA VIDA. Tu vida no se recupera entre etapas; si caes, vuelves a la primera. Tu progreso en las islas no se pierde.', 540, y, 380, 14, '#5a4632', 18);
        A.text(ctx, 'Mejor avance: ' + CB.Save.data.covid.best + '/' + isl.order.length + ' · Intentos: ' + CB.Save.data.covid.attempts, 730, y + 12, 14, A.INK, 'center', false);
      } else {
        // etiqueta de categoría
        ctx.font = A.font(14); const tw = ctx.measureText(cat.name).width + 20;
        ctx.fillStyle = cat.col; A.roundRect(ctx, 540, y, tw, 24, 8); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 2; ctx.stroke();
        A.text(ctx, cat.name, 550, y + 13, 14, '#fff', 'left', false);
        if (d.kind === 'flight') { ctx.fillStyle = '#2e5e8a'; A.roundRect(ctx, 548 + tw, y, 130, 24, 8); ctx.fill(); A.text(ctx, '✈ RUTA DE VUELO', 613 + tw, y + 13, 12, '#fff', 'center', false); }
        if (d.kind === 'save') { ctx.fillStyle = '#e8574a'; A.roundRect(ctx, 548 + tw, y, 136, 24, 8); ctx.fill(); A.text(ctx, '🆘 RUN AND SAVE', 616 + tw, y + 13, 12, '#fff', 'center', false); }
        if (d.kind === 'boss') { ctx.fillStyle = '#1a1008'; A.roundRect(ctx, 548 + tw, y, 60, 24, 8); ctx.fill(); A.text(ctx, 'JEFE', 578 + tw, y + 13, 13, '#ffd84a', 'center', false); }
        y += 46;
        A.text(ctx, d.name, 540, y, d.name.length > 26 ? 20 : 26, '#c8322b', 'left', false); y += 28;
        if (d.kind === 'boss') { A.text(ctx, d.title, 540, y, 16, A.INK, 'left', false); y += 24; y = A.wrap(ctx, d.personality, 540, y, 380, 14, '#5a4632', 18); y = A.wrap(ctx, '«' + d.quote + '»', 540, y + 4, 380, 14, '#5a4632', 18); }
        else if (d.kind === 'save') {
          y = A.wrap(ctx, d.info, 540, y, 380, 13, A.INK, 17);
          const sk = CB.skinById(d.reward), got = CB.Save.hasSkin(sk.id);
          const tier = d.tier || 1, news = CB.rsNews(d);
          y = A.wrap(ctx, '🏃 Rescate ' + tier + '/4 · ' + d.captives + ' jaulas (+1 ATP c/u) + ⭐ jaula dorada. ' + (tier > 1 ? 'Trae todo lo anterior y además:' : 'Lo básico:'), 540, y + 4, 380, 12, '#2e5e8a', 16);
          A.text(ctx, news.map((f) => f.icon + ' ' + f.name).join('   '), 540, y + 4, 12, '#c8322b', 'left', false); y += 14;
          A.text(ctx, (got ? '✔ Ya rescatado: ' : '🔒 Recompensa: ') + sk.name, 540, y + 14, 15, '#c8322b', 'left', false);
        }
        else if (d.kind === 'flight') {
          y = A.wrap(ctx, d.info, 540, y, 380, 14, A.INK, 18);
          y = A.wrap(ctx, '🎮 Pilotas un avioncito por el vaso: muévete en 8 direcciones y dispara. ESQUIVE = encogerte (más pequeño y rápido; disparo corto y más débil). SALTO = parry. Ruta opcional: no bloquea tu avance.', 540, y + 6, 380, 13, '#2e5e8a', 17);
          const g = CB.FLIGHT_BOSSES[d.guardian]; if (g) A.text(ctx, 'Jefe aéreo: ' + g.name, 540, y + 14, 14, '#c8322b', 'left', false);
        }
        else {
          A.text(ctx, 'Órgano: ' + org.name + ' · ' + org.sys, 540, y, 14, A.INK, 'left', false); y += 22;
          y = A.wrap(ctx, (d.tutorial ? '' : 'Causa: ') + d.agent, 540, y, 380, 14, '#5a4632', 18);
          y = A.wrap(ctx, d.info, 540, y + 4, 380, 14, A.INK, 18);
          y = A.wrap(ctx, '🎮 ' + cat.mech, 540, y + 6, 380, 13, '#2e5e8a', 17);
          const fact = CB.anatomyFact(d.organ);
          if (fact && y < 330) A.wrap(ctx, '💡 ' + fact, 540, y + 4, 380, 12, '#6b4f2a', 15);
        }
        const stars = Math.round(CB.stageDifficulty(id) * 4) + 1;
        A.text(ctx, 'Reto del juego: ' + '★'.repeat(stars) + '☆'.repeat(5 - stars), 540, 392, 15, A.INK, 'left', false);
        if (CB.matchup && d.cat && d.cat !== 'tutorial') { const sk = CB.skinById(CB.Save.data.skin), mu = CB.matchup(sk, d.cat); A.text(ctx, mu.kind === 'strong' ? '▲ Ventaja con ' + sk.name : mu.kind === 'weak' ? '▼ Desventaja con ' + sk.name : '= Neutral con ' + sk.name, 920, 392, 12, mu.kind === 'strong' ? '#2e7d4a' : mu.kind === 'weak' ? '#c8322b' : '#5a4632', 'right', false); }
        const gr = CB.Save.data.grades[id], coins = [0, 1, 2, 3, 4].filter((i) => CB.Save.data.coins[id + '_c' + i]).length;
        A.text(ctx, (gr ? 'Mejor nota: ' + gr : (un ? 'Sin completar' : '🔒 Bloqueado')) + (d.kind === 'boss' ? '' : '   ⚡ ' + coins + '/5'), 540, 416, 15, un ? '#2e5e8a' : '#8a8073', 'left', false);
      }
      for (const bt of this.btns) A.button(ctx, bt.x, bt.y, bt.w, bt.h, bt.label, false, { size: 20, disabled: bt.disabled || (bt.label === '¡JUGAR!' && !un), col: '#ffd84a' });
      A.text(ctx, 'La dificultad es solo del juego, no una clasificación médica. Información educativa general, no consejo médico.', W / 2 + 140, H - 12, 11, '#fff6e0', 'center');
    }
    drawStory(ctx) {
      const A = CB.Art, isl = this.isl;
      ctx.fillStyle = 'rgba(20,10,4,0.7)'; ctx.fillRect(0, 0, W, H);
      A.panel(ctx, 140, 80, 680, 380, '#fff6e0', 20);
      A.text(ctx, isl.id === 5 ? 'COVID-19: THE LAST BREATH' : isl.tutorial ? 'Isla Médula: la Academia' : 'El organismo de ' + isl.person, W / 2, 125, isl.id === 5 ? 30 : 32, '#c8322b', 'center', A.INK, 'title');
      if (isl.age) A.text(ctx, isl.age + ' años · ' + isl.job, W / 2, 162, 17, A.INK, 'center', false);
      A.wrap(ctx, isl.story, 180, 190, 600, 18, A.INK, 26, 'center');
      A.text(ctx, 'Pulsa para continuar', W / 2, 425, 16, '#5a4632', 'center', false);
    }
  }
  CB.MapScene = MapScene;
})(window.CB);
