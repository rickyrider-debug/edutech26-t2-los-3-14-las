// Personajes y skins + "Médula ósea" (mejoras de vida hasta 5 HP).
(function (CB) {
  const U = CB.U, W = CB.W, H = CB.H;
  const HP_COST = [30, 60];

  class SkinsScene {
    constructor(back) { this.back = back; this.sel = CB.SKINS.findIndex((s) => s.id === CB.Save.data.skin); this.touch = false; this.msg = null; this.tab = 0; }
    enter() { CB.Audio.play('map'); }
    cell(i) { const col = i % 4, row = Math.floor(i / 4), rows = Math.ceil(CB.SKINS.length / 4), h = rows > 3 ? 86 : 108; return { x: 40 + col * 118, y: (rows > 3 ? 78 : 84) + row * (h + (rows > 3 ? 6 : 10)), w: 108, h }; }
    upgradeRect() { return { x: 40, y: 448, w: 466, h: 70 }; }
    actionRect() { return { x: 600, y: 452, w: 300, h: 54 }; }
    tabRect(i) { return { x: 718 + i * 106, y: 116, w: 100, h: 24 }; }
    flash(s) { this.msg = { s, t: 2 }; }
    act() {
      const sk = CB.SKINS[this.sel], S = CB.Save;
      if (S.hasSkin(sk.id)) { S.data.skin = sk.id; S.save(); CB.Audio.sfx('confirm'); this.flash('¡' + sk.name + ' equipado!'); return; }
      if (sk.unlock.type === 'atp') {
        if (S.data.atp >= sk.unlock.cost) { S.data.atp -= sk.unlock.cost; S.data.skins.push(sk.id); S.data.skin = sk.id; S.save(); CB.Audio.sfx('unlock'); this.flash('¡Has desbloqueado ' + sk.name + '!'); }
        else { CB.Audio.sfx('deny'); this.flash('Te faltan ' + (sk.unlock.cost - S.data.atp) + ' ATP. Recógelos en los niveles.'); }
      } else if (sk.unlock.type === 'save') { const d = CB.stageById(sk.unlock.id); CB.Audio.sfx('deny'); this.flash('Rescátalo en «' + (d ? d.name.replace('Run and Save: ', '') : '') + '»'); }
      else { CB.Audio.sfx('deny'); this.flash(CB.unlockText(sk.unlock)); }
    }
    buyHp() {
      const S = CB.Save, lv = S.data.hpUp;
      if (lv >= 2) { CB.Audio.sfx('deny'); this.flash('Ya tienes todas las mejoras de membrana (' + S.maxHp() + ' HP).'); return; }
      const cost = HP_COST[lv];
      if (S.data.atp < cost) { CB.Audio.sfx('deny'); this.flash('Necesitas ' + cost + ' ATP.'); return; }
      S.data.atp -= cost; S.data.hpUp++; S.save(); CB.Audio.sfx('heal'); this.flash('¡Membrana reforzada! Vida máxima: ' + S.maxHp() + ' HP');
    }
    update(dt) {
      if (this.msg) { this.msg.t -= dt; if (this.msg.t <= 0) this.msg = null; }
      const I = CB.Input, n = CB.SKINS.length;
      if (I.hit('left')) { this.sel = (this.sel + n - 1) % n; CB.Audio.sfx('select'); }
      if (I.hit('right')) { this.sel = (this.sel + 1) % n; CB.Audio.sfx('select'); }
      if (I.hit('up')) { this.sel = (this.sel + n - 4) % n; CB.Audio.sfx('select'); }
      if (I.hit('down')) { this.sel = (this.sel + 4) % n; CB.Audio.sfx('select'); }
      if (I.hit('confirm')) this.act();
      if (I.hit('swap')) this.buyHp();
      if (I.hit('ex')) { this.tab ^= 1; CB.Audio.sfx('select'); }
      if (I.hit('back')) { CB.Audio.sfx('back'); CB.Engine.go(this.back); }
    }
    onPointer(x, y, type) {
      if (type !== 'down') return;
      if (CB.hitBack(x, y)) { CB.Audio.sfx('back'); CB.Engine.go(this.back); return; }
      for (let i = 0; i < CB.SKINS.length; i++) if (CB.inRect(x, y, this.cell(i))) { if (this.sel === i) this.act(); else { this.sel = i; CB.Audio.sfx('select'); } return; }
      for (const i of [0, 1]) if (CB.inRect(x, y, this.tabRect(i))) { this.tab = i; CB.Audio.sfx('select'); return; }
      if (CB.inRect(x, y, this.upgradeRect())) this.buyHp();
      if (CB.inRect(x, y, this.actionRect())) this.act();
    }
    draw(ctx) {
      const A = CB.Art, t = CB.time, S = CB.Save;
      CB.drawMenuBg(ctx, '#b5d3c0', '#c7e0cf');
      CB.drawBack(ctx);
      A.text(ctx, 'PERSONAJES Y SKINS', 340, 36, 30, '#fff6e0', 'center', A.INK, 'title', 6);
      A.text(ctx, '⚡ ' + S.data.atp + ' ATP', W - 24, 36, 22, '#ffd84a', 'right');
      CB.SKINS.forEach((sk, i) => {
        const r = this.cell(i), own = S.hasSkin(sk.id), sel = i === this.sel, eq = S.data.skin === sk.id;
        A.panel(ctx, r.x, r.y, r.w, r.h, sel ? '#ffd84a' : own ? '#fff6e0' : '#cfc3ad', 12);
        ctx.save(); ctx.beginPath(); A.roundRect(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 10); ctx.clip();
        if (!own) ctx.globalAlpha = 0.35;
        ctx.translate(r.x + r.w / 2, r.y + r.h - 22); if (r.h < 100) ctx.scale(0.85, 0.85); CB.drawCell(ctx, sk, 0, 0, { t: t + i, dir: 1, mood: own ? "happy" : "sleepy", squash: 1 });
        ctx.globalAlpha = 1; ctx.restore();
        A.text(ctx, sk.name.length > 14 ? sk.name.slice(0, 13) + '…' : sk.name, r.x + r.w / 2, r.y + r.h - 10, 12, A.INK, 'center', false);
        if (!own) A.text(ctx, '🔒', r.x + r.w - 16, r.y + 16, 16, A.INK, 'center', false);
        if (eq) A.text(ctx, '✔', r.x + 16, r.y + 16, 18, '#2e7d32', 'center', false);
        if (sk.special) A.text(ctx, '★', r.x + r.w - 16, r.y + r.h - 30, 16, '#c8322b', 'center', false);
      });
      // Mejoras de vida (médula ósea)
      const u = this.upgradeRect(), lv = S.data.hpUp;
      A.panel(ctx, u.x, u.y, u.w, u.h, '#f6ead0', 12);
      A.text(ctx, 'MÉDULA ÓSEA · Membrana reforzada', u.x + 14, u.y + 20, 16, '#c8322b', 'left', false);
      for (let i = 0; i < 5; i++) { const x = u.x + 24 + i * 28, y = u.y + 48, full = i < 3 + Math.min(2, S.data.hpUp); ctx.fillStyle = full ? '#e8574a' : 'rgba(26,16,8,0.2)'; ctx.beginPath(); ctx.moveTo(x, y + 9); ctx.bezierCurveTo(x - 14, y - 2, x - 6, y - 14, x, y - 5); ctx.bezierCurveTo(x + 6, y - 14, x + 14, y - 2, x, y + 9); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 2; ctx.stroke(); }
      A.text(ctx, lv >= 2 ? 'Vida máxima: 5 HP (máximo)' : '+1 HP por ' + HP_COST[lv] + ' ATP  (toca aquí)', u.x + 180, u.y + 48, 15, A.INK, 'left', false);
      // Detalle de la skin
      const sk = CB.SKINS[this.sel], own = S.hasSkin(sk.id);
      A.panel(ctx, 530, 70, 410, 370, '#fff6e0', 16);
      ctx.save(); ctx.translate(620, 250); ctx.scale(1.8, 1.8);
      CB.drawCell(ctx, sk, 0, 0, { t, dir: 1, run: Math.sin(t) > 0, mood: own ? 'grin' : 'sleepy', aimX: Math.cos(t), aimY: Math.sin(t) * 0.5, squash: 1 });
      ctx.restore();
      A.text(ctx, sk.name, 735, 92, sk.name.length > 16 ? 20 : 26, '#c8322b', 'center', false, 'title');
      // pestañas: COMBATE (ataques y ventajas) / BIOLOGÍA
      ['⚔ COMBATE', '📖 BIOLOGÍA'].forEach((lb, i) => { const r = this.tabRect(i), on = this.tab === i; ctx.fillStyle = on ? '#c8322b' : '#e8dcc0'; A.roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 2; ctx.stroke(); A.text(ctx, lb, r.x + r.w / 2, r.y + 12, 12, on ? '#fff6e0' : A.INK, 'center', false); });
      A.text(ctx, 'EX cambia de pestaña', 822, 150, 10, '#8a7a60', 'center', false);
      const ex = CB.exFor(sk), sh = CB.shotFor(sk), mu = CB.MATCHUPS[sk.id];
      if (this.tab === 0) {
        let y = 170;
        y = A.wrap(ctx, '🔫 Disparo: ' + sh.name, 720, y, 210, 13, '#c8322b', 16);
        y = A.wrap(ctx, sh.desc, 720, y, 210, 11, A.INK, 14);
        y = A.wrap(ctx, '⚡ EX: ' + ex.name, 720, y + 6, 210, 13, '#c8322b', 16);
        y = A.wrap(ctx, ex.desc, 720, y, 210, 11, A.INK, 14);
        y = A.wrap(ctx, '✈ En avión: ' + ex.plane, 720, y + 4, 210, 12, '#2e5e8a', 15);
        if (sk.special) y = A.wrap(ctx, '★ ' + sk.special.name + ': ' + sk.special.desc, 720, y + 4, 210, 11, '#8a5a00', 14);
        // proyectil de muestra volando
        const fake = { x: 560 + ((t * 220) % 120), y: 330, vx: 1, vy: 0, r: sh.r || 7, t, ph: 0, st: sh };
        if (sh.look === 'oval') { ctx.fillStyle = sh.col; ctx.strokeStyle = A.INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(fake.x, fake.y, 9, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
        else if (CB.LevelScene.prototype.drawSkinShot) CB.LevelScene.prototype.drawSkinShot.call({}, ctx, fake, t);
        // ventajas y debilidades
        let yy = Math.max(372, y + 8);
        if (mu) {
          yy = A.wrap(ctx, '💪 Fuerte contra: ' + mu.strong.map(CB.catShort).join(', ') + '  (+35 % daño)', 550, yy, 380, 12, '#2e7d4a', 15);
          yy = A.wrap(ctx, '⚠ Débil contra: ' + mu.weak.map(CB.catShort).join(', ') + '  (−25 % daño)', 550, yy, 380, 12, '#c8322b', 15);
          A.wrap(ctx, mu.why, 550, yy + 2, 380, 10, '#5a4632', 13);
        }
      } else {
        let y = 168;
        A.text(ctx, sk.special ? '★ PASIVA + ATAQUES PROPIOS' : 'ATAQUES PROPIOS · MISMAS STATS', 825, y, 11, sk.special ? '#c8322b' : '#5a4632', 'center', false); y += 18;
        if (sk.special) { A.text(ctx, sk.special.name, 720, y + 4, 15, A.INK, 'left', false); y = A.wrap(ctx, sk.special.desc, 720, y + 16, 205, 12, '#2e5e8a', 15); }
        CB.drawPlane(ctx, { skin: sk }, 620, 345, { t, bank: Math.sin(t * 2) * 0.1 });
        A.wrap(ctx, sk.bio, 720, y + 8, 210, 11, '#5a4632', 14);
      }
      const label = own ? (S.data.skin === sk.id ? 'Equipado ✔' : 'Equipar') : (sk.unlock.type === 'atp' ? 'Comprar (' + sk.unlock.cost + ' ATP)' : '🔒 ' + CB.unlockText(sk.unlock));
      const ar = this.actionRect(); A.button(ctx, ar.x, ar.y, ar.w, ar.h, label, false, { size: label.length > 24 ? 15 : 19, col: own ? '#ffd84a' : '#f6ead0' });
      if (this.msg) { A.panel(ctx, W / 2 - 260, H / 2 - 30, 520, 60, '#2e5e8a', 12); A.text(ctx, this.msg.s, W / 2, H / 2, 18, '#fff6e0', 'center', false); }
    }
  }
  CB.SkinsScene = SkinsScene;
})(window.CB);
