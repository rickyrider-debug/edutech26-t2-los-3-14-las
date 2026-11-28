// Configuración general (audio, video, táctil, datos de partida) y CONFIGURACIÓN DE CONTROLES.
(function (CB) {
  const U = CB.U, W = CB.W, H = CB.H;

  // Diálogo HTML (para escribir/pegar códigos de partida y elegir archivos)
  CB.Dialog = {
    open(html, onReady) {
      const d = document.getElementById('dialog');
      d.innerHTML = '<div class="dlg">' + html + '</div>'; d.classList.add('show');
      CB.Dialog.isOpen = true;
      if (onReady) onReady(d);
    },
    close() { const d = document.getElementById('dialog'); d.classList.remove('show'); d.innerHTML = ''; CB.Dialog.isOpen = false; }
  };

  class SettingsScene {
    constructor(back) { this.back = back; this.sel = 0; this.scroll = 0; this.touch = false; this.msg = null; }
    enter() { CB.Audio.play('map'); }
    items() {
      const o = CB.Save.data.opts, pct = (v) => Math.round(v * 100) + '%';
      const yn = (b) => (b ? 'Sí' : 'No');
      return [
        { label: 'Volumen de la música', val: pct(o.music), adj: (d) => { o.music = U.clamp(Math.round((o.music + d * 0.1) * 10) / 10, 0, 1); CB.Audio.setVol(); } },
        { label: 'Volumen de efectos', val: pct(o.sfx), adj: (d) => { o.sfx = U.clamp(Math.round((o.sfx + d * 0.1) * 10) / 10, 0, 1); CB.Audio.setVol(); CB.Audio.sfx('coin'); } },
        { label: '▶ ESTILO CARICATURESCO Y ENTORNO', val: CB.Toon.PRESET_NAMES[CB.Toon.cfg().preset], act: () => CB.Engine.go(() => new StyleScene(() => new SettingsScene(this.back))) },
        { label: 'Filtro de película antigua', val: yn(o.filter), adj: () => { o.filter = !o.filter; CB.applyFilter(); } },
        { label: 'Temblor de cámara', val: yn(o.shake), adj: () => { o.shake = !o.shake; } },
        (() => { const cls = CB.Accounts && CB.Accounts.isStudent() && CB.Accounts.current().cls; return { label: '📚 Preguntas de repaso (tras cada enfermedad)', val: cls ? 'Sí (las pide tu clase)' : yn(o.quiz !== false), adj: () => { if (cls) { this.flash('Tu profesor las pide: cuentan para tu nota.'); return; } o.quiz = o.quiz === false; } }; })(),
        { label: 'Calidad gráfica', val: { auto: 'Automática', alta: 'Alta', media: 'Gama media (30 FPS)', baja: 'Baja (rendimiento)' }[o.quality] || 'Automática', adj: (d) => { const q = ['auto', 'alta', 'media', 'baja']; o.quality = q[(Math.max(0, q.indexOf(o.quality)) + (d || 1) + q.length) % q.length]; o.qualityChosen = true; CB.Engine.lowPerf = false; CB.Engine.resize(); } },
        { label: 'Controles táctiles', val: { auto: 'Automático', on: 'Siempre', off: 'Nunca' }[o.touch], adj: (d) => { const q = ['auto', 'on', 'off']; o.touch = q[(q.indexOf(o.touch) + (d || 1) + 3) % 3]; } },
        { label: 'Joystick táctil', val: (o.joy || 'free') === 'free' ? 'Libre (sigue tu dedo)' : 'Fijo', adj: () => { o.joy = (o.joy || 'free') === 'free' ? 'fixed' : 'free'; CB.Touch.applyLayout(); } },
        { label: '▶ CONFIGURACIÓN DE CONTROLES', act: () => CB.Engine.go(() => new ControlsScene(() => new SettingsScene(this.back))) },
        { label: '▶ Ajustar posición de controles táctiles', act: () => { CB.Touch.edit(true); this.editing = true; } },
        { label: '▶ Pantalla completa', act: () => { try { const el = document.documentElement; if (!document.fullscreenElement) (el.requestFullscreen || el.webkitRequestFullscreen).call(el).catch(() => this.flash('Pantalla completa no disponible aquí')); else document.exitFullscreen(); } catch (e) { this.flash('Pantalla completa no disponible aquí'); } } },
        { label: '▶ Exportar partida', act: () => this.exportSave() },
        { label: '▶ Importar partida', act: () => this.importSave() },
        { label: '▶ Introducir código', val: CB.Save.data.cheatUsed ? 'Activo: jajalol' : '', act: () => this.enterCode() },
        { label: 'Modo prueba: desbloquear todo', val: yn(o.debugUnlock), adj: () => { o.debugUnlock = !o.debugUnlock; } },
        { label: '▶ Borrar progreso de este archivo', act: () => this.confirmReset() }
      ];
    }
    flash(s) { this.msg = { s, t: 2.5 }; }
    onTouchEditDone() { this.editing = false; this.flash('Posición de controles táctiles guardada'); }
    exportSave() {
      CB.Save.save();
      const code = CB.Save.exportCode();
      CB.Dialog.open(`<h2>Exportar partida</h2><p>Copia este código y guárdalo. Puedes pegarlo en otro dispositivo o navegador con «Importar partida».</p>
        <textarea id="dlg-code" readonly>${code}</textarea>
        <div class="row"><button id="dlg-copy">Copiar código</button><button id="dlg-close">Cerrar</button></div><p id="dlg-msg"></p>`, (d) => {
        d.querySelector('#dlg-copy').onclick = () => {
          const ta = d.querySelector('#dlg-code'); ta.select();
          const ok = () => (d.querySelector('#dlg-msg').textContent = '¡Copiado!');
          try { navigator.clipboard.writeText(code).then(ok, () => { document.execCommand('copy'); ok(); }); } catch (e) { try { document.execCommand('copy'); ok(); } catch (e2) { d.querySelector('#dlg-msg').textContent = 'Selecciona el texto y cópialo manualmente.'; } }
        };
        d.querySelector('#dlg-close').onclick = () => CB.Dialog.close();
      });
    }
    importSave() {
      CB.Dialog.open(`<h2>Importar partida</h2><p>Pega aquí un código de CELLBOUND o elige un archivo .txt que lo contenga. Reemplazará el progreso actual.</p>
        <textarea id="dlg-code" placeholder="CELLBOUND1:..."></textarea>
        <input type="file" id="dlg-file" accept=".txt,text/plain">
        <div class="row"><button id="dlg-ok">Importar</button><button id="dlg-close">Cancelar</button></div><p id="dlg-msg"></p>`, (d) => {
        d.querySelector('#dlg-file').onchange = (e) => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { d.querySelector('#dlg-code').value = String(r.result).trim(); }; r.readAsText(f); };
        d.querySelector('#dlg-ok').onclick = () => {
          try { CB.Save.importCode(d.querySelector('#dlg-code').value); CB.Dialog.close(); CB.Audio.setVol(); CB.applyFilter(); CB.Touch.applyLayout(); this.flash('¡Partida importada!'); CB.Audio.sfx('unlock'); }
          catch (err) { d.querySelector('#dlg-msg').textContent = err.message; CB.Audio.sfx('deny'); }
        };
        d.querySelector('#dlg-close').onclick = () => CB.Dialog.close();
      });
    }
    // Códigos secretos: se escriben aquí (en el teléfono sale el teclado de pantalla)
    enterCode() {
      const active = CB.Save.data.cheatUsed;
      CB.Dialog.open(`<h2>🔑 Introducir código</h2><p>Escribe un código secreto de CELLBOUND y pulsa «Canjear».${active ? ' <b>Ahora mismo tienes activo «jajalol»</b>: si lo vuelves a canjear, todo vuelve a como estaba.' : ''}</p>
        <input type="text" id="dlg-cheat" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Código…" style="width:100%;font-size:1.3em;padding:.4em;box-sizing:border-box">
        <div class="row"><button id="dlg-ok">Canjear</button><button id="dlg-close">Cerrar</button></div><p id="dlg-msg"></p>`, (d) => {
        const inp = d.querySelector('#dlg-cheat'), msg = d.querySelector('#dlg-msg');
        const go = () => { const r = CB.redeemCode(inp.value); msg.textContent = r.msg; if (r.ok) { inp.value = ''; setTimeout(() => { if (CB.Dialog.isOpen) CB.Dialog.close(); this.flash(r.msg); }, 700); } };
        d.querySelector('#dlg-ok').onclick = go;
        inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') go(); });
        d.querySelector('#dlg-close').onclick = () => CB.Dialog.close();
        setTimeout(() => { try { inp.focus(); } catch (e) {} }, 50);
      });
    }
    confirmReset() {
      CB.Dialog.open(`<h2>¿Borrar todo el progreso?</h2><p>Se perderán niveles, ATP, skins y enciclopedia. La configuración de controles se mantiene. Esta acción no se puede deshacer (salvo que hayas exportado tu partida).</p>
        <div class="row"><button id="dlg-ok" class="danger">Sí, borrar</button><button id="dlg-close">Cancelar</button></div>`, (d) => {
        d.querySelector('#dlg-ok').onclick = () => { CB.Save.reset(); CB.Dialog.close(); this.flash('Progreso borrado'); };
        d.querySelector('#dlg-close').onclick = () => CB.Dialog.close();
      });
    }
    rowRect(i) { return { x: 150, y: 72 + i * 26, w: 660, h: 24 }; }
    update(dt) {
      if (this.msg) { this.msg.t -= dt; if (this.msg.t <= 0) this.msg = null; }
      if (CB.Dialog.isOpen || this.editing) return;
      const I = CB.Input, its = this.items();
      if (I.hit('up')) { this.sel = (this.sel + its.length - 1) % its.length; CB.Audio.sfx('select'); }
      if (I.hit('down')) { this.sel = (this.sel + 1) % its.length; CB.Audio.sfx('select'); }
      const it = its[this.sel];
      if (it.adj && (I.hit('left') || I.hit('right'))) { it.adj(I.hit('left') ? -1 : 1); CB.Save.save(); CB.Audio.sfx('select'); }
      if (I.hit('confirm')) { CB.Audio.sfx('confirm'); if (it.act) it.act(); else if (it.adj) { it.adj(1); CB.Save.save(); } }
      if (I.hit('back')) { CB.Save.save(); CB.Audio.sfx('back'); CB.Engine.go(this.back); }
    }
    onPointer(x, y, type) {
      if (type !== 'down' || CB.Dialog.isOpen || this.editing) return;
      if (CB.hitBack(x, y)) { CB.Save.save(); CB.Audio.sfx('back'); CB.Engine.go(this.back); return; }
      this.items().forEach((it, i) => {
        if (!CB.inRect(x, y, this.rowRect(i))) return;
        this.sel = i; CB.Audio.sfx('confirm');
        if (it.act) it.act(); else if (it.adj) { it.adj(x < this.rowRect(i).x + 520 ? 1 : 1); CB.Save.save(); }
      });
    }
    draw(ctx) {
      const A = CB.Art;
      CB.drawMenuBg(ctx, '#9fb8c8', '#b2c8d6');
      CB.drawBack(ctx);
      A.text(ctx, 'CONFIGURACIÓN', W / 2, 36, 32, '#fff6e0', 'center', A.INK, 'title', 6);
      A.panel(ctx, 136, 66, 688, 456, '#fff6e0', 14);
      this.items().forEach((it, i) => {
        const r = this.rowRect(i), sel = i === this.sel;
        if (sel) { ctx.fillStyle = '#ffd84a'; A.roundRect(ctx, r.x, r.y, r.w, r.h, 6); ctx.fill(); }
        A.text(ctx, it.label, r.x + 12, r.y + r.h / 2 + 1, 16, /CONTROLES|ESTILO/.test(it.label) ? '#c8322b' : A.INK, 'left', false);
        if (it.val != null) A.text(ctx, (it.adj ? '◀ ' : '') + it.val + (it.adj ? ' ▶' : ''), r.x + r.w - 12, r.y + r.h / 2 + 1, 16, '#2e5e8a', 'right', false);
      });
      if (this.editing) { ctx.fillStyle = 'rgba(20,10,4,0.55)'; ctx.fillRect(0, 0, W, H); A.text(ctx, 'Arrastra los controles a donde prefieras', W / 2, 60, 22, '#fff6e0'); }
      if (this.msg) { A.panel(ctx, W / 2 - 230, H - 70, 460, 44, '#2e5e8a', 10); A.text(ctx, this.msg.s, W / 2, H - 48, 17, '#fff6e0', 'center', false); }
    }
  }

  // ---------- ESTILO CARICATURESCO Y ENTORNO (con vista previa en vivo) ----------
  const STYLE_ROWS = [
    { flag: 'preset', label: 'Estilo general', desc: 'Elige un estilo completo. «¡Caricatura total!» activa todo; «Clásico» es el juego de siempre; «Sobrio» calma el fondo para quien se marea con el movimiento.' },
    { flag: 'beat', label: '♪ El escenario baila al ritmo', desc: 'Como en los dibujos de los años 30: el decorado, los enemigos, los habitantes y tu célula (cuando está quieta) rebotan y se balancean al compás de la música.' },
    { flag: 'faces', label: '👀 Caras en el entorno', desc: 'Las rocas, las plataformas y el decorado tienen ojitos que te siguen con la mirada y parpadean.' },
    { flag: 'squash', label: '↕ Estirar y aplastar exagerado', desc: 'Tu célula se estira más al saltar, se aplasta más al caer y rebota al correr: animación de goma (rubber hose) al máximo.' },
    { flag: 'words', label: '💥 Onomatopeyas de historieta', desc: 'Aparecen «¡PUM!», «¡ZAS!», «¡PLING!», «¡KA-BOOM!» al derrotar enemigos, hacer parry y lanzar el EX o el Súper.' },
    { flag: 'react', label: '🌿 El entorno reacciona al pasar', desc: 'Las plantas y el decorado se sacuden cuando pasas cerca, las plataformas se hunden al pisarlas y los aterrizajes levantan polvo.' },
    { flag: 'lines', label: '»» Líneas de velocidad y estelas', desc: 'Líneas de velocidad al correr y estelas más largas en el esquive.' },
    { flag: 'calm', label: '🐢 Menos movimiento de fondo', desc: 'Modo tranquilo: el fondo se mueve más despacio, sin partículas flotantes ni destellos de latido. Recomendado si el movimiento te marea.' },
    { flag: 'back', label: '◀ Guardar y volver', desc: 'Los cambios se guardan solos y se aplican en niveles, rutas de vuelo y el mundo 2.5D de las islas.' }
  ];
  class StyleScene {
    constructor(back) { this.back = back; this.sel = 0; this.touch = false; this.pv = null; this.pvT = 0; this.k = 0; }
    get player() { return this.pv && this.pv.player; } // para que el entorno de la vista previa mire al personaje
    enter() { CB.Audio.play('map'); this.makePreview(); }
    // Vista previa: una clase de la Academia jugada sola por un "bot", con el estilo elegido
    makePreview() {
      const A = CB.Audio, keep = [A.play, A.sfx, A.stop], lastIsl = CB.Save.data.lastIsland;
      A.play = A.sfx = A.stop = () => {};
      try { const L = CB.LevelScene.create({ id: 'tu2', mode: 'normal' }); L.enter(); L.drawHUD = () => {}; this.pv = L; this.pvT = 0; for (let i = 0; i < 130; i++) this.stepPreview(1 / 60); }
      catch (e) { this.pv = null; }
      finally { [A.play, A.sfx, A.stop] = keep; CB.Save.data.lastIsland = lastIsl; }
    }
    stepPreview(dt) {
      const L = this.pv; if (!L) return;
      const I = CB.Input, A = CB.Audio, P = L.player, st = L.curStation(), k = this.k++;
      const down = {}, hit = {};
      if (st && st.id === 'shoot') { down.right = P.x < st.x + 250; down.shoot = !!st.started; }
      else if (st && st.id === 'aimup') { const e = st.ens.find((x) => !x.dead); down.shoot = down.up = true; if (e) { down.right = e.x > P.x + 6; down.left = e.x < P.x - 6; } }
      else down.right = true;
      if (k % 100 === 0 && P.onGround) hit.jump = true; if (k % 100 < 18) down.jump = true;
      if (k % 150 === 75) hit.dash = true;
      const od = I.down, oh = I.hit, oa = I.autofire, keep = [A.play, A.sfx, A.stop];
      I.down = (a) => !!down[a]; I.hit = (a) => !!hit[a]; I.autofire = false; A.play = A.sfx = A.stop = () => {};
      try { L.update(dt); } finally { I.down = od; I.hit = oh; I.autofire = oa; [A.play, A.sfx, A.stop] = keep; }
      this.pvT += dt;
      if (this.pvT > 16 || L.state !== 'play' && L.state !== 'intro' || (L.tstations[1] && L.tstations[1].done)) this.makePreview();
    }
    val(flag) {
      const c = CB.Toon.cfg();
      if (flag === 'preset') return CB.Toon.PRESET_NAMES[c.preset];
      if (flag === 'back') return null;
      return c[flag] ? 'Sí' : 'No';
    }
    change(flag, d) {
      if (flag === 'back') { CB.Save.save(); CB.Audio.sfx('back'); CB.Engine.go(this.back); return; }
      if (flag === 'preset') { const ps = ['sobrio', 'clasico', 'caricatura'], cur = ps.indexOf(CB.Toon.cfg().preset); CB.Toon.setPreset(ps[((cur < 0 ? 1 : cur) + (d || 1) + 3) % 3]); }
      else CB.Toon.toggle(flag);
      CB.Save.save(); CB.Audio.sfx('select');
      if (CB.Toon.on('words')) CB.Toon.word(W - 240, 200, 'kill', true);
    }
    rowRect(i) { return { x: 30, y: 80 + i * 36, w: 430, h: 32 }; }
    presetRect(i) { return { x: 486 + i * 156, y: 368, w: 146, h: 118 }; }
    update(dt) {
      this.stepPreview(dt || 1 / 60);
      const I = CB.Input;
      if (I.hit('up')) { this.sel = (this.sel + STYLE_ROWS.length - 1) % STYLE_ROWS.length; CB.Audio.sfx('select'); }
      if (I.hit('down')) { this.sel = (this.sel + 1) % STYLE_ROWS.length; CB.Audio.sfx('select'); }
      const f = STYLE_ROWS[this.sel].flag;
      if (f !== 'back' && (I.hit('left') || I.hit('right'))) this.change(f, I.hit('left') ? -1 : 1);
      if (I.hit('confirm') || I.hit('jump')) this.change(f, 1);
      if (I.hit('back')) { CB.Save.save(); CB.Audio.sfx('back'); CB.Engine.go(this.back); }
    }
    onPointer(x, y, type) {
      if (type !== 'down') return;
      if (CB.hitBack(x, y)) { CB.Save.save(); CB.Audio.sfx('back'); CB.Engine.go(this.back); return; }
      for (let i = 0; i < STYLE_ROWS.length; i++) if (CB.inRect(x, y, this.rowRect(i))) { this.sel = i; this.change(STYLE_ROWS[i].flag, 1); return; }
      ['sobrio', 'clasico', 'caricatura'].forEach((p, i) => { if (CB.inRect(x, y, this.presetRect(i))) { CB.Toon.setPreset(p); CB.Save.save(); CB.Audio.sfx('confirm'); this.sel = 0; } });
    }
    draw(ctx) {
      const A = CB.Art, t = CB.time, c = CB.Toon.cfg();
      CB.drawMenuBg(ctx, '#e8b4a0', '#f0c8b6');
      CB.drawBack(ctx);
      A.text(ctx, 'ESTILO CARICATURESCO', W / 2 + 70, 34, 30, '#fff6e0', 'center', A.INK, 'title', 6);
      // opciones
      A.panel(ctx, 16, 66, 458, 456, '#fff6e0', 14);
      STYLE_ROWS.forEach((r, i) => {
        const rr = this.rowRect(i), sel = i === this.sel;
        if (sel) { ctx.fillStyle = '#ffd84a'; A.roundRect(ctx, rr.x, rr.y, rr.w, rr.h, 6); ctx.fill(); }
        A.text(ctx, r.label, rr.x + 10, rr.y + rr.h / 2 + 1, 15, r.flag === 'preset' ? '#c8322b' : A.INK, 'left', false);
        const v = this.val(r.flag);
        if (v != null) A.text(ctx, (r.flag === 'preset' ? '◀ ' : '') + v + (r.flag === 'preset' ? ' ▶' : ''), rr.x + rr.w - 10, rr.y + rr.h / 2 + 1, 14, v === 'No' ? '#8a8073' : '#2e5e8a', 'right', false);
      });
      ctx.fillStyle = '#f3dcbc'; A.roundRect(ctx, 28, 410, 434, 102, 10); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 2; ctx.stroke();
      A.wrap(ctx, STYLE_ROWS[this.sel].desc, 40, 424, 410, 14, A.INK, 18);
      // vista previa en vivo
      const pr = { x: 486, y: 66, w: 458, h: 258 };
      A.panel(ctx, pr.x - 6, pr.y - 6, pr.w + 12, pr.h + 34, '#3a2214', 12);
      if (this.pv) {
        ctx.save(); ctx.beginPath(); ctx.rect(pr.x, pr.y, pr.w, pr.h); ctx.clip(); ctx.translate(pr.x, pr.y); ctx.scale(pr.w / W, pr.h / H);
        try { this.pv.draw(ctx); } catch (e) { /* la vista previa es opcional */ }
        ctx.restore();
      }
      ctx.strokeStyle = A.INK; ctx.lineWidth = 3; ctx.strokeRect(pr.x, pr.y, pr.w, pr.h);
      A.text(ctx, '● VISTA PREVIA EN VIVO', pr.x + 8, pr.y + pr.h + 14, 13, '#e8574a', 'left', false);
      A.text(ctx, CB.Toon.PRESET_NAMES[c.preset], pr.x + pr.w - 8, pr.y + pr.h + 14, 13, '#fff6e0', 'right', false);
      // tarjetas de estilos predefinidos
      ['sobrio', 'clasico', 'caricatura'].forEach((p, i) => {
        const r = this.presetRect(i), on = c.preset === p;
        A.panel(ctx, r.x, r.y, r.w, r.h, on ? '#ffd84a' : '#fff6e0', 12);
        const sk = CB.skinById(CB.Save.data.skin), b = CB.Toon.beat().k;
        const sq = p === 'caricatura' ? 1 + Math.sin(t * 7) * 0.16 : p === 'clasico' ? 1 + Math.sin(t * 4) * 0.04 : 1;
        ctx.save(); ctx.translate(r.x + r.w / 2, r.y + 84);
        if (p === 'caricatura') { ctx.rotate(Math.sin(t * 5) * 0.12); CB.Art.star(ctx, 0, -26, 40 + b * 6, 26, 12, '#ff9ec7'); }
        ctx.scale(0.95, 0.95); CB.drawCell(ctx, sk, 0, 0, { t: p === 'sobrio' ? t * 0.3 : t, dir: 1, mood: p === 'caricatura' ? 'grin' : 'happy', squash: sq, run: p === 'caricatura', ph: t * 12 });
        ctx.restore();
        A.text(ctx, ['Sobrio', 'Clásico', '¡Caricatura!'][i], r.x + r.w / 2, r.y + 100, 14, on ? '#c8322b' : A.INK, 'center', false);
        if (on) A.text(ctx, '✔', r.x + r.w - 14, r.y + 14, 16, '#2e7d32', 'center', false);
      });
      A.text(ctx, '◀ ▶ cambiar · SALTO activar · toca una tarjeta para un estilo completo', W / 2, 532, 11, '#fff6e0', 'center', A.INK);
    }
  }
  CB.StyleScene = StyleScene;

  // ---------- CONFIGURACIÓN DE CONTROLES ----------
  class ControlsScene {
    constructor(back) { this.back = back; this.row = 0; this.col = 0; this.touch = false; this.capturing = null; this.msg = null; }
    enter() { this.backup = JSON.parse(JSON.stringify(CB.Save.data.controls)); CB.Audio.play('map'); }
    cols() { return ['kb0', 'kb1', 'pad']; }
    bottom() { return [{ label: 'Guardar', act: () => this.save() }, { label: 'Predeterminados', act: () => this.defaults() }, { label: 'Cancelar', act: () => this.cancel() }]; }
    flash(s) { this.msg = { s, t: 2.5 }; }
    save() { CB.Save.save(); CB.Audio.sfx('unlock'); this.flash('Controles guardados'); this.backup = JSON.parse(JSON.stringify(CB.Save.data.controls)); }
    defaults() { const c = CB.Save.data.controls; c.kb = JSON.parse(JSON.stringify(CB.DEFAULT_KB)); c.pad = JSON.parse(JSON.stringify(CB.DEFAULT_PAD)); c.touch = JSON.parse(JSON.stringify(CB.DEFAULT_TOUCH)); c.touchScale = 1; CB.Touch.applyLayout(); this.flash('Predeterminados restaurados (pulsa Guardar para conservarlos)'); CB.Audio.sfx('confirm'); }
    cancel() { CB.Save.data.controls = this.backup; CB.Touch.applyLayout(); CB.Audio.sfx('back'); CB.Engine.go(this.back); }
    startCapture() {
      const a = CB.ACTIONS[this.row].id, col = this.cols()[this.col];
      if (col === 'pad') {
        if (a === 'left' || a === 'right' || a === 'up' || a === 'down') { this.flash('El movimiento usa el stick izquierdo y la cruceta.'); CB.Audio.sfx('deny'); return; }
        if (!CB.Input.padConnected) { this.flash('Conecta un mando para asignar sus botones.'); CB.Audio.sfx('deny'); return; }
        this.capturing = { a, col }; CB.Input.captureNext('pad', (b) => this.assignPad(a, b));
      } else {
        this.capturing = { a, col }; CB.Input.captureNext('kb', (code) => this.assignKey(a, col === 'kb0' ? 0 : 1, code));
      }
      CB.Audio.sfx('select');
    }
    assignKey(a, slot, code) {
      this.capturing = null;
      if (code === 'Escape' && a !== 'pause') { this.flash('Cancelado'); return; }
      const kb = CB.Save.data.controls.kb;
      for (const k in kb) kb[k] = (kb[k] || []).filter((c) => c !== code); // quita duplicados
      const arr = kb[a] || (kb[a] = []);
      arr[slot] = code; kb[a] = arr.filter(Boolean);
      CB.Audio.sfx('confirm'); this.flash(CB.ACTIONS.find((x) => x.id === a).name + ' → ' + CB.keyName(code) + ' (prueba y luego Guarda)');
    }
    assignPad(a, b) {
      this.capturing = null;
      const pad = CB.Save.data.controls.pad;
      for (const k in pad) pad[k] = (pad[k] || []).filter((x) => x !== b);
      pad[a] = [b];
      CB.Audio.sfx('confirm'); this.flash(CB.ACTIONS.find((x) => x.id === a).name + ' → ' + CB.PAD_NAMES[CB.Input.padType][b]);
    }
    update(dt) {
      if (this.msg) { this.msg.t -= dt; if (this.msg.t <= 0) this.msg = null; }
      if (this.capturing) { // esperando tecla/botón: se cancela solo a los 8 s (o tocando la pantalla, para móviles sin teclado)
        this.capT = (this.capT || 0) + dt;
        if (CB.Input.capture == null) this.capturing = null;
        else if (this.capT > 8) this.cancelCapture();
        return;
      }
      this.capT = 0;
      const I = CB.Input, n = CB.ACTIONS.length;
      // navegación por teclas fijas para no perder el control al reasignar
      const k = I.keys, nav = (code) => k[code] && !this.prevKeys[code];
      this.prevKeys = this.prevKeys || {};
      const up = nav('ArrowUp') || (I.padRaw[12] && !this.pp12), down = nav('ArrowDown') || (I.padRaw[13] && !this.pp13), left = nav('ArrowLeft') || (I.padRaw[14] && !this.pp14), right = nav('ArrowRight') || (I.padRaw[15] && !this.pp15);
      this.pp12 = I.padRaw[12]; this.pp13 = I.padRaw[13]; this.pp14 = I.padRaw[14]; this.pp15 = I.padRaw[15];
      if (up) { this.row = (this.row + n) % (n + 1); CB.Audio.sfx('select'); }
      if (down) { this.row = (this.row + 1) % (n + 1); CB.Audio.sfx('select'); }
      if (left) { this.col = (this.col + 2) % 3; CB.Audio.sfx('select'); }
      if (right) { this.col = (this.col + 1) % 3; CB.Audio.sfx('select'); }
      if (nav('Enter') || (I.padRaw[0] && !this.pp0)) { if (this.row < n) this.startCapture(); else this.bottom()[this.col].act(); }
      this.pp0 = I.padRaw[0];
      if (nav('Escape') || nav('Backspace') || (I.padRaw[1] && !this.pp1 && !this.capturing)) this.cancel();
      this.pp1 = I.padRaw[1];
      this.prevKeys = Object.assign({}, k);
    }
    cellRect(r, c) { return { x: 300 + c * 120, y: 84 + r * 31, w: 112, h: 27 }; }
    bottomRect(i) { return { x: 40 + i * 205, y: 478, w: 190, h: 44 }; }
    cancelCapture() { CB.Input.capture = null; this.capturing = null; this.capT = 0; CB.Audio.sfx('back'); this.flash('Cancelado'); }
    onPointer(x, y, type) {
      if (type !== 'down') return;
      if (this.capturing) { this.cancelCapture(); return; } // en móvil/tableta no hay teclado: tocar cancela
      if (CB.hitBack(x, y)) { this.cancel(); return; }
      for (let r = 0; r < CB.ACTIONS.length; r++) for (let c = 0; c < 3; c++) if (CB.inRect(x, y, this.cellRect(r, c))) { this.row = r; this.col = c; this.startCapture(); return; }
      this.bottom().forEach((b, i) => { if (CB.inRect(x, y, this.bottomRect(i))) { this.row = CB.ACTIONS.length; this.col = i; b.act(); } });
      if (CB.inRect(x, y, { x: 670, y: 452, w: 270, h: 70 })) { CB.Touch.edit(true); }
    }
    onTouchEditDone() { this.flash('Posición táctil actualizada (pulsa Guardar)'); }
    draw(ctx) {
      const A = CB.Art, I = CB.Input, c = CB.Save.data.controls;
      CB.drawMenuBg(ctx, '#9fb8c8', '#b2c8d6');
      CB.drawBack(ctx, 'Cancelar');
      A.text(ctx, 'CONFIGURACIÓN DE CONTROLES', W / 2 + 40, 34, 28, '#fff6e0', 'center', A.INK, 'title', 6);
      A.panel(ctx, 20, 60, 640, 410, '#fff6e0', 12);
      A.text(ctx, 'Acción', 40, 74, 14, '#5a4632', 'left', false);
      ['Teclado 1', 'Teclado 2', I.padConnected ? (I.padType === 'ps' ? 'PlayStation' : 'Xbox') : 'Mando'].forEach((h, i) => A.text(ctx, h, 356 + i * 120, 74, 14, '#5a4632', 'center', false));
      CB.ACTIONS.forEach((a, r) => {
        const live = I.down(a.id);
        A.text(ctx, a.name, 40, 98 + r * 31, 15, live ? '#c8322b' : A.INK, 'left', false);
        if (live) { ctx.fillStyle = '#e8574a'; ctx.beginPath(); ctx.arc(30, 98 + r * 31, 5, 0, Math.PI * 2); ctx.fill(); }
        for (let col = 0; col < 3; col++) {
          const rc = this.cellRect(r, col), sel = this.row === r && this.col === col;
          let lab;
          if (col < 2) { const k = (c.kb[a.id] || [])[col]; lab = k ? CB.keyName(k) : '—'; }
          else if (['left', 'right', 'up', 'down'].includes(a.id)) lab = 'Stick / cruceta';
          else { const b = (c.pad[a.id] || [])[0]; lab = b == null ? '—' : CB.PAD_NAMES[I.padType][b]; }
          if (this.capturing && sel) lab = '… pulsa …';
          ctx.fillStyle = sel ? '#ffd84a' : '#f3e7cf'; A.roundRect(ctx, rc.x, rc.y, rc.w, rc.h, 6); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 2; ctx.stroke();
          A.text(ctx, lab, rc.x + rc.w / 2, rc.y + rc.h / 2 + 1, 14, A.INK, 'center', false);
        }
      });
      // Panel de prueba
      A.panel(ctx, 676, 60, 266, 380, '#f6ead0', 12);
      A.text(ctx, 'PRUEBA LOS BOTONES', 809, 82, 16, '#c8322b', 'center', false);
      A.text(ctx, I.padConnected ? '🎮 ' + (I.padType === 'ps' ? 'PlayStation' : 'Xbox') + ' conectado' : '🎮 Sin mando', 809, 104, 13, I.padConnected ? '#2e7d32' : '#8a8073', 'center', false);
      CB.ACTIONS.forEach((a, i) => {
        const x = 700 + (i % 2) * 124, y = 124 + Math.floor(i / 2) * 44, on = I.down(a.id);
        ctx.fillStyle = on ? '#ffd84a' : '#fff6e0'; A.roundRect(ctx, x, y, 116, 36, 8); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 2; ctx.stroke();
        A.text(ctx, a.name.split(' /')[0].slice(0, 14), x + 58, y + 18, 12, A.INK, 'center', false);
      });
      A.text(ctx, 'Sin guardar: los cambios ya funcionan aquí', 809, 410, 11, '#5a4632', 'center', false);
      this.bottom().forEach((b, i) => { const r = this.bottomRect(i); A.button(ctx, r.x, r.y, r.w, r.h, b.label, this.row === CB.ACTIONS.length && this.col === i, { size: 17 }); });
      A.button(ctx, 680, 452, 260, 44, 'Mover controles táctiles', false, { size: 15 });
      A.text(ctx, 'Flechas: moverse · Enter: reasignar · Esc: cancelar', 809, 515, 11, A.INK, 'center', false);
      if (this.capturing) { ctx.fillStyle = 'rgba(20,10,4,0.5)'; ctx.fillRect(0, 0, W, H); A.panel(ctx, W / 2 - 230, H / 2 - 50, 460, 100, '#fff6e0', 14); A.text(ctx, this.capturing.col === 'pad' ? 'Pulsa un botón del mando…' : 'Pulsa una tecla… (Esc cancela)', W / 2, H / 2 - 10, 20, A.INK, 'center', false); A.text(ctx, CB.ACTIONS.find((x) => x.id === this.capturing.a).name, W / 2, H / 2 + 18, 16, '#c8322b', 'center', false); A.text(ctx, 'Toca la pantalla para cancelar · ' + Math.max(1, Math.ceil(8 - (this.capT || 0))) + ' s', W / 2, H / 2 + 38, 12, '#5a4632', 'center', false); }
      if (this.msg) { A.panel(ctx, 250, 12, 620, 40, '#2e5e8a', 10); A.text(ctx, this.msg.s, 560, 33, 15, '#fff6e0', 'center', false); }
    }
  }
  CB.SettingsScene = SettingsScene; CB.ControlsScene = ControlsScene;
})(window.CB);
