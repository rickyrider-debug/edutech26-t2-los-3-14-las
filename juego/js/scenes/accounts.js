// Pantallas de CUENTAS (v2.11): ¿Quién va a jugar? (estudiante / profesor, entrar con el correo),
// PANEL DEL PROFESOR (reglas de la nota, código de clase, lista de notas, exportar) y MI NOTA (estudiante).
(function (CB) {
  const W = CB.W, H = CB.H, TAU = Math.PI * 2;
  const AC = () => CB.Accounts;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Abre un diálogo HTML sin que el teclado mueva el juego por detrás
  const dialog = (html, ready) => CB.Dialog.open(html, (d) => { d.addEventListener('keydown', (e) => e.stopPropagation()); d.addEventListener('keyup', (e) => e.stopPropagation()); if (ready) ready(d); });
  const focus = (el) => setTimeout(() => { try { el.focus(); } catch (e) {} }, 60);
  const copy = (text, ta, msg) => {
    const ok = () => { if (msg) msg.textContent = '¡Copiado! Ya puedes pegarlo y enviarlo.'; };
    try { if (ta) { ta.focus(); ta.select(); } navigator.clipboard.writeText(text).then(ok, () => { try { document.execCommand('copy'); ok(); } catch (e) {} }); } catch (e) { try { document.execCommand('copy'); ok(); } catch (e2) { if (msg) msg.textContent = 'Selecciona el texto y cópialo.'; } }
  };
  const share = (title, text) => { try { if (navigator.share) { navigator.share({ title, text }).catch(() => {}); return true; } } catch (e) {} return false; };
  const gradeCol = (g) => (g.pass ? '#2e7d32' : '#c8322b');
  // birrete de graduación (profesor)
  const capHat = (ctx, x, y, s) => {
    const A = CB.Art; ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#2b2b3a'; ctx.strokeStyle = A.INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(0, -14); ctx.lineTo(34, 0); ctx.lineTo(0, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.rect(-16, 4, 32, 14); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(26, 6); ctx.lineTo(28, 24); ctx.stroke();
    ctx.restore();
  };
  // retrato del profesor: el macrófago con el birrete puesto en la cabeza (en lugar del bombín), no encima de la cara
  let tSkin = null;
  const teacherSkin = () => tSkin || (tSkin = Object.assign({}, CB.skinById('macrofago'), { acc: 'graduate', accCol: '#2b2b3a' }));
  // mochila del estudiante (se dibuja antes que la célula para que quede detrás)
  const backpack = (ctx, x, y, k) => {
    const A = CB.Art; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    ctx.strokeStyle = A.INK; ctx.lineWidth = 2;
    ctx.fillStyle = '#e8574a'; A.roundRect(ctx, -13, -16, 26, 32, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c8322b'; A.roundRect(ctx, -13, -16, 26, 12, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f4a3a0'; A.roundRect(ctx, -9, 3, 18, 9, 3); ctx.fill(); ctx.stroke();
    ctx.restore();
  };

  // ---------- ¿QUIÉN VA A JUGAR? ----------
  class LoginScene {
    constructor(o) { this.o = o || {}; this.sel = 0; this.t = 0; this.touch = false; this.msg = null; this.recent = AC().list().slice(0, 4); }
    enter() { CB.Audio.play('title'); }
    cardRect(i) { return { x: 150 + i * 360, y: 118, w: 300, h: 250 }; }
    chipRect(i) { const n = this.recent.length, w = 205; return { x: W / 2 - (n * w - 10) / 2 + i * w, y: 432, w: 195, h: 46 }; }
    count() { return 2 + this.recent.length; }
    flash(s) { this.msg = { s, t: 3 }; }
    act(i) {
      if (CB.Dialog.isOpen) return;
      CB.Audio.sfx('confirm');
      if (i < 2) return this.ask(i === 0 ? 'student' : 'teacher');
      const u = this.recent[i - 2]; this.ask(u.role, u.email);
    }
    done(role) {
      CB.Dialog.close();
      CB.Audio.sfx('unlock');
      if (role === 'teacher') CB.Engine.go(() => new TeacherScene());
      else CB.Engine.go(() => (this.o.next ? this.o.next() : new CB.FileSelectScene(() => new CB.TitleScene(false))));
    }
    ask(role, email) {
      const T = role === 'teacher';
      dialog(`<h2>${T ? '🍎 Entrar como PROFESOR' : '🎒 Entrar como ESTUDIANTE'}</h2>
        <p>${T ? 'Escribe tu correo y tu PIN de 4 números. <b>Si es tu primera vez</b>, el PIN que escribas será el tuyo: repítelo abajo y anótalo.' : 'Escribe tu correo electrónico. No necesitas contraseña: tu progreso, tu puntaje y tu nota quedan guardados en este dispositivo con tu correo.'}</p>
        <input type="email" id="dlg-mail" autocomplete="email" autocapitalize="off" spellcheck="false" placeholder="nombre@escuela.edu" value="${esc(email || '')}" class="dlg-in">
        ${T ? '<input type="password" id="dlg-pin" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="PIN (4 números)" class="dlg-in"><input type="password" id="dlg-pin2" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="Repite el PIN (solo la primera vez)" class="dlg-in">' : ''}
        <div class="row"><button id="dlg-ok">Entrar</button><button id="dlg-close">Cancelar</button></div><p id="dlg-msg" class="dlg-err"></p>`, (d) => {
        const mail = d.querySelector('#dlg-mail'), pin = d.querySelector('#dlg-pin'), pin2 = d.querySelector('#dlg-pin2'), msg = d.querySelector('#dlg-msg');
        const go = () => {
          if (T && !AC().user(mail.value) && AC().valid(mail.value) && pin2.value !== pin.value) { msg.textContent = 'Es una cuenta nueva: repite el mismo PIN en las dos casillas.'; return; }
          const r = AC().login(mail.value, role, T ? pin.value : null);
          msg.textContent = r.msg; if (!r.ok) { CB.Audio.sfx('deny'); return; }
          this.done(role);
        };
        d.querySelector('#dlg-ok').onclick = go;
        for (const el of [mail, pin, pin2]) if (el) el.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
        d.querySelector('#dlg-close').onclick = () => { CB.Dialog.close(); CB.Audio.sfx('back'); };
        focus(email && pin ? pin : mail);
      });
    }
    update(dt) {
      this.t += dt; if (this.msg && (this.msg.t -= dt) <= 0) this.msg = null;
      if (CB.Dialog.isOpen || this.t < 0.3) return;
      const I = CB.Input, n = this.count();
      if (I.hit('left')) { this.sel = (this.sel + n - 1) % n; CB.Audio.sfx('select'); }
      if (I.hit('right')) { this.sel = (this.sel + 1) % n; CB.Audio.sfx('select'); }
      if (I.hit('down') && this.sel < 2 && this.recent.length) { this.sel = 2; CB.Audio.sfx('select'); }
      if (I.hit('up') && this.sel >= 2) { this.sel = 0; CB.Audio.sfx('select'); }
      if (I.hit('confirm') || I.hit('jump')) this.act(this.sel);
      if (I.hit('back')) { CB.Audio.sfx('back'); CB.Engine.go(() => new CB.TitleScene(false)); }
    }
    onPointer(x, y, type) {
      if (type !== 'down' || CB.Dialog.isOpen) return;
      for (let i = 0; i < 2; i++) if (CB.inRect(x, y, this.cardRect(i))) { this.sel = i; return this.act(i); }
      for (let i = 0; i < this.recent.length; i++) if (CB.inRect(x, y, this.chipRect(i))) { this.sel = 2 + i; return this.act(2 + i); }
    }
    draw(ctx) {
      const A = CB.Art, t = CB.time;
      CB.drawMenuBg(ctx, '#e9a86a', '#f2c08a');
      A.text(ctx, '¿QUIÉN VA A JUGAR?', W / 2, 54, 40, '#fff6e0', 'center', A.INK, 'title', 8);
      A.text(ctx, 'Entra con tu correo electrónico', W / 2, 92, 16, A.INK, 'center', false);
      [['ESTUDIANTE', 'Juega, responde y gana puntaje', '#7fc8f8'], ['PROFESOR', 'Elige cómo se califica y ve las notas', '#ffd84a']].forEach(([name, desc, col], i) => {
        const r = this.cardRect(i), sel = this.sel === i, bob = sel ? Math.sin(t * 6) * 3 : 0;
        ctx.save(); ctx.translate(0, bob);
        A.panel(ctx, r.x, r.y, r.w, r.h, sel ? col : '#fff6e0', 16);
        // retrato: pose de reposo con la cara despejada (antes apuntaban hacia arriba y el guante tapaba la cara)
        const K = 1.7, cx = r.x + r.w / 2, base = r.y + 152, dir = i === 0 ? 1 : -1;
        ctx.fillStyle = 'rgba(26,16,8,0.16)'; ctx.beginPath(); ctx.ellipse(cx, base + 2, 52, 10, 0, 0, TAU); ctx.fill();
        if (i === 0) backpack(ctx, cx - dir * 34, base - 46 * K + 6, K); // la mochila va a la espalda, detrás del cuerpo
        ctx.save(); ctx.translate(cx, base); ctx.scale(K, K);
        // brazo delantero: junto al cuerpo en reposo; al elegir la tarjeta, gesto de «¡aquí estoy!» hacia fuera, por debajo de la cara
        CB.drawCell(ctx, i === 0 ? CB.skinById('neutrofilo') : teacherSkin(), 0, 0, { t: t + i, dir, mood: sel ? 'grin' : 'happy', aimX: dir * (sel ? 1 : 0.5), aimY: sel ? 0.25 : 1, squash: 1 + Math.sin(t * 5 + i) * 0.03 });
        ctx.restore();
        A.text(ctx, name, r.x + r.w / 2, r.y + 196, 28, A.INK, 'center', false, 'title');
        A.text(ctx, desc, r.x + r.w / 2, r.y + 226, 14, '#5a4632', 'center', false);
        if (sel) A.glove(ctx, r.x - 22, r.y + r.h / 2, 13, Math.sin(t * 8) * 0.15, '#fff');
        ctx.restore();
      });
      if (this.recent.length) {
        A.text(ctx, 'Cuentas en este dispositivo:', W / 2, 410, 15, A.INK, 'center', false);
        this.recent.forEach((u, i) => {
          const r = this.chipRect(i), sel = this.sel === 2 + i;
          A.panel(ctx, r.x, r.y, r.w, r.h, sel ? '#ffd84a' : '#fff6e0', 10);
          let s = (u.role === 'teacher' ? '🍎 ' : '🎒 ') + u.email, size = 14; ctx.font = A.font(size); while (ctx.measureText(s).width > r.w - 16 && s.length > 8) s = s.slice(0, -2);
          if (s !== (u.role === 'teacher' ? '🍎 ' : '🎒 ') + u.email) s += '…';
          A.text(ctx, s, r.x + r.w / 2, r.y + r.h / 2 + 1, size, A.INK, 'center', false);
        });
      } else A.text(ctx, 'Tus datos se guardan solo en este dispositivo.', W / 2, 432, 14, '#5a4632', 'center', false);
      A.text(ctx, '←/→ elegir · Enter / Salto: entrar · Esc: volver', W / 2, H - 22, 12, A.INK, 'center', false);
      if (this.msg) { A.panel(ctx, W / 2 - 250, H - 84, 500, 40, '#2e5e8a', 10); A.text(ctx, this.msg.s, W / 2, H - 63, 15, '#fff6e0', 'center', false); }
    }
  }

  // ---------- PANEL DEL PROFESOR ----------
  class TeacherScene {
    constructor() { this.sel = 0; this.t = 0; this.touch = false; this.msg = null; }
    enter() { CB.Audio.play('map'); if (!AC().isTeacher()) CB.Engine.go(() => new LoginScene()); }
    flash(s) { this.msg = { s, t: 3.2 }; }
    rows() {
      const u = AC().current(), c = (u && u.cfg) || Object.assign({}, AC().DEF), S = AC().SCALES, keys = Object.keys(S);
      const set = (k, v) => { c[k] = v; u.cfg = c; AC().save(); this.changed = true; };
      return [
        { label: 'Nombre de la clase', val: c.name, act: () => this.askName() },
        { label: 'Escala de la nota', val: S[c.scale].name, adj: (d) => set('scale', keys[(keys.indexOf(c.scale) + (d || 1) + keys.length) % keys.length]) },
        { label: 'Puntos por acierto', val: '+' + c.plus, adj: (d) => set('plus', Math.max(1, Math.min(100, c.plus + (d || 1) * (c.plus >= 10 ? 5 : 1)))) },
        { label: 'Puntos que resta un error', val: '−' + c.minus, adj: (d) => set('minus', Math.max(0, Math.min(50, c.minus + (d || 1)))) },
        { label: 'Puntaje para la nota máxima', val: c.target + ' pts', adj: (d) => set('target', Math.max(50, Math.min(5000, c.target + (d || 1) * 50))) },
        { label: 'Nota para aprobar', val: AC().passText(c) + ' (' + Math.round(c.pass * 100) + ' %)', adj: (d) => set('pass', Math.max(0.3, Math.min(1, Math.round((c.pass + (d || 1) * 0.05) * 100) / 100))) },
        { label: '📡 Aula en vivo (Wi-Fi)', act: () => CB.Engine.go(() => new ClassroomScene()) },
        { label: '▶ Compartir código de clase', act: () => this.showClassCode() },
        { label: '▶ Agregar nota de un estudiante', act: () => this.addReport() },
        { label: '▶ Ver lista completa de notas', act: () => this.showList() },
        { label: '▶ Exportar lista (Excel / CSV)', act: () => this.exportCsv() },
        { label: '▶ Cambiar PIN', act: () => this.changePin() },
        { label: '▶ Jugar', act: () => CB.Engine.go(() => new CB.FileSelectScene(() => new TeacherScene())) },
        { label: '▶ Cerrar sesión', act: () => { AC().logout(); CB.Audio.sfx('back'); CB.Engine.go(() => new LoginScene()); } }
      ];
    }
    rowRect(i) { return { x: 28, y: 92 + i * 31, w: 452, h: 28 }; }
    askName() {
      const c = AC().cfg();
      dialog(`<h2>Nombre de la clase</h2><p>Aparecerá a tus estudiantes al unirse con el código de clase.</p><input type="text" id="dlg-name" maxlength="40" class="dlg-in" value="${esc(c.name)}">
        <div class="row"><button id="dlg-ok">Guardar</button><button id="dlg-close">Cancelar</button></div>`, (d) => {
        const inp = d.querySelector('#dlg-name');
        const go = () => { const u = AC().current(); u.cfg = Object.assign(AC().cfg(), { name: inp.value.trim().slice(0, 40) || 'Mi clase' }); AC().save(); this.changed = true; CB.Dialog.close(); this.flash('Nombre guardado'); };
        d.querySelector('#dlg-ok').onclick = go; inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
        d.querySelector('#dlg-close').onclick = () => CB.Dialog.close(); focus(inp);
      });
    }
    showClassCode() {
      const code = AC().classCode(), c = AC().cfg(); this.changed = false;
      dialog(`<h2>🏫 Código de clase</h2><p>Envía este código a tus estudiantes. En el juego, cada uno va a <b>Mi nota → Unirme a una clase</b> y lo pega: así su nota usa tus reglas (${esc(AC().SCALES[c.scale].name)}, +${c.plus} por acierto, −${c.minus} por error, ${c.target} pts = nota máxima).</p>
        <p><b>Si cambias las reglas, vuelve a enviar el código.</b> En tu lista, las notas siempre se calculan con tus reglas actuales.</p>${CB.Aula && CB.Aula.address() ? '<p>📡 Incluye la dirección del aula en el Wi-Fi: <b>' + CB.Aula.address() + '</b></p>' : ''}
        <textarea id="dlg-code" readonly>${code}</textarea>
        <div class="row"><button id="dlg-copy">Copiar</button>${navigator.share ? '<button id="dlg-share">Compartir</button>' : ''}<button id="dlg-close">Cerrar</button></div><p id="dlg-msg"></p>`, (d) => {
        const ta = d.querySelector('#dlg-code'), msg = d.querySelector('#dlg-msg');
        d.querySelector('#dlg-copy').onclick = () => copy(code, ta, msg);
        const sh = d.querySelector('#dlg-share'); if (sh) sh.onclick = () => share('Código de clase CELLBOUND', code);
        d.querySelector('#dlg-close').onclick = () => CB.Dialog.close();
      });
    }
    addReport() {
      dialog(`<h2>📥 Agregar nota de un estudiante</h2><p>Pega aquí el código que te envió el estudiante (empieza por <b>CBNOTA1</b>). Puedes pegar varios, uno por línea.</p>
        <textarea id="dlg-code" placeholder="CBNOTA1:..."></textarea>
        <div class="row"><button id="dlg-ok">Agregar</button><button id="dlg-close">Cerrar</button></div><p id="dlg-msg"></p>`, (d) => {
        const ta = d.querySelector('#dlg-code'), msg = d.querySelector('#dlg-msg');
        d.querySelector('#dlg-ok').onclick = () => {
          const codes = ta.value.split(/\s*\n\s*|\s+(?=CBNOTA1:)/).map((s) => s.trim()).filter(Boolean);
          if (!codes.length) { msg.textContent = 'Pega al menos un código.'; return; }
          const out = codes.map((c) => AC().importReport(c)); const good = out.filter((r) => r.ok).length;
          msg.innerHTML = out.map((r) => (r.ok ? '✔ ' : '✘ ') + esc(r.msg)).join('<br>');
          if (good) { CB.Audio.sfx('unlock'); ta.value = ''; } else CB.Audio.sfx('deny');
        };
        d.querySelector('#dlg-close').onclick = () => CB.Dialog.close(); focus(ta);
      });
    }
    showList() {
      const render = (d) => {
        const rows = AC().roster(), cfg = AC().cfg();
        const body = rows.length ? rows.map((r) => `<tr><td>${esc(r.email)}</td><td>${r.score}</td><td>${r.c} / ${r.w}</td><td style="color:${gradeCol(r.grade)}"><b>${esc(r.grade.txt)}</b></td><td>${r.pr}%</td><td><button class="mini" data-e="${esc(r.email)}">Quitar</button></td></tr>`).join('') : '<tr><td colspan="6">Aún no hay notas. Pide a tus estudiantes su código de nota.</td></tr>';
        d.querySelector('#dlg-list').innerHTML = `<table class="dlg-table"><tr><th>Correo</th><th>Puntaje</th><th>✔ / ✘</th><th>Nota (${esc(AC().SCALES[cfg.scale].name)})</th><th>Avance</th><th></th></tr>${body}</table>`;
        d.querySelectorAll('button.mini').forEach((b) => { b.onclick = () => { if (b.dataset.sure) { AC().removeStudent(b.dataset.e); render(d); } else { b.dataset.sure = 1; b.textContent = '¿Seguro?'; } }; });
      };
      dialog(`<h2>📋 Notas de «${esc(AC().cfg().name)}»</h2><div id="dlg-list" class="dlg-scroll"></div><div class="row"><button id="dlg-close">Cerrar</button></div>`, (d) => { render(d); d.querySelector('#dlg-close').onclick = () => CB.Dialog.close(); });
    }
    exportCsv() {
      const csv = '﻿' + AC().csv(), name = 'notas-' + AC().cfg().name.replace(/[^\w-]+/g, '_') + '.csv';
      let saved = false;
      try { if (!window.AndroidApp) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); saved = true; } } catch (e) {}
      dialog(`<h2>📊 Exportar lista</h2><p>${saved ? 'Se descargó <b>' + esc(name) + '</b> (se abre en Excel o Google Sheets). ' : ''}También puedes copiar la tabla y pegarla en una hoja de cálculo.</p><textarea id="dlg-code" readonly>${esc(csv.slice(1))}</textarea>
        <div class="row"><button id="dlg-copy">Copiar tabla</button>${navigator.share ? '<button id="dlg-share">Compartir</button>' : ''}<button id="dlg-close">Cerrar</button></div><p id="dlg-msg"></p>`, (d) => {
        const ta = d.querySelector('#dlg-code'), msg = d.querySelector('#dlg-msg');
        d.querySelector('#dlg-copy').onclick = () => copy(csv.slice(1), ta, msg);
        const sh = d.querySelector('#dlg-share'); if (sh) sh.onclick = () => share('Notas CELLBOUND', csv.slice(1));
        d.querySelector('#dlg-close').onclick = () => CB.Dialog.close();
      });
    }
    changePin() {
      dialog(`<h2>🔒 Cambiar PIN</h2><input type="password" id="dlg-a" inputmode="numeric" maxlength="4" placeholder="PIN actual" class="dlg-in"><input type="password" id="dlg-b" inputmode="numeric" maxlength="4" placeholder="PIN nuevo (4 números)" class="dlg-in">
        <div class="row"><button id="dlg-ok">Cambiar</button><button id="dlg-close">Cancelar</button></div><p id="dlg-msg" class="dlg-err"></p>`, (d) => {
        const a = d.querySelector('#dlg-a'), b = d.querySelector('#dlg-b'), msg = d.querySelector('#dlg-msg');
        d.querySelector('#dlg-ok').onclick = () => { const r = AC().changePin(a.value, b.value); msg.textContent = r.msg; if (r.ok) { setTimeout(() => CB.Dialog.close(), 700); this.flash(r.msg); } };
        d.querySelector('#dlg-close').onclick = () => CB.Dialog.close(); focus(a);
      });
    }
    update(dt) {
      this.t += dt; if (this.msg && (this.msg.t -= dt) <= 0) this.msg = null;
      if (CB.Dialog.isOpen || !AC().isTeacher()) return;
      const I = CB.Input, rs = this.rows(), n = rs.length, it = rs[this.sel];
      if (I.hit('up')) { this.sel = (this.sel + n - 1) % n; CB.Audio.sfx('select'); }
      if (I.hit('down')) { this.sel = (this.sel + 1) % n; CB.Audio.sfx('select'); }
      if (it.adj && (I.hit('left') || I.hit('right'))) { it.adj(I.hit('left') ? -1 : 1); CB.Audio.sfx('select'); }
      if (I.hit('confirm') || I.hit('jump')) { CB.Audio.sfx('confirm'); if (it.act) it.act(); else it.adj(1); }
    }
    onPointer(x, y, type) {
      if (type !== 'down' || CB.Dialog.isOpen) return;
      this.rows().forEach((it, i) => {
        const r = this.rowRect(i); if (!CB.inRect(x, y, r)) return;
        this.sel = i; CB.Audio.sfx('confirm');
        if (it.act) it.act(); else it.adj(x < r.x + r.w - 110 ? 1 : (x < r.x + r.w - 55 ? -1 : 1));
      });
    }
    draw(ctx) {
      const A = CB.Art, t = CB.time, u = AC().current(); if (!u) return;
      const cfg = AC().cfg(), rows = AC().roster();
      CB.drawMenuBg(ctx, '#35573f', '#3d6248');
      A.text(ctx, 'PANEL DEL PROFESOR', 254, 34, 28, '#fff6e0', 'center', A.INK, 'title', 6);
      A.text(ctx, '🍎 ' + AC().email(), 254, 66, 14, '#ffd84a', 'center', false);
      capHat(ctx, 470, 30, 0.8);
      A.panel(ctx, 16, 84, 476, 446, '#fff6e0', 12);
      this.rows().forEach((it, i) => {
        const r = this.rowRect(i), sel = i === this.sel;
        if (sel) { ctx.fillStyle = '#ffd84a'; A.roundRect(ctx, r.x, r.y, r.w, r.h, 6); ctx.fill(); }
        A.text(ctx, it.label, r.x + 10, r.y + r.h / 2 + 1, 15, /Cerrar/.test(it.label) ? '#c8322b' : A.INK, 'left', false);
        if (it.val != null) { let v = (it.adj ? '◀ ' : '') + it.val + (it.adj ? ' ▶' : ''), sz = 15; ctx.font = A.font(sz); while (ctx.measureText(v).width > 200 && sz > 10) { sz--; ctx.font = A.font(sz); } A.text(ctx, v, r.x + r.w - 10, r.y + r.h / 2 + 1, sz, '#2e5e8a', 'right', false); }
      });
      // resumen de la clase
      A.panel(ctx, 504, 84, 440, 446, '#f6ead0', 12);
      A.text(ctx, '🏫 ' + cfg.name, 724, 110, 20, '#c8322b', 'center', false, 'title');
      const totalQ = CB.QUIZ ? CB.allIslands().flatMap((i) => i.order).reduce((a, id) => a + CB.QUIZ.pool(id).length, 0) : 0;
      A.wrap(ctx, 'Acierto +' + cfg.plus + ' · Error −' + cfg.minus + ' · ' + cfg.target + ' pts = nota máxima · Aprueba con ' + AC().passText(cfg) + '. El juego tiene ' + totalQ + ' preguntas: cada una suma solo hasta que se domina.', 522, 124, 404, 14, '#3b2a1e', 17, 'center');
      const avg = rows.length ? rows.reduce((a, r) => a + r.grade.pct, 0) / rows.length : 0, passN = rows.filter((r) => r.grade.pass).length;
      const box = (x, label, val, col) => { A.panel(ctx, x, 172, 132, 62, '#fff6e0', 10); A.text(ctx, val, x + 66, 196, 22, col || A.INK, 'center', false, 'title'); A.text(ctx, label, x + 66, 222, 12, '#5a4632', 'center', false); };
      box(518, 'Estudiantes', String(rows.length));
      box(658, 'Promedio', rows.length ? AC().grade(avg * cfg.target, cfg).txt : '—', '#2e5e8a');
      box(798, 'Aprobados', rows.length ? passN + '/' + rows.length : '—', '#2e7d32');
      const onl = rows.filter((r) => CB.Aula && CB.Aula.online(r)).length;
      if (CB.Aula && CB.Aula.supported()) A.text(ctx, '📡 Conectados ahora: ' + onl + (CB.Aula.serving ? '' : ' (abriendo el aula…)'), 724, 160, 13, onl ? '#2e7d32' : '#5a4632', 'center', false);
      // lista corta
      A.text(ctx, 'Correo', 524, 252, 12, '#5a4632', 'left', false); A.text(ctx, 'Puntaje', 812, 252, 12, '#5a4632', 'right', false); A.text(ctx, 'Nota', 924, 252, 12, '#5a4632', 'right', false);
      if (!rows.length) A.wrap(ctx, 'Aún no hay notas. 1) Comparte el código de clase. 2) Cada estudiante juega y, en «Mi nota», te envía su código de nota. 3) Pégalo en «Agregar nota de un estudiante».', 530, 280, 388, 15, '#5a4632', 19, 'center');
      rows.slice(0, 11).forEach((r, i) => {
        const y = 270 + i * 22; if (i % 2) { ctx.fillStyle = 'rgba(0,0,0,0.05)'; ctx.fillRect(516, y - 10, 416, 21); }
        let e = r.email; ctx.font = A.font(13); while (ctx.measureText(e).width > 240 && e.length > 6) e = e.slice(0, -2); if (e !== r.email) e += '…';
        if (CB.Aula && r.seen) { ctx.fillStyle = CB.Aula.online(r) ? '#2e7d32' : '#b9ab95'; ctx.beginPath(); ctx.arc(518, y + 1, 4, 0, TAU); ctx.fill(); }
        A.text(ctx, e, 524, y + 1, 13, A.INK, 'left', false); A.text(ctx, String(r.score), 812, y + 1, 13, A.INK, 'right', false);
        A.text(ctx, r.grade.txt, 924, y + 1, 14, gradeCol(r.grade), 'right', false);
      });
      if (rows.length > 11) A.text(ctx, '… y ' + (rows.length - 11) + ' más (Ver lista completa)', 724, 516, 12, '#5a4632', 'center', false);
      if (this.changed) A.text(ctx, '⚠ Cambiaste las reglas: vuelve a compartir el código de clase', 724, 516, 12, '#c8322b', 'center', false);
      if (this.msg) { A.panel(ctx, W / 2 - 250, H - 60, 500, 40, '#2e5e8a', 10); A.text(ctx, this.msg.s, W / 2, H - 39, 15, '#fff6e0', 'center', false); }
    }
  }

  // ---------- MI NOTA (estudiante) ----------
  class GradeScene {
    constructor(back) { this.back = back || (() => new CB.TitleScene(true)); this.t = 0; this.touch = false; this.msg = null; }
    enter() {
      CB.Audio.play('map');
      this.buildMenu();
    }
    buildMenu() {
      const u = AC().current(), inCls = !!(u && u.cls), sel = this.menu ? this.menu.sel : 0;
      this.menu = new CB.Menu([
        { label: '📤 Enviar mi nota al profesor', action: () => this.send() },
        { label: inCls ? '🏫 Cambiar de clase' : '🏫 Unirme a una clase', action: () => this.join() },
        inCls ? { label: '📡 Conectar al aula (Wi-Fi)', action: () => this.connect() } : null,
        inCls ? { label: 'Salir de la clase', action: () => this.leave() } : null,
        { label: 'Cerrar sesión', action: () => { AC().logout(); CB.Audio.sfx('back'); CB.Engine.go(() => new LoginScene()); } },
        { label: 'Borrar mi cuenta de aquí', action: () => this.forget() },
        { label: 'Volver', action: () => CB.Engine.go(this.back) }
      ].filter(Boolean), 600, 236, 330, 37, 5, { size: 16 });
      this.menu.sel = Math.min(sel, this.menu.items.length - 1);
    }
    connect() {
      const u = AC().current(), A2 = CB.Aula, cur = (u && (u.aula || (u.cls && u.cls.a))) || '';
      if (!A2 || !A2.supported()) { dialog(`<h2>📡 Aula en vivo</h2><p>Para que tu profesor te vea conectado, juega con la <b>app de Android o de PC</b> en el mismo Wi-Fi que él. La versión web no puede conectarse a la red del aula.</p><div class="row"><button id="dlg-close">Entendido</button></div>`, (d) => { d.querySelector('#dlg-close').onclick = () => CB.Dialog.close(); }); return; }
      dialog(`<h2>📡 Conectar al aula</h2><p>Tu juego busca solo el aula de tu profesor en el Wi-Fi. Si no la encuentra, escribe la dirección que aparece en su pantalla «Aula en vivo» (por ejemplo <b>192.168.1.20</b>).</p>
        <p>Estado: <b id="dlg-st">${esc(A2.statusText())}</b></p>
        <input type="text" id="dlg-ip" class="dlg-in" inputmode="decimal" autocomplete="off" placeholder="192.168.1.20" value="${esc(cur)}">
        <div class="row"><button id="dlg-ok">Conectar</button><button id="dlg-find">Buscar sola</button><button id="dlg-close">Cerrar</button></div><p id="dlg-msg" class="dlg-err"></p>`, (d) => {
        const ip = d.querySelector('#dlg-ip'), msg = d.querySelector('#dlg-msg'), st = d.querySelector('#dlg-st');
        const tick = setInterval(() => { if (!document.body.contains(st)) return clearInterval(tick); st.textContent = A2.statusText(); }, 700);
        d.querySelector('#dlg-ok').onclick = () => { const r = A2.setManual(ip.value); msg.textContent = r.msg; };
        d.querySelector('#dlg-find').onclick = () => { const u2 = AC().current(); if (u2) { delete u2.aula; AC().save(); } A2.find(); msg.textContent = 'Buscando el aula…'; };
        d.querySelector('#dlg-close').onclick = () => { clearInterval(tick); CB.Dialog.close(); };
      });
    }
    leave() {
      const n = AC().current().cls.name;
      dialog(`<h2>Salir de la clase</h2><p>¿Seguro que quieres salir de «${esc(n)}»? Tu puntaje se conserva, pero tu nota volverá a la escala 0 a 10 hasta que te unas a otra clase.</p><div class="row"><button id="dlg-ok" class="danger">Sí, salir</button><button id="dlg-close">Cancelar</button></div>`, (d) => {
        d.querySelector('#dlg-ok').onclick = () => { const r = AC().leaveClass(); CB.Dialog.close(); this.buildMenu(); this.flash(r.msg); };
        d.querySelector('#dlg-close').onclick = () => CB.Dialog.close();
      });
    }
    forget() {
      const e = AC().email();
      dialog(`<h2>Borrar mi cuenta de este dispositivo</h2><p>Se borrarán de ESTE dispositivo tu cuenta <b>${esc(e)}</b>, tus 3 archivos de guardado y tu puntaje. <b>No se puede deshacer.</b> Si tu profesor necesita tu nota, envíasela antes.</p>
        <input type="text" id="dlg-conf" class="dlg-in" autocomplete="off" placeholder="Escribe BORRAR para confirmar"><div class="row"><button id="dlg-ok" class="danger">Borrar cuenta</button><button id="dlg-close">Cancelar</button></div><p id="dlg-msg" class="dlg-err"></p>`, (d) => {
        const inp = d.querySelector('#dlg-conf');
        d.querySelector('#dlg-ok').onclick = () => { if (inp.value.trim().toUpperCase() !== 'BORRAR') { d.querySelector('#dlg-msg').textContent = 'Escribe BORRAR para confirmar.'; return; } AC().forget(e); CB.Dialog.close(); CB.Audio.sfx('back'); CB.Engine.go(() => new LoginScene()); };
        d.querySelector('#dlg-close').onclick = () => CB.Dialog.close(); focus(inp);
      });
    }
    flash(s) { this.msg = { s, t: 3 }; }
    send() {
      const code = AC().reportCode(), st = AC().stats();
      dialog(`<h2>📤 Enviar mi nota</h2><p>Copia este código y envíaselo a tu profesor (WhatsApp, correo o la plataforma de tu escuela). Él lo pega en su panel y ve tu nota: <b>${esc(st.grade.txt)}</b> (${st.score} pts).</p>
        <textarea id="dlg-code" readonly>${code}</textarea>
        <div class="row"><button id="dlg-copy">Copiar</button>${navigator.share ? '<button id="dlg-share">Compartir</button>' : ''}<button id="dlg-close">Cerrar</button></div><p id="dlg-msg"></p>`, (d) => {
        const ta = d.querySelector('#dlg-code'), msg = d.querySelector('#dlg-msg');
        d.querySelector('#dlg-copy').onclick = () => copy(code, ta, msg);
        const sh = d.querySelector('#dlg-share'); if (sh) sh.onclick = () => share('Mi nota de CELLBOUND', code);
        d.querySelector('#dlg-close').onclick = () => CB.Dialog.close();
      });
    }
    join() {
      dialog(`<h2>🏫 Unirme a una clase</h2><p>Pega el código de clase que te dio tu profesor (empieza por <b>CBCLASE1</b>). Tu nota se calculará con sus reglas.</p>
        <textarea id="dlg-code" placeholder="CBCLASE1:..."></textarea>
        <div class="row"><button id="dlg-ok">Unirme</button><button id="dlg-close">Cancelar</button></div><p id="dlg-msg" class="dlg-err"></p>`, (d) => {
        const ta = d.querySelector('#dlg-code'), msg = d.querySelector('#dlg-msg');
        d.querySelector('#dlg-ok').onclick = () => { const r = AC().joinClass(ta.value); msg.textContent = r.msg; if (r.ok) { CB.Audio.sfx('unlock'); setTimeout(() => CB.Dialog.close(), 900); this.flash(r.msg); this.buildMenu(); } else CB.Audio.sfx('deny'); };
        d.querySelector('#dlg-close').onclick = () => CB.Dialog.close(); focus(ta);
      });
    }
    update(dt) {
      this.t += dt; if (this.msg && (this.msg.t -= dt) <= 0) this.msg = null;
      if (CB.Dialog.isOpen) return;
      if (!AC().current()) { CB.Engine.go(() => new LoginScene()); return; }
      this.menu.update(); if (CB.Input.hit('back')) CB.Engine.go(this.back);
    }
    onPointer(x, y, type) { if (CB.Dialog.isOpen) return; if (type === 'down' && CB.hitBack(x, y)) return CB.Engine.go(this.back); this.menu.pointer(x, y, type); }
    draw(ctx) {
      const A = CB.Art, t = CB.time, u = AC().current(); if (!u) return;
      const st = AC().stats(), cfg = st.cfg, g = st.grade;
      CB.drawMenuBg(ctx, '#35573f', '#3d6248');
      CB.drawBack(ctx);
      A.text(ctx, 'MI NOTA', W / 2 + 40, 36, 32, '#fff6e0', 'center', A.INK, 'title', 6);
      A.text(ctx, '🎒 ' + AC().email(), W / 2 + 40, 70, 15, '#ffd84a', 'center', false);
      // insignia de la nota
      A.panel(ctx, 40, 96, 520, 424, '#fff6e0', 14);
      ctx.save(); ctx.translate(170, 230); ctx.rotate(Math.sin(t * 1.5) * 0.04);
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; A.star(ctx, Math.cos(a) * 96, Math.sin(a) * 96, 9, 4, 5, g.pass ? '#ffd84a' : '#cfc3ad'); }
      ctx.fillStyle = g.pass ? '#2e7d32' : '#c8322b'; ctx.beginPath(); ctx.arc(0, 0, 84, 0, TAU); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 5; ctx.stroke();
      ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 72, 0, TAU); ctx.stroke();
      A.text(ctx, 'NOTA', 0, -38, 16, '#fff6e0', 'center', false);
      A.text(ctx, g.txt, 0, 6, g.txt.length > 5 ? 34 : 46, '#fff6e0', 'center', A.INK, 'title', 4);
      A.text(ctx, g.pass ? 'APROBADO' : 'Aún no apruebas', 0, 46, 13, '#fff6e0', 'center', false);
      ctx.restore();
      A.text(ctx, 'PUNTAJE', 410, 150, 16, '#5a4632', 'center', false);
      A.text(ctx, String(st.score), 410, 192, 48, '#2e5e8a', 'center', false, 'title');
      A.text(ctx, 'de ' + cfg.target + ' para la nota máxima', 410, 228, 14, '#5a4632', 'center', false);
      ctx.fillStyle = 'rgba(0,0,0,0.15)'; A.roundRect(ctx, 300, 244, 220, 16, 8); ctx.fill();
      ctx.fillStyle = g.pass ? '#7fe0a0' : '#ffb26b'; A.roundRect(ctx, 300, 244, Math.max(14, 220 * g.pct), 16, 8); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 2; A.roundRect(ctx, 300, 244, 220, 16, 8); ctx.stroke();
      ctx.fillStyle = '#c8322b'; ctx.fillRect(300 + 220 * cfg.pass - 1, 240, 3, 24); A.text(ctx, 'aprueba', 300 + 220 * cfg.pass, 272, 10, '#c8322b', 'center', false);
      A.text(ctx, '✔ ' + st.c + (st.c === 1 ? ' acierto' : ' aciertos') + ' (+' + cfg.plus + ')   ✘ ' + st.w + (st.w === 1 ? ' error' : ' errores') + ' (−' + cfg.minus + ')', 300, 352, 17, A.INK, 'center', false);
      A.text(ctx, st.n + (st.n === 1 ? ' respuesta' : ' respuestas') + ' en total · ' + st.mastered + (st.mastered === 1 ? ' pregunta dominada' : ' preguntas dominadas'), 300, 378, 14, '#5a4632', 'center', false);
      A.wrap(ctx, u.cls ? '🏫 Clase: ' + u.cls.name + (u.cls.t ? ' · Profesor: ' + u.cls.t : '') : '🏫 Sin clase: usa «Unirme a una clase» con el código de tu profesor para que tu nota use sus reglas. Mientras tanto: escala 0 a 10.', 64, 402, 472, 14, u.cls ? '#2e5e8a' : '#c8322b', 17, 'center');
      A.wrap(ctx, 'Cada pregunta nueva suma al acertarla y resta cada vez que la fallas. Las que ya dominas son práctica y no cambian tu puntaje.', 64, 450, 472, 14, '#5a4632', 18, 'center');
      if (u.cls && CB.Aula) A.text(ctx, CB.Aula.statusText(), 300, 504, 13, CB.Aula.st === 'ok' ? '#2e7d32' : '#5a4632', 'center', false);
      // últimas respuestas
      A.panel(ctx, 584, 96, 360, 132, '#f6ead0', 12);
      A.text(ctx, 'Últimas respuestas', 764, 116, 15, '#c8322b', 'center', false);
      const log = (u.log || []).slice(-4).reverse();
      if (!log.length) A.text(ctx, 'Supera un nivel para responder tu primera pregunta.', 764, 180, 12, '#5a4632', 'center', false);
      log.forEach(([k, ok], i) => { const d = CB.stageById(k.split(':')[0]); let name = d ? d.name.replace('Run and Save: ', '') : k; if (name.length > 28) name = name.slice(0, 27) + '…'; A.text(ctx, (ok ? '✔ ' : '✘ ') + name + (k.includes(':') ? ' (extra)' : ''), 600, 142 + i * 22, 15, ok ? '#2e7d32' : '#c8322b', 'left', false); });
      this.menu.draw(ctx);
      if (this.msg) { A.panel(ctx, W / 2 - 250, H - 60, 500, 40, '#2e5e8a', 10); A.text(ctx, this.msg.s, W / 2, H - 39, 15, '#fff6e0', 'center', false); }
    }
  }

  // ---------- AULA EN VIVO (profesor) ----------
  const ago = (t) => {
    if (!t) return 'sin conexión aún';
    const d = Date.now() - t, dt = new Date(t), hm = String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0');
    if (d < CB.Aula.ONLINE_MS) return 'ahora'; if (d < 60e3) return 'hace ' + Math.round(d / 1e3) + ' s'; if (d < 3600e3) return 'hace ' + Math.round(d / 60e3) + ' min';
    const today = new Date(); today.setHours(0, 0, 0, 0); if (t >= today.getTime()) return 'hoy ' + hm; if (t >= today.getTime() - 864e5) return 'ayer ' + hm;
    return String(dt.getDate()).padStart(2, '0') + '/' + String(dt.getMonth() + 1).padStart(2, '0') + ' ' + hm;
  };
  class ClassroomScene {
    constructor() { this.t = 0; this.touch = false; this.scroll = 0; }
    enter() { CB.Audio.play('map'); if (!AC().isTeacher()) CB.Engine.go(() => new LoginScene()); else if (CB.Aula.supported() && !CB.Aula.serving) CB.Aula.startTeacher(); }
    rows() {
      const R = AC().roster(), on = (r) => CB.Aula.online(r);
      return R.sort((a, b) => (on(b) - on(a)) || ((b.seen || 0) - (a.seen || 0)) || a.email.localeCompare(b.email));
    }
    visible() { return 11; }
    update(dt) {
      this.t += dt; const I = CB.Input, n = Math.max(0, this.rows().length - this.visible());
      if (I.hit('down')) this.scroll = Math.min(n, this.scroll + 1); if (I.hit('up')) this.scroll = Math.max(0, this.scroll - 1);
      if (I.hit('back') || I.hit('confirm')) { CB.Audio.sfx('back'); CB.Engine.go(() => new TeacherScene()); }
    }
    onPointer(x, y, type) {
      if (type !== 'down') return;
      if (CB.hitBack(x, y)) { CB.Audio.sfx('back'); return CB.Engine.go(() => new TeacherScene()); }
      const n = Math.max(0, this.rows().length - this.visible());
      if (x > 900 && y > 196 && y < 340) this.scroll = Math.max(0, this.scroll - 3); else if (x > 900 && y >= 340 && y < 480) this.scroll = Math.min(n, this.scroll + 3);
    }
    draw(ctx) {
      const A = CB.Art, t = CB.time, Au = CB.Aula, cfg = AC().cfg(), rows = this.rows(), onN = rows.filter((r) => Au.online(r)).length;
      CB.drawMenuBg(ctx, '#35573f', '#3d6248'); CB.drawBack(ctx);
      A.text(ctx, 'AULA EN VIVO', W / 2, 34, 30, '#fff6e0', 'center', A.INK, 'title', 6);
      A.text(ctx, '🏫 ' + cfg.name, W / 2, 64, 15, '#ffd84a', 'center', false);
      // estado del aula y dirección para los estudiantes
      A.panel(ctx, 24, 80, 912, 62, Au.supported() && Au.serving ? '#fff6e0' : '#f6d9c8', 12);
      if (!Au.supported()) A.wrap(ctx, 'Esta versión no puede abrir el aula. Abre el Panel del profesor en la app de Android (por ejemplo, en la pizarra MAXHUB u OneScreen) o en la de PC, conectada al mismo Wi-Fi que los estudiantes.', 44, 98, 872, 14, '#c8322b', 18, 'center');
      else if (!Au.serving) A.text(ctx, Au.err ? '⚠ ' + Au.err : 'Abriendo el aula en el Wi-Fi…', W / 2, 111, 16, '#c8322b', 'center', false);
      else {
        const pulse = 0.5 + 0.5 * Math.sin(t * 4); ctx.fillStyle = 'rgba(46,125,50,' + (0.5 + 0.5 * pulse) + ')'; ctx.beginPath(); ctx.arc(52, 111, 8, 0, TAU); ctx.fill();
        A.text(ctx, 'Aula abierta en el Wi-Fi · Dirección: ' + (Au.ips[0] || '—'), 72, 101, 18, A.INK, 'left', false);
        A.text(ctx, Au.ips.length > 1 ? 'Otras: ' + Au.ips.slice(1, 3).join(', ') : 'Los juegos de tus estudiantes la encuentran solos; si no, que la escriban en Mi nota → Conectar al aula.', 72, 125, 12, '#5a4632', 'left', false);
        A.text(ctx, onN + ' conectado' + (onN === 1 ? '' : 's'), 916, 111, 20, onN ? '#2e7d32' : '#5a4632', 'right', false, 'title');
      }
      // tabla
      A.panel(ctx, 24, 152, 912, 340, '#f6ead0', 12);
      const X = { st: 44, mail: 60, lv: 330, sc: 690, g: 770, seen: 892 };
      [['Correo', X.mail, 'left'], ['Dónde está', X.lv, 'left'], ['Puntaje', X.sc, 'right'], ['Nota', X.g, 'right'], ['Última conexión', X.seen, 'right']].forEach(([s, x, al]) => A.text(ctx, s, x, 172, 12, '#5a4632', al, false));
      if (!rows.length) A.wrap(ctx, 'Aún no hay estudiantes. 1) Comparte tu código de clase. 2) Tus estudiantes se unen en Mi nota → Unirme a una clase. 3) Juegan con la app en este mismo Wi-Fi y aparecen aquí solos.', 60, 260, 840, 16, '#5a4632', 22, 'center');
      const n = Math.max(0, rows.length - this.visible()); this.scroll = Math.min(this.scroll, n);
      rows.slice(this.scroll, this.scroll + this.visible()).forEach((r, i) => {
        const y = 196 + i * 26, on = Au.online(r);
        if (i % 2) { ctx.fillStyle = 'rgba(0,0,0,0.05)'; ctx.fillRect(32, y - 12, 864, 25); }
        ctx.fillStyle = on ? '#2e7d32' : '#b9ab95'; ctx.beginPath(); ctx.arc(X.st, y, on ? 6 + Math.sin(t * 5) : 5, 0, TAU); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 1.5; ctx.stroke();
        const cut = (str, w, sz) => { ctx.font = A.font(sz); let o = String(str); if (ctx.measureText(o).width <= w) return o; while (o.length > 4 && ctx.measureText(o + '…').width > w) o = o.slice(0, -1); return o + '…'; };
        A.text(ctx, cut(r.email, 260, 14), X.mail, y + 1, 14, A.INK, 'left', false);
        A.text(ctx, cut(on ? r.lv || '—' : (r.lv ? 'Último: ' + r.lv : '—'), 340, 13), X.lv, y + 1, 13, on ? '#2e5e8a' : '#8a7a66', 'left', false);
        A.text(ctx, String(r.score), X.sc, y + 1, 14, A.INK, 'right', false);
        A.text(ctx, r.grade.txt, X.g, y + 1, 15, r.grade.pass ? '#2e7d32' : '#c8322b', 'right', false);
        A.text(ctx, ago(r.seen), X.seen, y + 1, 13, on ? '#2e7d32' : '#5a4632', 'right', false);
      });
      if (n > 0) { A.text(ctx, '▲', 918, 240, 20, this.scroll > 0 ? A.INK : '#cfc3ad', 'center', false); A.text(ctx, '▼', 918, 440, 20, this.scroll < n ? A.INK : '#cfc3ad', 'center', false); A.text(ctx, (this.scroll + 1) + '–' + Math.min(rows.length, this.scroll + this.visible()) + ' de ' + rows.length, 918, 340, 11, '#5a4632', 'center', false); }
      A.text(ctx, '● verde = conectado ahora (último latido hace menos de 15 s) · se actualiza solo · el puntaje y la nota llegan en vivo', W / 2, 512, 12, '#f3e7cf', 'center', false);
    }
  }

  CB.LoginScene = LoginScene; CB.TeacherScene = TeacherScene; CB.GradeScene = GradeScene; CB.ClassroomScene = ClassroomScene;
})(window.CB);
