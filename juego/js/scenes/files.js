// ELIGE TU ARCHIVO (como Cuphead): 3 archivos de guardado con el progreso de cada partida.
// Se muestra después de «Pulsa cualquier botón» y desde «Cambiar archivo» en el menú principal.
// Archivo vacío → partida nueva (empieza en la Isla Médula). Archivo con progreso → menú principal.
(function (CB) {
  const U = CB.U, W = CB.W, H = CB.H;
  const fmtTime = (s) => { s = Math.floor(s || 0); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? h + ' h ' + String(m).padStart(2, '0') + ' min' : m + ' min'; };
  const fmtDate = (ms) => { if (!ms) return '—'; const d = new Date(ms), p = (n) => String(n).padStart(2, '0'); return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); };
  CB.fmtPlayTime = fmtTime;

  class FileSelectScene {
    constructor(back) {
      this.back = back || (() => new CB.TitleScene(false)); this.touch = false;
      const last = CB.Save.slot || (CB.Save.meta && CB.Save.meta.last) || 1;
      this.sel = last - 1; this.confirm = null; this.msg = null; this.refresh();
    }
    enter() { CB.Audio.play('title'); }
    refresh() { this.info = [1, 2, 3].map((n) => CB.Save.slotInfo(n)); }
    card(i) { return { x: 120, y: 84 + i * 130, w: 720, h: 118 }; }
    trash(i) { const c = this.card(i); return { x: c.x + c.w - 56, y: c.y + 10, w: 44, h: 36 }; }
    choose(i) {
      const n = i + 1, isNew = CB.Save.useSlot(n);
      CB.Audio.sfx('confirm');
      if (isNew) { CB.Input.showToast('Archivo ' + n + ': ¡partida nueva!', '📁', 2.5); CB.Engine.go(() => new CB.OverworldScene({ island: CB.playIsland() })); }
      else { CB.Input.showToast('Archivo ' + n + ' cargado', '📁', 2); CB.Engine.go(() => new CB.TitleScene(true)); }
    }
    askDelete(i) {
      if (this.info[i].empty) { CB.Audio.sfx('deny'); return; }
      CB.Audio.sfx('select');
      this.confirm = { i, menu: new CB.Menu([
        { label: 'No, conservarlo', action: () => { this.confirm = null; } },
        { label: 'Sí, borrar archivo ' + (i + 1), action: () => { CB.Save.deleteSlot(i + 1); this.confirm = null; this.refresh(); this.msg = { s: 'Archivo ' + (i + 1) + ' borrado', t: 2 }; CB.Audio.sfx('back'); } }
      ], W / 2 - 170, 286, 340, 44, 10, { size: 18 }) };
    }
    update(dt) {
      if (this.msg && (this.msg.t -= dt) <= 0) this.msg = null;
      const I = CB.Input;
      if (this.confirm) { this.confirm.menu.update(); if (I.hit('back')) this.confirm = null; return; }
      if (I.hit('up')) { this.sel = (this.sel + 2) % 3; CB.Audio.sfx('select'); }
      if (I.hit('down')) { this.sel = (this.sel + 1) % 3; CB.Audio.sfx('select'); }
      if (I.hit('confirm') || I.hit('jump')) this.choose(this.sel);
      if (I.hit('ex') || I.hit('swap')) this.askDelete(this.sel);
      if (I.hit('back')) { CB.Audio.sfx('back'); CB.Engine.go(this.back); }
    }
    onPointer(x, y, type) {
      if (this.confirm) { this.confirm.menu.pointer(x, y, type); return; }
      if (type !== 'down') return;
      if (CB.hitBack(x, y)) { CB.Audio.sfx('back'); CB.Engine.go(this.back); return; }
      for (let i = 0; i < 3; i++) {
        if (!this.info[i].empty && CB.inRect(x, y, this.trash(i))) { this.sel = i; this.askDelete(i); return; }
        if (CB.inRect(x, y, this.card(i))) { if (this.sel === i || CB.Input.lastDevice === 'touch') this.choose(i); else { this.sel = i; CB.Audio.sfx('select'); } return; }
      }
    }
    draw(ctx) {
      const A = CB.Art, t = CB.time, INK = A.INK, last = CB.Save.meta && CB.Save.meta.last;
      CB.drawMenuBg(ctx, '#e9a86a', '#f2c08a');
      CB.drawBack(ctx);
      A.text(ctx, 'ELIGE TU ARCHIVO', W / 2, 44, 40, '#fff6e0', 'center', INK, 'title', 7);
      if (CB.Accounts && CB.Accounts.email()) A.text(ctx, (CB.Accounts.isTeacher() ? '🍎 ' : '🎒 ') + CB.Accounts.email() + ' · tus archivos', W - 18, 22, 13, INK, 'right', false);
      this.info.forEach((f, i) => {
        const c = this.card(i), sel = i === this.sel, lift = sel ? Math.sin(t * 4) * 2 - 2 : 0;
        ctx.save(); ctx.translate(0, lift);
        A.panel(ctx, c.x, c.y, c.w, c.h, sel ? '#fff6e0' : '#f1e3c4', 14);
        if (sel) { ctx.strokeStyle = '#c8322b'; ctx.lineWidth = 5; A.roundRect(ctx, c.x - 4, c.y - 4, c.w + 8, c.h + 8, 16); ctx.stroke(); }
        // etiqueta del archivo
        ctx.fillStyle = sel ? '#c8322b' : '#8a5a3a'; A.roundRect(ctx, c.x + 14, c.y - 12, 132, 28, 8); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
        A.text(ctx, 'ARCHIVO ' + (i + 1), c.x + 80, c.y + 2, 17, '#fff6e0', 'center', false, 'title');
        if (f.n === last && !f.empty) { ctx.fillStyle = '#ffd84a'; A.roundRect(ctx, c.x + 154, c.y - 10, 92, 24, 8); ctx.fill(); ctx.stroke(); A.text(ctx, 'ÚLTIMO', c.x + 200, c.y + 2, 12, INK, 'center', false); }
        if (f.empty) {
          ctx.globalAlpha = 0.35; ctx.save(); ctx.translate(c.x + 70, c.y + 92); ctx.scale(0.9, 0.9);
          CB.drawCell(ctx, CB.skinById('neutrofilo'), 0, 0, { t, dir: 1, mood: 'sleepy', aimX: 1, aimY: 0, squash: 1 }); ctx.restore(); ctx.globalAlpha = 1;
          A.text(ctx, '— VACÍO —', c.x + c.w / 2 + 20, c.y + 52, 26, '#8a7a60', 'center', false, 'title');
          A.text(ctx, sel ? (CB.Input.lastDevice === 'touch' ? 'Toca para empezar una partida nueva' : 'Pulsa SALTO para empezar una partida nueva') : 'Partida nueva', c.x + c.w / 2 + 20, c.y + 84, 14, '#5a4632', 'center', false);
        } else {
          // retrato de tu célula
          ctx.save(); ctx.translate(c.x + 70, c.y + 96); ctx.scale(0.95, 0.95);
          CB.drawCell(ctx, CB.skinById(f.skin), 0, 0, { t: t + i, dir: 1, run: sel, mood: 'grin', aimX: 1, aimY: -0.3, squash: 1 + (sel ? Math.sin(t * 10) * 0.04 : 0) }); ctx.restore();
          A.text(ctx, f.island || 'Archipiélago', c.x + 140, c.y + 34, 20, '#c8322b', 'left', false, 'title');
          A.text(ctx, '⚡ ' + f.atp + ' ATP     👤 ' + f.skins + '/' + CB.SKINS.length + ' personajes     👑 ' + f.bosses + (f.bosses === 1 ? ' jefe' : ' jefes') + (f.covid ? '     🦠 COVID-19 ✔' : ''), c.x + 140, c.y + 62, 14, INK, 'left', false);
          A.text(ctx, '⏱ ' + fmtTime(f.playTime) + '     💾 Guardado: ' + fmtDate(f.savedAt), c.x + 140, c.y + 88, 13, '#5a4632', 'left', false);
          // porcentaje completado
          const px = c.x + c.w - 150;
          A.text(ctx, f.pct + '%', px + 62, c.y + 58, 34, f.pct >= 100 ? '#2e7d4a' : INK, 'center', false, 'title');
          ctx.fillStyle = 'rgba(26,16,8,0.2)'; A.roundRect(ctx, px, c.y + 82, 124, 12, 6); ctx.fill();
          ctx.fillStyle = f.pct >= 100 ? '#3fbf6a' : '#ffd84a'; A.roundRect(ctx, px, c.y + 82, Math.max(12, 124 * f.pct / 100), 12, 6); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; A.roundRect(ctx, px, c.y + 82, 124, 12, 6); ctx.stroke();
          // papelera
          const tr = this.trash(i); ctx.fillStyle = '#f6ead0'; A.roundRect(ctx, tr.x, tr.y, tr.w, tr.h, 8); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
          A.text(ctx, '🗑', tr.x + tr.w / 2, tr.y + tr.h / 2 + 1, 18, INK, 'center', false);
        }
        ctx.restore();
      });
      const kb = CB.Input.lastDevice !== 'touch';
      A.text(ctx, kb ? '↑ ↓ elegir   ·   SALTO / Enter: jugar   ·   EX: borrar archivo   ·   Esc: volver' : 'Toca un archivo para jugar   ·   🗑 borra el archivo', W / 2, H - 22, 14, INK, 'center', false);
      A.text(ctx, '💾 Tu progreso se guarda automáticamente en el archivo que elijas', W / 2, H - 46, 13, '#5a4632', 'center', false);
      if (this.confirm) {
        ctx.fillStyle = 'rgba(20,10,4,0.6)'; ctx.fillRect(0, 0, W, H);
        A.panel(ctx, W / 2 - 230, 186, 460, 220, '#fff6e0', 16);
        A.text(ctx, '¿Borrar el Archivo ' + (this.confirm.i + 1) + '?', W / 2, 222, 26, '#c8322b', 'center', false, 'title');
        A.text(ctx, 'Se perderá todo su progreso (' + this.info[this.confirm.i].pct + '%).', W / 2, 254, 15, INK, 'center', false);
        this.confirm.menu.draw(ctx);
      }
      if (this.msg) { A.panel(ctx, W / 2 - 160, H / 2 - 24, 320, 48, '#2e5e8a', 12); A.text(ctx, this.msg.s, W / 2, H / 2, 18, '#fff6e0', 'center', false); }
    }
  }
  CB.FileSelectScene = FileSelectScene;
})(window.CB);
