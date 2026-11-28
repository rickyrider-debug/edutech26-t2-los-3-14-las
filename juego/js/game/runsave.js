// RUN AND SAVE: niveles opcionales de correr y rescatar (inspirados en los Run & Gun de Cuphead)
// - Una OLA DE INFECCIÓN avanza desde la izquierda: si te alcanza te hace daño y te empuja. ¡No te detengas!
// - Por el camino hay 5 JAULAS DE FIBRINA con células amigas: dispárales para liberarlas (+1 ATP cada una).
// - Al final, el CARCELERO (el foco del nivel) custodia una jaula grande con un personaje nuevo.
//   Solo completando el nivel lo rescatas y se desbloquea para jugar con él.
// - ESCALONADOS (CB.RS_TIERS): cada rescate trae todo lo del anterior y algo más:
//   1 ola + jaulas + jaula dorada · 2 aliados que te siguen + jaulas con candado (guardia con llave)
//   3 jaulas en globo + la ola escupe esporas · 4 acelerones de la ola + la Puerta del Alcaide
(function (CB) {
  const U = CB.U, W = CB.W, H = CB.H, TAU = Math.PI * 2;
  const FRIENDS = ['linfoT', 'linfoB', 'monocito', 'eosinofilo', 'basofilo', 'nk', 'dendritica', 'mastocito', 'macrofago'];

  class SaveScene extends CB.LevelScene {
    enter() {
      const first = !this.lvl;
      super.enter();
      if (!first) return;
      this.isSave = true; this.stats.saved = 0; this.stats.caught = 0;
      const lv = this.lvl, endX = this.core ? this.core.x : lv.len - 400;
      const cfg = this.cfg = CB.rsCfg(this.def), pool = CB.ENEMY_POOLS[this.def.cat] || CB.ENEMY_POOLS.viral;
      this.stats.golden = 0; this.allies = []; this.newsT = 6.5;
      // nivel 4: la Puerta del Alcaide a mitad del recorrido (solo se abre derrotándolo)
      this.gate = null;
      if (cfg.gate) {
        let gx = Math.round(900 + (endX - 1700) * 0.5), top = null;
        for (let k = 0; k < 30 && top == null; k++, gx += 40) { top = this.groundTop(gx); if (top != null && this.groundTop(gx - 300) !== top) top = null; }
        if (top != null) {
          const so = { x: gx, y: -200, w: 36, h: top + 200, block: true, gate: true };
          this.solids.push(so);
          const wd = this.spawnEnemy(pool.turret[0], gx - 170, top - 34, { r: 32, hp: 46 });
          wd.warden = true; wd.baseY = top - 34;
          this.gate = { so, x: gx, top, warden: wd, open: false, t: 0 };
        }
      }
      // jaulas con células atrapadas, repartidas por el recorrido (siempre sobre suelo firme)
      const n = this.def.captives || cfg.captives, rng = U.rng(U.hash(this.def.id + 'jaulas'));
      // qué jaulas llevan candado y cuáles flotan en globo (repartidas, nunca la primera)
      const spread = (pool, k, off) => { const out = new Set(); for (let j = 0; j < k && j < pool.length; j++) out.add(pool[Math.floor((j + off) * pool.length / k)]); return out; };
      const all = Array.from({ length: n - 1 }, (_, i) => i + 1);
      const balloonSet = spread(all, cfg.balloons, 0.3), lockSet = spread(all.filter((i) => !balloonSet.has(i)), cfg.locks, 0.5);
      this.cages = [];
      for (let i = 0; i < n; i++) {
        let x = 900 + (endX - 1700) * (i + 0.5) / n + (rng() - 0.5) * 120, top = null;
        for (let k = 0; k < 24 && top == null; k++, x += 40) { top = this.groundTop(x); if (top != null && this.gate && Math.abs(x - this.gate.x) < 230) top = null; }
        if (top == null) continue;
        const fl = balloonSet.has(i), y = top - 30 - (fl ? 120 + rng() * 40 : 0);
        const e = this.spawnEnemy('cage', x, y, { r: 30, float: fl });
        e.captive = FRIENDS[(i + Math.floor(rng() * 9)) % FRIENDS.length]; e.baseY = y; if (fl) e.bobA = 16;
        if (lockSet.has(i)) { // un guardia con la llave patrulla cerca
          let gx = x + 40, gtop = top; // siempre sobre suelo firme (si no, caería al foso y abriría el candado)
          for (const dx of [110, -110, 80, -80]) { const tt = this.groundTop(x + dx); if (tt != null && Math.abs(tt - top) < 40 && this.groundTop(x + dx + 40) != null) { gx = x + dx; gtop = tt; break; } }
          const g = this.spawnEnemy(U.pick(pool.ground), gx, gtop - 20, { hp: 18 });
          g.keyFor = e; e.lockedBy = g;
        }
        this.cages.push(e);
      }
      // la jaula dorada (bonus): flota alta en la segunda mitad del recorrido
      this.golden = null;
      for (let k = 0, gx = 900 + (endX - 1700) * 0.68; k < 30; k++, gx += 37) {
        const top = this.groundTop(gx); if (top == null || this.cages.some((c) => Math.abs(c.x - gx) < 140) || (this.gate && Math.abs(gx - this.gate.x) < 260)) continue;
        const e = this.spawnEnemy('cage', gx, top - 230, { r: 28, float: true, hp: 26, col: '#d4a017' });
        e.golden = true; e.captive = 'neutrofilo'; e.baseY = top - 230; e.bobA = 12; this.golden = e; break;
      }
      // la jaula grande con el personaje que se puede rescatar
      // se alarga el final del nivel para que la jaula grande quepa en pantalla junto al carcelero
      const lastG = this.groundTop(lv.len - 30) || this.groundTop(endX) || 470;
      this.solids.push({ x: lv.len - 60, y: lastG, w: 420, h: H + 200 - lastG, ground: true });
      lv.len += 300; this.maxX = lv.len;
      const rx = endX + 168, rt = this.groundTop(rx) || lastG;
      this.prize = { x: rx, y: rt, open: false, t: 0, skin: CB.skinById(this.def.reward) };
      // la ola de infección que persigue al jugador
      this.wave = { x: -520, speed: 62 + this.D * 46, delay: 3.2, stopX: endX - 820, warn: 0, sporeT: 4, surgeT: 9, surge: 0, surgeWarn: 0 };
    }
    // altura del suelo firme en x (null si hay un foso)
    groundTop(x) {
      let best = null;
      for (const s of this.solids) if (!s.oneWay && !s.mover && !s.block && x >= s.x + 8 && x <= s.x + s.w - 8 && (best == null || s.y < best)) best = s.y;
      return best;
    }
    onEnemyKilled(e) {
      if (e.type === 'cage') {
        if (e.golden) { // jaula dorada: bonus de ATP
          this.stats.golden = 1;
          CB.FX.add({ type: 'freed', skin: e.captive, x: e.x, y: e.y + 30, vx: 150, vy: 0, life: 2.2, str: '¡Bonus dorado!' });
          CB.FX.burst(e.x, e.y, 30, '#ffd84a', 320); CB.FX.flash('#fff6c8', 0.15); CB.Audio.sfx('unlock');
          CB.FX.text('⭐ ¡JAULA DORADA! +2 ATP', e.x, e.y - 70, '#ffd84a', 20);
          if (CB.Toon) CB.Toon.word(e.x, e.y - 40, 'super', true);
          return;
        }
        this.stats.saved++;
        const follow = this.allies.length < this.cfg.allies;
        if (follow) { // se une a tu equipo y te sigue disparando
          this.allies.push({ skin: CB.skinById(e.captive), x: e.x, y: e.y, t: 0, cd: 0.6 + this.allies.length * 0.25, ph: Math.random() * 6, n: this.allies.length });
          CB.FX.text('🤝 ¡Se une a ti!', e.x, e.y - 96, '#7fe0a0', 15);
        } else CB.FX.add({ type: 'freed', skin: e.captive, x: e.x, y: e.y + 30, vx: 150, vy: 0, life: 2.2, str: U.pick(['¡Gracias!', '¡Libre!', '¡Te debo una!', '¡Yuju!']) });
        CB.FX.burst(e.x, e.y, 18, '#ffd84a', 260); CB.Audio.sfx('unlock');
        CB.FX.text('🆘 ' + this.stats.saved + '/' + this.cages.length + ' rescatadas', e.x, e.y - 70, '#ffd84a', 18);
        if (CB.Toon) CB.Toon.word(e.x, e.y - 40, 'parry', true);
        return;
      }
      if (e.keyFor) { CB.FX.text('🔑 ¡Candado abierto!', e.x, e.y - 50, '#ffd84a', 16); CB.FX.burst(e.keyFor.x, e.keyFor.y, 12, '#ffd84a', 200); }
      super.onEnemyKilled(e);
    }
    update(dt) {
      super.update(dt);
      if (this.paused) return;
      const P = this.player, w = this.wave;
      if (this.newsT > 0 && this.state === 'play') this.newsT -= dt;
      const g = this.gate;
      if (g && !g.open && g.warden.dead) { // el Alcaide cayó: la puerta se abre
        g.open = true; g.t = 0; const i = this.solids.indexOf(g.so); if (i >= 0) this.solids.splice(i, 1);
        CB.FX.burst(g.x + 18, g.top - 120, 30, '#c9a38e', 320); CB.FX.shake(8, 0.3); CB.Audio.sfx('unlock');
        this.banner('¡PUERTA ABIERTA!', 1.6);
      }
      if (g) g.t += dt;
      if (this.state === 'play' && w) {
        const cfg = this.cfg, closed = g && !g.open && P.x > g.x - 700 && P.x < g.x + 40;
        // acelerones (nivel 4): aviso y embestida
        if (cfg.surges && this.stateT > w.delay) {
          if (w.surge > 0) w.surge -= dt;
          else if (w.surgeWarn > 0) { w.surgeWarn -= dt; if (w.surgeWarn <= 0) { w.surge = 1.8; CB.FX.shake(6, 0.4); if (CB.Toon) CB.Toon.word(this.camX + 120, 200, 'super', true); } }
          else if ((w.surgeT -= dt) <= 0) { w.surgeT = 8.5 - this.D * 2; w.surgeWarn = 1.3; CB.Audio.sfx('ready'); }
        }
        const k = w.surge > 0 ? 2.6 : closed ? 0.4 : 1;
        if (this.stateT > w.delay) w.x += w.speed * k * dt;
        w.x = Math.max(w.x, this.camX - (w.surge > 0 ? 250 : 430)); // siempre al acecho (más cerca si embiste)
        // esporas (nivel 3+): la ola escupe proyectiles en arco desde el borde de la pantalla
        if (cfg.spores && this.stateT > w.delay + 2 && P.x - w.x < 900 && (w.sporeT -= dt) <= 0) {
          w.sporeT = 3 - this.D * 0.9;
          const col = (CB.CATS[this.def.cat] || CB.CATS.viral).col;
          this.eShot({ x: this.camX - 10, y: U.rand(220, 380), vx: U.rand(300, 430), vy: U.rand(-330, -220), grav: 560, r: 10, col, kind: 'drop', pink: this.pinkRoll(), life: 4 });
          CB.Audio.sfx('pop');
        }
        w.x = Math.min(w.x, w.stopX);                     // se detiene antes de la arena del carcelero
        if (P.x < w.x + 70 && !P.dead) {                  // reaparecer tras un foso detrás de la ola
          if (P.x < w.x - 20) w.x = P.x - 320;
          else if (P.x - 14 < w.x + 34) {
            if (P.hurt()) { this.stats.caught++; CB.FX.text('¡LA INFECCIÓN TE ALCANZÓ!', P.x + 60, P.y - 90, '#e8574a', 18); }
            P.x = w.x + 72; P.vx = 300; P.vy = Math.min(P.vy, -320);
          }
        }
        w.warn = P.x - w.x < 260 ? w.warn + dt : 0;
      }
      // victoria: se abre la jaula grande y el personaje sale de un salto
      if (this.state === 'win' && this.prize && !this.prize.open) {
        this.prize.open = true;
        CB.FX.burst(this.prize.x, this.prize.y - 60, 30, '#ffd84a', 340); CB.FX.flash('#fff6c8', 0.25);
        this.banner('¡RESCATADO: ' + this.prize.skin.name.toUpperCase() + '!', 2.6);
        if (CB.Toon) CB.Toon.word(this.prize.x, this.prize.y - 150, 'super', true);
      }
      if (this.prize) this.prize.t += dt;
      this.updateAllies(dt);
    }
    // Aliados (nivel 2+): las células rescatadas te siguen dando saltitos y disparan a los microbios cercanos
    updateAllies(dt) {
      const P = this.player;
      for (const a of this.allies) {
        a.t += dt;
        const tx = P.x - P.dir * (58 + a.n * 40), gt = this.groundTop(a.x);
        a.x = U.lerp(a.x, tx, Math.min(1, dt * 4));
        const base = gt != null && gt > P.y - 40 ? gt : P.y;
        a.y = U.lerp(a.y, base - 4 - Math.abs(Math.sin(a.t * 7 + a.ph)) * 16, Math.min(1, dt * 8));
        if (this.state !== 'play' || P.dead || (a.cd -= dt) > 0) continue;
        let best = null, bd = 560;
        for (const e of this.enemies) { if (e.dead || !e.active || e.d.harmless || e.d.friendly) continue; const d = U.dist(a.x, a.y - 30, e.x, e.y); if (d < bd && e.x > this.camX - 20 && e.x < this.camX + W + 20) { bd = d; best = e; } }
        if (!best) { a.cd = 0.3; continue; }
        a.cd = 1.15; const ang = Math.atan2(best.y - (a.y - 30), best.x - a.x);
        this.pShots.push({ x: a.x, y: a.y - 30, vx: Math.cos(ang) * 620, vy: Math.sin(ang) * 620, r: 7, dmg: 1.6, life: 1, kind: 'ally', hits: new Set(), t: 0 });
      }
    }
    drawWorld(ctx, t, th) {
      super.drawWorld(ctx, t, th);
      this.drawGate(ctx, t);
      for (const e of this.enemies) if (!e.dead && (e.keyFor || e.warden) && e.x > this.camX - 60 && e.x < this.camX + W + 60) this.drawKey(ctx, e.x, e.y - e.r - 26 + Math.sin(t * 4) * 4, e.warden ? 'ALCAIDE' : null, t);
      for (const a of this.allies) { ctx.save(); ctx.translate(a.x, a.y); ctx.scale(0.55, 0.55); CB.drawCell(ctx, a.skin, 0, 0, { t, dir: this.player.dir, mood: 'grin', squash: 1, aimX: this.player.dir, aimY: 0, run: true, ph: t * 12 + a.ph }); ctx.restore(); }
      this.drawPrize(ctx, t);
      this.drawWave(ctx, t);
    }
    drawPrize(ctx, t) {
      const p = this.prize; if (!p || p.x < this.camX - 200 || p.x > this.camX + W + 200) return;
      const A = CB.Art, INK = A.INK, x = p.x, y = p.y, R = 62;
      ctx.fillStyle = 'rgba(30,10,5,0.35)'; ctx.beginPath(); ctx.ellipse(x, y, R * 1.2, 12, 0, 0, TAU); ctx.fill();
      // el personaje: atrapado y pidiendo ayuda, o saltando de alegría
      const jump = p.open ? Math.abs(Math.sin(p.t * 6)) * 50 : 0;
      ctx.save(); ctx.translate(x + (p.open ? Math.min(90, p.t * 60) : Math.sin(t * 8) * 2), y - jump); ctx.scale(1.15, 1.15);
      CB.drawCell(ctx, p.skin, 0, 0, { t, dir: -1, mood: p.open ? 'grin' : 'scared', squash: 1, aimX: 0, aimY: -1, run: p.open, ph: t * 12 });
      ctx.restore();
      // barrotes (salen volando al abrirse)
      const fly = p.open ? Math.min(1, p.t * 1.5) : 0;
      ctx.save(); ctx.translate(x, y - fly * 260); ctx.rotate(fly * 0.8); ctx.globalAlpha = 1 - fly;
      ctx.strokeStyle = '#8a6d4a'; ctx.lineWidth = 7;
      for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * 15, 0); ctx.lineTo(i * 15, -R * 1.7 - Math.cos(i / 4 * 1.2) * 20); ctx.stroke(); }
      ctx.strokeStyle = INK; ctx.lineWidth = 2; for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * 15 - 3, 0); ctx.lineTo(i * 15 - 3, -R * 1.7 - Math.cos(i / 4 * 1.2) * 20); ctx.stroke(); }
      ctx.fillStyle = '#8a6d4a'; ctx.beginPath(); ctx.ellipse(0, -R * 1.85, R * 1.05, R * 0.42, 0, Math.PI, TAU); ctx.closePath(); ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
      ctx.fillRect(-R * 1.05, -8, R * 2.1, 10); ctx.strokeRect(-R * 1.05, -8, R * 2.1, 10);
      ctx.fillStyle = '#ffd84a'; A.roundRect(ctx, -12, -R * 0.9, 24, 20, 4); ctx.fill(); ctx.stroke();
      ctx.restore(); ctx.globalAlpha = 1;
      if (!p.open) { A.panel(ctx, x - 70, y - R * 2.6 - 22, 140, 30, '#fff6e0', 8); A.text(ctx, '¡AYUDA! 🆘', x, y - R * 2.6 - 7, 15, '#c8322b', 'center', false); }
    }
    drawKey(ctx, x, y, label, t) {
      const A = CB.Art, INK = A.INK;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 3) * 0.2);
      ctx.fillStyle = '#ffd84a'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(-9, 0, 8, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillRect(-1, -3, 20, 6); ctx.strokeRect(-1, -3, 20, 6); ctx.fillRect(12, 3, 4, 6); ctx.strokeRect(12, 3, 4, 6);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-9, 0, 3, 0, TAU); ctx.fill();
      ctx.restore();
      if (label) A.text(ctx, label, x, y - 20, 13, '#ffd84a', 'center', INK);
    }
    // Puerta del Alcaide (nivel 4): un portón de fibrina que se abre al derrotarlo
    drawGate(ctx, t) {
      const g = this.gate; if (!g || g.x < this.camX - 120 || g.x > this.camX + W + 120) return;
      const A = CB.Art, INK = A.INK, op = g.open ? Math.min(1, g.t * 1.5) : 0;
      if (g.open && op >= 1) return;
      ctx.save(); ctx.translate(0, -op * 400); ctx.globalAlpha = 1 - op;
      const x = g.x, top = g.top;
      ctx.fillStyle = '#c9a38e'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      A.roundRect(ctx, x, top - 340, 36, 340, 8); ctx.fill(); ctx.stroke();
      for (let y = top - 320; y < top; y += 44) { ctx.beginPath(); ctx.moveTo(x + 4, y); ctx.lineTo(x + 32, y + 22); ctx.stroke(); }
      ctx.fillStyle = '#e0a83a'; A.roundRect(ctx, x + 4, top - 190, 28, 30, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + 18, top - 178, 4, 0, TAU); ctx.fill();
      A.pieEye(ctx, x + 11, top - 270, 5, 8, -1, 0, Math.sin(t * 2) > 0.95); A.pieEye(ctx, x + 25, top - 270, 5, 8, -1, 0, Math.sin(t * 2) > 0.95);
      ctx.restore(); ctx.globalAlpha = 1;
      if (!g.open && this.player.x > g.x - 600) { A.panel(ctx, x - 110, top - 400, 220, 30, '#fff6e0', 8); A.text(ctx, '🚪 ¡Derrota al Alcaide!', x, top - 385, 14, '#c8322b', 'center', false); }
    }
    // Ola de infección: una pared viva de microbios con ojos y dientes
    drawWave(ctx, t) {
      const w = this.wave; if (!w || w.x < this.camX - 420) return;
      const A = CB.Art, INK = A.INK, cat = CB.CATS[this.def.cat] || CB.CATS.viral, col = cat.col, ex = w.x + 30;
      ctx.save();
      ctx.fillStyle = col; ctx.globalAlpha = 0.92;
      ctx.beginPath(); ctx.moveTo(this.camX - 60, -20);
      for (let y = -20; y <= H + 20; y += 30) ctx.lineTo(ex + Math.sin(y * 0.03 + t * 5) * 18 + Math.sin(y * 0.11 - t * 3) * 8, y);
      ctx.lineTo(this.camX - 60, H + 20); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = 'rgba(26,16,8,0.18)'; for (let i = 0; i < 10; i++) { const yy = (i * 61 + t * 40) % H; ctx.beginPath(); ctx.arc(ex - 40 - (i % 3) * 30, yy, 10 + (i % 4) * 4, 0, TAU); ctx.fill(); }
      // caras de la ola
      for (let i = 0; i < 3; i++) { const yy = 120 + i * 140 + Math.sin(t * 2 + i) * 10; A.pieEye(ctx, ex - 22, yy, 9, 13, 1, 0, false); A.pieEye(ctx, ex - 4, yy, 9, 13, 1, 0, false); ctx.fillStyle = '#2b1a10'; ctx.beginPath(); ctx.ellipse(ex - 12, yy + 28, 14, 8 + Math.abs(Math.sin(t * 6 + i)) * 6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(ex - 22, yy + 21, 6, 6); ctx.fillRect(ex - 6, yy + 21, 6, 6); }
      ctx.restore();
    }
    drawHUD(ctx, t) {
      super.drawHUD(ctx, t);
      const A = CB.Art, n = this.cages ? this.cages.length : 0;
      A.panel(ctx, W - 186, 46, 172, 30, '#fff6e0', 8);
      A.text(ctx, '🆘 Rescatadas ' + (this.stats.saved || 0) + '/' + n, W - 100, 61, 14, A.INK, 'center', false);
      if (this.golden) A.text(ctx, this.stats.golden ? '⭐ Dorada ✔' : '⭐ Dorada: ¡búscala arriba!', W - 100, 90, 12, this.stats.golden ? '#ffd84a' : '#fff6e0', 'center', A.INK);
      if (this.allies && this.allies.length) A.text(ctx, '🤝 Aliados ' + this.allies.length + '/' + this.cfg.allies, W - 100, 108, 12, '#7fe0a0', 'center', A.INK);
      if (this.state === 'play' && this.wave && this.wave.warn > 0 && Math.sin(t * 14) > -0.2) { A.text(ctx, '¡CORRE! →', 150, 150, 26, '#e8574a', 'center', A.INK, 'title', 5); }
      if (this.state === 'play' && this.wave && (this.wave.surgeWarn > 0 || this.wave.surge > 0) && Math.sin(t * 18) > -0.3) A.text(ctx, this.wave.surge > 0 ? '⚡ ¡EMBESTIDA! ⚡' : '⚡ ¡LA OLA VA A ACELERAR!', W / 2, 190, 24, '#ffd84a', 'center', A.INK, 'title', 5);
      if (this.newsT > 0 && (this.state === 'play' || this.state === 'intro')) this.drawNews(ctx, t);
    }
    // Tarjeta de novedades: qué trae este rescate que no tenía el anterior
    drawNews(ctx, t) {
      const A = CB.Art, news = CB.rsNews(this.def), tier = this.def.tier || 1, a = Math.min(1, this.newsT / 0.6, (6.5 - this.newsT) / 0.4 + 0.01);
      const h = 52 + news.length * 26, x = 14, y = 120;
      ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, a));
      A.panel(ctx, x, y, 300, h, '#fff6e0', 10);
      A.text(ctx, 'RESCATE ' + tier + '/4 · ' + (tier === 1 ? 'LO BÁSICO' : 'NOVEDADES'), x + 150, y + 16, 15, '#c8322b', 'center', false);
      if (tier > 1) A.text(ctx, '+ todo lo de los rescates anteriores', x + 150, y + 34, 11, '#5a4632', 'center', false);
      news.forEach((f, i) => { const yy = y + 52 + i * 26; A.text(ctx, f.icon + ' ' + f.name, x + 12, yy, 13, A.INK, 'left', false); A.text(ctx, f.desc, x + 12, yy + 12, 10, '#5a4632', 'left', false); });
      ctx.restore();
    }
  }
  CB.SaveScene = SaveScene;
})(window.CB);
