// Prueba «mono»: pulsa botones y toca la pantalla al azar durante mucho tiempo, empezando en el título,
// y deja que el juego navegue solo por menús, mapas, niveles, Farmacia, ajustes… Busca errores y bloqueos
// (pantallas de las que no se puede salir o transiciones que no terminan).
// Uso: node tests/monkey.js [ruta-a-chrome] [segundos-de-juego] [semilla]
const http = require('http'), fs = require('fs'), path = require('path');
let puppeteer; try { puppeteer = require('puppeteer-core'); } catch (e) { puppeteer = require(path.join(process.env.TOOLS || '/home/claude/tools', 'node_modules/puppeteer-core')); }
const ROOT = path.resolve(__dirname, '..');
const CHROME = process.argv[2] || '/usr/bin/google-chrome', SECS = +process.argv[3] || 900, SEED = +process.argv[4] || 1;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
(async () => {
  const PORT = 8790 + SEED % 50;
  await new Promise((r) => server.listen(PORT, r));
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|net::|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 400)); });
  page.on('dialog', (d) => d.dismiss());
  await page.setRequestInterception(true);
  page.on('request', (r) => (/fonts\.(googleapis|gstatic)/.test(r.url()) ? r.abort() : r.continue()));
  await page.setViewport({ width: 1280, height: 720 });
  await page.goto('http://localhost:' + PORT + '/index.html');
  await page.waitForFunction(() => window.CB && CB.Engine.scene, { timeout: 8000 });
  if (process.argv[5] === 'scenes') {
    const r = await page.evaluate((SECS) => {
      let seed = 77; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
      CB.Engine.lowPerf = false; CB.Save.useSlot(2); CB.Save.data.opts.debugUnlock = true; CB.Save.data.atp = 999; CB.Save.data.seenStory = { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 };
      window.open = () => null; window.confirm = () => true; window.alert = () => {}; window.prompt = () => '';
      const E = CB.Engine, V = CB.Input.virt, acts = CB.ACTIONS.map((a) => a.id).concat(['confirm', 'back']);
      const T = () => new CB.TitleScene(true);
      const fake = () => { const L = CB.LevelScene.create({ id: 'i1l3', mode: 'normal' }); L.enter(); return L; };
      const list = [['Título', T], ['Archivos', () => new CB.FileSelectScene(T)], ['Mapa', () => new CB.MapScene({})]]
        .concat([0, 1, 2, 3, 4, 5].map((n) => ['Mapa isla ' + n, () => new CB.MapScene({ island: n })]))
        .concat([0, 1, 2, 3, 4, 5].map((n) => ['Mundo 2.5D ' + n, () => new CB.OverworldScene({ island: n })]))
        .concat([['Farmacia', () => new CB.PharmacyScene(T)], ['Skins', () => new CB.SkinsScene(T)], ['Enciclopedia', () => new CB.EncyclopediaScene(T)], ['Ajustes', () => new CB.SettingsScene(T)], ['Estilo', () => new CB.StyleScene(T)], ['Controles', () => new CB.ControlsScene(T)],
          ['Victoria', () => new CB.ResultsScene({ L: fake(), won: true, grade: { g: 'A' }, atp: 3, unlocks: [], next: T })], ['Derrota', () => new CB.DefeatScene({ L: fake(), prog: 0.5, retry: T, map: T })],
          ['Desbloqueo', () => new CB.UnlockScene({ unlocks: [{ kind: 'skin', skin: CB.SKINS[2], label: 'Skin' }], next: T })], ['Salir', () => new CB.ExitScene()],
          ['Nivel pausa', () => CB.LevelScene.create({ id: 'i2l2', mode: 'normal' })], ['Jefe', () => CB.LevelScene.create({ id: 'b5', mode: 'normal' })], ['Vuelo', () => CB.LevelScene.create({ id: 'f3', mode: 'normal' })], ['Run and Save', () => CB.LevelScene.create({ id: 'rs2', mode: 'normal' })], ['Tutorial', () => CB.LevelScene.create({ id: 'tu2', mode: 'normal' })], ['COVID', () => CB.LevelScene.create(CB.Game.covidStart())], ['Repaso', () => CB.QuizScene.forStage('i3l4', T)], ['Examen', () => CB.QuizScene.forStage('b9', T)], ['Quién juega', () => new CB.LoginScene()], ['Profesor', () => { CB.Accounts.login('mono.profe@prueba.edu', 'teacher', '1111'); return new CB.TeacherScene(); }], ['Mi nota', () => { CB.Accounts.login('mono@prueba.edu', 'student'); return new CB.GradeScene(T); }]]);
      const out = [];
      for (const [name, mk] of list) {
        const errs = [], seen = {}; let s;
        try { E.trans = null; s = mk(); E.setScene(s); } catch (e) { out.push({ name, errs: ['crear: ' + e.message] }); continue; }
        for (let i = 0; i < SECS * 60; i++) {
          if (i % 5 === 0) for (const a of acts) V[a] = rnd() < (a === 'confirm' ? 0.15 : a === 'back' ? 0.01 : a === 'pause' ? 0.02 : 0.12);
          if (i % 23 === 0 && E.scene && E.scene.onPointer && !E.trans) { const x = rnd() * CB.W, y = rnd() * CB.H; try { E.scene.onPointer(x, y, 'down'); if (rnd() < 0.3) E.scene.onPointer(x + 30, y, 'move'); E.scene.onPointer(x, y, 'up'); } catch (e) { errs.push('toque: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); } }
          if (E.scene && E.scene.player) E.scene.player.inv = 1;
          try { CB.Input.update(); E.scene.update(1 / 60); CB.FX.update(1 / 60); E.updateTrans(1 / 60); if (CB.FX.hitstop > 0) CB.FX.hitstop = 0; if (i % 8 === 0) { const c = E.ctx; c.setTransform(E.res, 0, 0, E.res, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; E.scene.draw(c); E.drawTrans(c); } }
          catch (e) { errs.push(E.scene.constructor.name + ': ' + e.message + ' ' + (e.stack || '').split('\n')[1]); if (errs.length > 5) break; }
          seen[E.scene.constructor.name] = 1;
          if (E.scene.constructor.name === 'ExitScene' && name !== 'Salir') { E.trans = null; E.setScene(T()); }
          if (CB.Dialog && CB.Dialog.isOpen && i % 120 === 0) CB.Dialog.close(); if (CB.Touch.editing && i % 120 === 0 && CB.Touch.edit) CB.Touch.edit(false);
        }
        for (const k in V) V[k] = false;
        out.push({ name, errs: [...new Set(errs)], went: Object.keys(seen).join(',') });
      }
      return out;
    }, SECS);
    for (const x of r) console.log((x.errs.length ? '  ✘ ' : '  ✔ ') + x.name + '  → ' + x.went + (x.errs.length ? '\n     ' + x.errs.join('\n     ') : ''));
    console.log('Errores de página: ' + errors.length); for (const e of [...new Set(errors)].slice(0, 20)) console.log('  ' + e);
    await browser.close(); server.close(); return;
  }
  const res = await page.evaluate((SECS, SEED) => {
    let seed = SEED * 9301 + 49297; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    CB.Engine.lowPerf = false; CB.Engine.loop = () => {}; // el bucle real sigue; este lo manejamos nosotros
    const E = CB.Engine, V = CB.Input.virt, acts = CB.ACTIONS.map((a) => a.id).concat(['confirm', 'back']);
    const visits = {}, errs = []; let sameT = 0, lastName = '', stuckScenes = {}, transT = 0, longTrans = 0;
    // bloquea pestañas/confirmaciones del navegador y salidas que cerrarían la app
    window.open = () => null; window.confirm = () => true; window.alert = () => {}; window.prompt = () => '';
    const dt = 1 / 60, N = SECS * 60;
    for (let i = 0; i < N; i++) {
      // de vez en cuando cambia la mano: más «confirmar» en menús, más movimiento en niveles
      if (i % 6 === 0) for (const a of acts) { const p = a === 'confirm' ? 0.12 : a === 'back' || a === 'pause' ? 0.012 : a === 'right' ? 0.35 : a === 'shoot' ? 0.4 : 0.06; V[a] = rnd() < p; }
      if (i % 47 === 0 && E.scene && E.scene.onPointer && !E.trans) { const x = rnd() * CB.W, y = rnd() * CB.H; try { E.scene.onPointer(x, y, 'down'); E.scene.onPointer(x, y, 'up'); } catch (e) { errs.push('onPointer ' + (E.scene.constructor.name) + ': ' + e.message); } }
      // nunca salir de verdad de la app ni borrar archivos
      if (E.scene && E.scene.constructor.name === 'ExitScene') { E.trans = null; E.setScene(new CB.TitleScene(true)); }
      try {
        CB.Input.update(); if (E.scene && E.scene.update) E.scene.update(dt);
        CB.FX.update(dt); E.updateTrans(dt); if (CB.FX.hitstop > 0) CB.FX.hitstop = 0;
        if (i % 10 === 0) { const ctx = E.ctx; ctx.setTransform(E.res, 0, 0, E.res, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; if (E.scene && E.scene.draw) E.scene.draw(ctx); CB.FX.drawOverlay(ctx); E.drawTrans(ctx); }
      } catch (e) { errs.push((E.scene && E.scene.constructor.name) + ': ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')); if (errs.length > 40) break; }
      // el bot es invencible en niveles para llegar lejos (pero a veces no, para ver la derrota)
      const s = E.scene, n = s ? s.constructor.name : '-';
      if (s && s.player && (i / 3600 | 0) % 3 !== 2) { s.player.inv = Math.max(s.player.inv || 0, 0.3); }
      visits[n] = (visits[n] || 0) + 1;
      if (E.trans) { transT += dt; if (transT > 6) { longTrans++; transT = 0; } } else transT = 0;
      if (n === lastName) { sameT += dt; if (sameT > 240 && !/Level|Flight|Save|Overworld|Tutorial/.test(n)) { stuckScenes[n] = (stuckScenes[n] || 0) + 1; sameT = 0; if (s.cancel) s.cancel(); else if (s.back && !E.trans) E.go(s.back); } } else { sameT = 0; lastName = n; }
    }
    for (const k in V) V[k] = false;
    return { visits, errs: errs.slice(0, 40), stuckScenes, longTrans, last: E.scene && E.scene.constructor.name };
  }, SECS, SEED);
  console.log(JSON.stringify(res, null, 1));
  console.log('Errores de página: ' + errors.length); for (const e of [...new Set(errors)].slice(0, 20)) console.log('  ' + e);
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
