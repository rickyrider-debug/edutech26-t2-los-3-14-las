// FARMACIA: la tienda del juego (como el Emporio de Porkrind en Cuphead).
// Doña Cápsula atiende detrás del mostrador. Tres estantes: ARMAS, MEDALLONES y SÚPERS.
// Se compra con ATP y se equipa aquí mismo: arma 2, un medallón y un súper.
(function (CB) {
  const U = CB.U, W = CB.W, H = CB.H, TAU = Math.PI * 2;
  const TABS = [['weapons', 'ARMAS'], ['charms', 'MEDALLONES'], ['supers', 'SÚPERS']];
  const HELLO = ['¡Bienvenido a la Farmacia! Todo se paga en ATP.', 'Recuerda: en la vida real, los medicamentos solo los indica un médico.', 'Cada medicamento sirve para algo concreto… ¡léete la etiqueta!', '¿Una cápsula? ¿Un medallón? ¡Pase, pase!'];

  class PharmacyScene {
    constructor(back) { this.back = back || (() => new CB.TitleScene(true)); this.tab = 0; this.sel = 0; this.msg = null; this.say = U.pick(HELLO); this.sayT = 0; this.bob = 0; this.happy = 0; }
    enter() { CB.Audio.play('map'); }
    items() { return CB.PHARMACY[TABS[this.tab][0]]; }
    item() { return this.items()[this.sel] || this.items()[0]; }
    tabRect(i) { return { x: 40 + i * 172, y: 92, w: 164, h: 34 }; }
    cell(i) { return { x: 44 + (i % 3) * 172, y: 142 + Math.floor(i / 3) * 160, w: 160, h: 150 }; }
    actRect() { return { x: 728, y: 416, w: 214, h: 46 }; }
    flash(s) { this.msg = { s, t: 2.4 }; }
    talk(s) { this.say = s; this.sayT = 0; }
    act() {
      const it = this.item(), P = CB.PHARMACY;
      if (!P.owns(it.id)) {
        const r = P.buy(it.id);
        if (r === 'ok') { CB.Audio.sfx('unlock'); this.happy = 1.4; this.talk('¡' + it.name + '! Excelente elección. Ya lo llevas equipado.'); CB.FX.burst(W / 2, H / 2, 20, '#ffd84a', 260); }
        else { CB.Audio.sfx('deny'); this.talk('Te faltan ' + (it.price - CB.Save.data.atp) + ' ATP. ¡Recógelos en los niveles!'); }
        return;
      }
      const was = P.equipped(it.id); P.equip(it.id); CB.Audio.sfx('confirm');
      if (P.kindOf(it.id) === 'charm' && was) this.flash('Medallón quitado'); else this.flash('¡' + it.name + ' equipado!');
    }
    update(dt) {
      this.sayT += dt; this.bob += dt; if (this.happy > 0) this.happy -= dt;
      if (this.msg) { this.msg.t -= dt; if (this.msg.t <= 0) this.msg = null; }
      const I = CB.Input, n = this.items().length;
      if (I.hit('left')) { this.sel = (this.sel + n - 1) % n; CB.Audio.sfx('select'); }
      if (I.hit('right')) { this.sel = (this.sel + 1) % n; CB.Audio.sfx('select'); }
      if (I.hit('up') || I.hit('swap')) { this.tab = (this.tab + 2) % 3; this.sel = 0; CB.Audio.sfx('select'); }
      if (I.hit('down') || I.hit('ex')) { this.tab = (this.tab + 1) % 3; this.sel = 0; CB.Audio.sfx('select'); }
      if (I.hit('confirm')) this.act();
      if (I.hit('back')) { CB.Audio.sfx('back'); CB.Engine.go(this.back); }
    }
    onPointer(x, y, type) {
      if (type !== 'down') return;
      if (CB.hitBack(x, y)) { CB.Audio.sfx('back'); CB.Engine.go(this.back); return; }
      for (let i = 0; i < 3; i++) if (CB.inRect(x, y, this.tabRect(i))) { this.tab = i; this.sel = 0; CB.Audio.sfx('select'); return; }
      for (let i = 0; i < this.items().length; i++) if (CB.inRect(x, y, this.cell(i))) { if (this.sel === i) this.act(); else { this.sel = i; CB.Audio.sfx('select'); } return; }
      if (CB.inRect(x, y, this.actRect())) this.act();
    }
    // ---------- dibujo ----------
    draw(ctx) {
      const A = CB.Art, t = CB.time, S = CB.Save, P = CB.PHARMACY, INK = A.INK;
      // interior de la farmacia: pared de azulejos y estantes de madera
      ctx.fillStyle = '#d8eee4'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(46,94,74,0.12)'; ctx.lineWidth = 2;
      for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      // letrero con la cruz verde que parpadea
      const on = Math.sin(t * 3) > -0.6;
      A.panel(ctx, 236, 10, 330, 66, '#fff6e0', 14);
      this.drawCross(ctx, 278, 43, 22, on ? '#3fbf6a' : '#2a7a45');
      this.drawCross(ctx, 524, 43, 22, on ? '#3fbf6a' : '#2a7a45');
      A.text(ctx, 'FARMACIA', 401, 44, 36, '#c8322b', 'center', INK, 'title', 5);
      CB.drawBack(ctx);
      A.text(ctx, '⚡ ' + S.data.atp + ' ATP', W - 24, 30, 22, '#ffd84a', 'right');
      // pestañas
      TABS.forEach(([, lb], i) => { const r = this.tabRect(i), sel = this.tab === i; ctx.fillStyle = sel ? '#c8322b' : '#f6ead0'; A.roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke(); A.text(ctx, lb, r.x + r.w / 2, r.y + 18, 16, sel ? '#fff6e0' : INK, 'center', false); });
      // estantes
      ctx.fillStyle = '#8b5a2b'; for (const yy of [286, 446]) { ctx.fillRect(34, yy, 526, 12); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(34, yy, 526, 12); }
      this.items().forEach((it, i) => this.drawItem(ctx, it, this.cell(i), i === this.sel, t + i));
      // Doña Cápsula y su globo de diálogo
      this.drawKeeper(ctx, 655, 238, t);
      const shown = this.say.slice(0, Math.floor(this.sayT * 45));
      A.panel(ctx, 728, 62, 214, 80, '#fff', 12);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(730, 96); ctx.lineTo(708, 112); ctx.lineTo(730, 114); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(729, 96); ctx.lineTo(708, 112); ctx.lineTo(729, 114); ctx.stroke();
      A.wrap(ctx, shown, 740, 80, 192, 12, INK, 15);
      // ficha del artículo
      const it = this.item(), own = P.owns(it.id), eq = P.equipped(it.id);
      A.panel(ctx, 728, 150, 214, 258, '#fff6e0', 12);
      A.text(ctx, it.name, 835, 172, it.name.length > 16 ? 15 : 19, '#c8322b', 'center', false, 'title');
      A.text(ctx, it.type, 835, 192, 12, '#5a4632', 'center', false);
      let y = A.wrap(ctx, it.effect, 740, 212, 192, 11, INK, 14);
      ctx.fillStyle = 'rgba(46,94,74,0.12)'; A.roundRect(ctx, 736, y + 2, 198, 400 - y - 2, 8); ctx.fill();
      y = A.wrap(ctx, '💊 En la vida real: ' + it.real, 742, y + 14, 188, 10, '#2e5e4a', 13);
      const label = !own ? 'Comprar · ' + it.price + ' ATP' : eq ? (P.kindOf(it.id) === 'charm' ? 'Equipado ✔ (quitar)' : 'Equipado ✔') : 'Equipar';
      const ar = this.actRect(); A.button(ctx, ar.x, ar.y, ar.w, ar.h, label, false, { size: 17, col: !own ? (S.data.atp >= it.price ? '#ffd84a' : '#cfc3ad') : eq ? '#9fe0b0' : '#f6ead0' });
      // equipo actual
      A.panel(ctx, 34, 470, 892, 44, '#2e5e4a', 12);
      const sk = CB.skinById(S.data.skin), ch = P.charm();
      A.text(ctx, '🧪 TU EQUIPO', 52, 492, 14, '#ffd84a', 'left', false);
      A.text(ctx, 'Arma 1: ' + CB.shotFor(sk).name + '   ·   Arma 2: ' + P.w2().name + '   ·   Medallón: ' + (ch ? ch.name : '—') + '   ·   Súper: ' + P.sup().name, 168, 492, 13, '#fff6e0', 'left', false);
      A.text(ctx, 'Es un juego: en la vida real, los medicamentos solo los indica un médico.', 480, 529, 11, '#2e5e4a', 'center', false);
      if (this.msg) { A.panel(ctx, W / 2 - 200, H / 2 - 26, 400, 52, '#2e5e8a', 12); A.text(ctx, this.msg.s, W / 2, H / 2, 18, '#fff6e0', 'center', false); }
    }
    drawCross(ctx, x, y, r, col) {
      ctx.fillStyle = col; ctx.strokeStyle = CB.Art.INK; ctx.lineWidth = 2.5;
      ctx.beginPath(); const a = r / 3; ctx.moveTo(x - a, y - r); ctx.lineTo(x + a, y - r); ctx.lineTo(x + a, y - a); ctx.lineTo(x + r, y - a); ctx.lineTo(x + r, y + a); ctx.lineTo(x + a, y + a); ctx.lineTo(x + a, y + r); ctx.lineTo(x - a, y + r); ctx.lineTo(x - a, y + a); ctx.lineTo(x - r, y + a); ctx.lineTo(x - r, y - a); ctx.lineTo(x - a, y - a); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // Doña Cápsula: una cápsula con bata, gafas y peinado de moño
    drawKeeper(ctx, x, y, t) {
      const A = CB.Art, INK = A.INK, hop = this.happy > 0 ? Math.abs(Math.sin(t * 12)) * 12 : Math.sin(t * 2) * 2;
      ctx.save(); ctx.translate(x, y - hop); ctx.rotate(Math.sin(t * 1.5) * 0.05);
      // cuerpo-cápsula (rojo arriba, crema abajo) dentro de la bata blanca
      ctx.save(); ctx.beginPath(); A.roundRect(ctx, -34, -86, 68, 168, 34); ctx.clip();
      ctx.fillStyle = '#e8574a'; ctx.fillRect(-40, -90, 80, 86); ctx.fillStyle = '#fff3d6'; ctx.fillRect(-40, -4, 80, 90); ctx.restore();
      ctx.beginPath(); A.roundRect(ctx, -34, -86, 68, 168, 34); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(-22, -70, 8, 50);
      // bata
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-36, 10); ctx.lineTo(-12, 0); ctx.lineTo(0, 30); ctx.lineTo(12, 0); ctx.lineTo(36, 10); ctx.lineTo(38, 120); ctx.lineTo(-38, 120); ctx.closePath(); ctx.fill(); ctx.stroke();
      this.drawCross(ctx, 18, 40, 7, '#3fbf6a');
      // moño
      ctx.fillStyle = '#5a3a20'; ctx.beginPath(); ctx.arc(0, -94, 13, 0, TAU); ctx.fill(); ctx.stroke();
      // cara
      A.pieEye(ctx, -12, -48, 7, 11, 0.4, 0, Math.sin(t * 1.7) > 0.96); A.pieEye(ctx, 12, -48, 7, 11, 0.4, 0, Math.sin(t * 1.7) > 0.96);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(-12, -48, 12, 0, TAU); ctx.moveTo(24, -48); ctx.arc(12, -48, 12, 0, TAU); ctx.moveTo(0, -48); ctx.lineTo(0, -48); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-1, -50); ctx.lineTo(1, -50); ctx.stroke();
      ctx.fillStyle = '#2b1a10'; ctx.beginPath(); ctx.arc(0, -26, this.happy > 0 ? 10 : 7, 0, Math.PI); ctx.fill();
      ctx.fillStyle = '#ff9ec7'; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(-24, -30, 5, 0, TAU); ctx.arc(24, -30, 5, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      // brazos con guantes: uno saluda
      ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-34, 20); ctx.quadraticCurveTo(-56, 10, -60 + Math.sin(t * 5) * 6, -16); ctx.stroke();
      A.glove(ctx, -60 + Math.sin(t * 5) * 6, -22, 11, -1);
      ctx.beginPath(); ctx.moveTo(34, 20); ctx.quadraticCurveTo(52, 40, 40, 60); ctx.stroke(); A.glove(ctx, 40, 62, 10, 1);
      ctx.restore();
      // mostrador (delante de ella)
      ctx.fillStyle = '#a0522d'; A.roundRect(ctx, 586, 330, 136, 132, 8); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#c8763d'; ctx.fillRect(586, 330, 136, 14); ctx.strokeRect(586, 330, 136, 14);
      this.drawCross(ctx, 654, 392, 16, '#3fbf6a');
      A.text(ctx, 'Doña Cápsula', 654, 440, 12, '#fff6e0', 'center', INK);
    }
    // artículo en el estante: caja de medicamento, medallón o frasco
    drawItem(ctx, it, r, sel, t) {
      const A = CB.Art, INK = A.INK, P = CB.PHARMACY, own = P.owns(it.id), eq = P.equipped(it.id);
      if (sel) { ctx.fillStyle = 'rgba(255,216,74,0.45)'; A.roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h - 2, 12); ctx.fill(); ctx.strokeStyle = '#c8322b'; ctx.lineWidth = 3; ctx.stroke(); }
      const cx = r.x + r.w / 2, base = r.y + 128, lift = sel ? Math.sin(t * 4) * 3 - 4 : 0;
      ctx.save(); ctx.translate(cx, base - (it.look === 'box' ? 46 : 58) + lift); if (!own) ctx.globalAlpha = 0.95;
      if (it.look === 'box') { // caja de medicamento con etiqueta
        ctx.fillStyle = it.col; A.roundRect(ctx, -46, -36, 92, 72, 6); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = it.col2 || '#fff6e0'; ctx.fillRect(-46, -8, 92, 22); ctx.strokeRect(-46, -8, 92, 22);
        ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(30, -36, 16, 72);
        this.drawPillIcon(ctx, it, -24, -22, t);
        A.text(ctx, it.name.length > 12 ? it.name.slice(0, 11) + '.' : it.name, 0, 3, 11, INK, 'center', false);
        A.text(ctx, it.type.toUpperCase(), 0, 26, 8, '#fff', 'center', false);
      } else if (it.look === 'medal') { // medallón con cinta
        ctx.fillStyle = '#c8322b'; ctx.beginPath(); ctx.moveTo(-16, -44); ctx.lineTo(-4, -14); ctx.lineTo(4, -14); ctx.lineTo(16, -44); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#e0a83a'; ctx.beginPath(); ctx.arc(0, 4, 32, 0, TAU); ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = it.col; ctx.beginPath(); ctx.arc(0, 4, 23, 0, TAU); ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
        A.star(ctx, 14, -12, 6 + Math.sin(t * 5) * 1.5, 3, 4, '#fff6c8');
        A.text(ctx, { vitc: 'C', zinc: 'Zn', hierro: 'Fe', omega: 'Ω3', suero: 'SRO' }[it.id] || '?', 0, 5, it.id === 'suero' ? 13 : 18, INK, 'center', false, 'title');
      } else { // frasco / ampolla del súper
        ctx.fillStyle = 'rgba(255,255,255,0.6)'; A.roundRect(ctx, -26, -30, 52, 66, 10); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
        const lv = 0.6 + Math.sin(t * 3) * 0.05; ctx.fillStyle = it.col; ctx.fillRect(-23, 33 - 60 * lv, 46, 60 * lv);
        ctx.strokeRect(-26, -30, 52, 66);
        ctx.fillStyle = '#5a5a5a'; ctx.fillRect(-14, -44, 28, 14); ctx.strokeRect(-14, -44, 28, 14);
        for (let i = 0; i < 3; i++) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(-8 + i * 8, 20 - ((t * 30 + i * 13) % 40), 3, 0, TAU); ctx.fill(); }
        A.text(ctx, '✦', 0, 6, 20, '#fff', 'center', INK);
      }
      ctx.restore(); ctx.globalAlpha = 1;
      if (it.look !== 'box') A.text(ctx, it.name, cx, r.y + 128, it.name.length > 18 ? 11 : 13, INK, 'center', false);
      const tag = !own ? it.price + ' ATP' : eq ? 'EQUIPADO' : 'COMPRADO';
      ctx.fillStyle = !own ? '#ffd84a' : eq ? '#3fbf6a' : '#cfc3ad'; A.roundRect(ctx, cx - 40, r.y + 4, 80, 20, 8); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      A.text(ctx, tag, cx, r.y + 14, 11, INK, 'center', false);
    }
    drawPillIcon(ctx, it, x, y, t) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(-0.5 + Math.sin(t * 2) * 0.1);
      ctx.save(); ctx.beginPath(); CB.Art.roundRect(ctx, -12, -5, 24, 10, 5); ctx.clip(); ctx.fillStyle = '#fff'; ctx.fillRect(-12, -5, 12, 10); ctx.fillStyle = it.col2 || '#ffd84a'; ctx.fillRect(0, -5, 12, 10); ctx.restore();
      ctx.beginPath(); CB.Art.roundRect(ctx, -12, -5, 24, 10, 5); ctx.strokeStyle = CB.Art.INK; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    }
  }
  CB.PharmacyScene = PharmacyScene;
})(window.CB);
