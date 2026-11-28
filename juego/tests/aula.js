// Prueba del AULA EN VIVO con dos "dispositivos" (profesor y estudiante, cada uno con su almacenamiento) unidos por
// la red local REAL a través de pc/lan.js (el mismo módulo que usa la app de PC).
// Uso: node tests/aula.js [ruta-a-chrome]
const path = require('path');
let puppeteer; try { puppeteer = require('puppeteer-core'); } catch (e) { puppeteer = require(path.join(process.env.TOOLS || '/home/claude/tools', 'node_modules/puppeteer-core')); }
const ROOT = path.resolve(__dirname, '..'), CHROME = process.argv[2] || '/usr/bin/google-chrome';
const freshLan = () => { const p = require.resolve(path.join(ROOT, 'pc/lan.js')); delete require.cache[p]; return require(p); };
let pass = 0, fail = 0; const ok = (name, cond, extra) => { if (cond) pass++; else fail++; console.log((cond ? '  ✔ ' : '  ✘ ') + name + (extra && !cond ? '  — ' + extra : '')); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', protocolTimeout: 0, args: ['--no-sandbox'] });
  const device = async (name) => {
    const ctxB = b.createBrowserContext ? await b.createBrowserContext() : await b.createIncognitoBrowserContext();
    const p = await ctxB.newPage(); await p.setViewport({ width: 960, height: 540 });
    const lan = freshLan(), errs = []; p.on('pageerror', (e) => errs.push(name + ': ' + e.message));
    await p.exposeFunction('__lan', (m, a) => lan[m](...(a || [])));
    await p.evaluateOnNewDocument(() => { const c = (m) => (...a) => window.__lan(m, a); window.CBDesktop = { isApp: () => true, lanServe: c('lanServe'), lanStop: c('lanStop'), lanBeats: c('lanBeats'), lanFind: c('lanFind'), lanFound: c('lanFound'), lanSend: c('lanSend'), lanSendState: c('lanSendState'), lanIps: c('lanIps') }; });
    await p.goto('file://' + ROOT + '/index.html'); await p.waitForFunction(() => window.CB && CB.Engine.scene, { timeout: 8000 }); await wait(500);
    return { p, lan, errs };
  };
  console.log('== Aula en vivo (Wi-Fi) ==');
  const T = await device('profesor'), S = await device('estudiante');
  // 1) el profesor entra a su panel: el aula se abre sola
  await T.p.evaluate(() => { CB.Accounts.login('profe@aula.edu', 'teacher', '1234'); CB.Accounts.current().cfg.name = '7mo B'; CB.Accounts.save(); CB.Engine.trans = null; CB.Engine.setScene(new CB.TeacherScene()); });
  await T.p.waitForFunction(() => CB.Aula.serving, { timeout: 8000 }).catch(() => {});
  const t1 = await T.p.evaluate(() => ({ serving: CB.Aula.serving, addr: CB.Aula.address(), code: CB.Accounts.classCode() }));
  ok('El aula se abre sola al entrar el profesor (dirección ' + t1.addr + ')', t1.serving && /:\d+$/.test(t1.addr), JSON.stringify(t1));
  // 2) el estudiante se une con el código de clase (trae la dirección del aula) y empieza a enviar latidos
  await S.p.evaluate((code) => { CB.Accounts.login('ana@aula.edu', 'student'); CB.Accounts.joinClass(code); CB.Save.useSlot(1); CB.Engine.trans = null; CB.Engine.setScene(new CB.TitleScene(true)); }, t1.code);
  await T.p.waitForFunction(() => CB.Accounts.roster().some((r) => r.email === 'ana@aula.edu' && CB.Aula.online(r)), { timeout: 15000 }).catch(() => {});
  let row = await T.p.evaluate(() => CB.Accounts.roster().find((r) => r.email === 'ana@aula.edu'));
  ok('El profesor ve al estudiante CONECTADO al unirse a la clase', row && row.seen && Date.now() - row.seen < 15000, JSON.stringify(row));
  ok('Dónde está: «En los menús»', row && /menús/.test(row.lv), row && row.lv);
  await S.p.waitForFunction(() => CB.Aula.st === 'ok' && CB.Aula.aulaName, { timeout: 10000 }).catch(() => {});
  const sst = await S.p.evaluate(() => CB.Aula.statusText());
  ok('El estudiante ve «Conectado al aula «7mo B»»', /Conectado al aula «7mo B»/.test(sst), sst);
  // 3) juega un nivel → el profesor ve dónde está; responde una pregunta → puntaje y nota en vivo
  await S.p.evaluate(() => { CB.Engine.trans = null; CB.Engine.setScene(CB.LevelScene.create({ id: 'i2l6', mode: 'normal' })); });
  await T.p.waitForFunction(() => { const r = CB.Accounts.roster().find((x) => x.email === 'ana@aula.edu'); return r && /Malaria/.test(r.lv); }, { timeout: 12000 }).catch(() => {});
  row = await T.p.evaluate(() => CB.Accounts.roster().find((r) => r.email === 'ana@aula.edu'));
  ok('Nivel donde está jugando: ' + (row && row.lv), row && /Isla|Malaria/.test(row.lv) && /Malaria/.test(row.lv), row && row.lv);
  await S.p.evaluate(() => { CB.Engine.trans = null; const q = CB.QuizScene.forStage('i2l6', () => new CB.TitleScene(true)); CB.Engine.setScene(q); q.t = 1; q.choose(q.item.right); });
  await T.p.waitForFunction(() => { const r = CB.Accounts.roster().find((x) => x.email === 'ana@aula.edu'); return r && r.c >= 1; }, { timeout: 12000 }).catch(() => {});
  row = await T.p.evaluate(() => { const r = CB.Accounts.roster().find((x) => x.email === 'ana@aula.edu'); return r && { c: r.c, score: r.score, g: r.grade.txt, lv: r.lv }; });
  ok('Puntaje y nota en vivo tras responder (puntaje ' + (row && row.score) + ', nota ' + (row && row.g) + ')', row && row.c === 1 && row.score === 10, JSON.stringify(row));
  // 4) pausa
  await S.p.evaluate(() => { CB.Engine.trans = null; const L = CB.LevelScene.create({ id: 'i1l3', mode: 'normal' }); CB.Engine.setScene(L); setTimeout(() => { L.paused = true; }, 600); });
  await T.p.waitForFunction(() => { const r = CB.Accounts.roster().find((x) => x.email === 'ana@aula.edu'); return r && /en pausa/.test(r.lv); }, { timeout: 12000 }).catch(() => {});
  row = await T.p.evaluate(() => CB.Accounts.roster().find((r) => r.email === 'ana@aula.edu').lv);
  ok('Se ve cuando el estudiante está en pausa: ' + row, /en pausa/.test(row));
  // 5) búsqueda automática: sin dirección guardada, la encuentra sola
  await S.p.evaluate(() => { const u = CB.Accounts.current(); delete u.aula; u.cls.a = ''; CB.Accounts.save(); CB.Aula.st = 'off'; CB.Aula.fails = 0; });
  await S.p.waitForFunction(() => !!CB.Accounts.current().aula && CB.Aula.st === 'ok', { timeout: 25000 }).catch(() => {});
  const found = await S.p.evaluate(() => ({ aula: CB.Accounts.current().aula, st: CB.Aula.st }));
  ok('Sin dirección, el juego del estudiante encuentra el aula solo (' + found.aula + ')', !!found.aula && found.st === 'ok', JSON.stringify(found));
  // 6) el estudiante cierra el juego → desconectado y «Última conexión»
  await S.p.close();
  const lastSeen = await T.p.evaluate(() => CB.Accounts.roster().find((r) => r.email === 'ana@aula.edu').seen);
  await T.p.waitForFunction(() => !CB.Aula.online(CB.Accounts.roster().find((x) => x.email === 'ana@aula.edu')), { timeout: 25000, polling: 500 }).catch(() => {}); // 15 s sin latidos
  const off = await T.p.evaluate(() => { const r = CB.Accounts.roster().find((x) => x.email === 'ana@aula.edu'); return { online: CB.Aula.online(r), seen: r.seen }; });
  await wait(8000); const still = await T.p.evaluate(() => CB.Aula.online(CB.Accounts.roster().find((x) => x.email === 'ana@aula.edu')));
  ok('Al cerrar el juego pasa a DESCONECTADO (y sigue así) y guarda la última conexión', !off.online && !still && off.seen && Math.abs(off.seen - lastSeen) < 12000, JSON.stringify(off) + ' dif=' + (off.seen - lastSeen) + ' sigue=' + still);
  // 7) la pantalla Aula en vivo se dibuja con estado y última conexión
  await T.p.evaluate(() => { CB.Engine.trans = null; CB.Engine.setScene(new CB.ClassroomScene()); });
  await wait(900); await T.p.screenshot({ path: path.join(ROOT, 'tests/screens/61-aula-en-vivo.png') });
  ok('La pantalla Aula en vivo se dibuja', await T.p.evaluate(() => CB.Engine.scene instanceof CB.ClassroomScene));
  // 8) otra clase no puede colarse en la lista
  await T.p.evaluate(() => CB.Aula.absorb([{ k: 'x', age: 0, b: JSON.stringify({ cid: 'OTRA', e: 'intruso@x.co', lv: 'x', c: 99 }) }]));
  ok('Latidos de otra clase se ignoran', await T.p.evaluate(() => !CB.Accounts.roster().some((r) => r.email === 'intruso@x.co')));
  // 9) la versión web (sin app) lo explica en vez de fallar
  const W = await (async () => { const ctxB = b.createBrowserContext ? await b.createBrowserContext() : await b.createIncognitoBrowserContext(); const p = await ctxB.newPage(); await p.goto('file://' + ROOT + '/index.html'); await p.waitForFunction(() => window.CB && CB.Engine.scene); return p.evaluate(() => { CB.Accounts.login('w@aula.edu', 'teacher', '1111'); const s = new CB.ClassroomScene(); CB.Engine.trans = null; CB.Engine.setScene(s); s.draw(CB.Engine.ctx); return { sup: CB.Aula.supported() }; }); })();
  ok('En la versión web el Aula en vivo avisa que necesita la app (sin errores)', W.sup === false);
  ok('Sin errores en las páginas', !T.errs.length && !S.errs.length, T.errs.concat(S.errs).join(' | '));
  T.lan.lanStop();
  console.log(`RESULTADO: ${pass}/${pass + fail} pruebas superadas`); await b.close(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
