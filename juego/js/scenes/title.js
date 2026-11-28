// Pantalla de título → ELIGE TU ARCHIVO → menú principal: Jugar, Seleccionar isla, Personajes y skins, Farmacia, Enciclopedia, Configuración, Cambiar archivo, Salir.
(function (CB) {
  const U = CB.U, W = CB.W, H = CB.H;

  class TitleScene {
    constructor(skipAttract) { this.attract = !skipAttract; this.t = 0; this.touch = false; }
    enter() {
      CB.Audio.play('title');
      const go = (f) => () => CB.Engine.go(f);
      this.menu = new CB.Menu([
        { label: 'Jugar', action: go(() => new CB.OverworldScene({ island: CB.playIsland() })) }, // partida nueva → Isla Médula (tutorial)
        { label: 'Seleccionar isla', action: go(() => new CB.MapScene({})) },
        { label: 'Personajes y skins', action: go(() => new CB.SkinsScene(() => new TitleScene(true))) },
        { label: 'Farmacia ✚', action: go(() => new CB.PharmacyScene(() => new TitleScene(true))) },
        { label: 'Enciclopedia', action: go(() => new CB.EncyclopediaScene(() => new TitleScene(true))) },
        { label: 'Configuración', action: go(() => new CB.SettingsScene(() => new TitleScene(true))) },
        { label: 'Cambiar archivo', action: go(() => new CB.FileSelectScene(() => new TitleScene(true))) },
        CB.Accounts.isTeacher() ? { label: 'Panel del profesor 🍎', action: go(() => new CB.TeacherScene()) } : { label: 'Mi nota 📊', action: go(() => (CB.Accounts.current() ? new CB.GradeScene(() => new TitleScene(true)) : new CB.LoginScene())) },
        { label: 'Salir', action: () => { this.confirmExit = true; } }
      ], 620, 146, 280, 35, 6, { size: 17 });
      this.exitMenu = new CB.Menu([
        { label: 'Sí, salir', action: () => CB.Engine.go(() => new ExitScene()) },
        { label: 'No, seguir jugando', action: () => { this.confirmExit = false; } }
      ], W / 2 - 150, 290, 300, 46, 12, { size: 19 });
      this.critters = [];
      for (let i = 0; i < 7; i++) this.critters.push({ look: U.pick(['virus', 'bacteria', 'spore', 'worm', 'corona', 'tumor', 'tangle']), x: U.rand(0, W), y: U.rand(80, 480), r: U.rand(10, 20), sp: U.rand(20, 50), t: U.rand(0, 6), col: U.pick(['#8cc068', '#6fa8dc', '#c8b85a', '#b07cc6', '#d35454', '#a569bd', '#99a3a4']) });
    }
    // como en Cuphead: tras «Pulsa cualquier botón» se elige uno de los 3 archivos de guardado
    // v2.11: primero ¿quién va a jugar? (correo de estudiante o profesor); el estudiante con sesión abierta pasa directo
    toFiles() { if (this.leaving) return; this.leaving = true; CB.Audio.sfx('confirm'); const AC = CB.Accounts; CB.Engine.go(() => (!AC.current() ? new CB.LoginScene() : AC.isTeacher() ? new CB.TeacherScene() : new CB.FileSelectScene(() => new TitleScene(false)))); }
    update(dt) {
      this.t += dt;
      for (const c of this.critters) { c.t += dt; c.x -= c.sp * dt; if (c.x < -40) { c.x = W + 40; c.y = U.rand(80, 480); } }
      const I = CB.Input;
      if (this.attract) {
        if (this.t > 0.4 && ['confirm', 'jump', 'shoot', 'pause', 'dash', 'ex', 'left', 'right'].some((a) => I.hit(a))) this.toFiles();
        return;
      }
      if (this.confirmExit) { this.exitMenu.update(); if (I.hit('back')) this.confirmExit = false; return; }
      this.menu.update();
    }
    onPointer(x, y, type) {
      if (this.attract) { if (type === 'down') this.toFiles(); return; }
      if (this.confirmExit) { this.exitMenu.pointer(x, y, type); return; }
      this.menu.pointer(x, y, type);
    }
    draw(ctx) {
      const A = CB.Art, t = CB.time;
      CB.drawMenuBg(ctx, '#e9a86a', '#f2c08a');
      for (const c of this.critters) { ctx.globalAlpha = 0.5; CB.drawLook(ctx, c.look, c.x, c.y + Math.sin(c.t * 2) * 10, c.r, c.t, c.col, { mood: 'grin', dir: -1, legs: false }); ctx.globalAlpha = 1; }
      // Título
      const wob = Math.sin(t * 2) * 0.03;
      ctx.save(); ctx.translate(this.attract ? W / 2 : 300, 120); ctx.rotate(wob);
      A.text(ctx, 'CELLBOUND', 0, 0, this.attract ? 96 : 68, '#fff6e0', 'center', A.INK, 'title', 12);
      A.text(ctx, 'THE MICROSCOPIC BATTLE', 0, this.attract ? 70 : 52, this.attract ? 30 : 22, '#c8322b', 'center', A.INK, 'title', 6);
      ctx.restore();
      // Neutrófilo bailando
      // (v2.12.2) el brazo baila hacia fuera, a la altura del cuerpo: antes apuntaba hacia arriba y el guante le tapaba la cara
      const hx = this.attract ? W / 2 : 300, hy = this.attract ? 468 : 470, ddir = Math.sin(t * 1.3) > 0 ? 1 : -1;
      ctx.save(); ctx.translate(hx, hy); ctx.scale(2.4, 2.4);
      CB.drawCell(ctx, CB.skinById(CB.Save.data.skin), 0, 0, { t, dir: ddir, run: true, mood: 'grin', aimX: ddir, aimY: 0.12 + Math.sin(t * 6) * 0.12, squash: 1 + Math.sin(t * 10) * 0.05 });
      ctx.restore();
      if (this.attract) {
        if (Math.sin(t * 5) > -0.3) A.text(ctx, CB.Touch.isTouchDevice() ? 'TOCA LA PANTALLA PARA EMPEZAR' : 'PULSA CUALQUIER BOTÓN', W / 2, 256, 26, '#fff6e0', 'center', A.INK, null, 5);
        A.text(ctx, 'v' + CB.VERSION + (/Electron/.test(navigator.userAgent) ? ' · Versión PC' : ' · HTML5') + ' · Teclado, mando y pantalla táctil', W / 2, H - 18, 13, A.INK, 'center', false);
        return;
      }
      this.menu.draw(ctx);
      A.text(ctx, (CB.Save.slot ? '📁 Archivo ' + CB.Save.slot + ' · ' + CB.Save.progressPct() + '%   ·   ' : '') + '⚡ ' + CB.Save.data.atp + ' ATP', 760, 112, 15, A.INK, 'center', false);
      const st = CB.Accounts.stats(); if (st) A.text(ctx, (CB.Accounts.isTeacher() ? '🍎 ' : '🎒 ') + CB.Accounts.email() + (CB.Accounts.isTeacher() ? '' : ' · ' + st.score + ' pts · Nota ' + st.grade.txt), 760, 132, 13, '#2e5e8a', 'center', false);
      if (CB.Input.padConnected) A.text(ctx, '🎮 ' + (CB.Input.padType === 'ps' ? 'Mando PlayStation' : 'Mando Xbox') + ' conectado', 760, H - 20, 14, A.INK, 'center', false);
      if (this.confirmExit) {
        ctx.fillStyle = 'rgba(20,10,4,0.6)'; ctx.fillRect(0, 0, W, H);
        A.panel(ctx, W / 2 - 220, 190, 440, 230, '#fff6e0', 16);
        A.text(ctx, '¿Salir del juego?', W / 2, 230, 28, '#c8322b', 'center', false, 'title');
        A.text(ctx, 'Tu progreso ya está guardado.', W / 2, 262, 15, A.INK, 'center', false);
        this.exitMenu.draw(ctx);
      }
    }
  }

  // "Salir": en el navegador no se puede cerrar la pestaña, así que se muestra el telón final.
  class ExitScene {
    constructor() { this.t = 0; this.touch = false; }
    enter() { CB.Audio.stop(); CB.Audio.sfx('win'); CB.Save.save(); try { if (window.AndroidApp && window.AndroidApp.exit) setTimeout(() => window.AndroidApp.exit(), 1600); else if (/Electron/.test(navigator.userAgent)) setTimeout(() => window.close(), 1600); else window.close(); } catch (e) {} } // en PC (Electron) cierra la ventana del juego
    update(dt) { this.t += dt; if (this.t > 1 && (CB.Input.hit('confirm') || CB.Input.hit('back'))) CB.Engine.go(() => new TitleScene(false)); }
    onPointer(x, y, type) { if (type === 'down' && this.t > 1) CB.Engine.go(() => new TitleScene(false)); }
    draw(ctx) {
      const A = CB.Art;
      ctx.fillStyle = '#120a04'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#f3e7cf'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(W / 2, H / 2 - 20, 150, 0, Math.PI * 2); ctx.stroke();
      A.text(ctx, '¡Eso es todo,', W / 2, H / 2 - 50, 40, '#f3e7cf', 'center', false, 'title');
      A.text(ctx, 'amigos!', W / 2, H / 2 + 5, 40, '#f3e7cf', 'center', false, 'title');
      A.text(ctx, window.AndroidApp || /Electron/.test(navigator.userAgent) ? 'Gracias por jugar CELLBOUND. Cerrando…' : 'Gracias por jugar CELLBOUND. Ya puedes cerrar esta pestaña.', W / 2, H - 90, 17, '#d9c9a6', 'center', false);
      A.text(ctx, 'Pulsa para volver al título', W / 2, H - 60, 14, '#8a7a60', 'center', false);
    }
  }
  CB.TitleScene = TitleScene; CB.ExitScene = ExitScene;
})(window.CB);
