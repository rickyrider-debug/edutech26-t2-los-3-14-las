// Barrido de robustez de CELLBOUND: juega TODOS los niveles, jefes, vuelos y Run and Save con un bot
// (con y sin invencibilidad), con todas las skins y armas de la Farmacia, dibujando de verdad, y busca
// errores, valores NaN, atascos y fugas (listas que crecen sin parar).
// Uso: node tests/fuzz.js [ruta-a-chrome] [filtro]
const http = require('http'), fs = require('fs'), path = require('path');
let puppeteer; try { puppeteer = require('puppeteer-core'); } catch (e) { puppeteer = require(path.join(process.env.TOOLS || '/home/claude/tools', 'node_modules/puppeteer-core')); }
const ROOT = path.resolve(__dirname, '..');
const CHROME = process.argv[2] || '/usr/bin/google-chrome', ONLY = process.argv[3] || '', PART = process.argv[4] || 'all', PORT = 8766 + (+process.argv[5] || 0);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|net::|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.setRequestInterception(true);
  page.on('request', (r) => (/fonts\.(googleapis|gstatic)/.test(r.url()) ? r.abort() : r.continue()));
  await page.setViewport({ width: 1280, height: 720 });
  await page.goto('http://localhost:' + PORT + '/index.html');
  await page.waitForFunction(() => window.CB && CB.Engine.scene, { timeout: 8000 });
  await new Promise((r) => setTimeout(r, 600));
  const ev = (fn, ...a) => page.evaluate(fn, ...a);

  await ev(() => {
    CB.Engine.lowPerf = false; CB.Save.useSlot(3); CB.Save.data.opts.debugUnlock = true; CB.Engine.trans = null;
    const bad = (v) => typeof v === 'number' && !isFinite(v);
    window.F = {
      // un fotograma completo (como Engine.frame); dibuja si toca
      step(s, dt, draw) {
        CB.Input.update(); s.update(dt);
        if (CB.Engine.scene !== s && CB.Engine.scene) { /* la escena cambió (victoria/derrota) */ }
        CB.FX.update(dt); if (CB.FX.hitstop > 0) CB.FX.hitstop = 0;
        if (draw) { const ctx = CB.Engine.ctx; ctx.setTransform(CB.Engine.res, 0, 0, CB.Engine.res, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; s.draw(ctx); CB.FX.drawOverlay(ctx); }
      },
      scan(s) {
        const out = []; const P = s.player;
        if (P) for (const k of ['x', 'y', 'vx', 'vy', 'hp', 'meter']) if (bad(P[k])) out.push('jugador.' + k);
        if (s.boss) for (const k of ['x', 'y', 'hp', 'r']) if (bad(s.boss[k])) out.push('jefe.' + k);
        for (const a of ['enemies', 'pShots', 'eShots', 'beams', 'temps', 'warns', 'floorHaz']) if (Array.isArray(s[a])) for (const e of s[a]) if (bad(e.x) || bad(e.y)) { out.push(a + ' NaN (' + (e.type || e.kind || '?') + ')'); break; }
        if (bad(s.camX)) out.push('camX');
        return out;
      },
      sizes(s) { const o = {}; for (const a of ['enemies', 'pShots', 'eShots', 'beams', 'temps', 'warns', 'floorHaz']) if (Array.isArray(s[a])) o[a] = s[a].length; o.fx = (CB.FX.parts || CB.FX.particles || []).length; return o; },
      // bot: corre a la derecha, dispara, salta a ritmo, a veces esquiva / parry / EX / súper
      play(s, secs, o) {
        o = o || {}; const P = s.player, V = CB.Input.virt, issues = new Set(), max = {}; let i = 0, lastX = P ? P.x : 0, stuckT = 0, stuck = 0, err = null, fellOut = 0;
        const n = Math.round(secs * 60);
        for (i = 0; i < n; i++) {
          if (CB.Engine.scene !== s && i > 30 && o.stopOnLeave !== false) break;
          if (s.state === 'win' || s.state === 'dead' || s.state === 'lose') { if (!o.after) break; }
          const p = s.player;
          if (p && o.inv) { p.inv = Math.max(p.inv, 0.5); p.hp = p.maxHp; }
          const C = s.core, atCore = C && C.hp > 0 && p && p.x > C.x - 140; // el núcleo del final: darse la vuelta y dispararle
          V.right = o.left || atCore ? false : (i % 300 < 270); V.left = o.left || atCore || (i % 300 >= 285);
          V.shoot = i % 50 < 44; V.jump = (i % 37) < 15; V.up = s.boss ? (i % 160 < 70) : (i % 400 < 40);
          V.down = i % 500 > 480; V.dash = i % 97 === 0; V.ex = i % 173 === 0; V.swap = i % 611 === 0; V.lock = false;
          if (o.rand) for (const k of ['left', 'right', 'up', 'down', 'jump', 'shoot', 'dash', 'ex', 'swap', 'lock']) if (Math.random() < 0.08) V[k] = !V[k];
          if (p && p.meter >= 500 && i % 240 === 0) V.ex = true;
          try { F.step(s, 1 / 60, i % (o.drawEvery || 12) === 0); } catch (e) { err = e.message + ' @' + (e.stack || '').split('\n')[1]; break; }
          if (i % 30 === 0) { for (const x of F.scan(s)) issues.add(x); const z = F.sizes(s); for (const k in z) max[k] = Math.max(max[k] || 0, z[k]); }
          if (p && !s.boss && !s.flight && s.lvl && p.x < s.lvl.len - 420 && !(s.core && s.core.active)) {
            if (p.x > lastX + 40) { lastX = p.x; stuckT = 0; } else { stuckT += 1 / 60; if (stuckT > 12) { stuck++; stuckT = 0; if (o.unstick) { p.x += 120; p.y -= 200; p.vy = 0; } } }
            if (p.y > 900 && !p.dead) fellOut++;
          }
        }
        for (const k of Object.keys(V)) V[k] = false;
        const P2 = s.player;
        return { secs: +(i / 60).toFixed(1), err, issues: [...issues], max, stuck, fellOut, state: s.state, prog: P2 && s.lvl && s.lvl.len ? Math.round(P2.x / s.lvl.len * 100) : null, hp: P2 ? P2.hp : null, scene: CB.Engine.scene && CB.Engine.scene.constructor.name };
      },
      level(id, mode, carry) {
        CB.Engine.trans = null; CB.FX.hitstop = 0;
        const c = { id, mode: mode || 'normal' }; if (carry) c.carry = carry;
        const s = CB.LevelScene.create(c); CB.Engine.setScene(s);
        // salta la intro
        for (let k = 0; k < 200 && (s.state === 'intro' || (s.player && s.player.frozen)); k++) F.step(s, 1 / 60, false);
        return s;
      }
    };
  });

  const report = [];
  const add = (name, r) => {
    const probs = [];
    if (r.err) probs.push('ERROR ' + r.err);
    if (r.issues && r.issues.length) probs.push('NaN: ' + r.issues.join(','));
    if (r.stuck) probs.push('atascado ×' + r.stuck);
    if (r.fellOut) probs.push('fuera del mapa ' + r.fellOut + ' fot.');
    for (const k in r.max || {}) if (r.max[k] > (k === 'fx' ? 1500 : k === 'enemies' ? 160 : 400)) probs.push('lista grande ' + k + '=' + r.max[k]);
    report.push({ name, r, probs });
    console.log((probs.length ? '  ✘ ' : '  ✔ ') + name + '  ' + JSON.stringify({ t: r.secs, st: r.state, prog: r.prog, sc: r.scene, max: r.max }) + (probs.length ? '\n      → ' + probs.join(' | ') : ''));
  };
  const want = (s) => !ONLY || s.includes(ONLY);

  const ids = await ev(() => ({
    levels: CB.everyIsland().flatMap((i) => i.levels.map((l) => l.id)),
    flights: CB.everyIsland().flatMap((i) => (i.flights || []).map((l) => l.id)),
    saves: CB.everyIsland().flatMap((i) => (i.saves || []).map((l) => l.id)),
    bosses: Object.keys(CB.BOSSES), skins: CB.SKINS.map((s) => s.id),
    weapons: CB.PHARMACY.weapons.map((x) => x.id), charms: [null].concat(CB.PHARMACY.charms.map((x) => x.id)), supers: CB.PHARMACY.supers.map((x) => x.id)
  })).catch((e) => ({ err: e.message }));
  console.log('Contenido:', JSON.stringify(ids).slice(0, 600));

  const part = (k) => PART === 'all' || PART.split(',').includes(k);
  console.log('\n== Niveles a pie (bot invencible, hasta el final) ==');
  if (part('levels')) for (const id of ids.levels) if (want(id)) add(id, await ev((id) => { const s = F.level(id, id[0] === 'c' ? 'covid' : 'normal', id[0] === 'c' ? { hp: 3, meter: 0, time: 0, idx: 0 } : null); return F.play(s, 110, { inv: true, unstick: true }); }, id));

  console.log('\n== Niveles a pie (bot mortal, aleatorio) ==');
  for (const id of ids.levels.filter((x, k) => k % 4 === 0)) if (part('mortal')) if (want(id)) add(id + ' mortal', await ev((id) => { const s = F.level(id, 'normal'); return F.play(s, 60, { rand: true }); }, id));

  console.log('\n== Vuelos ==');
  for (const id of ids.flights) if (part('flights')) if (want(id)) add(id, await ev((id) => { const s = F.level(id); return F.play(s, 120, { inv: true }); }, id));

  console.log('\n== Run and Save ==');
  for (const id of ids.saves) if (part('saves')) if (want(id)) add(id, await ev((id) => { const s = F.level(id); return F.play(s, 120, { inv: true, unstick: true }); }, id));

  console.log('\n== Jefes con cada skin ==');
  for (const [bi, b] of ids.bosses.entries()) for (const [si, sk] of ids.skins.entries()) if (part('bosses') && want(b) && (si - bi * 3 + 99 * ids.skins.length) % ids.skins.length < 3) add(b + ' / ' + sk, await ev((b, sk) => { CB.Save.data.skin = sk; const s = F.level(b); const r = F.play(s, 20, { inv: true, rand: true }); if (s.boss) { s.boss.hp = 1; s.boss.shield = 0; s.boss.hidden = false; s.boss.bodyOn = true; try { s.boss.damage(99, 'granule'); } catch (e) { r.err = 'damage: ' + e.message; } const r2 = F.play(s, 5, { after: true, stopOnLeave: false }); if (r2.err) r.err = r2.err; r.state = s.state; } return r; }, b, sk));

  console.log('\n== Armas, medallones y súpers de la Farmacia ==');
  for (const w of ids.weapons) for (const ch of ids.charms) if (part('pharm')) add('arma ' + w + ' + ' + ch, await ev((w, ch) => { const S = CB.Save.data; S.pharm.owned = CB.PHARMACY.all().map((x) => x.id); S.pharm.w2 = w; S.pharm.charm = ch; const s = F.level(ch === 'suero' ? 'i2l3' : 'b3'); const r = F.play(s, 12, { inv: ch !== 'suero', rand: true }); S.pharm.charm = null; return r; }, w, ch));
  for (const su of ids.supers) if (part('pharm')) add('súper ' + su, await ev((su) => { const S = CB.Save.data; S.pharm.owned = CB.PHARMACY.all().map((x) => x.id); S.pharm.sup = su; const s = F.level('b2'); s.player.meter = 500; const r = F.play(s, 15, { inv: true }); return r; }, su));

  console.log('\n== Farmacia en vuelos, Run and Save y COVID ==');
  for (const st of ['f2', 'f9', 'rs1', 'rs4', 'c3', 'i3l5']) for (const [k, w] of ids.weapons.entries()) if (part('pharmfly')) add(st + ' arma ' + w, await ev((st, w, ch, su) => { const S = CB.Save.data; S.pharm.owned = CB.PHARMACY.all().map((x) => x.id); S.pharm.w2 = w; S.pharm.charm = ch; S.pharm.sup = su; const s = F.level(st, st[0] === 'c' ? 'covid' : 'normal', st[0] === 'c' ? { hp: 3, meter: 0, time: 0, idx: 0 } : null); if (s.player) s.player.meter = 500; const r = F.play(s, 25, { inv: true, rand: true }); S.pharm.charm = null; return r; }, st, w, ids.charms[(k % (ids.charms.length - 1)) + 1], ids.supers[k % ids.supers.length]));
  console.log('\n== Boss Rush y COVID ==');
  if (part('pharm')) add('rush', await ev(() => { const s = F.level('b1', 'rush', { hp: 3, meter: 0, time: 0, idx: 0, list: ['b1', 'b2', 'b3'] }); return F.play(s, 40, { inv: true }); }));

  const bad = report.filter((x) => x.probs.length);
  console.log(`\nRESUMEN: ${report.length - bad.length}/${report.length} sin problemas; errores de página: ${errors.length}`);
  for (const e of [...new Set(errors)].slice(0, 30)) console.log('  [página] ' + e.slice(0, 300));
  fs.writeFileSync(path.join(require('os').tmpdir(), 'fuzz-report-' + PART + '.json'), JSON.stringify({ report, errors }, null, 1));
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
