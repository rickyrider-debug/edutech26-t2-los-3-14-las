// Prueba de compatibilidad: el juego TRADUCIDO del APK funciona en un WebView SIN Pointer Events (como pantallas interactivas
// MAXHUB/OneScreen con Android viejo): tocar el título, joystick, salto con dos dedos y soltar.
// Uso: bash android/build-apk.sh && node tests/compat.js [carpeta-del-juego]
const puppeteer = (() => { try { return require('puppeteer-core'); } catch (e) { return require(require('path').join(process.env.TOOLS || '/home/claude/tools', 'node_modules/puppeteer-core')); } })();
(async () => { const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 1280, height: 720, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.evaluateOnNewDocument(() => { delete window.PointerEvent; });
  await p.goto('file://' + require('path').resolve(process.argv[2] || require('path').join(__dirname, '..', 'android/build/assets/www')) + '/index.html'); await new Promise((r) => setTimeout(r, 1500));
  const cdp = await p.target().createCDPSession();
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const info = await p.evaluate(() => ({ pe: !!window.PointerEvent, scene: CB.Engine.scene.constructor.name }));
  // 1) tocar la pantalla de título → avanza (toques del lienzo)
  await touch('touchStart', [{ x: 640, y: 360, id: 1 }]); await touch('touchEnd', []); await new Promise((r) => setTimeout(r, 1200));
  const s1 = await p.evaluate(() => CB.Engine.scene.constructor.name);
  // 2) nivel con controles táctiles: joystick a la derecha y botón de salto
  await p.evaluate(() => { CB.Accounts.login('shim@prueba.edu', 'student'); CB.Save.useSlot(1); CB.Save.data.opts.touch = 'on'; CB.Save.data.opts.debugUnlock = true; CB.Engine.trans = null; CB.Engine.setScene(CB.LevelScene.create({ id: 'i1l1', mode: 'normal' })); });
  await new Promise((r) => setTimeout(r, 2500));
  const g = await p.evaluate(() => { const r = CB.Engine.canvas.getBoundingClientRect(), j = document.querySelector('#touch .t-jump').getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height, jx: j.x + j.width / 2, jy: j.y + j.height / 2 }; });
  const x0 = g.l + g.w * 0.12, y0 = g.t + g.h * 0.75;
  await touch('touchStart', [{ x: x0, y: y0, id: 2 }]); await touch('touchMove', [{ x: x0 + 120, y: y0, id: 2 }]);
  const x1 = await p.evaluate(() => CB.Engine.scene.player.x); await new Promise((r) => setTimeout(r, 600));
  const mv = await p.evaluate((x1) => ({ right: CB.Input.virt.right, moved: CB.Engine.scene.player.x - x1 }), x1);
  await touch('touchStart', [{ x: x0 + 120, y: y0, id: 2 }, { x: g.jx, y: g.jy, id: 3 }]);
  const jumpHeld = await p.evaluate(() => CB.Input.virt.jump);
  await touch('touchEnd', [{ x: x0 + 120, y: y0, id: 2 }]); await touch('touchEnd', []);
  await new Promise((r) => setTimeout(r, 200));
  const rel = await p.evaluate(() => ({ right: CB.Input.virt.right, jump: CB.Input.virt.jump }));
  console.log(JSON.stringify({ info, s1, mv, jumpHeld, rel }), errs);
  await b.close(); })();
