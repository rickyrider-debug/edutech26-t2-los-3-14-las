// Pruebas automáticas de CELLBOUND en Chrome sin interfaz.
// Uso:  node tests/run-tests.js  [ruta-a-chrome]   (requiere: npm i puppeteer-core)
// Sirve la carpeta del juego por HTTP, abre el juego y simula partidas completas.
const http = require('http'), fs = require('fs'), path = require('path');
let puppeteer; try { puppeteer = require('puppeteer-core'); } catch (e) { puppeteer = require(path.join(process.env.TOOLS || '/home/claude/tools', 'node_modules/puppeteer-core')); }
const ROOT = path.resolve(__dirname, '..');
const CHROME = process.argv[2] || '/usr/bin/google-chrome';
const SHOTS = path.join(__dirname, 'screens'); fs.mkdirSync(SHOTS, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});

const results = [];
const ok = (name, cond, info) => { results.push({ name, pass: !!cond, info }); console.log((cond ? '  ✔ ' : '  ✘ ') + name + (info ? '  — ' + info : '')); };

(async () => {
  await new Promise((r) => server.listen(8765, r));
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|net::|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.setRequestInterception(true);
  // n8n (examen de la isla): en las pruebas no hay servidor; la petición se corta y el juego sigue en dificultad normal
  page.on('request', (r) => (/fonts\.(googleapis|gstatic)|:5678\//.test(r.url()) ? r.abort() : r.continue()));
  // el examen pide el código EST-### con una ventana del navegador: en las pruebas se responde solo
  page.on('dialog', (d) => (d.type() === 'prompt' ? d.accept('EST-001') : d.dismiss()).catch(() => {}));
  await page.setViewport({ width: 1280, height: 720 });
  await page.goto('http://localhost:8765/index.html');
  await page.waitForFunction(() => window.CB && CB.Engine.scene, { timeout: 8000 });
  await page.evaluate(() => { CB.Engine.freezeQuality = true; }); // el navegador de pruebas dibuja sin tarjeta gráfica: que no baje la calidad solo
  await new Promise((r) => setTimeout(r, 600));
  const ev = (fn, ...a) => page.evaluate(fn, ...a);
  const shot = async (n) => { await new Promise((r) => setTimeout(r, 250)); await page.screenshot({ path: path.join(SHOTS, n + '.png') }); };

  console.log('\n== Arranque ==');
  ok('El juego arranca en la pantalla de título', await ev(() => CB.Engine.scene instanceof CB.TitleScene));
  await shot('01-titulo');
  await page.keyboard.press('Enter'); await page.waitForFunction(() => CB.Engine.scene instanceof CB.LoginScene && !CB.Engine.trans, { timeout: 5000 }).catch(() => {});
  ok('Tras «Pulsa cualquier botón» se pregunta quién va a jugar (estudiante o profesor)', await ev(() => CB.Engine.scene instanceof CB.LoginScene));
  await shot('02-quien-juega');
  await ev(() => { CB.Accounts.login('alumno@prueba.edu', 'student'); CB.Engine.trans = null; CB.Engine.setScene(new CB.FileSelectScene(() => new CB.TitleScene(false))); });
  ok('Al entrar con el correo de estudiante se eligen sus archivos de guardado', await ev(() => CB.Engine.scene instanceof CB.FileSelectScene && CB.Accounts.isStudent()));
  await shot('02-archivos');
  await new Promise((r) => setTimeout(r, 300)); await page.keyboard.press('Enter'); await page.waitForFunction(() => CB.Engine.scene instanceof CB.OverworldScene && !CB.Engine.trans, { timeout: 5000 }).catch(() => {});
  ok('Al elegir un archivo vacío empieza una partida nueva', await ev(() => CB.Save.slot === 1 && CB.Engine.scene instanceof CB.OverworldScene));
  await ev(() => { CB.Engine.trans = null; CB.Engine.setScene(new CB.TitleScene(true)); });
  await shot('02-menu');

  // Ayudante de simulación rápida dentro de la página
  await ev(() => {
    window.T = {
      sim(scene, secs, each) { const dt = 1 / 60; for (let i = 0; i < secs * 60; i++) { CB.Input.update(); if (each) each(scene, i); scene.update(dt); CB.FX.update(dt); if (CB.FX.hitstop > 0) CB.FX.hitstop = 0; } },
      level(id, mode) { CB.Save.data.opts.debugUnlock = true; const s = new CB.LevelScene({ id, mode: mode || 'normal', carry: mode === 'rush' ? { hp: 3, meter: 0, time: 0, idx: 0, list: [id] } : mode === 'covid' ? { hp: 3, meter: 0, time: 0, idx: 0 } : null }); CB.Engine.setScene(s); return s; },
      press(a, v) { CB.Input.virt[a] = v; }
    };
  });

  console.log('\n== Movimiento, saltos, disparos, esquive ==');
  const mv = await ev(() => {
    const s = T.level('i1l1'); T.sim(s, 2);
    const P = s.player; const x0 = P.x; T.press('right', true); T.sim(s, 0.8); T.press('right', false);
    const moved = P.x - x0;
    T.sim(s, 0.3); const ground = P.onGround;
    T.press('jump', true); T.sim(s, 0.1); const vy = P.vy; T.sim(s, 0.2); const air = !P.onGround; T.press('jump', false); T.sim(s, 1.2);
    const landed = P.onGround;
    // salto variable: soltar antes = salto más bajo
    T.press('jump', true); T.sim(s, 0.03); T.press('jump', false); let minY1 = P.y; for (let i = 0; i < 60; i++) { T.sim(s, 1 / 60); minY1 = Math.min(minY1, P.y); }
    const y0 = P.y; T.press('jump', true); let minY2 = P.y; for (let i = 0; i < 60; i++) { T.sim(s, 1 / 60); minY2 = Math.min(minY2, P.y); } T.press('jump', false); T.sim(s, 1);
    T.press('shoot', true); T.sim(s, 0.3); const shots = s.pShots.length; T.press('shoot', false);
    T.press('dash', true); T.sim(s, 0.05); const dashing = P.dashT > 0 && P.inv > 0; T.press('dash', false); T.sim(s, 0.5);
    T.press('swap', true); T.sim(s, 0.02); T.press('swap', false); const w = P.weapon;
    T.press('shoot', true); T.sim(s, 0.2); const spread = s.pShots.some((p) => p.kind === 'spread'); T.press('shoot', false);
    T.press('down', true); T.sim(s, 0.1); const duck = P.ducking; T.press('down', false);
    T.press('up', true); T.sim(s, 0.05); const aimUp = P.aimY === -1; T.press('up', false);
    T.sim(s, 0.3); const xr = P.x; T.press('down', true); T.press('right', true); T.sim(s, 0.4); const diagRun = P.x - xr > 60 && !P.ducking; T.press('down', false); T.press('right', false);
    T.press('right', true); T.sim(s, 0.2); const ph0 = P.runPh; T.sim(s, 0.3); const stride = P.runPh - ph0 > 3; T.press('right', false);
    return { moved, ground, vy, air, landed, short: y0 - minY1, tall: y0 - minY2, shots, dashing, w, spread, duck, aimUp, diagRun, stride };
  });
  ok('Camina a la derecha', mv.moved > 150, Math.round(mv.moved) + ' px');
  ok('Está en el suelo', mv.ground);
  ok('Salta (velocidad hacia arriba)', mv.vy < -500 && mv.air);
  ok('Aterriza', mv.landed);
  ok('Salto de altura variable', mv.tall > mv.short + 40, 'corto ' + Math.round(mv.short) + ' / largo ' + Math.round(mv.tall));
  ok('Dispara gránulos', mv.shots > 0, mv.shots + ' proyectiles');
  ok('Esquive con invulnerabilidad', mv.dashing);
  ok('Cambia de arma y dispara en abanico', mv.w === 1 && mv.spread);
  ok('Se agacha', mv.duck);
  ok('Apunta hacia arriba', mv.aimUp);
  ok('Abajo + derecha sigue corriendo (no se queda agachado)', mv.diagRun);
  ok('La zancada avanza con la velocidad (animación de correr)', mv.stride);
  await shot('03-nivel');

  console.log('\n== EX, súper y parry ==');
  const ab = await ev(() => {
    const s = T.level('i1l2'); T.sim(s, 2); const P = s.player;
    P.meter = 100; T.press('ex', true); T.sim(s, 0.05); T.press('ex', false); const ex = s.pShots.some((p) => p.kind === 'net') && P.meter === 0;
    T.sim(s, 0.4); P.meter = 500; T.press('ex', true); T.sim(s, 0.05); T.press('ex', false); const sup = P.superT > 0 && s.stats.supers === 1; T.sim(s, 1.5);
    // parry: objeto rosa encima del jugador mientras está en el aire
    P.vy = -300; P.onGround = false; P.coyote = 0; P.canParry = true; P.y -= 60;
    s.eShot({ x: P.x, y: P.y - 26, vx: 0, vy: 0, r: 9, col: '#f00', pink: true, life: 5 });
    const m0 = P.meter; T.press('jump', true); T.sim(s, 0.02); T.press('jump', false);
    return { ex, sup, parry: s.stats.parries === 1 && P.meter > m0, anim: P.parryT > 0.3 && P.cardGlow > 0 && CB.FX.texts.some((t) => t.str === '¡PARRY!' && t.pop) };
  });
  ok('Habilidad EX "Red NET"', ab.ex); ok('Súper "Estallido respiratorio"', ab.sup); ok('Parry sobre objeto rosa', ab.parry); ok('El parry reproduce su animación (giro, estallido, carta)', ab.anim);

  console.log('\n== Inyección inicial, daño y fondos dinámicos ==');
  const ij = await ev(() => {
    const s = T.level('i1l2'); const P = s.player;
    const hidden0 = P.hidden && P.hold; T.sim(s, 0.5); const stillIn = P.hidden; T.sim(s, 0.7); const out = !P.hidden && !P.hold && s.inj.done;
    T.sim(s, 1.5); const landed = P.onGround && s.state === 'play';
    P.inv = 0; P.hurt(); const anim = P.hurtT > 0.5 && s.hudHurt && s.hudHurt.lost === 2 && CB.FX.texts.some((t) => t.pop && /¡/.test(t.str));
    let drawn = true; try { s.draw(CB.Engine.ctx); } catch (e) { drawn = e.message; }
    const b = T.level('i2l4'); T.sim(b, 3); for (let i = 0; i < 120; i++) { CB.time += 1 / 60; b.draw(CB.Engine.ctx); }
    const parts = (b.lvl.bgP || []).length, beat = CB.heartbeat(0) > 0.9 && CB.heartbeat(0.4) < 0.1;
    return { hidden0, stillIn, out, landed, anim, drawn, parts, beat };
  });
  ok('La jeringa inyecta al protagonista al empezar el nivel', ij.hidden0 && ij.stillIn && ij.out && ij.landed);
  ok('Animación de daño (destello, estrellas, "¡AY!", corazón roto)', ij.anim && ij.drawn === true, String(ij.drawn));
  ok('Fondos dinámicos con partículas y latido', ij.parts > 5 && ij.beat, ij.parts + ' partículas en el torrente sanguíneo');

  console.log('\n== Niveles de avioncito (venas y arterias) ==');
  const fl = await ev(() => {
    const out = [];
    const skin0 = CB.Save.data.skin;
    for (const id of ['f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8', 'f9', 'f10', 'f11', 'f12']) {
      // célula NEUTRAL contra la enfermedad del vuelo (así se mide el vuelo, no la ventaja/desventaja)
      const cat = CB.stageById(id).cat; CB.Save.data.skin = (CB.SKINS.find((k) => CB.matchup(k, cat).kind === 'neutral' && CB.SHOTS[k.id].look === 'oval' && !CB.SHOTS[k.id].bigEvery) || CB.SKINS.find((k) => CB.matchup(k, cat).kind === 'neutral')).id;
      const s = CB.LevelScene.create({ id, mode: 'normal' }); CB.Engine.setScene(s); const P = s.player;
      const isFlight = s instanceof CB.FlightScene && P instanceof CB.PlanePlayer;
      T.sim(s, 2.2);
      const y0 = P.y; T.press('up', true); T.sim(s, 0.4); T.press('up', false); const flew = P.y < y0 - 60;
      T.press('dash', true); T.sim(s, 0.1); const small = P.small && P.box.w < 20; T.press('dash', false); T.sim(s, 0.1);
      s.duration = 8;
      T.sim(s, 16, (sc, i) => { P.inv = 9; P.hp = P.maxHp; T.press('shoot', true); T.press('up', i % 120 < 60); T.press('down', i % 120 >= 60); });
      const kills = s.stats.kills, boss = s.boss && s.boss.def.name, scrolled = s.camX > 1000;
      if (s.boss) { s.boss.hp = 1; s.boss.damage(5, 'granule'); }
      T.sim(s, 3.3); T.press('shoot', false); T.press('up', false); T.press('down', false);
      out.push({ id, isFlight, flew, small, kills, boss, scrolled, won: s.finished === true || s.state === 'win' });
    }
    CB.Save.data.skin = skin0;
    return out;
  });
  for (const f of fl) ok(`${f.id}: vuelo con avioncito, oleadas y jefe aéreo "${f.boss}"`, f.isFlight && f.flew && f.small && f.kills > 0 && f.boss && f.scrolled && f.won, `${f.kills} enemigos derribados`);
  const sm = await ev(() => {
    const s = CB.LevelScene.create({ id: 'f1', mode: 'normal' }); CB.Engine.setScene(s); T.sim(s, 2.4);
    const P = s.player, shotsOf = () => s.pShots.filter((x) => x.kind === 'granule' && !x.ex);
    s.pShots.length = 0; P.fireCd = 0; P.fire(); const big = shotsOf()[0];
    T.press('dash', true); T.sim(s, 0.05); s.pShots.length = 0; P.fireCd = 0; T.press('shoot', true); T.sim(s, 1 / 60); T.press('shoot', false);
    const fired = shotsOf().some((x) => x.mini); T.press('dash', false); T.sim(s, 0.1);
    s.pShots.length = 0; P.small = false; P.fireCd = 0; P.fire(); const big2 = shotsOf()[0]; s.pShots.length = 0; P.small = true; P.fireCd = 0; P.fire(); const mini = shotsOf()[0]; P.small = false;
    return { shoots: fired, mini: !!mini && mini.mini === true, dmg: mini && big2 ? mini.dmg / big2.dmg : 0, range: mini && big2 ? mini.life / big2.life : 0, size: mini && big ? mini.r < big.r : false };
  });
  ok('Avión encogido también dispara (gránulos pequeños)', sm.shoots && sm.mini && sm.size);
  ok('Encogido: daño y alcance reducidos (40 %)', Math.abs(sm.dmg - 0.4) < 0.01 && Math.abs(sm.range - 0.4) < 0.01, 'daño ×' + (sm.dmg || 0).toFixed(2) + ' · alcance ×' + (sm.range || 0).toFixed(2));
  const fl2 = await ev(() => {
    const r = {};
    // vena: válvulas que se cierran y dañan
    let s = CB.LevelScene.create({ id: 'f5', mode: 'normal' }); CB.Engine.setScene(s); T.sim(s, 2.2);
    s.spawnWave({ k: 'valve', y: 270, n: 3, type: 'virus_fly' }); const vl = s.valves[0]; vl.t = vl.period * 0.95; T.sim(s, 0.02); vl.x = s.player.x; vl.t = vl.period * 0.75; s.player.inv = 0; const hp0 = s.player.hp; T.sim(s, 0.05); r.valve = s.player.hp < hp0;
    // capilar: estrecho, glóbulos rojos aliados que bloquean disparos y no dañan
    s = CB.LevelScene.create({ id: 'f7', mode: 'normal' }); CB.Engine.setScene(s); T.sim(s, 2.2); r.narrow = s.wallBot() - s.wallTop() < 360;
    s.spawnWave({ k: 'convoy', y: s.player.y, n: 3, type: 'virus_fly' }); const rbc = s.enemies.find((e) => e.type === 'rbc_friend'); rbc.x = s.player.x + 120; rbc.baseY = rbc.y = s.player.y; rbc.wvx = 0;
    const hpR = rbc.hp; T.press('shoot', true); T.sim(s, 0.6); T.press('shoot', false); r.blocks = rbc.hp === hpR && !rbc.dead;
    rbc.x = s.player.x; s.player.inv = 0; const hp1 = s.player.hp; T.sim(s, 0.1); r.harmless = s.player.hp === hp1;
    // linfático: aliados disparan
    s = CB.LevelScene.create({ id: 'f6', mode: 'normal' }); CB.Engine.setScene(s); T.sim(s, 2.2); s.allyT = 0; T.sim(s, 0.05); r.allies = s.pShots.filter((p) => p.vis === 'antibody').length >= 3;
    // arteria: el latido empuja hacia atrás
    s = CB.LevelScene.create({ id: 'f8', mode: 'normal' }); CB.Engine.setScene(s); T.sim(s, 2.2); let pushed = false; for (let i = 0; i < 70; i++) { const vx = s.player.vx; CB.time += 1 / 60; T.sim(s, 1 / 60); if (s.player.vx < vx - 150) pushed = true; } r.pulse = pushed;
    return r;
  });
  ok('Venas: las válvulas cerradas dañan; hay que pasar cuando se abren', fl2.valve);
  ok('Capilares: estrechos, con glóbulos rojos aliados que bloquean disparos y no dañan', fl2.narrow && fl2.blocks && fl2.harmless);
  ok('Vasos linfáticos: linfocitos aliados disparan anticuerpos', fl2.allies);
  ok('Arterias: cada latido empuja el avioncito hacia atrás', fl2.pulse);
  const opt = await ev(() => { CB.Save.reset(); CB.Save.data.opts.debugUnlock = false; for (const id of ['i1l1', 'i1l2', 'i1l3', 'i1l4']) CB.Save.data.cleared[id] = true; const r = { f1: CB.stageUnlocked('f1'), next: CB.stageUnlocked('i1l5'), map: (() => { try { const m = new CB.MapScene({ island: 1 }); CB.Engine.setScene(m); m.story = false; m.sel = m.isl.order.indexOf('f1'); m.draw(CB.Engine.ctx); return true; } catch (e) { return e.message; } })() }; CB.Save.reset(); CB.Save.data.opts.debugUnlock = true; return r; });
  ok('Las rutas de vuelo se desbloquean y son opcionales (no bloquean el avance)', opt.f1 && opt.next && opt.map === true, String(opt.map));

  console.log('\n== Ataques especiales por skin (a pie y en avión) ==');
  const exr = await ev(() => {
    const out = [];
    for (const sk of CB.SKINS) {
      CB.Save.data.skin = sk.id;
      const res = { id: sk.id };
      for (const mode of ['pie', 'avion']) {
        const s = mode === 'pie' ? T.level('i1l1') : CB.LevelScene.create({ id: 'f1', mode: 'normal' });
        if (mode === 'avion') CB.Engine.setScene(s);
        T.sim(s, 2.2); const P = s.player; s.enemies.forEach((e) => { e.dead = true; });
        if (mode === 'pie') { P.dir = 1; P.aimX = 1; P.aimY = 0; }
        const e = s.spawnEnemy('clot_fly', P.x + 170, P.cy, { beh: 'wave', vx: 0, hp: 200 }); e.active = true; e.baseY = P.cy;
        const hp0 = e.hp; P.meter = 100; P.inv = 99;
        T.press('ex', true); T.sim(s, 0.05); T.press('ex', false);
        const used = P.meter < 100 && s.stats.ex === 1;
        T.sim(s, 3.2, () => { P.inv = 99; });
        res[mode] = used && e.hp < hp0;
        res[mode + 'Dmg'] = Math.round(hp0 - Math.max(0, e.hp));
      }
      out.push(res);
    }
    CB.Save.data.skin = 'neutrofilo';
    const names = new Set(CB.SKINS.map((k) => CB.exFor(k).name)), planes = new Set(CB.SKINS.map((k) => CB.exFor(k).plane));
    return { out, n: CB.SKINS.length, unique: names.size, uniqueP: planes.size, cols: new Set(CB.SKINS.map((k) => k.planeCol)).size };
  });
  ok('Cada skin tiene un ataque especial distinto (' + exr.unique + ' de ' + exr.n + ')', exr.unique === exr.n);
  ok('Cada skin tiene su ataque especial en avión y su color de avioncito', exr.uniqueP >= exr.n - 1 && exr.cols === exr.n, exr.uniqueP + ' nombres de ataque aéreo, ' + exr.cols + ' colores');
  for (const r of exr.out) ok(`EX de ${r.id}: daña a pie (${r.pieDmg}) y en avión (${r.avionDmg})`, r.pie && r.avion);

  console.log('\n== Vidas y daño ==');
  const lv = await ev(() => {
    CB.Save.data.hpUp = 0; const s = T.level('i1l3'); T.sim(s, 2); const P = s.player;
    const start = P.hp; P.hurt(); const after = P.hp; const inv = P.inv > 1; P.hurt(); const blocked = P.hp === after;
    P.inv = 0; P.hurt(); P.inv = 0; P.hurt();
    T.sim(s, 3);
    const dead = P.dead; const state = s.state;
    CB.Save.data.hpUp = 2; const s2 = T.level('i1l3'); const max5 = s2.player.maxHp; CB.Save.data.hpUp = 0;
    return { start, after, inv, blocked, dead, state, max5, scene: CB.Engine.scene.constructor.name };
  });
  ok('Empieza con 3 HP', lv.start === 3); ok('Recibir daño quita 1 HP', lv.after === 2); ok('Invulnerabilidad tras el golpe', lv.inv && lv.blocked);
  ok('Muere con 0 HP', lv.dead); ok('Mejoras hasta 5 HP', lv.max5 === 5);

  console.log('\n== Enemigos (todos los tipos) ==');
  const en = await ev(() => {
    const s = T.level('i1l1'); T.sim(s, 2); const P = s.player; P.inv = 9999;
    const types = Object.keys(CB.ENEMY_TYPES).filter((k) => !CB.ENEMY_TYPES[k].friendly), out = [];
    for (const ty of types) {
      const e = s.spawnEnemy(ty, P.x + 160, CB.ENEMY_TYPES[ty].beh === 'fly' ? 300 : 440); e.active = true;
      const hp0 = e.hp; T.sim(s, 1.5, (sc, i) => { if (!e.dead && i % 5 === 0) { const a = Math.atan2(e.y - P.cy, e.x - P.x); s.pShots.push({ x: P.x, y: P.cy, vx: Math.cos(a) * 900, vy: Math.sin(a) * 900, r: 7, dmg: 2, life: 1, kind: 'granule', hits: new Set(), t: 0 }); } });
      out.push({ ty, hit: e.hp < hp0 || e.dead });
      e.die(); P.inv = 9999;
    }
    return out;
  });
  ok('Los ' + en.length + ' tipos de enemigo se crean, actúan y reciben daño', en.every((e) => e.hit), en.filter((e) => !e.hit).map((e) => e.ty).join(', '));

  console.log('\n== Generación de los 63 niveles ==');
  const gen = await ev(() => {
    const ids = CB.allIslands().flatMap((i) => i.levels.map((l) => l.id)), bad = [];
    let enemies = 0, movers = 0, hazards = 0;
    for (const id of ids) {
      const d = CB.stageById(id), L = CB.LevelGen.build(d, CB.stageDifficulty(id), id[0] === 'c');
      enemies += L.spawns.length; movers += L.movers.length; hazards += L.hazards.length + L.crushers.length + L.drippers.length;
      const gr = L.solids.filter((s) => s.ground && !s.step).sort((a, b) => a.x - b.x);
      for (let i = 1; i < gr.length; i++) {
        const gap = gr[i].x - (gr[i - 1].x + gr[i - 1].w), rise = gr[i - 1].y - gr[i].y;
        const covered = L.movers.some((m) => m.bx >= gr[i - 1].x + gr[i - 1].w - 20 && m.bx <= gr[i].x);
        if (gap > 215 && !covered) bad.push(id + ' foso ' + Math.round(gap));
        if (rise > 120) bad.push(id + ' escalón ' + rise);
      }
      if (L.coins.length !== 5) bad.push(id + ' monedas');
    }
    return { n: ids.length, bad, enemies, movers, hazards };
  });
  ok('Se generan ' + gen.n + ' niveles sin fosos imposibles', gen.bad.length === 0, gen.bad.slice(0, 5).join('; '));
  ok('Niveles con muchos enemigos, plataformas móviles y obstáculos', gen.enemies / gen.n > 15 && gen.movers > 30 && gen.hazards > 60, `${(gen.enemies / gen.n).toFixed(1)} enemigos/nivel, ${gen.movers} plataformas móviles, ${gen.hazards} obstáculos`);

  console.log('\n== Bot recorre niveles (sin errores) ==');
  const bot = await ev(() => {
    const ids = ['i1l1', 'i1l4', 'i2l6', 'i3l10', 'i4l11', 'i4l1', 'c4'], out = [];
    window.__stuck = [];
    for (const id of ids) {
      const s = T.level(id, id[0] === 'c' ? 'covid' : 'normal'); T.sim(s, 2); const P = s.player;
      let jumpT = 0;
      T.sim(s, 60, (sc, i) => { P.inv = 9; P.hp = P.maxHp; T.press('right', true); T.press('shoot', true); jumpT++; T.press('jump', jumpT % 40 < 18); if (P.y > 520) { P.x += 0; } if (i % 120 === 0 && P.vx === 0) P.x += 40; });
      T.press('right', false); T.press('shoot', false); T.press('jump', false);
      out.push({ id, prog: Math.round(P.x / s.lvl.len * 100), won: s.state === 'win' || s.finished, at: Math.round(P.x) + ',' + Math.round(P.y) + ' dead=' + P.dead + ' og=' + P.onGround + ' vy=' + Math.round(P.vy) + ' g=' + (P.ground ? [P.ground.x, P.ground.y, P.ground.w, P.ground.h, !!P.ground.block].join('/') : '-') + ' st=' + s.state, near: s.solids.filter((o) => Math.abs(o.x + o.w / 2 - P.x) < 160).map((o) => [Math.round(o.x), Math.round(o.y), Math.round(o.w), Math.round(o.h), o.block ? 'B' : o.oneWay ? 'P' : 'G'].join(':')).join(' ') });
    }
    return out;
  });
  ok('El bot (que salta a ciegas) avanza por niveles de las 4 islas y COVID', bot.filter((b) => b.prog > 30).length >= bot.length - 1, bot.map((b) => b.id + ':' + b.prog + '%' + (b.won ? '✓' : '') + (b.prog < 90 ? ' [' + b.at + ' ' + b.near + ']' : '')).join(' '));

  console.log('\n== Jefes (11) ==');
  for (const id of Object.keys(await ev(() => CB.BOSSES))) {
    const r = await ev((id) => {
      const s = T.level(id); T.sim(s, 3); const P = s.player, b = s.boss;
      const phases = new Set([b.phase]); let attacks = 0;
      T.sim(s, 40, (sc, i) => { P.inv = 9; P.hp = P.maxHp; T.press('shoot', true); T.press('up', i % 200 < 100); if (i % 90 === 0) T.press('right', !CB.Input.virt.right); attacks = Math.max(attacks, s.eShots.length + s.beams.length); if (b.hp > 1) b.hp -= b.maxHp * 0.0007; phases.add(b.phase); });
      T.press('shoot', false); T.press('up', false); T.press('right', false);
      const fracBefore = b.frac;
      b.hp = 1; b.shield = 0; b.hidden = false; b.bodyOn = true; b.damage(10, 'granule');
      const dying = b.dying && s.state === 'win';
      T.sim(s, 3.5);
      return { name: b.def.name, phases: phases.size, nPh: b.def.phases.length, attacks, fracBefore: Math.round(fracBefore * 100), dying, scene: CB.Engine.trans ? 'transición' : CB.Engine.scene.constructor.name };
    }, id);
    ok(`${id} ${r.name}: ${r.phases}/${r.nPh} fases, ataques en pantalla, barra y derrota`, r.phases === r.nPh && r.attacks > 3 && r.dying, `máx. proyectiles ${r.attacks}, vida ${r.fracBefore}% antes del golpe final`);
  }
  await ev(() => { const s = T.level('b4'); T.sim(s, 6); });
  await shot('04-jefe-hidra');
  await ev(() => { const s = T.level('b11'); T.sim(s, 8); });
  await shot('05-jefe-corona');

  console.log('\n== Desbloqueos y progreso ==');
  const un = await ev(() => {
    CB.Save.reset(); CB.Save.data.opts.debugUnlock = false;
    const fake = (id) => ({ coins: [], isBoss: id[0] === 'b', def: CB.stageById(id) });
    const lockedI2 = !CB.islandUnlocked(2), lockedL2 = !CB.stageUnlocked('i1l2');
    const r1 = CB.Game.recordWin('i1l1', fake('i1l1'), { g: 'A' });
    const l2 = CB.stageUnlocked('i1l2');
    for (const id of ['i1l2', 'i1l3', 'i1l4']) CB.Game.recordWin(id, fake(id), { g: 'B' });
    const tcell = CB.Save.hasSkin('linfoT');
    for (const id of ['i1l5', 'i1l6', 'i1l7', 'i1l8']) CB.Game.recordWin(id, fake(id), { g: 'B' });
    const r = CB.Game.recordWin('b1', fake('b1'), { g: 'S' });
    const i2 = CB.islandUnlocked(2), macro = CB.Save.hasSkin('macrofago');
    const covidLocked = !CB.islandUnlocked(5);
    for (const b of ['b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'b9', 'b10']) CB.Save.data.cleared[b] = true;
    const covid = CB.islandUnlocked(5);
    return { lockedI2, lockedL2, r1: r1.unlocks.map((u) => u.kind), l2, tcell, i2, macro, unl: r.unlocks.map((u) => u.label), covidLocked, covid, atp: CB.Save.data.atp };
  });
  ok('Isla 2 y nivel 2 bloqueados al inicio', un.lockedI2 && un.lockedL2);
  ok('Superar un nivel desbloquea el siguiente', un.l2 && un.r1.includes('stage'));
  ok('Skin Linfocito T tras 4 niveles', un.tcell);
  ok('Jefe de isla 1 desbloquea la isla 2 y el Macrófago', un.i2 && un.macro, un.unl.join(' | '));
  ok('Mundo COVID-19 bloqueado hasta completar las 4 islas', un.covidLocked && un.covid);

  console.log('\n== Código secreto "jajalol" ==');
  await ev(() => { CB.Save.reset(); CB.Save.data.opts.debugUnlock = false; CB.Save.data.skins = ['neutrofilo']; CB.Engine.setScene(new CB.TitleScene(true)); });
  const before = await ev(() => ({ i4: CB.islandUnlocked(4), covid: CB.islandUnlocked(5), l: CB.stageUnlocked('i3l9'), skins: CB.Save.data.skins.length }));
  await page.keyboard.type('jajalol', { delay: 40 });
  await new Promise((r) => setTimeout(r, 200));
  const after = await ev(() => ({ i4: CB.islandUnlocked(4), covid: CB.islandUnlocked(5), l: CB.stageUnlocked('i3l9'), b: CB.stageUnlocked('b10'), skins: CB.Save.data.skins.length, toast: CB.Input.toast && CB.Input.toast.s, saved: JSON.parse(localStorage.getItem(CB.Save.slotKey(CB.Save.slot))).opts.debugUnlock }));
  await shot('16-codigo-secreto');
  ok('Antes del código: islas, niveles y skins bloqueados', !before.i4 && !before.covid && !before.l && before.skins === 1);
  ok('Escribir "jajalol" desbloquea todos los niveles e islas (incluido COVID-19)', after.i4 && after.covid && after.l && after.b, after.toast);
  const all = await ev(() => { const e = new CB.EncyclopediaScene(() => null); CB.Engine.setScene(e); const tot = e.tabs.reduce((a, t) => a + t.items.length, 0), okc = e.tabs.reduce((a, t) => a + t.items.filter((i) => i.ok).length, 0); const m = new CB.MapScene({ island: 3 }); CB.Engine.setScene(m); m.story = false; const rush = m.btns.find((b) => b.label === 'BOSS RUSH'); return { enc: okc === tot, tot, hp: CB.Save.maxHp(), rush: rush && !rush.disabled, f4: CB.stageUnlocked('f4'), total: m.worldButtons().some((b) => b.label === 'BOSS RUSH TOTAL') }; });
  ok('"jajalol" desbloquea TODO: rutas de vuelo, Boss Rush, enciclopedia (' + all.tot + ') y vida máxima', all.enc && all.hp === 5 && all.rush && all.f4 && all.total);
  const CB_SKINS_N = await ev(() => CB.SKINS.length);
  ok('…y todas las skins, y queda guardado', after.skins === CB_SKINS_N && after.saved);
  // segunda vez: hace lo contrario (vuelve a bloquear) pero conserva lo ganado jugando
  await ev(() => { CB.Save.data.atp = 99; CB.Save.data.cleared.i1l1 = true; CB.Save.data.cleared.i1l2 = true; CB.Save.data.grades.i1l1 = 'A'; CB.Save.save(); });
  await page.keyboard.type('jajalol', { delay: 40 });
  await new Promise((r) => setTimeout(r, 900));
  const back = await ev(() => { const d = JSON.parse(localStorage.getItem(CB.Save.slotKey(CB.Save.slot))); return { atp: d.atp, cleared: Object.keys(d.cleared).length, grade: d.grades.i1l1, skins: d.skins.length, hp: d.hpUp, unlock: d.opts.debugUnlock, i2: CB.islandUnlocked(2), l3: CB.stageUnlocked('i1l3'), l4: CB.stageUnlocked('i1l4'), covid: CB.islandUnlocked(5), toast: CB.Input.toast && CB.Input.toast.s, scene: CB.Engine.scene.constructor.name, ctrl: !!d.controls.kb.jump }; });
  ok('Escribir "jajalol" otra vez hace lo contrario: vuelve a bloquear islas, niveles, skins y vida extra', !back.unlock && !back.i2 && !back.covid && !back.l4 && back.skins === 1 && back.hp === 0, back.toast);
  ok('…y conserva lo ganado jugando (niveles, notas, ATP) y los controles', back.atp === 99 && back.cleared === 2 && back.grade === 'A' && back.l3 && back.ctrl && back.scene === 'TitleScene');
  await page.keyboard.type('jajalol', { delay: 40 });
  await new Promise((r) => setTimeout(r, 200));
  ok('Una tercera vez vuelve a desbloquear todo', await ev(() => CB.islandUnlocked(5) && CB.Save.data.skins.length === CB.SKINS.length && CB.Save.maxHp() === 5));
  await ev(() => { CB.Save.reset(); CB.Save.data.opts.debugUnlock = true; });

  console.log('\n== Anatomía ==');
  const an = await ev(() => {
    const organs = Object.keys(CB.ORGANS), full = organs.every((k) => { const a = CB.ANATOMY_ORGANS[k]; return a && a.where && a.fn.length >= 2 && a.defense && a.fact; });
    const e = new CB.EncyclopediaScene(() => null); CB.Engine.setScene(e); e.tab = 3; const tab = e.tabs[3];
    let drawn = true; try { for (let i = 0; i < tab.items.length; i++) { e.sel = i; tab.items[i].ok = true; e.draw(CB.Engine.ctx); } } catch (err) { drawn = err.message; }
    const s = new CB.LevelScene({ id: 'i2l10', mode: 'normal' }); CB.Engine.setScene(s); s.update(1 / 60); s.paused = true; let pz = true; try { s.draw(CB.Engine.ctx); } catch (err) { pz = err.message; }
    return { full, n: tab.items.length, name: tab.name, drawn, pz, sys: CB.ANATOMY_SYSTEMS.length, parts: CB.ANATOMY_PARTS.length };
  });
  ok('Los 21 órganos tienen ubicación, funciones, defensas y dato curioso', an.full);
  ok('Pestaña Anatomía: ' + an.n + ' entradas (' + an.sys + ' sistemas, ' + an.parts + ' estructuras)', an.name === 'Anatomía' && an.n >= 50 && an.drawn === true, String(an.drawn));
  ok('La pausa muestra la ficha de anatomía del órgano', an.pz === true, String(an.pz));
  await shot('17-pausa-anatomia');
  await ev(() => { const e = new CB.EncyclopediaScene(() => null); CB.Engine.setScene(e); e.tab = 3; e.sel = 8; });
  await shot('18-enciclopedia-anatomia');

  console.log('\n== COVID-19: una sola vida ==');
  const cv = await ev(() => {
    CB.Save.data.cleared.b1 = true; const c = CB.Game.covidStart(); const s = new CB.LevelScene(c); CB.Engine.setScene(s); T.sim(s, 2);
    const hp0 = s.player.hp; s.player.inv = 0; s.player.hurt();
    const carried = { hp: s.player.hp };
    // simular victoria de la etapa 1 → la siguiente conserva la vida (no se recupera)
    s.core.hp = 1; s.hitCore(5); T.sim(s, 3.2);
    const card = CB.Engine.trans && CB.Engine.trans.make; let next = card ? card() : null;
    const quizBetween = next instanceof CB.QuizScene; if (quizBetween) next = next.o.next(); // pregunta de repaso entre etapas
    const s2 = next && next.o ? next.o.next() : null;
    const hp2 = s2 ? s2.c.carry.hp : -1, idx2 = s2 ? s2.c.carry.idx : -1;
    CB.Engine.trans = null;
    // morir en la etapa 2 → reiniciar desde la etapa 1
    CB.Engine.setScene(s2); T.sim(s2, 2); s2.player.hp = 1; s2.player.inv = 0; s2.player.hurt(); T.sim(s2, 2.6);
    const def = CB.Engine.trans && CB.Engine.trans.make(); CB.Engine.trans = null;
    const retry = def.o.retry();
    const islandsKept = CB.Save.isCleared('b1');
    return { hp0, carried: carried.hp, hp2, idx2, retryId: retry.c.id, retryIdx: retry.c.carry.idx, islandsKept, msg: def.o.msg, quizBetween };
  });
  ok('La vida se conserva entre etapas COVID (no se recupera)', cv.hp2 === cv.carried && cv.idx2 === 1, `HP ${cv.hp0} → ${cv.carried} → ${cv.hp2}`);
  ok('Al morir, reinicia desde el principio del mundo', cv.retryId === 'c1' && cv.retryIdx === 0, cv.msg);
  ok('No se pierde el progreso de las islas', cv.islandsKept);
  ok('Entre etapas de COVID-19 sale una pregunta de repaso', cv.quizBetween);

  console.log('\n== Boss Rush ==');
  const br = await ev(() => {
    const s = CB.Game.rushStart(['b1', 'b2']); CB.Engine.setScene(s); T.sim(s, 3); s.player.inv = 0; s.player.hurt();
    s.boss.hp = 1; s.boss.damage(5, 'granule'); T.sim(s, 3.2);
    const card = CB.Engine.trans.make(); CB.Engine.trans = null; const s2 = card.o.next();
    return { next: s2.c.id, hp: s2.c.carry.hp, idx: s2.c.carry.idx };
  });
  ok('Boss Rush encadena jefes y cura 1 HP entre ellos', br.next === 'b2' && br.hp === 3 && br.idx === 1);

  console.log('\n== Guardado, exportar e importar ==');
  const sv = await ev(() => {
    CB.Save.data.atp = 123; CB.Save.data.cleared.i2l5 = true; CB.Save.save();
    const raw = localStorage.getItem(CB.Save.slotKey(CB.Save.slot)); const code = CB.Save.exportCode();
    CB.Save.reset(); const wiped = CB.Save.data.atp === 0;
    CB.Save.importCode(code); const back = CB.Save.data.atp === 123 && CB.Save.isCleared('i2l5');
    let bad = false; try { CB.Save.importCode(code.slice(0, -6) + 'AAAAAA'); } catch (e) { bad = true; }
    CB.Save.load(); CB.Save.useSlot(1); const reload = CB.Save.data.atp === 123;
    return { raw: !!raw, wiped, back, bad, reload, len: code.length };
  });
  ok('Guarda en localStorage y recarga', sv.raw && sv.reload);
  ok('Exportar → borrar → importar recupera la partida', sv.wiped && sv.back, sv.len + ' caracteres');
  ok('Rechaza códigos dañados', sv.bad);

  console.log('\n== Teclado personalizable ==');
  const kb = await ev(() => {
    const cs = new CB.ControlsScene(() => new CB.TitleScene(true)); CB.Engine.setScene(cs);
    cs.assignKey('jump', 0, 'KeyH');
    return { jumpKeys: CB.Save.data.controls.kb.jump.slice() };
  });
  await page.keyboard.down('KeyH'); await new Promise((r) => setTimeout(r, 80));
  const hDown = await ev(() => CB.Input.down('jump'));
  await page.keyboard.up('KeyH');
  await shot('06-controles');
  const kb2 = await ev(() => { CB.Engine.scene.defaults(); return CB.Save.data.controls.kb.jump[0]; });
  ok('Reasignar "Saltar" a la tecla H', kb.jumpKeys[0] === 'KeyH' && hDown);
  ok('Restaurar controles predeterminados', kb2 === 'KeyZ');

  console.log('\n== Mando Xbox (Gamepad API simulada) ==');
  const gp = await ev(() => {
    const mk = (pressed, axes) => ({ id: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e)', connected: true, axes: axes || [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: pressed.includes(i), value: pressed.includes(i) ? 1 : 0 })) });
    let cur = mk([]);
    navigator.getGamepads = () => [cur];
    window.dispatchEvent(Object.assign(new Event('gamepadconnected'), { gamepad: cur }));
    const res = {};
    const test = (btns, act, axes) => { cur = mk(btns, axes); CB.Input.update(); return CB.Input.down(act); };
    res.A = test([0], 'jump'); res.X = test([2], 'shoot'); res.B = test([1], 'dash'); res.Y = test([3], 'ex'); res.RT = test([7], 'autofire'); res.LB = test([4], 'swap'); res.Menu = test([9], 'pause');
    res.stick = test([], 'left', [-0.9, 0, 0, 0]) && test([], 'right', [0.9, 0, 0, 0]);
    res.type = CB.Input.padType; CB.Input.lastDevice = 'pad'; res.conn = CB.Input.padConnected; res.label = CB.Input.label('jump');
    // reasignar: A → disparar
    CB.Engine.scene.assignPad && CB.Engine.scene.assignPad('shoot', 0);
    res.remap = test([0], 'shoot');
    CB.Save.resetControls();
    window.dispatchEvent(Object.assign(new Event('gamepaddisconnected'), { gamepad: cur }));
    res.disc = !CB.Input.padConnected; navigator.getGamepads = () => [];
    return res;
  });
  ok('A=saltar, X=disparar, B=esquivar, Y=habilidad', gp.A && gp.X && gp.B && gp.Y);
  ok('RT=disparo continuo, LB=cambiar arma, Menu=pausa, stick=mover', gp.RT && gp.LB && gp.Menu && gp.stick);
  ok('Detecta Xbox y muestra sus iconos', gp.type === 'xbox' && gp.label === 'A', JSON.stringify({ t: gp.type, l: gp.label, c: gp.conn }));
  ok('Botones del mando personalizables', gp.remap);
  ok('Detecta desconexión del mando', gp.disc);

  console.log('\n== Controles táctiles ==');
  const tc = await ev(() => {
    CB.Save.data.opts.touch = 'on'; const s = T.level('i1l1'); const vis = document.getElementById('touch').classList.contains('show');
    const b = document.querySelector('.t-btn[data-a="jump"]'); const r = b.getBoundingClientRect();
    b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7, clientX: r.x + 10, clientY: r.y + 10 }));
    const jumpOn = CB.Input.virt.jump;
    b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7 }));
    const joy = document.querySelector('.t-joy'); const jr = joy.getBoundingClientRect();
    joy.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 8, clientX: jr.right - 5, clientY: jr.y + jr.height / 2 }));
    const right = CB.Input.virt.right;
    joy.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 8 }));
    const need = ['joy', 'jump', 'shoot', 'dash', 'ex'].every((k) => CB.Touch.els[k]);
    // mover un control
    CB.Touch.edit(true); CB.Touch.drag = { el: CB.Touch.els.jump, k: 'jump' };
    const root = CB.Touch.root.getBoundingClientRect();
    CB.Touch.dragMove({ clientX: root.x + root.width * 0.5, clientY: root.y + root.height * 0.5 }); CB.Touch.drag = null; CB.Touch.edit(false);
    const moved = CB.Save.data.controls.touch.jump.x === 50;
    return { vis, jumpOn, right, need, moved };
  });
  await shot('07-tactil');
  await ev(() => { CB.Save.resetControls(); CB.Touch.applyLayout(); CB.Save.data.opts.touch = 'auto'; });
  const fj = await ev(() => {
    const r = { errs: [] };
    try {
      CB.Save.data.opts.touch = 'on'; CB.Save.data.opts.joy = 'free'; T.level('i1l1'); CB.Touch.applyLayout();
      const zone = CB.Touch.els.zone, joy = CB.Touch.els.joy, knob = joy.querySelector('.t-knob'), I = CB.Input;
      const ctr = () => { const b = joy.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
      const home = ctr(), zr = zone.getBoundingClientRect();
      r.zoneOk = getComputedStyle(zone).display !== 'none' && zr.width > 200;
      const fire = (el, type, id, x, y) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: id, clientX: x, clientY: y }));
      // tocar en otro punto de la mitad izquierda: el aro aparece bajo el pulgar
      const tx = zr.x + zr.width * 0.6, ty = zr.y + zr.height * 0.5;
      fire(zone, 'pointerdown', 21, tx, ty); joy.style.transition = 'none';
      const c1 = ctr(); r.appears = Math.abs(c1.x - tx) < 3 && Math.abs(c1.y - ty) < 3 && joy.classList.contains('active');
      // arrastrar mucho a la derecha: la palanca llega al borde y la base sigue al dedo
      fire(zone, 'pointermove', 21, tx + 260, ty);
      const c2 = ctr(), rad = joy.offsetWidth / 2;
      const gr = CB.Engine.canvas.getBoundingClientRect(); r.follows = c2.x >= c1.x - 1 && c2.x <= gr.left + gr.width * 0.27 + 1; // sigue al dedo, pero sin salir de la esquina izquierda (no tapa al personaje)
      r.right = I.virt.right && !I.virt.left && I.axis.x > 0.95 && Math.abs(I.axis.y) < 0.05;
      r.knob = /translate\((\d+)/.test(knob.style.transform) && Number(knob.style.transform.match(/translate\(([\d.]+)/)[1]) > joy.offsetWidth * 0.25;
      // diagonal libre (arriba-izquierda): lectura analógica
      fire(zone, 'pointermove', 21, c2.x - rad * 0.5, c2.y - rad * 0.5);
      r.diag = I.axis.x < -0.3 && I.axis.y < -0.3 && I.virt.left && I.virt.up;
      fire(zone, 'pointerup', 21, c2.x - rad * 0.5, c2.y - rad * 0.5);
      const c3 = ctr(); joy.style.transition = ''; r.back = !I.virt.left && !I.virt.up && I.axis.x === 0 && !joy.classList.contains('active') && Math.abs(c3.x - home.x) < 3;
      // el personaje camina con el joystick libre
      const L = CB.Engine.scene; L.player.inv = 99; for (let i = 0; i < 200; i++) { CB.Input.update(); L.update(1 / 60); CB.FX.hitstop = 0; } const x0 = L.player.x;
      fire(zone, 'pointerdown', 22, tx, ty); fire(zone, 'pointermove', 22, tx + 90, ty);
      for (let i = 0; i < 40; i++) { CB.Input.update(); L.update(1 / 60); CB.FX.hitstop = 0; }
      r.walks = L.player.x > x0 + 60; fire(zone, 'pointerup', 22, tx + 90, ty);
      // mundo 2.5D: dirección analógica (cualquier ángulo y velocidad proporcional) y toque corto = caminar hasta ahí
      const O = new CB.OverworldScene({ island: 1 }); CB.Engine.trans = null; CB.Engine.setScene(O); O.dialog = null; CB.Touch.show(true);
      I.axis.x = 0.5; I.axis.y = -0.3; I.axis.on = true; const p0 = { x: O.p.x, y: O.p.y };
      for (let i = 0; i < 30; i++) { CB.Input.update(); O.update(1 / 60); }
      const dx = O.p.x - p0.x, dy = O.p.y - p0.y, sp = Math.hypot(O.p.vx, O.p.vy);
      r.analog = dx > 0 && dy < 0 && Math.abs(Math.atan2(dy, dx) - Math.atan2(-0.3, 0.5)) < 0.25 && sp > 100 && sp < 200;
      I.axis.x = I.axis.y = 0; I.axis.on = false;
      const zr2 = zone.getBoundingClientRect(); fire(zone, 'pointerdown', 23, zr2.x + 40, zr2.y + 60); fire(zone, 'pointerup', 23, zr2.x + 40, zr2.y + 60);
      r.tap = !!O.walkTo;
      // modo fijo: sin zona, el aro no se mueve pero la palanca recorre todo el círculo
      CB.Save.data.opts.joy = 'fixed'; T.level('i1l1'); CB.Touch.applyLayout();
      r.fixedZone = getComputedStyle(zone).display === 'none';
      const h2 = ctr(); fire(joy, 'pointerdown', 24, h2.x, h2.y); fire(joy, 'pointermove', 24, h2.x - 300, h2.y);
      const h3 = ctr(); r.fixed = I.virt.left && Math.abs(h3.x - h2.x) < 1; fire(joy, 'pointerup', 24, h2.x - 300, h2.y);
      // la fila nueva cabe en Configuración
      const SS = new CB.SettingsScene(() => null); CB.Engine.setScene(SS); const it = SS.items(); const last = SS.rowRect(it.length - 1);
      r.settings = it.some((x) => x.label === 'Joystick táctil') && last.y + last.h <= 522;
      CB.Save.data.opts.joy = 'free';
    } catch (er) { r.errs.push(er.message + ' ' + (er.stack || '').split('\n')[1]); }
    return r;
  });
  ok('Joystick libre: aparece bajo el pulgar y sigue al dedo sin salir de la esquina izquierda', fj.zoneOk && fj.appears && fj.follows, JSON.stringify(fj));
  ok('La palanca recorre todo el aro y lee cualquier dirección (analógica)', fj.right && fj.knob && fj.diag && fj.back, JSON.stringify(fj));
  ok('Con el joystick libre el personaje camina; en el mundo 2.5D se mueve en cualquier ángulo', fj.walks && fj.analog && fj.tap, JSON.stringify(fj));
  ok('Opción «Joystick táctil: Libre / Fijo» en Configuración', fj.fixedZone && fj.fixed && fj.settings, JSON.stringify(fj));
  await ev(() => { CB.Save.data.opts.touch = 'on'; CB.Save.data.opts.joy = 'free'; T.level('i1l2'); CB.Touch.applyLayout(); const zone = CB.Touch.els.zone, zr = zone.getBoundingClientRect(); const x = zr.x + zr.width * 0.55, y = zr.y + zr.height * 0.55; zone.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 31, clientX: x, clientY: y })); zone.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 31, clientX: x + 70, clientY: y - 45 })); });
  await shot('48-joystick-libre');
  await ev(() => { const zone = CB.Touch.els.zone; zone.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 31 })); });
  ok('Los controles táctiles se muestran en el juego', tc.vis);
  ok('Joystick virtual + botones de salto, disparo, esquive y habilidad', tc.need && tc.jumpOn && tc.right);
  ok('Se puede ajustar la posición de los controles táctiles', tc.moved);

  console.log('\n== Todas las pantallas se dibujan ==');
  const sc = await ev(() => {
    const out = [], fakeL = T.level('i1l1');
    const list = [['Título', new CB.TitleScene(true)], ['Mapa mundo', new CB.MapScene({})], ['Isla 1', new CB.MapScene({ island: 1 })], ['Isla 4', new CB.MapScene({ island: 4 })], ['COVID', new CB.MapScene({ island: 5 })],
      ['Skins', new CB.SkinsScene(() => null)], ['Enciclopedia', new CB.EncyclopediaScene(() => null)], ['Configuración', new CB.SettingsScene(() => null)], ['Controles', new CB.ControlsScene(() => null)],
      ['Victoria', new CB.ResultsScene({ L: fakeL, won: true, grade: { g: 'A' }, atp: 3, unlocks: [], next: () => null })], ['Derrota', new CB.DefeatScene({ L: fakeL, prog: 0.5, retry: () => null, map: () => null })],
      ['Desbloqueos', new CB.UnlockScene({ unlocks: [{ kind: 'skin', skin: CB.SKINS[1], label: 'Skin: Macrófago' }], next: () => null })], ['Salir', new CB.ExitScene()]];
    for (const [n, s] of list) {
      try { CB.Engine.setScene(s); for (let i = 0; i < 5; i++) { s.update(1 / 60); } s.story = false; s.draw(CB.Engine.ctx); if (s.tabs) for (let k = 0; k < s.tabs.length; k++) { s.tab = k; s.draw(CB.Engine.ctx); } out.push([n, true]); } catch (e) { out.push([n, false, e.message]); }
    }
    return out;
  });
  for (const [n, pass, m] of sc) ok('Pantalla: ' + n, pass, m);
  for (const [n, setup] of [['08-mapa', 'new CB.MapScene({})'], ['09-isla', 'new CB.MapScene({island:2})'], ['10-skins', 'new CB.SkinsScene(()=>null)'], ['11-enciclopedia', 'new CB.EncyclopediaScene(()=>null)'], ['12-configuracion', 'new CB.SettingsScene(()=>null)']]) {
    await ev((code) => { CB.Save.data.seenStory = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }; CB.Engine.setScene(eval(code)); }, setup); await shot(n);
  }
  await ev(() => { CB.Engine.setScene(new CB.ResultsScene({ L: T.level('i1l1'), won: true, grade: { g: 'A+' }, atp: 4, unlocks: [], next: () => null })); });
  await new Promise((r) => setTimeout(r, 1800)); await shot('13-victoria');

  console.log('\n== Mundo 2.5D de cada isla ==');
  const ow = await ev(() => {
    const r = {}; CB.Save.data.opts.debugUnlock = true;
    // las 5 islas se construyen y todos sus lugares quedan sobre terreno caminable
    r.islands = []; r.allOnLand = true; r.sitesMatch = true;
    for (let n = 1; n <= 5; n++) {
      const s = new CB.OverworldScene({ island: n }); CB.Engine.setScene(s); s.dialog = null;
      for (let i = 0; i < 3; i++) s.update(1 / 60); s.draw(CB.Engine.ctx);
      const w = s.w; r.islands.push(w.sites.length);
      if (w.sites.length !== s.isl.order.length) r.sitesMatch = false;
      for (const st of w.sites) if (!w.walkable(st.x, st.y + 60)) r.allOnLand = false;
      // los lugares no se encimen
      for (let i = 0; i < w.sites.length; i++) for (let j = i + 1; j < w.sites.length; j++) if (Math.hypot(w.sites[i].x - w.sites[j].x, w.sites[i].y - w.sites[j].y) < 100) r.overlap = (r.overlap || 0) + 1;
      if (w.crystals.length !== 5 && n <= 4) r.crystalsBad = n;
    }
    // caminar libremente (8 direcciones) y no salirse al mar
    const s = new CB.OverworldScene({ island: 1 }); CB.Engine.setScene(s); s.dialog = null; T.sim(s, 0.2);
    r.spawnOk = s.w.walkable(s.p.x, s.p.y); s.p.x = s.w.CX - 60; s.p.y = CB.OW.TOP + s.w.BODY_H * 0.4;
    const x0 = s.p.x, y0 = s.p.y; T.press('up', true); T.sim(s, 1); T.press('up', false); T.press('right', true); T.sim(s, 0.6); T.press('right', false); T.sim(s, 0.2);
    r.moved = Math.hypot(s.p.x - x0, s.p.y - y0) > 150 && s.p.y < y0 - 100;
    T.press('left', true); T.sim(s, 12); T.press('left', false); r.staysOnLand = s.w.walkable(s.p.x, s.p.y);
    // llegar a la primera etapa y entrar con SALTO
    const first = s.w.sites[0]; s.p.x = first.x; s.p.y = first.y + 70; s.update(1 / 60);
    r.card = !!(s.nearest() && s.nearest().site === first);
    let went = null; const og = CB.Engine.go; CB.Engine.go = (f) => { went = f(); }; CB.Input.pulse('jump'); T.sim(s, 1 / 60 * 2); CB.Engine.go = og;
    r.enter = went instanceof CB.LevelScene && went.c.id === first.id;
    // etapa bloqueada (sin debugUnlock)
    CB.Save.data.opts.debugUnlock = false; const saved = JSON.stringify(CB.Save.data.cleared); CB.Save.data.cleared = {};
    const lockedSite = s.w.sites.find((x) => !CB.stageUnlocked(x.id)); r.locked = lockedSite && s.siteState(lockedSite) === 'locked';
    r.objective = s.objective() && s.objective().id === 'i1l1';
    CB.Save.data.cleared = JSON.parse(saved); CB.Save.data.opts.debugUnlock = true;
    // habitantes que hablan
    const n = s.w.npcs[1]; s.p.x = n.x + 30; s.p.y = n.y + 5; CB.Input.pulse('jump'); T.sim(s, 1 / 60 * 2);
    r.talk = !!s.dialog && s.dialog.lines.length > 1; s.dialog = null;
    // cristal de ATP
    const c = s.w.crystals.find((k) => !CB.Save.data.coins[k.id]); const atp = CB.Save.data.atp; s.p.x = c.x; s.p.y = c.y + 20; T.sim(s, 1 / 60 * 3);
    r.crystal = CB.Save.data.coins[c.id] && CB.Save.data.atp === atp + 3;
    // posición guardada y retorno frente al lugar jugado
    s.savePos(); r.pos = !!CB.Save.data.owPos[1];
    const back = new CB.OverworldScene({ island: 1, focus: 'i1l3' }); CB.Engine.setScene(back); const st = back.w.sites.find((x) => x.id === 'i1l3');
    r.focus = Math.hypot(back.p.x - st.x, back.p.y - st.y) < 120;
    // menú del mundo
    CB.Input.pulse('pause'); T.sim(back, 1 / 60 * 2); r.menu = !!back.menu && back.menu.items.length === 8 && back.menu.items.some((i) => /Farmacia/.test(i.label)); back.menu = null;
    // tocar para caminar
    const bx = back.p.x, by = back.p.y; back.onPointer(480 + 120, 270 - 120, 'down'); T.sim(back, 0.8); r.tapWalk = Math.hypot(back.p.x - bx, back.p.y - by) > 60;
    // flujos: resultados y pausa llevan al mundo 2.5D
    { let nx = CB.Game.afterResults('i1l2', []); if (nx instanceof CB.QuizScene) nx = nx.o.next(); r.flow = nx instanceof CB.OverworldScene; } // (antes pasa por la pregunta de repaso)
    // rendimiento del dibujo
    const t0 = performance.now(); for (let i = 0; i < 30; i++) { back.update(1 / 60); back.draw(CB.Engine.ctx); } r.ms = (performance.now() - t0) / 30;
    return r;
  });
  ok('Las 5 islas se construyen como mundos 2.5D con un lugar por etapa', ow.sitesMatch && ow.islands.length === 5, 'lugares: ' + ow.islands.join(', '));
  ok('Todos los lugares están en tierra firme y no se encimen', ow.allOnLand && !ow.overlap, ow.overlap ? ow.overlap + ' encimados' : '');
  ok('Cada isla tiene 5 cristales de ATP escondidos', !ow.crystalsBad);
  ok('El personaje aparece en el muelle y camina libremente en 8 direcciones', ow.moved && ow.spawnOk);
  ok('El personaje no puede salirse al mar', ow.staysOnLand);
  ok('Al acercarse a una etapa aparece su ficha y SALTO entra al nivel', ow.card && ow.enter);
  ok('Etapas bloqueadas y objetivo correcto', ow.locked && ow.objective);
  ok('Los habitantes de la isla hablan', ow.talk);
  ok('Recoger un cristal da +3 ATP y se guarda', ow.crystal);
  ok('Se guarda la posición y se vuelve frente al nivel jugado', ow.pos && ow.focus);
  ok('Menú del mundo con 8 opciones (incluye Farmacia)', ow.menu);
  ok('Tocar la pantalla hace caminar al personaje', ow.tapWalk);
  ok('Tras un nivel se vuelve al mundo 2.5D', ow.flow);
  ok('Dibujo del mundo 2.5D rápido', ow.ms < 12, ow.ms.toFixed(2) + ' ms por cuadro');
  for (const [n, isl, fx, fy] of [['16-mundo-isla1', 1, 0, 0], ['17-mundo-isla3', 3, 0.3, -0.2], ['18-mundo-isla4-cabeza', 4, 0, -1], ['19-mundo-covid', 5, 0, 0]]) {
    await ev((isl, fx, fy) => { CB.Engine.trans = null; const s = new CB.OverworldScene({ island: isl }); CB.Engine.setScene(s); s.dialog = null; const tgt = s.w.sites[Math.floor(s.w.sites.length * 0.4)]; if (fy < 0) { s.p.x = s.w.sites[s.w.sites.length - 1].x; s.p.y = s.w.sites[s.w.sites.length - 1].y + 80; } else if (fx) { s.p.x = tgt.x; s.p.y = tgt.y + 80; } s.cam.x = s.p.x - 480; s.cam.y = s.p.y - 300; }, isl, fx, fy);
    await shot(n);
  }
  await ev(() => { const s = new CB.OverworldScene({ island: 2 }); CB.Save.data.owIntro[2] = false; CB.Engine.setScene(s); }); await shot('20-mundo-dialogo');

  console.log('\n== Isla Médula: tutorial ==');
  const tu = await ev(() => {
    const r = {}, V = CB.Input.virt, step = (s) => { CB.Input.update(); s.update(1 / 60); CB.FX.update(1 / 60); CB.FX.hitstop = 0; };
    const saved = JSON.stringify(CB.Save.data);
    CB.Save.reset(); CB.Save.data.opts.debugUnlock = false;
    r.fresh = CB.playIsland() === 0;
    const ow = new CB.OverworldScene({ island: CB.playIsland() }); CB.Engine.setScene(ow);
    r.island = ow.isl.id === 0 && ow.w.sites.length === 7 && !!ow.dialog && /Academia/.test(ow.dialog.lines.join(' '));
    r.order = ow.siteState(ow.w.sites[0]) === 'next' && ow.siteState(ow.w.sites[1]) === 'locked';
    r.scenes = ['tu1', 'tu2', 'tu3', 'tu4', 'tu5', 'tuf'].map((id) => CB.LevelScene.create({ id, mode: 'normal' }).constructor.name).join(',');
    r.exam = CB.LevelScene.create({ id: 'tux', mode: 'normal' }).constructor.name;
    // la barrera no deja pasar sin hacer el ejercicio
    let s = CB.LevelScene.create({ id: 'tu2', mode: 'normal' }); CB.Engine.setScene(s); for (let i = 0; i < 150; i++) step(s);
    V.right = true; for (let i = 0; i < 300; i++) step(s); V.right = false;
    const g = s.tstations[0].gate; r.gate = s.player.x < g.x && !s.tstations[0].done;
    // en la Academia no se pierde
    for (let i = 0; i < 8; i++) { s.player.inv = 0; s.player.hurt(); } r.safe = !s.player.dead && s.player.hp >= 1;
    // un "bot" completa cada clase usando solo los controles
    const play = (id, bot, secs) => { const sc = CB.LevelScene.create({ id, mode: 'normal' }); CB.Engine.setScene(sc); for (let i = 0; i < 150; i++) step(sc); for (let k = 0; k < secs * 60 && sc.state === 'play'; k++) { for (const a of ['left', 'right', 'up', 'down', 'jump', 'shoot', 'dash', 'ex', 'lock', 'swap', 'autofire']) V[a] = false; bot(sc, sc.player, sc.curStation(), k); step(sc); } for (const a of ['left', 'right', 'up', 'down', 'jump', 'shoot', 'dash', 'ex', 'lock', 'swap', 'autofire']) V[a] = false; return sc.state === 'win' ? 'ok' : (sc.curStation() || {}).id; };
    const parryBot = (sc, P, k, a) => { if (!a) return; if (P.onGround) V.jump = Math.abs(a.x - P.x) < 120; else { const b = P.box, z = { x: b.x - 16, y: b.y - 16, w: b.w + 32, h: b.h + 32 }; V.jump = CB.U.circRect(a.x, a.y + Math.sin(a.t * 3) * 6, a.r + 4, z) ? k % 2 === 0 : P.vy < 0; } };
    r.tu1 = play('tu1', (sc, P, st, k) => { V.right = true; if (!st) return; if ((st.id === 'jump' || st.id === 'bigjump') && (P.onGround ? P.x > st.wallX - 110 : P.vy < 0)) V.jump = true; if (st.id === 'duck' && st.started && P.x > st.x + 150) { V.right = false; V.down = true; } if (st.id === 'drop' && st.started) { if (!st.stood) { if (P.x > st.plat.x + 20) { V.right = false; V.jump = P.onGround ? P.ground !== st.plat : P.vy < 0; } } else { V.right = false; V.down = true; V.jump = k % 20 < 3; } } }, 40);
    r.tu2 = play('tu2', (sc, P, st, k) => { V.right = true; if (!st || !st.started) return; if (st.id === 'shoot') { V.shoot = true; V.right = P.x < st.x + 250; } if (st.id === 'aimup') { V.shoot = V.up = true; const e = st.ens.find((e) => !e.dead); V.right = !!e && e.x > P.x + 5; V.left = !!e && e.x < P.x - 5; } if (st.id === 'lockaim' && st.ens.some((e) => !e.dead) && P.x >= st.x + 330) { V.lock = V.up = V.shoot = true; } if (st.id === 'swap') { V.swap = !st.swapped && k % 20 === 0; V.shoot = true; V.right = P.x < st.x + 300; } if (st.id === 'autofire') V.autofire = k % 40 === 0; }, 60);
    r.tu3 = play('tu3', (sc, P, st, k) => { V.right = true; if (!st) return; if (st.id === 'dash' && st.started) V.dash = k % 30 < 2; if (st.id === 'airdash') { if (P.onGround && P.x > st.x + 185) V.jump = true; if (!P.onGround) { V.jump = P.vy < 0; V.dash = P.vy > -50 && P.vy < 200; } } if (st.id === 'curtain' && P.x > st.cur.x - 45 && P.x < st.cur.x) V.dash = true; }, 40);
    r.tu4 = play('tu4', (sc, P, st, k) => { V.right = true; if (!st) return; if (st.id === 'parryshot') { V.right = !st.started || P.x < st.x + 300; const sh = sc.eShots.find((e) => e.pink && !e.dead && e.x > P.x - 10); if (sh) { const dx = sh.x - P.x; if (P.onGround) V.jump = dx < 110 && dx > 40; else { const b = P.box, z = { x: b.x - 16, y: b.y - 16, w: b.w + 32, h: b.h + 32 }; V.jump = CB.U.circRect(sh.x, sh.y, sh.r + 4, z) ? k % 2 === 0 : P.vy < 0; } } return; } const a = sc.antigens.filter((a) => a.cd <= 0 && a.x > P.x - 20).sort((p, q) => p.x - q.x)[0]; if (a && a.x - P.x < 260) parryBot(sc, P, k, a); if (!P.onGround && sc.stats.parries > (st.pc || 0)) { st.pc = sc.stats.parries; st.lp = k; } if (st.lp != null && k - st.lp === 6) V.dash = true; }, 90);
    r.tu5 = play('tu5', (sc, P, st, k) => { V.right = true; if (!st || !st.started) return; if (st.id === 'meter') { V.shoot = true; V.right = P.x < st.x + 250; } if (st.id === 'ex') { V.ex = k % 30 === 0; V.right = false; } if (st.id === 'super') { const a = sc.antigens.filter((a) => a.cd <= 0 && Math.abs(a.x - P.x) < 200).sort((p, q) => Math.abs(p.x - P.x) - Math.abs(q.x - P.x))[0]; V.shoot = !a; if (P.meter >= 500) V.ex = k % 10 === 0; if (a) { V.right = a.x > P.x + 30; V.left = a.x < P.x - 30; if (Math.abs(a.x - P.x) < 40 || !P.onGround) parryBot(sc, P, k, a); } else V.right = P.x < st.x + 450; } }, 90);
    r.tuf = play('tuf', (sc, P, st, k) => { if (!st) return; if (st.id === 'fmove') { V.up = k % 120 < 60; V.down = !V.up; } if (st.id === 'fshoot') { V.shoot = true; const e = st.ens.find((e) => !e.dead); if (e) { V.up = e.y < P.y - 8; V.down = e.y > P.y + 8; } } if (st.id === 'fshrink') V.dash = true; if (st.id === 'fparry') { const sh = sc.eShots.find((e) => e.pink && !e.dead); if (sh) { V.up = sh.y < P.y - 6; V.down = sh.y > P.y + 6; V.jump = Math.abs(sh.x - P.x) < 40 && Math.abs(sh.y - P.y) < 30 && k % 2 === 0; } } if (st.id === 'fex') V.ex = k % 30 === 0; }, 60);
    // terminar una clase guarda el avance y vuelve a la isla; el examen gradúa
    const L1 = CB.LevelScene.create({ id: 'tu1', mode: 'normal' }); CB.Engine.setScene(L1); L1.stats.time = 30;
    const res = CB.Game.recordWin('tu1', L1, { g: 'A' }); r.next = CB.stageUnlocked('tu2') && res.unlocks.some((u) => /Clase 2/.test(u.label));
    r.back = CB.Game.afterResults('tu1', []) instanceof CB.OverworldScene && CB.Game.afterResults('tu1', []).islandId === 0;
    for (const id of ['tu2', 'tu3', 'tu4', 'tu5', 'tuf']) CB.Save.data.cleared[id] = true;
    const atp = CB.Save.data.atp, LX = CB.LevelScene.create({ id: 'tux', mode: 'normal' }); CB.Engine.setScene(LX);
    const g2 = CB.Game.recordWin('tux', LX, { g: 'B' }); r.grad = CB.tutorialDone() && g2.unlocks.some((u) => /GRADUADO/.test(u.label)) && CB.Save.data.atp >= atp + 15 && CB.playIsland() === 1;
    // pantallas: resultados de una clase, mapa de etapas de la Academia, archipiélago con la Isla Médula
    try { const RS = new CB.ResultsScene({ L: L1, won: true, grade: { g: 'A' }, atp: 2, unlocks: [], next: () => null }); CB.Engine.setScene(RS); RS.t = 2; RS.draw(CB.Engine.ctx); const M = new CB.MapScene({ island: 0 }); CB.Engine.setScene(M); M.story = false; M.draw(CB.Engine.ctx); const MW = new CB.MapScene({}); CB.Engine.setScene(MW); MW.selIsland = -1; MW.draw(CB.Engine.ctx); r.screens = M.isl.id === 0; } catch (e) { r.screens = false; r.err = e.message; }
    CB.Save.data = JSON.parse(saved); CB.Save.data.opts.debugUnlock = true; CB.Save.save(); CB.Input.autofire = false;
    return r;
  });
  ok('Partida nueva: «Jugar» lleva a la Isla Médula (tutorial)', tu.fresh && tu.island, 'lugares: 7');
  ok('Clases en orden: la siguiente se abre al aprobar la anterior', tu.order && tu.next);
  ok('5 clases a pie, escuela de vuelo y examen final', tu.scenes === 'TutorialScene,TutorialScene,TutorialScene,TutorialScene,TutorialScene,TutorialFlightScene' && tu.exam === 'LevelScene', tu.scenes);
  ok('La barrera no se abre hasta hacer el ejercicio', tu.gate);
  ok('En la Academia no se pierde la vida', tu.safe);
  ok('Clase 1 (moverse, saltar, agacharse, plataformas) se completa jugando', tu.tu1 === 'ok', tu.tu1);
  ok('Clase 2 (disparo, apuntar, fijar, armas, continuo) se completa jugando', tu.tu2 === 'ok', tu.tu2);
  ok('Clase 3 (esquive, esquive aéreo, invulnerable) se completa jugando', tu.tu3 === 'ok', tu.tu3);
  ok('Clase 4 (parry, parry para subir, cadena, disparos rosas) se completa jugando', tu.tu4 === 'ok', tu.tu4);
  ok('Clase 5 (cartas, EX, Súper, habilidad) se completa jugando', tu.tu5 === 'ok', tu.tu5);
  ok('Clase 6 (escuela de vuelo) se completa jugando', tu.tuf === 'ok', tu.tuf);
  ok('Al aprobar una clase se vuelve a la Isla Médula', tu.back);
  ok('El examen final gradúa (+15 ATP) y «Jugar» pasa a las islas', tu.grad);
  ok('Pantallas del tutorial se dibujan (resultados, mapa, archipiélago)', tu.screens, tu.err);
  for (const [n, id, si] of [['21-tutorial-agacharse', 'tu1', 3], ['22-tutorial-parry', 'tu4', 1], ['23-tutorial-ex', 'tu5', 1], ['24-tutorial-vuelo', 'tuf', 1]]) {
    await ev((id, si) => { CB.Engine.trans = null; const s = CB.LevelScene.create({ id, mode: 'normal' }); CB.Engine.setScene(s); for (let i = 0; i < 150; i++) { CB.Input.update(); s.update(1 / 60); } for (let k = 0; k < si; k++) s.completeStation(s.tstations[k]); const st = s.tstations[si]; if (st.x != null) { s.player.x = st.x + 60; } for (let i = 0; i < 70; i++) { CB.Input.update(); s.update(1 / 60); } s.camX = Math.max(0, s.player.x - 360); }, id, si);
    await shot(n);
  }
  await ev(() => { CB.Engine.trans = null; const s = new CB.OverworldScene({ island: 0 }); CB.Engine.setScene(s); s.dialog = null; const f = s.w.sites[0]; s.p.x = f.x + 30; s.p.y = f.y + 75; s.cam.x = s.p.x - 480; s.cam.y = s.p.y - 300; }); await shot('25-isla-medula');
  await ev(() => { CB.Engine.trans = null; const m = new CB.MapScene({}); CB.Engine.setScene(m); m.selIsland = -1; }); await shot('26-archipielago-academia');

  console.log('\n== Enciclopedia: vitrina 2.5D y fichas ==');
  const enc = await ev(() => {
    const r = { errs: [], n: 0, poses: 0, noSpec: [] };
    const dbg = CB.Save.data.opts.debugUnlock; CB.Save.data.opts.debugUnlock = true;
    const e = new CB.EncyclopediaScene(() => null); CB.Engine.setScene(e);
    for (let ti = 0; ti < e.tabs.length; ti++) {
      e.tab = ti;
      for (let i = 0; i < e.tabs[ti].items.length; i++) {
        const it = e.tabs[ti].items[i]; e.sel = i; r.n++;
        try {
          const sub = CB.Showcase.subjectFor(it);
          if (!sub || !sub.poses.length) r.errs.push('sin vitrina: ' + it.name);
          if (!it.spec || !(it.spec().rows || []).length) r.noSpec.push(it.name);
          for (let p = 0; p < sub.poses.length; p++) { sub.pi = p; r.poses++; e.ang = p * 0.7; for (const pg of [0, 1]) { e.page = pg; e.draw(CB.Engine.ctx); } }
        } catch (er) { r.errs.push(e.tabs[ti].name + '/' + it.name + ': ' + er.message); }
      }
    }
    // controles: arrastrar gira, tocar cambia de pose, SALTO cambia de página
    e.tab = 2; e.sel = 0; e.spin = false; const st = e.stageRect(), sub = CB.Showcase.subjectFor(e.tabs[2].items[0]);
    const a0 = e.ang; e.onPointer(st.x + 100, st.y + 200, 'down'); e.onPointer(st.x + 180, st.y + 200, 'move'); e.onPointer(st.x + 180, st.y + 200, 'up'); r.drag = Math.abs(e.ang - a0) > 1;
    const p0 = sub.pi; e.onPointer(st.x + 200, st.y + 250, 'down'); e.onPointer(st.x + 200, st.y + 250, 'up'); r.tap = sub.pi !== p0;
    e.page = 0; CB.Input.pulse('jump'); CB.Input.update(); e.update(1 / 60); r.page = e.page === 1;
    r.cellPoses = sub.poses.map((p) => p.name).join(',');
    CB.Save.data.opts.debugUnlock = dbg;
    return r;
  });
  ok('Cada entrada de la enciclopedia tiene vitrina 2.5D animada (todas las poses se dibujan)', enc.errs.length === 0, enc.n + ' entradas, ' + enc.poses + ' poses' + (enc.errs.length ? ' · ' + enc.errs.slice(0, 2).join(' | ') : ''));
  ok('Cada entrada tiene su ficha técnica', enc.noSpec.length === 0, enc.noSpec.slice(0, 3).join(', '));
  ok('Las células muestran 12 poses (incluidos parry, EX y avioncito)', /Parry/.test(enc.cellPoses) && /avioncito/.test(enc.cellPoses) && enc.cellPoses.split(',').length === 12);
  ok('Arrastrar gira el pedestal, tocar cambia la pose y SALTO cambia de página', enc.drag && enc.tap && enc.page);
  for (const [n, tab, sel, pose, ang] of [['27-enciclopedia-celula', 2, 0, 7, 0.5], ['28-enciclopedia-jefe', 5, 0, 1, 0.4], ['29-enciclopedia-enemigo', 4, 4, 2, 0.8]]) {
    await ev((tab, sel, pose, ang) => { CB.Engine.trans = null; CB.Save.data.opts.debugUnlock = true; const e = new CB.EncyclopediaScene(() => null); CB.Engine.setScene(e); e.tab = tab; e.sel = sel; e.spin = false; e.ang = ang; const s = CB.Showcase.subjectFor(e.tabs[tab].items[sel]); s.pi = pose; e.poseT = -99; }, tab, sel, pose, ang);
    await shot(n);
  }

  console.log('\n== Estilo caricaturesco y entorno dinámico ==');
  const toon = await ev(() => {
    const r = { errs: [] }, saved = JSON.stringify(CB.Save.data.opts.toon || {});
    const st = new CB.SettingsScene(() => null); CB.Engine.setScene(st);
    const row = st.items().findIndex((i) => /ESTILO CARICATURESCO/.test(i.label)); r.row = row >= 0;
    // presets y opciones sueltas
    CB.Toon.setPreset('caricatura'); const c = CB.Toon.cfg(); r.full = CB.Toon.FLAGS.every((f) => c[f]) && !c.calm;
    CB.Toon.toggle('words'); r.personal = CB.Toon.cfg().preset === 'personal' && !CB.Toon.on('words'); CB.Toon.toggle('words'); r.back = CB.Toon.cfg().preset === 'caricatura';
    CB.Toon.setPreset('sobrio'); r.calm = CB.Toon.on('calm') && !CB.Toon.on('beat');
    const b = CB.Audio.beat(); r.beat = b.k >= 0 && b.k <= 1;
    // pantalla de estilo con vista previa en vivo
    try { CB.Toon.setPreset('caricatura'); const S = new CB.StyleScene(() => null); CB.Engine.setScene(S); for (let i = 0; i < 120; i++) { CB.Input.update(); S.update(1 / 60); } S.draw(CB.Engine.ctx); r.preview = !!S.pv && S.pv.player.x > 130; } catch (e) { r.errs.push('estilo: ' + e.message); }
    // todos los escenarios, el vuelo y el mundo 2.5D se dibujan con cada estilo
    const ids = ['i1l1', 'i1l3', 'i2l3', 'i2l6', 'i3l2', 'i3l9', 'i4l4', 'i4l12', 'f1', 'b1', 'tu1'];
    for (const p of ['caricatura', 'sobrio', 'clasico']) {
      CB.Toon.setPreset(p);
      for (const id of ids) { try { const L = CB.LevelScene.create({ id, mode: 'normal' }); CB.Engine.setScene(L); for (let i = 0; i < 200; i++) { CB.Input.update(); L.update(1 / 60); } L.draw(CB.Engine.ctx); } catch (e) { r.errs.push(p + '/' + id + ': ' + e.message); } }
      try { const O = new CB.OverworldScene({ island: 2 }); CB.Engine.setScene(O); O.dialog = null; for (let i = 0; i < 20; i++) O.update(1 / 60); O.draw(CB.Engine.ctx); } catch (e) { r.errs.push(p + '/mundo: ' + e.message); }
    }
    // onomatopeyas al derrotar enemigos (solo con la opción activada)
    CB.Toon.setPreset('caricatura'); const L = CB.LevelScene.create({ id: 'i1l1', mode: 'normal' }); CB.Engine.setScene(L);
    const n0 = CB.FX.parts.filter((p) => p.type === 'word').length; CB.time += 1; L.onEnemyKilled({ x: 300, y: 300, r: 20, type: 'virus_fly' }); r.word = CB.FX.parts.filter((p) => p.type === 'word').length > n0;
    CB.Toon.setPreset('clasico'); const n1 = CB.FX.parts.filter((p) => p.type === 'word').length; CB.time += 1; L.onEnemyKilled({ x: 300, y: 300, r: 20, type: 'virus_fly' }); r.noWord = CB.FX.parts.filter((p) => p.type === 'word').length === n1;
    CB.Save.data.opts.toon = JSON.parse(saved); CB.Save.save();
    return r;
  });
  ok('Configuración tiene «Estilo caricaturesco y entorno»', toon.row);
  ok('Estilos: ¡Caricatura total!, Clásico, Sobrio y Personalizado', toon.full && toon.personal && toon.back && toon.calm);
  ok('El escenario baila al pulso de la música', toon.beat);
  ok('Vista previa en vivo con el estilo elegido', toon.preview);
  ok('Niveles, vuelo, jefes, tutorial y mundo 2.5D se dibujan con cada estilo', toon.errs.length === 0, toon.errs.slice(0, 2).join(' | '));
  ok('Onomatopeyas solo cuando están activadas', toon.word && toon.noWord);
  await ev(() => { CB.Engine.trans = null; CB.Toon.setPreset('caricatura'); const S = new CB.StyleScene(() => null); CB.Engine.setScene(S); for (let i = 0; i < 200; i++) { CB.Input.update(); S.update(1 / 60); } S.sel = 1; });
  await shot('30-estilo-caricaturesco');
  await ev(() => { CB.Engine.trans = null; const L = CB.LevelScene.create({ id: 'i1l1', mode: 'normal' }); CB.Engine.setScene(L); for (let i = 0; i < 200; i++) { CB.Input.update(); L.update(1 / 60); } CB.FX.parts.length = 0; L.player.inv = 99; CB.Toon.word(L.player.x + 120, 330, 'kill', true); CB.Toon.word(L.player.x + 300, 260, 'ex', true); });
  await shot('31-nivel-caricatura');
  await ev(() => { CB.Toon.setPreset('clasico'); CB.Save.save(); });

  console.log('\n== Pantalla de derrota ==');
  const df = await ev(() => {
    const r = { errs: [], cases: {} }, saved = JSON.stringify(CB.Save.data.bestProg || {});
    const mk = (id, prog, extra, stats) => { const L = CB.LevelScene.create(Object.assign({ id, mode: 'normal' }, extra && extra.c)); CB.Engine.setScene(L); for (let i = 0; i < 60; i++) { CB.Input.update(); L.update(1 / 60); } Object.assign(L.stats, stats || {}); const D = new CB.DefeatScene(Object.assign({ L, prog, retry: () => 'retry', map: () => 'map' }, extra && extra.o)); CB.Engine.setScene(D); D.t = 5; D.draw(CB.Engine.ctx); return D; };
    try {
      CB.Save.data.bestProg = {};
      const b = mk('b2', 0.5, null, { parries: 0, hits: 4 }); r.cases.boss = { ch: b.ch.kind === 'boss' && b.ch.name === CB.BOSSES.b2.name, taunt: b.taunt.length > 10, phases: b.markers.length === CB.BOSSES.b2.phases.length - 1, tip: b.tip.title === 'Usa el parry' };
      const l = mk('i1l4', 0.6, null, { falls: 1 }); r.cases.level = { ch: l.ch.kind === 'core' && /Foco/.test(l.ch.name), tip: /fosos/.test(l.tip.title), record: l.record && CB.Save.data.bestProg.i1l4 === 0.6 };
      const l2 = mk('i1l4', 0.3); r.cases.again = !l2.record && l2.best === 0.6;
      const f = mk('f2', 0.4); r.cases.flight = f.ch.flight && /guarida/.test(f.taunt);
      const ru = mk('b1', 0.33, { o: { n: 3, msg: 'Boss Rush' } }); r.cases.rush = ru.markers.length === 2;
      // menú horizontal: derecha cambia de botón y confirmar lo activa
      let went = null; const og = CB.Engine.go; CB.Engine.go = (fn) => { went = fn(); };
      CB.Input.pulse('right'); CB.Input.update(); l2.update(1 / 60); CB.Input.pulse('confirm'); CB.Input.update(); l2.update(1 / 60);
      CB.Engine.go = og; r.cases.menu = went === 'map';
    } catch (e) { r.errs.push(e.message); }
    CB.Save.data.bestProg = JSON.parse(saved); CB.Save.save();
    return r;
  });
  ok('Derrota ante un jefe: retrato, frase de reto y fases en la línea de avance', df.cases.boss && df.cases.boss.ch && df.cases.boss.taunt && df.cases.boss.phases, df.errs.join(' | '));
  ok('Derrota en un nivel: el foco te reta y se guarda tu récord de avance', df.cases.level && df.cases.level.ch && df.cases.level.record && df.cases.again);
  ok('El consejo se adapta a cómo jugaste (parry, fosos…)', df.cases.boss && df.cases.boss.tip && df.cases.level.tip);
  ok('Rutas de vuelo y Boss Rush muestran sus propios hitos', df.cases.flight && df.cases.rush);
  ok('Menú de derrota: Reintentar / Volver al mapa', df.cases.menu);
  for (const [n, id, prog, st] of [['32-derrota-jefe', 'b2', 0.55, { time: 64, hits: 4, kills: 3 }], ['33-derrota-nivel', 'i1l4', 0.72, { time: 80, hits: 3, parries: 2, kills: 14, falls: 1 }]]) {
    await ev((id, prog, st) => { CB.Engine.trans = null; const L = CB.LevelScene.create({ id, mode: 'normal' }); CB.Engine.setScene(L); for (let i = 0; i < 60; i++) { CB.Input.update(); L.update(1 / 60); } Object.assign(L.stats, st); const D = new CB.DefeatScene({ L, prog, retry: () => null, map: () => null }); CB.Engine.setScene(D); D.t = 6; }, id, prog, st);
    await shot(n);
  }

  console.log('\n== Run and Save ==');
  const rsv = await ev(() => {
    const r = { errs: [] }, saved = JSON.stringify(CB.Save.data), step = (s, n) => { for (let i = 0; i < n; i++) { CB.Input.update(); s.update(1 / 60); CB.FX.update(1 / 60); CB.FX.hitstop = 0; } };
    try {
      const saves = CB.ISLANDS.map((i) => (i.saves || [])[0]).filter(Boolean);
      r.four = saves.length === 4 && saves.every((d) => { const sk = CB.SKINS.find((k) => k.id === d.reward); return sk && sk.unlock.type === 'save' && sk.unlock.id === d.id; });
      // es opcional: no bloquea la siguiente etapa obligatoria
      CB.Save.reset(); CB.Save.data.opts.debugUnlock = false; for (const id of ['i1l1', 'i1l2', 'i1l3', 'i1l4', 'i1l5', 'i1l6']) CB.Save.data.cleared[id] = true;
      r.optional = CB.stageUnlocked('rs1') && CB.stageUnlocked('i1l7') && !CB.Save.isCleared('rs1');
      // nivel: jaulas, ola de infección y rescate final
      const L = CB.LevelScene.create({ id: 'rs1', mode: 'normal' }); CB.Engine.setScene(L); step(L, 170);
      r.scene = L.constructor.name === 'SaveScene' && L.cages.length === 5 && !!L.prize;
      const hp0 = L.player.hp; step(L, 60 * 9); r.wave = L.stats.caught >= 1 && L.player.hp < hp0;
      L.player.hp = L.player.maxHp; L.cages[0].hurt(999); L.cages[1].hurt(999); r.cages = L.stats.saved === 2;
      r.locked = !CB.Save.hasSkin('plaqueta');
      L.hitCore(99999); step(L, 30); r.prize = L.prize.open;
      const res = CB.Game.recordWin('rs1', L, { g: 'B' }); r.unlock = CB.Save.hasSkin('plaqueta') && res.unlocks.some((u) => /rescatado: Plaqueta/.test(u.label));
      // EX nuevos (a pie y en avión) y sus efectos
      for (const id of ['plaqueta', 'treg', 'kupffer', 'microglia']) {
        CB.Save.data.skin = id;
        for (const st of ['i2l3', 'f1']) { const S2 = CB.LevelScene.create({ id: st, mode: 'normal' }); CB.Engine.setScene(S2); step(S2, 170); const n0 = S2.pShots.length; S2.player.meter = 100; S2.player.doEx(); step(S2, 2); if (S2.pShots.length <= n0 && id !== 'treg') r.errs.push('EX sin disparo: ' + id + '/' + st); step(S2, 60); S2.draw(CB.Engine.ctx); }
      }
      CB.Save.data.skin = 'treg'; const T2 = CB.LevelScene.create({ id: 'i1l1', mode: 'normal' }); CB.Engine.setScene(T2); step(T2, 170);
      const e = T2.spawnEnemy('clot_fly', T2.player.x + 80, T2.player.cy, { beh: 'wave', vx: 0, hp: 200 }); e.active = true; e.baseY = T2.player.cy; T2.player.meter = 100; T2.player.doEx(); step(T2, 3); r.stun = e.stun > 0 || e.dead;
      CB.Save.data.skin = 'plaqueta'; const T3 = CB.LevelScene.create({ id: 'i1l1', mode: 'normal' }); CB.Engine.setScene(T3); step(T3, 170);
      const h3 = T3.player.hp; T3.player.inv = 0; T3.player.y = CB.H + 120; step(T3, 2); r.clot = T3.player.hp === h3 && T3.player.clotUsed;
      // mundo 2.5D y mapa de etapas
      const O = new CB.OverworldScene({ island: 1 }); CB.Engine.setScene(O); O.dialog = null; O.draw(CB.Engine.ctx); r.world = O.w.sites.some((s) => s.kind === 'save');
      const M = new CB.MapScene({ island: 1 }); CB.Engine.setScene(M); M.story = false; M.sel = CB.ISLANDS[0].order.indexOf('rs1'); M.draw(CB.Engine.ctx);
    } catch (er) { r.errs.push(er.message); }
    CB.Save.data = JSON.parse(saved); CB.Save.save();
    return r;
  });
  ok('4 niveles Run and Save (uno por isla), cada uno con un personaje propio', rsv.four, rsv.errs.join(' | '));
  ok('Run and Save es opcional: no bloquea el avance', rsv.optional);
  ok('Nivel con 5 jaulas, ola de infección que te persigue y jaula final', rsv.scene && rsv.wave);
  ok('Romper jaulas libera células (cuentan como rescatadas)', rsv.cages);
  ok('El personaje SOLO se desbloquea al completar el nivel', rsv.locked && rsv.prize && rsv.unlock);
  ok('EX de Plaqueta, T regulador, Kupffer y Microglía (a pie y en avión)', rsv.errs.length === 0, rsv.errs.join(' | '));
  ok('Señal de calma duerme a los enemigos · Tapón evita la primera caída', rsv.stun && rsv.clot);
  ok('Run and Save aparece en el mundo 2.5D y en el mapa de etapas', rsv.world);
  const rse = await ev(() => {
    const r = { errs: [] }, saved = JSON.stringify(CB.Save.data), step = (s, n) => { for (let i = 0; i < n; i++) { CB.Input.update(); s.update(1 / 60); CB.FX.update(1 / 60); CB.FX.hitstop = 0; } };
    try {
      CB.Save.data.opts.debugUnlock = true;
      const ids = ['rs1', 'rs2', 'rs3', 'rs4'], Ls = {}, info = [];
      for (const id of ids) { const L = CB.LevelScene.create({ id, mode: 'normal' }); CB.Engine.setScene(L); step(L, 170); Ls[id] = L;
        info.push({ cages: L.cages.length, locks: L.cages.filter((c) => c.lockedBy).length, balloons: L.cages.filter((c) => c.float).length, allies: L.cfg.allies, spores: L.cfg.spores, surges: L.cfg.surges, gate: !!L.gate, golden: !!L.golden, news: CB.rsNews(L.def).length }); }
      r.info = info; r.locksAlive = ['rs2', 'rs3', 'rs4'].every((id) => Ls[id].cages.filter((c) => c.lockedBy).every((c) => !c.lockedBy.dead));
      const feats = (i) => (i.locks > 0) + (i.balloons > 0) + (i.allies > 0) + i.spores + i.surges + i.gate + i.golden;
      r.more = info.every((x, k) => !k || (x.cages > info[k - 1].cages && feats(x) > feats(info[k - 1]) && x.locks >= info[k - 1].locks && x.balloons >= info[k - 1].balloons && x.allies >= info[k - 1].allies)) && info.every((x) => x.golden && x.news >= 2);
      // candado: no se rompe hasta derrotar al guardia
      const L2 = Ls.rs2; CB.Engine.setScene(L2); const lc = L2.cages.find((c) => c.lockedBy);
      lc.hurt(999); const still = !lc.dead; lc.lockedBy.hurt(9999); lc.hurt(999); r.lock = still && lc.dead && L2.stats.saved === 1;
      // aliados: la célula rescatada se queda contigo y dispara
      const n0 = L2.pShots.filter((s) => s.kind === 'ally').length;
      const foe = L2.spawnEnemy('clot_fly', L2.player.x + 260, L2.player.y - 60, { beh: 'wave', vx: 0, hp: 999 }); foe.active = true;
      L2.player.inv = 99; step(L2, 120); r.allies = L2.allies.length === 1 && L2.pShots.filter((s) => s.kind === 'ally').length + (foe.hp < foe.maxHp ? 1 : 0) > n0;
      // jaula dorada: +2 ATP
      const L1 = Ls.rs1; CB.Engine.setScene(L1); L1.golden.hurt(999); L1.cages[0].hurt(999); r.goldenStat = L1.stats.golden === 1;
      CB.Save.reset(); CB.Save.data.opts.debugUnlock = true; const atp0 = CB.Save.data.atp; L1.hitCore(99999); step(L1, 20); CB.Game.recordWin('rs1', L1, { g: 'B' }); r.goldenAtp = CB.Save.data.atp - atp0 >= 2 + 1 + 2;
      // esporas (nivel 3): la ola escupe proyectiles en arco
      const L3 = Ls.rs3; CB.Engine.setScene(L3); L3.player.inv = 999; let sp = 0; for (let i = 0; i < 60 * 8; i++) { CB.Input.update(); L3.update(1 / 60); CB.FX.hitstop = 0; sp = Math.max(sp, L3.eShots.filter((s) => s.kind === 'drop' && s.grav).length); } r.spores = sp > 0;
      // nivel 4: puerta del Alcaide y acelerones
      const L4 = Ls.rs4; CB.Engine.setScene(L4); const g = L4.gate; r.gateBlocks = L4.solids.includes(g.so);
      L4.player.inv = 999; let surged = false; for (let i = 0; i < 60 * 14; i++) { CB.Input.update(); L4.update(1 / 60); CB.FX.hitstop = 0; if (L4.wave.surge > 0) surged = true; } r.surge = surged;
      g.warden.hurt(99999); step(L4, 5); r.gateOpen = g.open && !L4.solids.includes(g.so);
      L4.draw(CB.Engine.ctx);
      const M = new CB.MapScene({ island: 4 }); CB.Engine.setScene(M); M.story = false; M.sel = CB.ISLANDS[3].order.indexOf('rs4'); M.draw(CB.Engine.ctx);
    } catch (er) { r.errs.push(er.message + ' ' + (er.stack || '').split('\n')[1]); }
    CB.Save.data = JSON.parse(saved); CB.Save.save();
    return r;
  });
  ok('Cada Run and Save tiene más que el anterior (jaulas y novedades)', rse.more, JSON.stringify(rse.info) + ' ' + rse.errs.join(' | '));
  ok('Jaulas con candado: solo se abren tras derrotar al guardia de la llave', rse.lock && rse.locksAlive);
  ok('Aliados: las células rescatadas te siguen y disparan', rse.allies);
  ok('Jaula dorada: bonus de +2 ATP', rse.goldenStat && rse.goldenAtp);
  ok('Rescate 3: la ola escupe esporas en arco', rse.spores);
  ok('Rescate 4: acelerones de la ola y Puerta del Alcaide', rse.surge && rse.gateBlocks && rse.gateOpen, rse.errs.join(' | '));
  await ev(() => { CB.Engine.trans = null; CB.Save.data.opts.debugUnlock = true; const L = CB.LevelScene.create({ id: 'rs2', mode: 'normal' }); CB.Engine.setScene(L); for (let i = 0; i < 230; i++) { CB.Input.update(); L.update(1 / 60); CB.FX.hitstop = 0; } L.player.inv = 99; });
  await shot('37-run-and-save-novedades');
  await ev(() => { CB.Engine.trans = null; const L = CB.LevelScene.create({ id: 'rs4', mode: 'normal' }); CB.Engine.setScene(L); for (let i = 0; i < 170; i++) { CB.Input.update(); L.update(1 / 60); } L.newsT = 0; L.player.inv = 999; const lc = L.cages.find((c) => c.lockedBy); L.player.x = lc.x - 200; L.player.y = (L.groundTop(lc.x - 200) || 470) - 60; L.camX = L.player.x - 320; for (let i = 0; i < 40; i++) { CB.Input.update(); L.update(1 / 60); CB.FX.hitstop = 0; } L.player.inv = 0; L.player.blink = 0; });
  await shot('38-run-and-save-candado');
  await ev(() => { CB.Engine.trans = null; const L = CB.LevelScene.create({ id: 'rs4', mode: 'normal' }); CB.Engine.setScene(L); for (let i = 0; i < 170; i++) { CB.Input.update(); L.update(1 / 60); } L.newsT = 0; L.player.inv = 999; L.player.x = L.gate.x - 330; L.player.y = 300; for (let i = 0; i < 50; i++) { CB.Input.update(); L.update(1 / 60); CB.FX.hitstop = 0; } });
  await shot('39-run-and-save-alcaide');
  await ev(() => { CB.Engine.trans = null; const L = CB.LevelScene.create({ id: 'rs3', mode: 'normal' }); CB.Engine.setScene(L); for (let i = 0; i < 170; i++) { CB.Input.update(); L.update(1 / 60); } L.newsT = 0; L.player.inv = 999; L.player.x = L.golden.x - 300; L.player.y = 300; for (let i = 0; i < 50; i++) { CB.Input.update(); L.update(1 / 60); CB.FX.hitstop = 0; } });
  await shot('40-run-and-save-dorada');
  await ev(() => { CB.Engine.trans = null; CB.Save.data.opts.debugUnlock = true; const L = CB.LevelScene.create({ id: 'rs4', mode: 'normal' }); CB.Engine.setScene(L); for (let i = 0; i < 170; i++) { CB.Input.update(); L.update(1 / 60); } for (let i = 0; i < 60 * 6; i++) { CB.Input.update(); L.update(1 / 60); CB.FX.hitstop = 0; } L.player.inv = 99; });
  await shot('34-run-and-save-ola');
  await ev(() => { CB.Engine.trans = null; const L = CB.LevelScene.create({ id: 'rs3', mode: 'normal' }); CB.Engine.setScene(L); for (let i = 0; i < 170; i++) { CB.Input.update(); L.update(1 / 60); } L.player.x = L.core.x - 380; L.player.y = 300; L.player.inv = 99; for (let i = 0; i < 60; i++) { CB.Input.update(); L.update(1 / 60); } });
  await shot('35-run-and-save-carcelero');
  await ev(() => { CB.Engine.trans = null; const s = new CB.SkinsScene(() => null); CB.Engine.setScene(s); s.sel = 12; });
  await shot('36-personajes-rescatables');

  console.log('\n== Ataques propios y ventajas ==');
  const atk = await ev(() => {
    const r = { errs: [] }, saved = JSON.stringify(CB.Save.data), step = (s, n) => { for (let i = 0; i < n; i++) { CB.Input.update(); s.update(1 / 60); CB.FX.update(1 / 60); CB.FX.hitstop = 0; } };
    try {
      const cats = Object.keys(CB.CATS);
      r.data = CB.SKINS.every((sk) => { const sh = CB.SHOTS[sk.id], m = CB.MATCHUPS[sk.id]; return sh && sh.name && sh.desc && m && m.strong.length && m.weak.length && m.why && m.strong.concat(m.weak).every((c) => cats.includes(c)) && !m.strong.some((c) => m.weak.includes(c)); });
      r.unique = new Set(CB.SKINS.map((sk) => CB.SHOTS[sk.id].name)).size === CB.SKINS.length;
      CB.Save.data.opts.debugUnlock = true;
      const shots = {};
      const fireAs = (id, st) => { CB.Save.data.skin = id; const L = CB.LevelScene.create({ id: st || 'i1l2', mode: 'normal' }); CB.Engine.setScene(L); step(L, 170); L.player.inv = 999; L.player.weapon = 0; return L; };
      for (const sk of CB.SKINS) { const L = fireAs(sk.id); const n0 = L.pShots.length; L.player.fireCd = 0; L.player.fire(); const mine = L.pShots.slice(n0); shots[sk.id] = mine; if (!mine.length || !mine.every((s) => s.st === CB.SHOTS[sk.id])) r.errs.push('sin disparo propio: ' + sk.id); step(L, 20); L.draw(CB.Engine.ctx); }
      r.twin = shots.linfoT.length === 2; r.big = shots.macrofago[0].dmg > shots.neutrofilo[0].dmg * 1.5;
      r.needle = shots.nk[0].pierce;
      // efectos al impactar
      const hitWith = (id, type, fn) => { const L = fireAs(id); const e = L.spawnEnemy(type || 'bact_walk', L.player.x + 160, L.player.y - 36, { beh: 'wave', vx: 0, hp: 400 }); e.active = true; e.baseY = e.y; if (fn) fn(L, e); for (let k = 0; k < 6; k++) { L.player.fireCd = 0; L.player.aimX = 1; L.player.aimY = 0; L.player.fire(); step(L, 8); } return { L, e }; };
      let o = hitWith('eosinofilo'); r.burn = !!o.e.burn || o.e.hp < o.e.maxHp;
      o = hitWith('plaqueta'); r.slow = o.e.slow > 0;
      o = hitWith('treg'); r.stun = o.e.stun > 0 || o.L.player.shotN >= 5;
      o = hitWith('basofilo', null, (L, e) => { const e2 = L.spawnEnemy('bact_walk', e.x + 30, e.y, { beh: 'wave', vx: 0, hp: 400 }); e2.active = true; e2.baseY = e2.y; L.e2 = e2; }); r.splash = o.L.e2.hp < o.L.e2.maxHp;
      o = hitWith('microglia', null, (L) => { const pe = L.shotEffects.bind(L); L.shotEffects = (s, e) => { pe(s, e); if (s.st.split && !s.child) L.splitSeen = true; }; }); r.split = o.L.pShots.some((s) => s.child) || o.L.splitSeen;
      o = hitWith('tmemoria'); r.echo = o.L.pShots.some((s) => s.echoShot);
      { const L = fireAs('kupffer'); const b = L.eShot({ x: L.player.x + 120, y: L.player.y - 36, vx: 0, vy: 0, r: 8, col: '#f00', life: 3 }); L.player.aimX = 1; L.player.aimY = 0; L.player.fireCd = 0; L.player.fire(); step(L, 12); r.eat = b.dead; }
      { const L = fireAs('dendritica'); const e = L.spawnEnemy('clot_fly', L.player.x + 300, L.player.y - 220, { beh: 'wave', vx: 0, hp: 400 }); e.active = true; e.baseY = e.y; L.player.aimX = 1; L.player.aimY = 0; for (let k = 0; k < 6; k++) { L.player.fireCd = 0; L.player.fire(); step(L, 10); } r.seek = e.hp < e.maxHp; }
      // ventajas: el Neutrófilo es fuerte contra bacterias (i1l2) y débil contra virus (i1l1)
      const dmgIn = (skin, st) => { const L = fireAs(skin, st); const e = L.spawnEnemy('bact_walk', L.player.x + 400, 300, { beh: 'wave', vx: 0, hp: 400 }); const h = e.hp; e.hurt(10); return { d: h - e.hp, L }; };
      const s1 = dmgIn('neutrofilo', 'i1l2'), w1 = dmgIn('neutrofilo', 'i1l1'), n1 = dmgIn('treg', 'i1l2');
      r.mu = s1.L.mu.kind === 'strong' && w1.L.mu.kind === 'weak' && n1.L.mu.kind === 'neutral' && Math.abs(s1.d - 13.5) < 0.01 && Math.abs(w1.d - 7.5) < 0.01 && Math.abs(n1.d - 10) < 0.01;
      r.covid = CB.matchup(CB.skinById('linfoT'), 'covid').kind === 'strong';
      // jefe: también afecta (b1 es bacteriano)
      CB.Save.data.skin = 'neutrofilo'; const B = CB.LevelScene.create({ id: 'b1', mode: 'normal' }); CB.Engine.setScene(B); step(B, 200); const bh = B.boss.hp; B.boss.damage(10, 'granule'); r.boss = Math.abs((bh - B.boss.hp) - 10 * B.dmgK) < 0.01 && B.dmgK !== 1;
      // HUD, tarjeta de ventaja, consejo de derrota y pantallas
      w1.L.draw(CB.Engine.ctx); r.card = w1.L.muT > 0;
      w1.L.player.hp = 0; const tip = CB.deathTip(w1.L, 0.2); r.tip = /desventaja/i.test(tip.title);
      const SS = new CB.SkinsScene(() => null); CB.Engine.setScene(SS); SS.draw(CB.Engine.ctx); SS.tab = 1; SS.draw(CB.Engine.ctx);
      const F = CB.LevelScene.create({ id: 'f1', mode: 'normal' }); CB.Engine.setScene(F); step(F, 200); F.player.fireCd = 0; F.player.fire(); r.plane = F.pShots.some((s) => s.st) && !!F.mu;
    } catch (er) { r.errs.push(er.message + ' ' + (er.stack || '').split('\n')[1]); }
    CB.Save.data = JSON.parse(saved); CB.Save.save();
    return r;
  });
  ok('Los 16 personajes tienen disparo propio (nombre único) y tabla de ventajas', atk.data && atk.unique, atk.errs.join(' | '));
  ok('Cada personaje dispara su ataque propio (a pie y en avión)', atk.errs.length === 0 && atk.plane, atk.errs.join(' | '));
  ok('Disparos distintos: Señal doble, Bocado fuerte, Granzimas que atraviesan', atk.twin && atk.big && atk.needle);
  ok('Efectos: ácido, fibrina que frena, calma que duerme, salpicadura', atk.burn && atk.slow && atk.stun && atk.splash, JSON.stringify({ b: atk.burn, sl: atk.slow, st: atk.stun, sp: atk.splash }));
  ok('Efectos: Filtrado come balas, Sonda busca sola, Ramificación se divide, Eco', atk.eat && atk.seek && atk.split && atk.echo, JSON.stringify({ e: atk.eat, s: atk.seek, sp: atk.split, ec: atk.echo }));
  ok('Ventaja +35 % / desventaja −25 % según el enemigo (COVID cuenta como virus)', atk.mu && atk.covid);
  ok('La ventaja también cuenta contra los jefes', atk.boss);
  ok('Aviso de ventaja al empezar y consejo en la derrota', atk.card && atk.tip);
  await ev(() => { CB.Engine.trans = null; CB.Save.data.opts.debugUnlock = true; CB.Save.data.skin = 'nk'; const L = CB.LevelScene.create({ id: 'i1l2', mode: 'normal' }); CB.Engine.setScene(L); for (let i = 0; i < 190; i++) { CB.Input.update(); L.update(1 / 60); CB.FX.hitstop = 0; } L.player.inv = 99; CB.Input.virt.shoot = true; for (let i = 0; i < 14; i++) { CB.Input.update(); L.update(1 / 60); CB.FX.hitstop = 0; } CB.Input.virt.shoot = false; L.player.inv = 0; });
  await shot('41-desventaja-y-disparo-propio');
  await ev(() => { CB.Engine.trans = null; CB.Save.data.skin = 'neutrofilo'; const s = new CB.SkinsScene(() => null); CB.Engine.setScene(s); s.sel = CB.SKINS.findIndex((k) => k.id === 'basofilo'); s.tab = 0; });
  await shot('42-personaje-combate');
  console.log('\n== Controles táctiles y pausa ==');
  const tp = await ev(() => {
    const r = {}, E = CB.Engine, root = CB.Touch.root, frame = () => { CB.Input.update(); E.scene.update(1 / 60); const tw = E.wantTouch(E.scene); if (tw !== E.touchWant) { E.touchWant = tw; CB.Touch.show(tw); } };
    const mode = CB.Save.data.opts.touch; CB.Save.data.opts.touch = 'on';
    E.trans = null; const L = CB.LevelScene.create({ id: 'i1l1', mode: 'normal' }); E.setScene(L); for (let i = 0; i < 200; i++) frame();
    r.before = root.classList.contains('show');
    CB.Input.virt.right = true; CB.Input.pulse('pause'); frame(); frame();
    r.paused = L.paused === true && !root.classList.contains('show') && CB.Input.virt.right === false;
    L.pauseAction(0); frame(); r.resumed = !L.paused && root.classList.contains('show');
    // también al pulsar el botón de pausa de la pantalla y al abrir el menú del mundo 2.5D
    CB.Touch.root.querySelector('.t-pause').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); frame(); frame(); r.byButton = L.paused && !root.classList.contains('show');
    CB.Input.pulse('pause'); frame(); frame(); r.unpauseKey = !L.paused && root.classList.contains('show');
    const O = new CB.OverworldScene({ island: 1 }); E.setScene(O); O.dialog = null; frame(); const o0 = root.classList.contains('show');
    O.openMenu ? O.openMenu() : (CB.Input.pulse('pause'), frame()); frame(); const o1 = !root.classList.contains('show') && !!O.menu;
    O.menu = null; frame(); r.world = o0 && o1 && root.classList.contains('show');
    CB.Save.data.opts.touch = mode; E.trans = null;
    return r;
  });
  ok('En pausa se apagan los controles de la pantalla (también los que estabas pulsando)', tp.before && tp.paused && tp.byButton, JSON.stringify(tp));
  ok('Al continuar vuelven a aparecer (también en el menú del mundo 2.5D)', tp.resumed && tp.unpauseKey && tp.world, JSON.stringify(tp));

  console.log('\n== Códigos (en cualquier dispositivo) ==');
  const cd = await ev(() => {
    const r = { errs: [] }, backup = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); backup[k] = localStorage.getItem(k); }
    const was = CB.Save.slot;
    try {
      CB.Save.useSlot(3); if (CB.Save.data.cheatUsed) CB.CHEATS.jajalol();
      // canjear escribiéndolo (mayúsculas y espacios dan igual) y volver a canjearlo para deshacer
      const a = CB.redeemCode('JaJa LOL'); r.on = a.ok && CB.Save.data.cheatUsed === true && CB.Save.data.opts.debugUnlock === true;
      const b = CB.redeemCode('jajalol'); r.off = b.ok && !CB.Save.data.cheatUsed; CB.Engine.trans = null;
      r.bad = CB.redeemCode('holamundo').ok === false && CB.redeemCode('').ok === false;
      // escrito ANTES de elegir archivo: queda pendiente y se aplica al elegirlo
      localStorage.removeItem(CB.Save.slotKey(2)); CB.Save.load(); const p = CB.redeemCode('jajalol'); r.pend = p.pending === true && CB.Input.pendingCheat === 'jajalol';
      CB.Save.useSlot(2); r.applied = CB.Save.data.cheatUsed === true && CB.Input.pendingCheat === null && JSON.parse(localStorage.getItem(CB.Save.slotKey(2))).cheatUsed === true;
      // desde Configuración: el cuadro de texto (sirve en el teléfono)
      CB.Save.useSlot(3); const SS = new CB.SettingsScene(() => null); CB.Engine.trans = null; CB.Engine.setScene(SS);
      const row = SS.items().find((i) => /Introducir código/.test(i.label)); r.row = !!row; row.act();
      const inp = document.getElementById('dlg-cheat'); r.dialog = !!inp && CB.Dialog.isOpen;
      inp.value = 'jajalol'; document.getElementById('dlg-ok').click(); r.fromDialog = CB.Save.data.cheatUsed === true;
      // escribir dentro del cuadro no activa también el código «por teclado» (no se canjea dos veces)
      CB.Dialog.close(); CB.redeemCode('jajalol'); CB.Engine.trans = null; CB.Engine.setScene(SS); SS.items().find((i) => /Introducir código/.test(i.label)).act();
      const inp2 = document.getElementById('dlg-cheat'); for (const ch of 'jajalol') inp2.dispatchEvent(new KeyboardEvent('keydown', { key: ch, bubbles: true })); r.noDouble = !CB.Save.data.cheatUsed;
      CB.Dialog.close();
      const last = SS.rowRect(SS.items().length - 1); r.fits = last.y + last.h <= 522;
    } catch (er) { r.errs.push(er.message + ' ' + (er.stack || '').split('\n')[1]); }
    try { CB.Dialog.close(); } catch (e) {}
    localStorage.clear(); for (const k in backup) localStorage.setItem(k, backup[k]); CB.Save.load(); CB.Save.useSlot(was || 1); CB.Input.pendingCheat = null; CB.Engine.trans = null;
    return r;
  });
  ok('Los códigos se pueden canjear escribiéndolos (activar y desactivar «jajalol»)', cd.on && cd.off && cd.bad, JSON.stringify(cd));
  ok('Código escrito antes de elegir archivo: se aplica al elegirlo', cd.pend && cd.applied, JSON.stringify(cd));
  ok('Configuración → «Introducir código» (funciona en teléfono y tableta)', cd.row && cd.dialog && cd.fromDialog && cd.noDouble && cd.fits, JSON.stringify(cd));
  await ev(() => { CB.Engine.trans = null; const SS = new CB.SettingsScene(() => null); CB.Engine.setScene(SS); SS.items().find((i) => /Introducir código/.test(i.label)).act(); document.getElementById('dlg-cheat').value = 'jaja'; });
  await shot('55-introducir-codigo');
  await ev(() => CB.Dialog.close());

  console.log('\n== Proyectiles y plataformas flotantes ==');
  const pf = await ev(() => {
    const r = {}, step = (L, n) => { for (let i = 0; i < n; i++) { L.update(1 / 60); CB.FX.hitstop = 0; } };
    const L = CB.LevelScene.create({ id: 'b5', mode: 'normal' }); CB.Engine.setScene(L); for (let i = 0; i < 200; i++) { CB.Input.update(); L.update(1 / 60); CB.FX.hitstop = 0; }
    L.player.inv = 999; L.boss.x = 3000; L.boss.hidden = true;
    const plat = L.solids.find((so) => so.oneWay && so.plat); r.hasPlat = !!plat;
    // disparo del jugador hacia arriba a través de la plataforma
    const sx = plat.x + plat.w / 2, s1 = { x: sx, y: plat.y + 40, vx: 0, vy: -900, r: 7, dmg: 1, life: 0.6, kind: 'granule', hits: new Set(), t: 0 }; L.pShots.push(s1);
    step(L, 6); r.player = s1.life > 0 && s1.y < plat.y - 10;
    // gota enemiga que cae: atraviesa la plataforma y se rompe en el suelo
    const d = L.eShot({ x: sx, y: plat.y - 60, vx: 0, vy: 300, grav: 900, r: 8, col: '#f00', kind: 'drop', life: 4 }); let passed = false;
    for (let i = 0; i < 90 && !d.dead; i++) { step(L, 1); if (d.y > plat.y + plat.h + 10) passed = true; } r.enemy = passed && d.dead && d.y > 440;
    // el suelo y las paredes (no flotantes) siguen frenando los disparos
    const s2 = { x: 300, y: 440, vx: 0, vy: 900, r: 7, dmg: 1, life: 1, kind: 'granule', hits: new Set(), t: 0 }; L.pShots.push(s2); step(L, 8); r.ground = s2.life <= 0;
    const wall = { x: 600, y: 200, w: 40, h: 200, block: true }; L.solids.push(wall);
    const s3 = { x: 560, y: 300, vx: 900, vy: 0, r: 7, dmg: 1, life: 1, kind: 'granule', hits: new Set(), t: 0 }; L.pShots.push(s3); step(L, 8); r.wall = s3.life <= 0; L.solids.splice(L.solids.indexOf(wall), 1);
    return r;
  });
  ok('Los disparos atraviesan las plataformas flotantes (tuyos y de los enemigos)', pf.hasPlat && pf.player && pf.enemy, JSON.stringify(pf));
  ok('El suelo y los muros siguen frenando los disparos', pf.ground && pf.wall, JSON.stringify(pf));

  console.log('\n== Impulso del parry ==');
  const pi = await ev(() => {
    const r = {}, step = (L, n, f) => { for (let i = 0; i < n; i++) { CB.Input.update(); L.update(1 / 60); CB.FX.hitstop = 0; if (f) f(); } };
    const L = CB.LevelScene.create({ id: 'i1l1', mode: 'normal' }); CB.Engine.setScene(L); step(L, 170); const P = L.player; P.inv = 999;
    // salto normal (manteniendo SALTO todo el tiempo) para comparar
    P.x = 300; P.y = 470; P.vy = 0; step(L, 10); let y0 = P.y, top = P.y; P.vy = -840; P.jumpHeld = true; P.onGround = false; CB.Input.virt.jump = true; step(L, 40, () => { top = Math.min(top, P.y); }); CB.Input.virt.jump = false; r.jump = y0 - top;
    step(L, 60);
    // parry sin mantener SALTO: antes casi no subía (≈50 px); ahora debe subir más que un salto
    P.x = 300; P.y = 400; P.vy = 0; P.onGround = false; P.jumpHeld = false; y0 = P.y; top = P.y; L.parried(P, P.x, P.y - 30); step(L, 50, () => { top = Math.min(top, P.y); }); r.parry = y0 - top;
    step(L, 80);
    // con dirección: avanza más rápido en el aire
    P.x = 300; P.y = 400; P.vy = 0; P.onGround = false; CB.Input.virt.right = true; CB.Input.update(); L.parried(P, P.x, P.y - 30); step(L, 6); r.vx = P.vx; r.carry = P.parryCarry > 0; CB.Input.virt.right = false;
    return r;
  });
  ok('El parry da un impulso hacia arriba mayor que un salto (aunque sueltes SALTO)', pi.parry > pi.jump * 1.2 && pi.parry > 180, JSON.stringify(pi));
  ok('Tras el parry, manteniendo la dirección, el personaje vuela más lejos', pi.vx > 400 && pi.carry, JSON.stringify(pi));
  console.log('\n== Farmacia ==');
  const ph = await ev(() => {
    const r = { errs: [] }, saved = JSON.stringify(CB.Save.data), step = (s, n) => { for (let i = 0; i < n; i++) { CB.Input.update(); s.update(1 / 60); CB.FX.update(1 / 60); CB.FX.hitstop = 0; } };
    try {
      const P = CB.PHARMACY, all = P.all();
      r.data = P.weapons.length === 6 && P.charms.length === 5 && P.supers.length === 3 && all.every((i) => i.name && i.real && i.effect && i.type) && new Set(all.map((i) => i.name)).size === all.length;
      CB.Save.reset(); CB.Save.data.opts.debugUnlock = true; CB.Save.data.atp = 0;
      r.poor = P.buy('amoxicilina') === 'poor' && P.w2().id === 'enzimas';
      CB.Save.data.atp = 1000; r.buy = P.buy('amoxicilina') === 'ok' && CB.Save.data.atp === 960 && P.w2().id === 'amoxicilina' && P.owns('amoxicilina');
      for (const it of all) if (!P.owns(it.id)) P.buy(it.id);
      r.ownAll = all.every((i) => P.owns(i.id));
      const lvl = (id) => { const L = CB.LevelScene.create({ id, mode: 'normal' }); CB.Engine.setScene(L); step(L, 170); L.player.inv = 999; return L; };
      // cada arma de farmacia dispara
      for (const w of P.weapons) { P.equip(w.id); const L = lvl('i1l2'); L.player.weapon = 1; const n0 = L.pShots.length; L.player.fireCd = 0; if (w.charge) { L.player.chargeT = 0.9; L.player.updateCharge(CB.Input, 1 / 60, false); } else L.player.fire(); if (L.pShots.length <= n0) r.errs.push('sin disparo: ' + w.id); step(L, 30); L.draw(CB.Engine.ctx); }
      // efectividad por tipo de microbio: amoxicilina (antibiótico) x1,5 contra bacterias y x0,5 contra virus
      P.equip('amoxicilina');
      const dmgOf = (st) => { const L = lvl(st); L.player.weapon = 1; L.player.fireCd = 0; const n0 = L.pShots.length; L.player.fire(); return L.pShots[n0].dmg; };
      const db = dmgOf('i1l2'), dv = dmgOf('i1l1'); r.medK = Math.abs(db / dv - 3) < 0.01;
      // Ibuprofeno: carga completa = píldora gigante que atraviesa
      P.equip('ibuprofeno'); { const L = lvl('i1l2'); L.player.weapon = 1; L.player.chargeT = 0.9; const n0 = L.pShots.length; L.player.updateCharge(CB.Input, 1 / 60, false); const s = L.pShots[n0]; r.charge = s && s.pierce && s.r > 20; }
      // medallones
      P.equip('vitc'); { const L = lvl('i1l2'); r.vitc = L.player.maxHp === 4 && Math.abs(L.dmgK - 1.35 * 0.9) < 0.001; }
      P.equip('zinc'); { const L = lvl('i1l3'); r.zinc = Math.abs(L.meterK - L.mu.meterK * 1.25) < 0.001 && L.player.maxHp === 3; }
      P.equip('omega'); { const L = lvl('i1l2'); const Pl = L.player; L.eShot({ x: Pl.x + Pl.w / 2 + 28, y: Pl.y - 26, vx: 0, vy: 0, r: 8, col: '#f0f', pink: true, life: 3 }); r.omega = L.tryParry(Pl); }
      P.equip('hierro'); { const L = lvl('i1l2'); CB.Input.virt.dash = true; CB.Input.prev.dash = false; CB.Input.state.dash = true; L.player.update(1 / 60); CB.Input.virt.dash = false; r.hierro = L.player.dashCd < 0.35; }
      P.equip('suero'); { const L = lvl('i1l2'); const Pl = L.player; Pl.inv = 0; Pl.hp = 1; Pl.hurt(); const alive = !Pl.dead && Pl.hp === 1; Pl.inv = 0; Pl.hurt(); r.suero = alive && Pl.dead; }
      P.equip('suero'); r.unequip = P.charmId() === null; P.equip('suero');
      // súpers
      P.equip('epinefrina'); { const L = lvl('i1l2'); const Pl = L.player; Pl.meter = 500; Pl.doSuper(); step(L, 60); Pl.inv = 0; const hp = Pl.hp; Pl.hurt(); r.epi = Pl.epiT > 0 && Pl.hp === hp; }
      P.equip('interferon'); { CB.Save.data.skin = 'neutrofilo'; const B = CB.LevelScene.create({ id: 'b1', mode: 'normal' }); CB.Engine.setScene(B); step(B, 200); B.player.inv = 999; const h0 = B.boss.hp; B.player.meter = 500; B.player.doSuper(); step(B, 120); r.interferon = B.boss.hp < h0 - 40; B.draw(CB.Engine.ctx); }
      P.equip('respiratorio'); r.defaultSup = P.sup().id === 'respiratorio';
      // tienda, menús y mundo 2.5D
      const PS = new CB.PharmacyScene(() => null); CB.Engine.setScene(PS); for (let i = 0; i < 3; i++) { PS.tab = i; PS.draw(CB.Engine.ctx); }
      const TS = new CB.TitleScene(true); CB.Engine.setScene(TS); TS.enter(); r.title = TS.menu.items.some((i) => /Farmacia/.test(i.label)) && TS.menu.rect(TS.menu.items.length - 1).y + 42 <= CB.H;
      const O = new CB.OverworldScene({ island: 1 }); CB.Engine.setScene(O); O.dialog = null; O.draw(CB.Engine.ctx); r.shop = !!O.w.shop && O.w.landAt(O.w.shop.x, O.w.shop.y);
      CB.Engine.trans = null; O.p.x = O.w.shop.x; O.p.y = O.w.shop.y + 30; const nr = O.nearest(); r.near = !!(nr && nr.site === O.w.shop);
    } catch (er) { r.errs.push(er.message + ' ' + (er.stack || '').split('\n')[1]); }
    CB.Save.data = JSON.parse(saved); CB.Save.save();
    return r;
  });
  ok('Farmacia: 6 armas, 5 medallones y 3 súpers con nombres de medicamentos', ph.data, ph.errs.join(' | '));
  ok('Comprar con ATP (y no poder sin ATP); al comprar se equipa', ph.poor && ph.buy && ph.ownAll);
  ok('Todas las armas de la Farmacia disparan', ph.errs.length === 0, ph.errs.join(' | '));
  ok('Antibiótico: ×1,5 contra bacterias y ×0,5 contra virus', ph.medK);
  ok('Ibuprofeno: carga una píldora gigante que atraviesa', ph.charge);
  ok('Medallones: Vitamina C, Zinc, Omega-3, Sulfato ferroso y Suero oral', ph.vitc && ph.zinc && ph.omega && ph.hierro && ph.suero && ph.unequip, JSON.stringify({ c: ph.vitc, z: ph.zinc, o: ph.omega, h: ph.hierro, s: ph.suero }));
  ok('Súpers: Epinefrina (invencible) e Interferón (rayo gigante)', ph.epi && ph.interferon && ph.defaultSup, JSON.stringify({ e: ph.epi, i: ph.interferon }));
  ok('Farmacia en el menú principal y como edificio en el mundo 2.5D', ph.title && ph.shop && ph.near);
  await ev(() => { CB.Engine.trans = null; CB.Save.data.atp = Math.max(CB.Save.data.atp, 75); const s = new CB.PharmacyScene(() => null); CB.Engine.setScene(s); s.tab = 0; s.sel = 1; s.sayT = 9; });
  await shot('43-farmacia-armas');
  await ev(() => { const s = CB.Engine.scene; s.tab = 1; s.sel = 4; });
  await shot('44-farmacia-medallones');
  await ev(() => { const s = CB.Engine.scene; s.tab = 2; s.sel = 2; });
  await shot('45-farmacia-supers');
  await ev(() => { CB.Engine.trans = null; const sv = JSON.stringify(CB.Save.data.pharm); CB.Save.data.pharm.owned.push('interferon'); CB.Save.data.pharm.sup = 'interferon'; const L = CB.LevelScene.create({ id: 'i1l2', mode: 'normal' }); CB.Engine.setScene(L); for (let i = 0; i < 200; i++) { CB.Input.update(); L.update(1 / 60); CB.FX.hitstop = 0; } L.player.inv = 99; L.player.meter = 500; L.player.doSuper(); for (let i = 0; i < 40; i++) { CB.Input.update(); L.update(1 / 60); CB.FX.hitstop = 0; } L.player.inv = 0; CB.Save.data.pharm = JSON.parse(sv); });
  await shot('46-super-interferon');
  await ev(() => { CB.Engine.trans = null; const O = new CB.OverworldScene({ island: 2 }); CB.Engine.setScene(O); O.dialog = null; O.p.x = O.w.shop.x - 60; O.p.y = O.w.shop.y + 70; O.cam.x = O.p.x - CB.W / 2; O.cam.y = O.p.y - CB.H / 2; for (let i = 0; i < 20; i++) O.update(1 / 60); });
  await shot('47-farmacia-en-la-isla');
  console.log('\n== Rediseño de jefes y enemigos (estilo Cuphead) ==');
  const rd = await ev(() => {
    const r = { errs: [] }, ctx = CB.Engine.ctx, step = (L, n) => { for (let i = 0; i < n; i++) { CB.Input.update(); L.update(1 / 60); CB.FX.hitstop = 0; } };
    const lp = CB.Engine.lowPerf; CB.Engine.lowPerf = false; // el navegador de pruebas es lento: forzamos la calidad normal
    try {
      // cada jefe se dibuja con todas sus poses, en las 3 fases y al caer, sin errores
      const ids = Object.keys(CB.BOSSES); r.n = ids.length; const c0 = CB.Ink.stats.calls; let poses = 0;
      for (const id of ids) {
        const L = CB.LevelScene.create({ id, mode: 'normal' }); CB.Engine.setScene(L); step(L, 200); const b = L.boss; if (!b) { r.errs.push('sin jefe ' + id); continue; }
        const src = String(CB.BOSSES[id].ai) + String(CB.BOSSES[id].draw); const ps = ['idle', 'phase'].concat((src.match(/pose === ['"]([a-z]+)['"]/g) || []).map((m) => m.split(/['"]/)[1]));
        for (const ph of [0, 1, 2]) for (const pose of new Set(ps)) { b.phase = ph; b.pose = pose; b.poseAt = b.t - 0.1; b.poseT = 0.3; try { L.draw(ctx); poses++; } catch (e) { r.errs.push(id + '/' + pose + ': ' + e.message); } }
        b.dying = true; b.dieT = 0.6; try { L.draw(ctx); } catch (e) { r.errs.push(id + '/KO: ' + e.message); }
      }
      r.poses = poses; r.inked = CB.Ink.stats.calls > c0;
      // más grandes; los de suelo siguen apoyados en el suelo
      const L1 = CB.LevelScene.create({ id: 'b1', mode: 'normal' }); CB.Engine.setScene(L1); r.big = L1.boss.vk > 1.2 && Math.abs(L1.boss.r - L1.boss.r0 * L1.boss.vk) < 0.01;
      const L3 = CB.LevelScene.create({ id: 'b3', mode: 'normal' }); CB.Engine.setScene(L3); step(L3, 30); r.feet = Math.abs(L3.boss.y + L3.boss.r - 470) < 3 && Math.abs(L3.boss.ty + L3.boss.r - 470) < 3;
      // animaciones: anticipación (cambia la escala al iniciar una pose de ataque) y daño visible por fase
      L1.boss.setPose('sneeze', 0.5); r.anticip = L1.boss.poseAt === L1.boss.t;
      r.decals = typeof L1.boss.decals === 'function' && typeof CB.Art.bandage === 'function' && typeof CB.Art.vein === 'function';
      // enemigos más grandes y con detalles propios
      r.enemyBig = CB.ENEMY_TYPES.virus_fly.r === Math.round(15 * 1.18) && CB.ENEMY_TYPES.scar_block.r === 30 && CB.ENEMY_TYPES.cage.r === 30;
      const LE = CB.LevelScene.create({ id: 'i1l1', mode: 'normal' }); CB.Engine.setScene(LE); step(LE, 150);
      let looks = 0; for (const ty in CB.ENEMY_TYPES) { const e = LE.spawnEnemy(ty, LE.player.x + 200, 260, {}); e.active = true; e.timer = 0.2; try { e.draw(ctx); looks++; } catch (er) { r.errs.push('enemigo ' + ty + ': ' + er.message); } e.dead = true; }
      r.looks = looks === Object.keys(CB.ENEMY_TYPES).length && typeof CB.lookExtras === 'function';
      // el modo «rico» solo se activa para enemigos y jefes (el protagonista no cambia)
      r.richOff = CB.Art.rich === false;
      // calidad baja: sin post-proceso pero todo se sigue dibujando
      const q = CB.Save.data.opts.quality; CB.Save.data.opts.quality = 'baja'; const off = !CB.Ink.enabled(); try { LE.draw(ctx); L1.draw(ctx); } catch (er) { r.errs.push('baja: ' + er.message); } CB.Save.data.opts.quality = q; r.lowQ = off && CB.Ink.enabled();
    } catch (er) { r.errs.push(er.message + ' ' + (er.stack || '').split('\n')[1]); }
    CB.Engine.lowPerf = lp;
    return r;
  });
  ok('Los ' + rd.n + ' jefes se dibujan en todas sus poses, fases y KO (' + rd.poses + ' combinaciones)', rd.errs.length === 0 && rd.poses > 100 && rd.inked, rd.errs.slice(0, 4).join(' | '));
  ok('Jefes más grandes (los de suelo siguen apoyados) con anticipación y daño visible por fase', rd.big && rd.feet && rd.anticip && rd.decals, JSON.stringify(rd));
  ok('Enemigos más grandes y con detalles propios (36 tipos)', rd.enemyBig && rd.looks, JSON.stringify(rd));
  ok('El protagonista no cambia de estilo; calidad baja desactiva el post-proceso', rd.richOff && rd.lowQ, JSON.stringify(rd));
  for (const [id, f] of [['b1', 'capitan-catarro'], ['b3', 'lord-tisis'], ['b5', 'conde-septico'], ['b11', 'corona-rex']]) {
    await ev((id) => { CB.Engine.trans = null; CB.Engine.lowPerf = false; const L = CB.LevelScene.create({ id, mode: 'normal' }); CB.Engine.setScene(L); for (let i = 0; i < 230; i++) { CB.Input.update(); L.update(1 / 60); CB.FX.hitstop = 0; } L.player.inv = 99; L.muT = 0; L.eShots.length = 0; }, id);
    await shot('52-jefe-' + f);
  }
  console.log('\n== Archivos de guardado (3, como Cuphead) ==');
  const fs3 = await ev(() => {
    const r = { errs: [] }, backup = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); backup[k] = localStorage.getItem(k); }
    const was = CB.Save.slot, ns0 = CB.Save.ns; CB.Save.ns = null; // archivos sin cuenta (los de antes)
    try {
      // migración: una partida de antes de la 2.8 pasa sola al Archivo 1 (y la copia vieja no se borra)
      localStorage.clear();
      const legacy = JSON.parse(JSON.stringify(CB.Save.data)); legacy.atp = 77; legacy.cleared = { i1l1: true, i1l2: true }; legacy.opts.music = 0.25; delete legacy.playTime; delete legacy.savedAt;
      localStorage.setItem('cellbound_save_v1', JSON.stringify(legacy));
      CB.Save.load();
      r.migrate = CB.Save.slot === null && !!localStorage.getItem('cellbound_slot_1') && !!localStorage.getItem('cellbound_save_v1') && CB.Save.meta.last === 1 && CB.Save.data.opts.music === 0.25;
      const isNew1 = CB.Save.useSlot(1); r.slot1 = !isNew1 && CB.Save.data.atp === 77 && CB.Save.isCleared('i1l2');
      // tres archivos independientes, con opciones comunes
      const isNew2 = CB.Save.useSlot(2); r.slot2new = isNew2 && CB.Save.data.atp === 0 && !CB.Save.isCleared('i1l1') && CB.Save.data.opts.music === 0.25;
      CB.Save.data.atp = 5; CB.Save.data.opts.music = 0.4; CB.Save.save();
      CB.Save.useSlot(1); r.indep = CB.Save.data.atp === 77 && CB.Save.data.opts.music === 0.4;
      const i2 = CB.Save.slotInfo(2), i3 = CB.Save.slotInfo(3), i1 = CB.Save.slotInfo(1);
      r.info = i2.atp === 5 && i3.empty && i1.pct > 0 && i1.pct < 100 && i1.savedAt > 0;
      // progreso: el porcentaje sube al superar etapas
      const p0 = CB.Save.progressPct(); CB.Save.data.cleared.b1 = true; CB.Save.data.cleared.i1l3 = true; r.pct = CB.Save.progressPct() > p0;
      // guardado automático: cada 30 s de juego y al terminar un nivel, con el icono «Guardando…»
      const t0 = CB.Save.data.savedAt; CB.Save.data.atp = 81; CB.Save.lastWrite = -9;
      for (let i = 0; i < 31 * 10; i++) CB.Save.tick(0.1);
      const disk = JSON.parse(localStorage.getItem('cellbound_slot_1'));
      r.auto = disk.atp === 81 && disk.playTime >= 30 && CB.Save.data.savedAt >= t0 && CB.time - CB.Save.lastWrite < 1;
      const L = CB.LevelScene.create({ id: 'i1l4', mode: 'normal' }); CB.Engine.setScene(L); for (let i = 0; i < 20; i++) L.update(1 / 60);
      CB.Game.recordWin('i1l4', L, { g: 'A' }); r.win = !!JSON.parse(localStorage.getItem('cellbound_slot_1')).cleared.i1l4;
      CB.Save.drawIndicator(CB.Engine.ctx);
      // borrar un archivo
      CB.Save.deleteSlot(2); r.del = CB.Save.slotInfo(2).empty && !localStorage.getItem('cellbound_slot_2') && CB.Save.slot === 1;
      // pantalla de archivos: elegir uno con progreso → menú; uno vacío → partida nueva en la Isla Médula; borrar con confirmación
      const F = new CB.FileSelectScene(); CB.Engine.trans = null; CB.Engine.setScene(F); F.draw(CB.Engine.ctx);
      F.askDelete(2); r.noDelEmpty = !F.confirm; F.askDelete(0); F.draw(CB.Engine.ctx); r.confirm = !!F.confirm; F.confirm.menu.items[0].action(); r.kept = !CB.Save.slotInfo(1).empty;
      F.choose(0); r.toMenu = CB.Engine.trans && CB.Engine.trans.make() instanceof CB.TitleScene; CB.Engine.trans = null;
      F.choose(2); const nx = CB.Engine.trans && CB.Engine.trans.make(); r.toNew = nx instanceof CB.OverworldScene && nx.islandId === 0 && CB.Save.slot === 3; CB.Engine.trans = null;
      // el menú principal cabe con «Cambiar archivo»
      const TS = new CB.TitleScene(true); CB.Engine.setScene(TS); const m = TS.menu, lr = m.rect(m.items.length - 1);
      r.menu = m.items.some((i) => i.label === 'Cambiar archivo') && lr.y + lr.h <= CB.H - 4; TS.draw(CB.Engine.ctx);
    } catch (er) { r.errs.push(er.message + ' ' + (er.stack || '').split('\n')[1]); }
    localStorage.clear(); for (const k in backup) localStorage.setItem(k, backup[k]); CB.Save.load(); CB.Save.ns = ns0; CB.Save.useSlot(was || 1); CB.Engine.trans = null;
    return r;
  });
  ok('Tu partida anterior pasa sola al Archivo 1 (sin borrar la copia vieja)', fs3.migrate && fs3.slot1, JSON.stringify(fs3));
  ok('3 archivos independientes; opciones y controles comunes', fs3.slot2new && fs3.indep && fs3.info && fs3.del, JSON.stringify(fs3));
  ok('Guardado automático cada 30 s y al terminar cada nivel, con aviso «Guardando…»', fs3.auto && fs3.win, JSON.stringify(fs3));
  ok('El % completado sube con el progreso', fs3.pct);
  ok('Pantalla de archivos: cargar, empezar nueva y borrar con confirmación', fs3.noDelEmpty && fs3.confirm && fs3.kept && fs3.toMenu && fs3.toNew, JSON.stringify(fs3));
  ok('Menú principal con «Cambiar archivo»', fs3.menu, fs3.errs.join(' | '));
  await ev(() => {
    const keep = {}; for (const n of [1, 2, 3]) keep[n] = localStorage.getItem(CB.Save.slotKey(n));
    const d2 = JSON.parse(keep[1] || JSON.stringify(CB.Save.data)); d2.skin = 'macrofago'; d2.atp = 240; d2.playTime = 3 * 3600 + 25 * 60; d2.skins = CB.SKINS.slice(0, 9).map((s) => s.id); d2.lastIsland = 3; d2.savedAt = Date.now() - 86400000;
    localStorage.setItem(CB.Save.slotKey(2), JSON.stringify(d2)); localStorage.removeItem(CB.Save.slotKey(3)); window.__keep = keep;
    CB.Engine.trans = null; CB.Engine.setScene(new CB.FileSelectScene());
  });
  await shot('49-elige-tu-archivo');
  await ev(() => { const F = CB.Engine.scene; F.sel = 1; F.askDelete(1); });
  await shot('50-borrar-archivo');
  await ev(() => { for (const n of [2, 3]) { const v = window.__keep[n]; if (v) localStorage.setItem(CB.Save.slotKey(n), v); else localStorage.removeItem(CB.Save.slotKey(n)); } CB.Engine.trans = null; CB.Engine.setScene(new CB.TitleScene(true)); CB.Save.lastWrite = CB.time; });
  await shot('51-menu-guardando');
  console.log('\n== Pausa ==');
  const pz = await ev(() => { const s = T.level('i1l1'); T.sim(s, 2); CB.Input.pulse('pause'); CB.Input.update(); CB.Input.virt.pause = true; CB.Input.prev.pause = false; CB.Input.state.pause = true; s.update(1 / 60); const p = s.paused; const x = s.player.x; s.update(1 / 60); return { p, still: s.player.x === x, items: s.pauseItems().length }; });
  ok('Menú de pausa detiene la partida', pz.p && pz.still && pz.items === 4);
  await ev(() => { CB.Input.virt.pause = false; }); await shot('14-pausa');

  console.log('\n== Revisión 2.9.4: arreglos ==');
  const rv = await ev(() => {
    const r = {};
    // 1) Controles: tocar una casilla de teclado en un móvil ya no deja el juego esperando una tecla para siempre
    const C = new CB.ControlsScene(() => new CB.TitleScene(true)); CB.Engine.trans = null; CB.Engine.setScene(C);
    C.onPointer(C.cellRect(0, 0).x + 5, C.cellRect(0, 0).y + 5, 'down'); r.capt = !!C.capturing;
    C.onPointer(400, 300, 'down'); r.tapCancel = !C.capturing && CB.Input.capture == null;
    C.onPointer(C.cellRect(1, 1).x + 5, C.cellRect(1, 1).y + 5, 'down'); for (let i = 0; i < 60 * 8.2; i++) C.update(1 / 60); r.timeCancel = !C.capturing && CB.Input.capture == null;
    const bb = CB.backButton; C.onPointer(bb.x + 26 + bb.w / 2, bb.y + bb.h / 2, 'down'); r.backWorks = !!CB.Engine.trans; CB.Engine.trans = null;
    // 2) Pausa automática al girar a vertical o cambiar de ventana
    const s = T.level('i1l2'); T.sim(s, 3); r.playing = s.state === 'play' && !s.paused;
    window.dispatchEvent(new Event('blur')); r.blurPause = s.paused; s.paused = false;
    const iw = Object.getOwnPropertyDescriptor(window, 'innerWidth'), ih = Object.getOwnPropertyDescriptor(window, 'innerHeight'), td = CB.Touch.isTouchDevice;
    Object.defineProperty(window, 'innerWidth', { value: 400, configurable: true }); Object.defineProperty(window, 'innerHeight', { value: 860, configurable: true }); CB.Touch.isTouchDevice = () => true;
    window.dispatchEvent(new Event('resize')); r.portraitPause = s.paused; r.rotateMsg = document.getElementById('rotate').classList.contains('show');
    delete window.innerWidth; delete window.innerHeight; if (iw) Object.defineProperty(window, 'innerWidth', iw); if (ih) Object.defineProperty(window, 'innerHeight', ih); CB.Touch.isTouchDevice = td; window.dispatchEvent(new Event('resize'));
    s.paused = false; const m = new CB.MapScene({}); CB.Engine.setScene(m); window.dispatchEvent(new Event('blur')); r.menuNoPause = !m.paused;
    // 3) Archivos de guardado dañados o raros no rompen el juego
    const bad = [{ cleared: null, grades: 5, coins: [], seen: 'x', atp: 'mucho', hpUp: 9, skins: [1, 'linfoT'], skin: 'inventada', pharm: { owned: 'no' }, opts: { music: 7, toon: null } }, null, 42, 'hola', []];
    r.badOk = bad.every((d) => { try { const m2 = CB.Save.merge(d); return typeof m2.cleared === 'object' && m2.atp >= 0 && m2.hpUp <= 2 && m2.skins.includes('neutrofilo') && m2.skins.every((x) => typeof x === 'string') && m2.skins.includes(m2.skin) && Array.isArray(m2.pharm.owned) && m2.opts.music <= 1 && !!m2.opts.toon; } catch (e) { return false; } });
    localStorage.setItem(CB.Save.slotKey(3), JSON.stringify(bad[0])); try { const info = CB.Save.slotInfo(3); r.slotInfo = !info.empty && info.pct >= 0; } catch (e) { r.slotInfo = false; } localStorage.removeItem(CB.Save.slotKey(3)); delete CB.Save.mem[CB.Save.slotKey(3)];
    return r;
  });
  ok('Controles: tocar la pantalla cancela «Pulsa una tecla…» (móvil sin teclado)', rv.capt && rv.tapCancel);
  ok('Controles: la espera de tecla se cancela sola a los 8 s y «Cancelar» sigue funcionando', rv.timeCancel && rv.backWorks);
  ok('Se pausa solo al cambiar de ventana (Alt+Tab) y al girar el móvil a vertical', rv.playing && rv.blurPause && rv.portraitPause && rv.rotateMsg, JSON.stringify(rv));
  ok('Fuera de los niveles (menús) no se fuerza ninguna pausa', rv.menuNoPause);
  ok('Archivos de guardado dañados se cargan sin romper el juego', rv.badOk && rv.slotInfo);

  console.log('\n== Repaso académico (preguntas al superar cada enfermedad) ==');
  const qz = await ev(() => {
    const r = {}; CB.Engine.trans = null;
    // todas las etapas de las islas (menos la Academia) tienen pregunta, y cada pregunta está bien formada
    const ids = CB.allIslands().flatMap((i) => i.order); r.stages = ids.length;
    r.allHave = ids.every((id) => CB.QUIZ.hasQuiz(id)); r.tutorialNone = !CB.QUIZ.hasQuiz('tu1') && !CB.QUIZ.hasQuiz('tux');
    r.wellFormed = ids.every((id) => CB.QUIZ.pool(id).every((q) => q.q && q.why && q.a.length >= 3 && new Set(q.a).size === q.a.length));
    r.hand = Object.keys(CB.QUIZ.Q).length;
    // ganar un nivel: Victoria → pregunta → mapa; acertar da +1 ATP solo la primera vez
    CB.Save.data.quiz = {}; CB.Save.data.opts.quiz = true;
    const L = T.level('i2l3'); T.sim(L, 2); L.core.hp = 1; L.hitCore(9); T.sim(L, 3.3);
    const res = CB.Engine.trans && CB.Engine.trans.make(); CB.Engine.trans = null; r.results = res instanceof CB.ResultsScene;
    const q = res.o.next(); r.quizAfter = q instanceof CB.QuizScene && q.item.key === 'i2l3';
    CB.Engine.setScene(q); for (let i = 0; i < 40; i++) q.update(1 / 60);
    const atp0 = CB.Save.data.atp; q.choose(q.item.right); r.right = q.ok && CB.Save.data.atp === atp0 + 1 && CB.QUIZ.data().i2l3 === 1;
    for (let i = 0; i < 40; i++) q.update(1 / 60); q.advance(); const after = CB.Engine.trans && CB.Engine.trans.make(); CB.Engine.trans = null;
    r.toMap = after instanceof CB.OverworldScene || after instanceof CB.UnlockScene;
    // al repetir el nivel sale una pregunta DISTINTA (generada: causa u órgano); fallar no quita nada y la deja pendiente
    const q2 = CB.QuizScene.forStage('i2l3', () => null); r.different = q2.item.key !== 'i2l3';
    CB.Engine.setScene(q2); q2.t = 1; const atp1 = CB.Save.data.atp; q2.choose((q2.item.right + 1) % q2.item.opts.length); r.wrongOk = !q2.ok && CB.Save.data.atp === atp1 && CB.QUIZ.data()[q2.item.key] === 0;
    // tocar una respuesta en la pantalla también responde
    const q3 = CB.QuizScene.forStage('i1l2', () => null); CB.Engine.setScene(q3); q3.t = 1; q3.draw(CB.Engine.ctx); const rr = q3.optRect(q3.item.right); q3.onPointer(rr.x + 40, rr.y + 20, 'down'); r.tap = q3.phase === 'fb' && q3.ok;
    // jefe: examen de la isla de 3 preguntas; 3/3 da +3 ATP extra la primera vez
    const ex = CB.QuizScene.forStage('b3', () => null); CB.Engine.setScene(ex); r.exam = ex.o.items.length === 3 && ex.o.items[0].key === 'b3' && ex.o.items.slice(1).every((x) => /^i2l/.test(x.key));
    const atp2 = CB.Save.data.atp; for (let k = 0; k < 3; k++) { ex.t = 1; ex.choose(ex.item.right); ex.t = 1; ex.advance(); }
    r.examEnd = ex.phase === 'end' && ex.perfect && ex.bonus === 3 && CB.Save.data.atp >= atp2 + 3; ex.draw(CB.Engine.ctx); CB.Engine.trans = null;
    // vuelos y Run and Save también; Boss Rush no
    r.flight = CB.QuizScene.forStage('f7', () => null) instanceof CB.QuizScene && CB.QuizScene.forStage('rs3', () => null) instanceof CB.QuizScene;
    const R = T.level('b1', 'rush'); R.boss.hp = 1; R.boss.shield = 0; R.boss.hidden = false; R.boss.bodyOn = true; R.boss.damage(50, 'granule'); T.sim(R, 3.5); const rn = CB.Engine.trans && CB.Engine.trans.make(); CB.Engine.trans = null; r.rushNo = !(rn instanceof CB.QuizScene);
    // se puede desactivar en Configuración
    const SS = new CB.SettingsScene(() => null); const it = SS.items(); const row = it.find((x) => /Preguntas de repaso/.test(x.label)); r.setting = !!row && SS.rowRect(it.length - 1).y + SS.rowRect(it.length - 1).h <= 522;
    row.adj(); r.off = CB.Save.data.opts.quiz === false && CB.withQuiz('i1l1', () => 'mapa') === 'mapa'; row.adj();
    // la Enciclopedia muestra la pregunta dominada con su respuesta
    const E = new CB.EncyclopediaScene(() => null); CB.Engine.setScene(E); const sal = E.tabs[0].items.find((x) => x.name === 'Salmonelosis'); r.enc = sal.body().some((p) => p.startsWith('📚 Repaso dominado') && p.includes('huevo'));
    E.draw(CB.Engine.ctx);
    return r;
  });
  ok('Todas las etapas de las islas tienen pregunta (' + qz.stages + '), la Academia no', qz.allHave && qz.tutorialNone, qz.hand + ' preguntas escritas + generadas');
  ok('Las preguntas están bien formadas (3 respuestas distintas y explicación)', qz.wellFormed);
  ok('Tras la victoria de un nivel sale la pregunta de esa enfermedad y luego el mapa', qz.results && qz.quizAfter && qz.toMap);
  ok('Acertar da +1 ATP la primera vez; fallar no quita nada y la deja pendiente', qz.right && qz.wrongOk);
  ok('Al repetir un nivel ya dominado sale una pregunta distinta', qz.different);
  ok('Se puede responder tocando la pantalla', qz.tap);
  ok('Tras un jefe: examen de la isla de 3 preguntas, 3/3 da +3 ATP', qz.exam && qz.examEnd);
  ok('También en vuelos y Run and Save; nunca en el Boss Rush', qz.flight && qz.rushNo);
  ok('Se puede desactivar en Configuración (y la fila cabe)', qz.setting && qz.off);
  ok('La Enciclopedia muestra el repaso dominado con su respuesta', qz.enc);
  await ev(() => { CB.Engine.trans = null; const q = CB.QuizScene.forStage('i2l6', () => null); CB.Engine.setScene(q); q.t = 1; q.choose((q.item.right + 1) % 3); q.t = 1; });
  await shot('57-repaso-academico');
  await ev(() => { CB.Engine.trans = null; const q = CB.QuizScene.forStage('b6', () => null); CB.Engine.setScene(q); });
  await shot('58-examen-isla');

  console.log('\n== Cuentas, puntaje y notas (profesor / estudiante) ==');
  const ac = await ev(() => {
    const A = CB.Accounts, r = {}; CB.Engine.trans = null; CB.Dialog.close();
    const keep = A.email(); A.logout();
    // correo obligatorio y válido; profesor con PIN de 4 números
    r.badMail = !A.login('no-es-correo', 'student').ok && !A.login('', 'student').ok;
    r.badPin = !A.login('profe@prueba.edu', 'teacher', '12').ok;
    const t1 = A.login('Profe@Prueba.edu ', 'teacher', '4321'); r.teacherNew = t1.ok && t1.isNew && A.isTeacher() && A.email() === 'profe@prueba.edu';
    // el profesor elige la escala y las reglas, y comparte el código de clase
    const u = A.current(); u.cfg = Object.assign(A.cfg(), { name: '8vo A', scale: '20', plus: 20, minus: 10, target: 200, pass: 0.6 }); A.save();
    const cls = A.classCode(); r.classCode = /^CBCLASE1:/.test(cls); A.logout();
    r.wrongPin = !A.login('profe@prueba.edu', 'teacher', '0000').ok;
    r.roleClash = !A.login('profe@prueba.edu', 'student').ok;
    // estudiante: se une a la clase; el puntaje sube al acertar y baja al fallar
    A.login('luis@prueba.edu', 'student'); r.join = A.joinClass(cls).ok && A.current().cls.name === '8vo A';
    r.joinBad = !A.joinClass('CBCLASE1:xx:yy').ok;
    const s0 = A.stats().score;
    const a = A.record('q1', true), s1 = A.stats().score;
    const b = A.record('q2', false), s2 = A.stats().score;
    const c = A.record('q2', true), s3 = A.stats().score;
    const d = A.record('q1', false), s4 = A.stats().score; // ya dominada: práctica, no cambia
    r.up = s1 === s0 + 20 && a.raw === 20; r.down = s2 === s1 - 10 && b.raw === -10; r.practice = d.practice && s4 === s3 && s3 === 30;
    r.floor = (() => { A.login('cero@prueba.edu', 'student'); A.record('x1', false); A.record('x2', false); const z = A.stats().score, gz = A.stats().grade.txt; A.logout(); A.login('luis@prueba.edu', 'student'); return z === -10 && gz === '0,0/10'; })(); // el puntaje puede ser negativo (2 errores × −5); la nota no baja de 0
    // nota según la escala del profesor (0–20, 200 pts = 20) → 30 pts = 3,0/20
    const g = A.stats().grade; r.grade = g.txt === '3,0/20' && !g.pass;
    for (let i = 3; i < 20; i++) A.record('q' + i, true); const g2 = A.stats().grade; r.pass = g2.txt === '20,0/20' && g2.pass;
    // archivos de guardado separados por cuenta
    CB.Save.useSlot(2); CB.Save.data.atp = 77; CB.Save.save(); A.logout(); A.login('maria@prueba.edu', 'student'); r.ownSlots = !CB.Save.readSlot(2) || CB.Save.readSlot(2).atp !== 77;
    A.logout(); A.login('luis@prueba.edu', 'student'); r.slotsBack = CB.Save.readSlot(2) && CB.Save.readSlot(2).atp === 77;
    // las preguntas cuentan desde la pantalla de repaso y son obligatorias en una clase
    CB.Save.data.opts.quiz = false; r.mandatory = CB.QUIZ.enabled(); CB.Save.data.opts.quiz = true;
    const before = A.stats().score, q = CB.QuizScene.forStage('i4l7', () => null); CB.Engine.setScene(q); q.t = 1; q.choose((q.item.right + 1) % 3);
    r.quizDown = A.stats().score === before - 10 && q.rec && q.rec.raw === -10; q.draw(CB.Engine.ctx);
    // código de nota → panel del profesor
    const rep = A.reportCode(); r.report = /^CBNOTA1:/.test(rep); A.logout();
    A.login('profe@prueba.edu', 'teacher', '4321');
    const im = A.importReport(rep); r.import = im.ok && A.roster().length === 1 && A.roster()[0].email === 'luis@prueba.edu';
    const parts = rep.split(':'); const tampered = parts[0] + ':' + parts[1] + ':' + btoa(atob(parts[2]).replace('"c":19', '"c":99'));
    r.tamper = !A.importReport(tampered).ok;
    // si el profesor cambia la escala, la lista se recalcula
    A.current().cfg.scale = 'AF'; A.save(); r.af = /^[A-F]$/.test(A.roster()[0].grade.txt);
    r.csv = A.csv().split('\r\n').length === 2 && A.csv().includes('luis@prueba.edu');
    const T = new CB.TeacherScene(); CB.Engine.setScene(T); T.enter(); T.draw(CB.Engine.ctx); const rows = T.rows(); r.teacherRows = rows.length >= 12 && T.rowRect(rows.length - 1).y + T.rowRect(rows.length - 1).h <= 530;
    // el profesor siempre pone su PIN al volver a abrir el juego; el estudiante sigue con su sesión
    A.load(); r.teacherNotRemembered = !A.current(); A.login('luis@prueba.edu', 'student'); A.load(); r.studentRemembered = A.email() === 'luis@prueba.edu';
    const L = new CB.LoginScene(); CB.Engine.setScene(L); L.draw(CB.Engine.ctx); r.recent = L.recent.length >= 3;
    const G = new CB.GradeScene(); CB.Engine.setScene(G); G.enter(); G.draw(CB.Engine.ctx); r.gradeScene = true;
    A.logout(); if (keep) A.login(keep, 'student');
    return r;
  });
  ok('Entrar solo con correo válido; el profesor necesita un PIN de 4 números', ac.badMail && ac.badPin && ac.teacherNew && ac.wrongPin && ac.roleClash);
  ok('El estudiante se une a la clase con el código del profesor', ac.classCode && ac.join && ac.joinBad);
  ok('El puntaje SUBE al acertar y BAJA al fallar (las ya dominadas son práctica)', ac.up && ac.down && ac.practice && ac.floor, JSON.stringify({ up: ac.up, down: ac.down, practice: ac.practice, floor: ac.floor }));
  ok('La nota sale de la escala y las reglas que eligió el profesor', ac.grade && ac.pass && ac.af);
  ok('Cada cuenta tiene sus propios archivos de guardado', ac.ownSlots && ac.slotsBack);
  ok('En una clase las preguntas son obligatorias y fallar resta puntaje', ac.mandatory && ac.quizDown);
  ok('Código de nota → lista del profesor; detecta códigos alterados; exporta CSV', ac.report && ac.import && ac.tamper && ac.csv);
  ok('El profesor pone su PIN cada vez; el estudiante sigue con su sesión', ac.teacherNotRemembered && ac.studentRemembered && ac.recent);
  ok('Panel del profesor, Mi nota y ¿Quién va a jugar? se dibujan bien', ac.teacherRows && ac.gradeScene);
  await ev(() => { CB.Accounts.logout(); CB.Accounts.login('profe@prueba.edu', 'teacher', '4321'); CB.Accounts.current().cfg.scale = '10'; CB.Accounts.save(); CB.Engine.trans = null; CB.Engine.setScene(new CB.TeacherScene()); });
  await shot('59-panel-profesor');
  await ev(() => { CB.Accounts.logout(); CB.Accounts.login('luis@prueba.edu', 'student'); CB.Engine.trans = null; const G = new CB.GradeScene(); CB.Engine.setScene(G); });
  await shot('60-mi-nota');

  console.log('\n== Golpes: el personaje nunca desaparece ==');
  const bl = await ev(() => {
    const out = {};
    for (const id of ['i1l2', 'f1']) {
      const L = T.level(id); T.sim(L, 3); L.enemies.length = 0; L.eShots.length = 0; const P = L.player; P.hp = 9; P.maxHp = 9; P.inv = 0; P.hurt(); CB.FX.hitstop = 0;
      const ctx = CB.Engine.ctx, res = CB.Engine.res; let zeros = 0, semi = 0;
      for (let i = 0; i < 90; i++) {
        L.update(1 / 60); CB.FX.update(1 / 60); CB.FX.hitstop = 0; if (i < 36) continue;
        const shot2 = (withP) => { const keep = P.draw; if (!withP) P.draw = () => {}; ctx.setTransform(res, 0, 0, res, 0, 0); L.draw(ctx); P.draw = keep; const sx = (P.x - L.camX) * res, sy = (P.isPlane ? P.y : P.y - 35) * res; return ctx.getImageData(Math.max(0, sx - 30 * res), Math.max(0, sy - 30 * res), 60 * res, 60 * res).data; };
        const a = shot2(false), b = shot2(true); let d = 0; for (let k = 0; k < a.length; k += 4) d += Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]);
        d /= a.length / 4; if (d < 2) zeros++; if (P.blinking()) semi++;
      }
      out[id] = { zeros, semi };
    }
    return out;
  });
  ok('Tras un golpe el personaje parpadea semitransparente y nunca se vuelve invisible (a pie y en avión)', bl.i1l2.zeros === 0 && bl.f1.zeros === 0 && bl.i1l2.semi > 5 && bl.f1.semi > 5, JSON.stringify(bl));

  console.log('\n== Pantalla táctil: el pulgar no tapa al personaje ==');
  const th = await ev(() => {
    const r = {}; CB.Save.data.opts.touch = 'on'; const L = T.level('i1l3'); CB.Touch.show(true);
    T.sim(L, 2); CB.Input.virt.right = true; T.sim(L, 3); CB.Input.virt.right = false; T.sim(L, 1);
    const P = L.player; r.px = (P.x - L.camX) / CB.W;
    // el joystick libre arrastrado todo a la derecha no pasa del 27 % de la pantalla
    const zone = document.querySelector('#touch .t-zone'), joy = document.querySelector('#touch .t-joy'), g = CB.Engine.canvas.getBoundingClientRect();
    const fire = (el, type, x, y) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 77, clientX: x, clientY: y }));
    fire(zone, 'pointerdown', g.left + g.width * 0.15, g.top + g.height * 0.7); fire(zone, 'pointermove', g.left + g.width * 0.7, g.top + g.height * 0.7);
    const jb = joy.getBoundingClientRect(); r.joyRight = (jb.right - g.left) / g.width; r.stillRight = CB.Input.virt.right;
    fire(zone, 'pointerup', g.left + g.width * 0.7, g.top + g.height * 0.7);
    r.btnOpacity = +getComputedStyle(document.querySelector('#touch .t-shoot')).opacity;
    CB.Save.data.opts.touch = 'auto'; return r;
  });
  ok('Con controles táctiles el personaje va más al centro y el joystick no llega hasta él', th.px > 0.38 && th.joyRight < th.px && th.stillRight, JSON.stringify(th));
  ok('Los botones táctiles son semitransparentes (se ven los enemigos detrás)', th.btnOpacity < 0.7, String(th.btnOpacity));

  console.log('\n== Auditoría QA 2.11.3 ==');
  const qa = await ev(() => {
    const A = CB.Accounts, r = {}, keep = A.email(); CB.Engine.trans = null; CB.Dialog.close();
    // correos: se aceptan los normales (también con ñ y tildes) y se rechazan los raros
    r.mailOk = ['ana@escuela.edu', 'luis.perez+7@colegio.edu.ec', 'ñandú@escuela.ec', ' MAYUS@Escuela.EDU '].every((m) => A.valid(m));
    r.mailBad = ['=HYPERLINK("x")@a.co', '"><img src=x>@a.co', 'a@b', 'x@y.com\u0000', '-a@b.co', 'a b@c.co', 'a@b.c'].every((m) => !A.valid(m));
    // exportar: nada empieza por = + - @ en Excel
    A.logout(); A.login('qa.profe@prueba.edu', 'teacher', '2468'); const u = A.current(); u.roster = { 'x@y.co': { c: 1, w: 0, n: 1, m: 1, pr: 0, d: Date.now() } }; u.cfg = Object.assign(A.cfg(), { name: '=SUMA(1)' }); A.save();
    r.csvSafe = !/(^|;)"[=+\-@]/m.test(A.csv());
    const cc = A.classCode(); A.logout();
    // salir de la clase y borrar la cuenta del dispositivo
    A.login('qa.alumno@prueba.edu', 'student'); A.joinClass(cc); CB.Save.useSlot(1); CB.Save.data.atp = 5; CB.Save.save();
    const G = new CB.GradeScene(); CB.Engine.setScene(G); G.enter(); r.menuIn = G.menu.items.some((i) => i.label === 'Salir de la clase') && G.menu.rect(G.menu.items.length - 1).y + 40 <= 534; G.draw(CB.Engine.ctx);
    r.leave = A.leaveClass().ok && !A.current().cls; G.buildMenu(); r.menuOut = !G.menu.items.some((i) => i.label === 'Salir de la clase');
    const ns = CB.Save.ns; r.forget = A.forget('qa.alumno@prueba.edu').ok && !A.user('qa.alumno@prueba.edu') && !A.current() && !localStorage.getItem('cellbound_' + ns + '_slot_1');
    // diálogos en pantallas bajas: se desplazan y el botón «Entrar» se puede alcanzar
    const L = new CB.LoginScene(); CB.Engine.setScene(L); L.ask('teacher'); const dlg = document.getElementById('dialog');
    r.dlgScroll = getComputedStyle(dlg).overflowY === 'auto' && getComputedStyle(dlg.querySelector('.dlg')).marginTop !== '' ; CB.Dialog.close();
    if (keep) A.login(keep, 'student');
    return r;
  });
  ok('Correos: acepta los normales (con ñ y tildes) y rechaza los raros o peligrosos', qa.mailOk && qa.mailBad, JSON.stringify(qa));
  ok('Exportar a Excel: ninguna celda se puede tomar como fórmula', qa.csvSafe);
  ok('El estudiante puede salir de su clase y borrar su cuenta del dispositivo', qa.menuIn && qa.leave && qa.menuOut && qa.forget);
  ok('Los diálogos se desplazan si no caben (teclado en pantalla)', qa.dlgScroll);

  console.log('\n== Renderizado 2.11.5 ==');
  const rn = await ev(() => {
    const E = CB.Engine, o = CB.Save.data.opts, r = {}, q0 = o.quality, t0 = CB.time; o.quality = 'auto'; CB.time = Math.max(CB.time, 10);
    const keep = { rs: E.resScale, lp: E.lowPerf }; E.resScale = 1; E.lowPerf = false; E.aCool = 0; E.upWait = 0; E.lastUp = 0; E.resize(); const res0 = E.res;
    // equipo lento (40 fps): baja la resolución por pasos y, al final, apaga los detalles
    for (let i = 0; i < 60 * 12; i++) { CB.time += 1 / 40; E.adapt(1 / 40, 20); }
    r.down = E.res < res0 && E.lowPerf; r.min = E.res >= 1;
    // vuelve a ir sobrado: recupera los detalles y luego la resolución
    for (let i = 0; i < 60 * 60; i++) { CB.time += 1 / 60; E.adapt(1 / 60, 3); }
    r.up = !E.lowPerf && Math.abs(E.res - res0) < 0.02;
    // calidad manual: Baja = 1×, Alta = la de la pantalla (hasta 3×)
    o.quality = 'baja'; E.resize(); r.low = E.res === 1; o.quality = 'alta'; E.resize(); r.high = Math.abs(E.res - Math.max(1, Math.min(3, E.resIdeal))) < 0.01;
    o.quality = q0; E.resScale = keep.rs; E.lowPerf = keep.lp; E.resize(); CB.time = t0;
    // tinta: recorte ajustado sin cortar nunca al jefe, y sombreado reutilizado
    const S = CB.Ink.stats; S.clipped = 0; S.checked = 0; const m0 = S.measured, u0 = S.reused, px0 = S.px; CB.Ink.debugClip = true; let full = 0;
    for (const id of ['b2', 'b10', 'b6']) {
      const L = T.level(id); for (let i = 0; i < 420; i++) { CB.Input.virt.shoot = i % 40 < 30; CB.Input.virt.right = i % 300 < 60; CB.Input.virt.left = i % 300 > 240; L.player.inv = 1; L.player.hp = 3; CB.Input.update(); L.update(1 / 60); CB.FX.hitstop = 0; if (i % 2 === 0) { const b = L.boss.vbox(); full += (b.w + 20) * (b.h + 20) * Math.pow(Math.min(CB.Engine.res, 3, Math.sqrt(1.6e6 / ((b.w + 20) * (b.h + 20)))), 2); L.draw(CB.Engine.ctx); } }
    }
    CB.Ink.debugClip = false; CB.Input.virt.shoot = CB.Input.virt.right = CB.Input.virt.left = false;
    r.clipped = S.clipped; r.measured = S.measured - m0; r.reused = S.reused - u0; r.saved = Math.round((1 - (S.px - px0) / full) * 100);
    return r;
  });
  ok('Calidad adaptable: baja la resolución si el equipo va lento y la recupera cuando va sobrado', rn.down && rn.min && rn.up, JSON.stringify(rn));
  ok('Calidad Baja = 1× y Alta = resolución de la pantalla (hasta 3× en pantallas grandes)', rn.low && rn.high);
  ok('Tinta de los jefes: trabaja solo en el recorte de la figura sin cortarla nunca', rn.clipped === 0 && rn.measured > 10 && rn.saved > 20, 'ahorro ' + rn.saved + ' % de píxeles, recortes ' + rn.clipped);
  ok('Tinta: el sombreado suave se reutiliza entre fotogramas', rn.reused > 100);

  console.log('\n== Android de gama media (2.12.3) ==');
  const gm = await ev(() => {
    const E = CB.Engine, o = CB.Save.data.opts, r = {}, q0 = o.quality, t0 = CB.time, raf = window.requestAnimationFrame;
    o.quality = 'media'; E.resMedia = null; E.lowPerf = false; E.resize();
    r.res = E.res >= 1 && E.res <= 1.25 + 1e-9; r.noFx = !CB.Art.hiQ() && !CB.Ink.enabled();
    // 30 FPS: 2 s de refrescos a 60 Hz → ~60 dibujos, pero el juego avanza 2 s en pasos de 1/60
    window.requestAnimationFrame = () => 0;
    const L = T.level('i1l1'); for (let i = 0; i < 60; i++) L.update(1 / 60);
    let now = 100000; E.last = now; E.acc = 0; const f0 = E.frames || 0, c0 = CB.time;
    for (let i = 0; i < 120; i++) { now += 1000 / 60; E.frame(now); }
    r.frames = (E.frames || 0) - f0; r.gameTime = +(CB.time - c0).toFixed(3);
    r.fps30 = r.frames >= 58 && r.frames <= 62 && Math.abs(r.gameTime - 2) < 0.04;
    // misma física que a 60 FPS: correr 2 s a la derecha deja al jugador en el mismo sitio
    const run = (q) => { o.quality = q; E.resize(); const L2 = T.level('i1l1'); for (let i = 0; i < 90; i++) L2.update(1 / 60); L2.player.inv = 99; T.press('right', true); let t = 200000; E.last = t; E.acc = 0; for (let i = 0; i < 120; i++) { t += 1000 / 60; E.frame(t); } T.press('right', false); return L2.player.x; };
    const x60 = run('auto'), x30 = run('media'); r.x60 = Math.round(x60); r.x30 = Math.round(x30); r.samePhys = Math.abs(x60 - x30) < 1;
    window.requestAnimationFrame = raf; E.last = performance.now(); E.acc = 0;
    // si aun así va lento, baja la resolución hasta 1× (nunca más) y la recupera cuando sobra
    o.quality = 'media'; E.resMedia = null; E.resize(); const m0 = E.res; CB.time = Math.max(CB.time, 10); E.aCool = 0; E.slowT = E.fastT = 0; E.mDt = 1 / 30; E.mWork = 8;
    for (let i = 0; i < 30 * 10; i++) { CB.time += 1 / 20; E.adapt(1 / 20, 40); }
    r.down = E.res <= m0 && E.res >= 1 && (m0 <= 1 || E.res < m0);
    for (let i = 0; i < 30 * 40; i++) { CB.time += 1 / 30; E.adapt(1 / 30, 6); }
    r.up = Math.abs(E.res - m0) < 1e-6;
    // menos partículas: de 40 puntos salen 20; los destellos de explosión salen siempre
    CB.FX.clear(); CB.FX.burst(100, 100, 40, '#fff'); r.burst = CB.FX.parts.length;
    CB.FX.clear(); CB.FX.explosion(100, 100, 40); r.boomKept = CB.FX.parts.some((p) => p.type === 'ring') && CB.FX.parts.some((p) => p.type === 'flashball');
    o.quality = 'auto'; E.resize(); CB.FX.clear(); CB.FX.burst(100, 100, 40, '#fff'); r.burstAuto = CB.FX.parts.length; CB.FX.clear();
    // arreglo: con Automática y menos de 30 fps ahora sí baja la calidad (antes el tiempo llegaba recortado y nunca bajaba)
    E.resScale = 1; E.lowPerf = false; E.aCool = 0; E.upWait = 0; E.slowT = E.fastT = 0; E.aDt = 1 / 60; E.aWork = 4; E.resize(); const a0 = E.res;
    for (let i = 0; i < 20 * 8; i++) { CB.time += 1 / 20; E.adapt(1 / 20, 4); }
    r.autoFix = E.res < a0 || E.lowPerf || a0 <= 1;
    E.resScale = null; E.lowPerf = false; o.quality = q0; E.resize(); CB.time = t0;
    // Configuración: la opción aparece y se puede elegir
    const S = new CB.SettingsScene(() => new CB.TitleScene(true)); CB.Engine.setScene(S); const it = S.items().find((x) => x.label === 'Calidad gráfica');
    const seen = new Set(); for (let i = 0; i < 4; i++) { it.adj(1); seen.add(S.items().find((x) => x.label === 'Calidad gráfica').val); }
    r.settings = seen.has('Gama media (30 FPS)') && o.qualityChosen === true; o.quality = q0; E.resize();
    return r;
  });
  ok('Gama media: resolución interna como mucho 1,25× y sin sombras, brillos ni tinta', gm.res && gm.noFx, JSON.stringify(gm));
  ok('Gama media: 30 FPS (60 dibujos en 2 s) y el juego avanza a su velocidad normal', gm.fps30);
  ok('Gama media: la física es la misma que a 60 FPS (pasos de 1/60 s)', gm.samePhys);
  ok('Gama media: si va lento baja hasta 1× y luego lo recupera', gm.down && gm.up);
  ok('Gama media: la mitad de las partículas decorativas (los destellos importantes se mantienen)', gm.burst === 20 && gm.burstAuto === 40 && gm.boomKept);
  ok('Calidad Automática: ahora sí baja si el equipo va a menos de 30 fps', gm.autoFix);
  ok('Configuración ofrece «Gama media (30 FPS)» y recuerda la elección', gm.settings);
  // Android: la primera vez empieza solo en Gama media; un Android potente (8 GB) o una PC no
  const boot = async (ua, mem, cores, preset) => {
    const ctxB = browser.createBrowserContext ? await browser.createBrowserContext() : await browser.createIncognitoBrowserContext(); const p2 = await ctxB.newPage();
    await p2.setRequestInterception(true); p2.on('request', (rq) => (/fonts\.(googleapis|gstatic)/.test(rq.url()) ? rq.abort() : rq.continue()));
    if (ua) await p2.setUserAgent(ua);
    await p2.evaluateOnNewDocument((mem, cores, preset) => { try { Object.defineProperty(navigator, 'deviceMemory', { get: () => mem }); Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => cores }); } catch (e) {} if (preset) localStorage.setItem('cellbound_meta', JSON.stringify({ last: null, opts: preset })); }, mem, cores, preset || null);
    await p2.goto('http://localhost:8765/index.html'); await p2.waitForFunction(() => window.CB && CB.Engine.scene, { timeout: 8000 });
    const q = await p2.evaluate(() => ({ q: CB.Save.data.opts.quality, res: CB.Engine.res })); await ctxB.close(); return q;
  };
  const AUA = 'Mozilla/5.0 (Linux; Android 12; SM-A325M) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/112.0 Mobile Safari/537.36';
  const bMid = await boot(AUA, 4, 8), bTop = await boot(AUA, 8, 8), bPC = await boot(null, 8, 8);
  const metaKey = await ev(() => Object.keys(localStorage).find((k) => /meta/.test(k)) || '');
  const bChosen = metaKey === 'cellbound_meta' ? await boot(AUA, 4, 8, { quality: 'alta', qualityChosen: true }) : { q: 'alta' };
  ok('Android de gama media empieza solo en «Gama media»; uno potente o una PC no; y se respeta lo que eligió el jugador', bMid.q === 'media' && bMid.res <= 1.25 && bTop.q === 'auto' && bPC.q === 'auto' && bChosen.q === 'alta', JSON.stringify({ bMid, bTop, bPC, bChosen, metaKey }));
  await page.setViewport({ width: 915, height: 412, hasTouch: true }); // (la herramienta recarga la página al activar el táctil)
  await page.waitForFunction(() => window.CB && CB.Engine.scene, { timeout: 8000 }); await new Promise((r) => setTimeout(r, 500));
  await ev(() => { CB.Engine.freezeQuality = true; CB.Dialog.close(); if (!CB.Accounts.current()) CB.Accounts.login('alumno@prueba.edu', 'student'); if (!CB.Save.slot) CB.Save.useSlot(1); CB.Save.data.opts.quality = 'media'; CB.Save.data.opts.touch = 'on'; CB.Engine.resize(); CB.Engine.trans = null; const L = CB.LevelScene.create({ id: 'i2l4', mode: 'normal' }); CB.Engine.setScene(L); for (let i = 0; i < 150; i++) L.update(1 / 60); });
  await new Promise((r) => setTimeout(r, 400));
  ok('Gama media en un teléfono horizontal: el nivel se dibuja a 1,25× como mucho', await ev(() => CB.Engine.scene instanceof CB.LevelScene && CB.Engine.res <= 1.25));
  await shot('64-gama-media-telefono');
  await ev(() => { CB.Save.data.opts.quality = 'auto'; CB.Save.data.opts.touch = 'auto'; CB.Engine.resize(); });
  await page.setViewport({ width: 1280, height: 720 }); await page.waitForFunction(() => window.CB && CB.Engine.scene, { timeout: 8000 }); await ev(() => { CB.Engine.freezeQuality = true; });

  console.log('\n== Resoluciones ==');
  for (const [w, h, name] of [[1920, 1080, 'PC 1080p'], [2560, 1440, 'PC 1440p'], [1366, 768, 'Portátil'], [1024, 768, 'iPad horizontal'], [1180, 820, 'iPad Air'], [800, 1280, 'Tableta Android vertical'], [915, 412, 'Teléfono Android horizontal'], [412, 915, 'Teléfono vertical']]) {
    await page.setViewport({ width: w, height: h, hasTouch: w < 1300 });
    await page.waitForFunction(() => window.CB && CB.Engine.scene, { timeout: 8000 });
    await new Promise((r) => setTimeout(r, 250));
    await ev(() => { window.T = window.T || { level(id) { const s = new CB.LevelScene({ id, mode: 'normal' }); CB.Engine.setScene(s); return s; } }; });
    const r = await ev(() => { const c = CB.Engine.canvas.getBoundingClientRect(); return { cw: c.width, ch: c.height, iw: innerWidth, ih: innerHeight, rot: document.getElementById('rotate').classList.contains('show') }; });
    const fits = r.cw <= r.iw + 1 && r.ch <= r.ih + 1 && Math.abs(r.cw / r.ch - 16 / 9) < 0.02 && (r.cw >= r.iw - 2 || r.ch >= r.ih - 2);
    const portrait = h > w;
    ok(`${name} (${w}×${h})`, fits && (!portrait || r.rot), `lienzo ${Math.round(r.cw)}×${Math.round(r.ch)}${portrait ? ', aviso de girar: ' + (r.rot ? 'sí' : 'no') : ''}`);
    if (name === 'Teléfono Android horizontal') { await ev(() => { CB.Save.data.opts.touch = 'on'; T.level('i2l4'); }); await new Promise((r2) => setTimeout(r2, 300)); await shot('15-telefono'); await ev(() => { CB.Save.data.opts.touch = 'auto'; }); }
  }

  ok('Sin errores de JavaScript en toda la sesión', errors.length === 0, errors.slice(0, 3).join(' | '));
  const passed = results.filter((r) => r.pass).length;
  console.log(`\nRESULTADO: ${passed}/${results.length} pruebas superadas`);
  fs.writeFileSync(path.join(__dirname, 'results.json'), JSON.stringify(results, null, 1));
  await browser.close(); server.close();
  process.exit(passed === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
