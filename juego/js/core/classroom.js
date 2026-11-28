// AULA EN VIVO (v2.12): el profesor ve qué estudiantes de su clase están conectados, dónde están jugando,
// su puntaje y su nota al momento, y su última conexión. Funciona en la RED WI-FI DEL AULA, sin internet:
// el dispositivo del profesor (app de Android o de PC) hace de "aula" y las apps de los estudiantes le envían
// un latido cada 5 s. La parte de red es nativa (android/.../LanServer.java y pc/lan.js); la versión web no puede
// abrir conexiones de red local, así que en ella el Aula en vivo no está disponible.
(function (CB) {
  const BEAT = 5, FIND_EVERY = 8, ONLINE_MS = 15000;
  // backend nativo: mismos nombres en Android (AndroidApp) y en PC (CBDesktop); puede responder al momento o con una promesa
  const nat = () => (window.AndroidApp && window.AndroidApp.lanServe ? window.AndroidApp : window.CBDesktop && window.CBDesktop.lanServe ? window.CBDesktop : null);
  const call = (m, ...a) => { const n = nat(); if (!n || !n[m]) return Promise.reject(new Error('sin red')); try { return Promise.resolve(n[m](...a)); } catch (e) { return Promise.reject(e); } };
  const parse = (s, d) => { try { return typeof s === 'string' ? JSON.parse(s) : s == null ? d : s; } catch (e) { return d; } };
  const AC = () => CB.Accounts;
  const randId = () => { let s = ''; const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; for (let i = 0; i < 8; i++) s += c[Math.floor(Math.random() * c.length)]; return s; };

  const Aula = CB.Aula = {
    ONLINE_MS,
    supported() { return !!nat(); },
    // ---------- PROFESOR ----------
    serving: false, info: null, err: null, ips: [], t: 0, dirty: false, saveT: 0,
    classId() { const u = AC().current(); if (!u || u.role !== 'teacher') return ''; u.cfg = u.cfg || Object.assign({}, AC().DEF); if (!u.cfg.cid) { u.cfg.cid = randId(); AC().save(); } return u.cfg.cid; },
    startTeacher() {
      if (!this.supported() || !AC().isTeacher()) return Promise.resolve(null);
      const cid = this.classId(), info = { app: 'cellbound', name: AC().cfg().name, cid, t: AC().email() };
      return call('lanServe', JSON.stringify(info), cid).then((r) => {
        r = parse(r, {}); this.serving = !!r.ok; this.err = r.err || null; this.ips = (r.ips || []).filter((ip) => !/^169\.254\./.test(ip)); this.port = r.port || 47123; return r;
      }).catch((e) => { this.serving = false; this.err = e.message; return null; });
    },
    stopTeacher() { this.serving = false; return call('lanStop').catch(() => {}); },
    address() { return this.ips.length ? this.ips[0] + ':' + (this.port || 47123) : ''; },
    // procesa los latidos recibidos: actualiza la lista de la clase (puntaje, nota, dónde está, última conexión)
    absorb(list) {
      const u = AC().current(); if (!u || u.role !== 'teacher') return 0;
      const cid = this.classId(), now = Date.now(); u.roster = u.roster || {}; let n = 0;
      for (const it of list || []) {
        const b = parse(it.b, null); if (!b || b.cid !== cid || !AC().valid(b.e)) continue;
        const e = AC().norm(b.e), seen = now - Math.max(0, +it.age || 0), r = u.roster[e] || {};
        if (r.seen && r.seen >= seen && r.lv === b.lv && r.c === b.c && r.w === b.w) continue;
        u.roster[e] = Object.assign(r, { c: +b.c || 0, w: +b.w || 0, n: +b.n || 0, m: +b.m || 0, pr: +b.pr || r.pr || 0, cls: AC().cfg().name, t: AC().email(), d: Math.max(r.d || 0, seen), got: now, seen, lv: String(b.lv || '').slice(0, 80), p: !!b.p, dev: String(b.dev || '').slice(0, 12) });
        n++; this.dirty = true;
      }
      return n;
    },
    pollTeacher() { return call('lanBeats').then((s) => this.absorb(parse(s, []))).catch(() => 0); },
    online(r) { return !!r && !!r.seen && Date.now() - r.seen < ONLINE_MS; },
    // ---------- ESTUDIANTE ----------
    st: 'off', sinceOk: 0, fails: 0, findT: 0, beatT: 0, aulaName: '', lastScene: null,
    student() { const u = AC() && AC().current(); return u && u.role === 'student' && u.cls && u.cls.cid ? u : null; },
    // qué está haciendo ahora (lo que ve el profesor)
    activity() {
      const s = CB.Engine && CB.Engine.scene; if (!s) return 'En los menús';
      const pz = s.paused ? ' (en pausa)' : '';
      if (s.c && s.c.id && CB.stageById) {
        const d = CB.stageById(s.c.id), isl = CB.islandOf(s.c.id);
        if (d) return (s.c.mode === 'rush' ? 'Boss Rush · ' : isl ? isl.name + ' · ' : '') + (d.kind === 'boss' ? 'Jefe: ' : d.kind === 'flight' ? 'Vuelo: ' : '') + d.name.replace('Run and Save: ', 'Rescate: ') + pz;
      }
      if (CB.QuizScene && s instanceof CB.QuizScene) return 'Respondiendo una pregunta' + (s.exam ? ' (examen de la isla)' : '');
      if (CB.OverworldScene && s instanceof CB.OverworldScene) { const isl = s.isl || CB.islandById(s.islandId); return 'En el mapa' + (isl ? ' de ' + isl.name : ''); }
      if (CB.PharmacyScene && s instanceof CB.PharmacyScene) return 'En la Farmacia';
      if (CB.EncyclopediaScene && s instanceof CB.EncyclopediaScene) return 'Leyendo la Enciclopedia';
      if (CB.GradeScene && s instanceof CB.GradeScene) return 'Mirando su nota';
      return 'En los menús';
    },
    beatBody() {
      const u = this.student(), st = AC().stats(u);
      let prog = 0; try { if (CB.Save.slot) prog = CB.Save.progressPct(); } catch (e) {}
      return JSON.stringify({ v: 1, cid: u.cls.cid, e: AC().email(), lv: this.activity(), c: st.c, w: st.w, n: st.n, m: st.mastered, pr: prog, p: !!(CB.Engine.scene && CB.Engine.scene.paused), dev: window.AndroidApp ? 'android' : 'pc' });
    },
    key() { return 'u' + CB.U.hash(AC().email() || '').toString(36); },
    // dirección del aula: la escrita a mano o la del código de clase; la búsqueda automática la actualiza
    target() { const u = this.student(); const a = u && (u.aula || u.cls.a); if (!a) return null; const m = /^([\d.]+)(?::(\d+))?$/.exec(String(a).trim()); return m ? { host: m[1], port: +(m[2] || 47123) } : null; },
    setManual(addr) {
      const u = this.student(); if (!u) return { ok: false, msg: 'Primero únete a la clase de tu profesor.' };
      const m = /^(\d{1,3}(?:\.\d{1,3}){3})(?::(\d{2,5}))?$/.exec(String(addr || '').trim());
      if (!m) return { ok: false, msg: 'Escribe la dirección que muestra el profesor, por ejemplo 192.168.1.20' };
      u.aula = m[1] + (m[2] ? ':' + m[2] : ''); AC().save(); this.fails = 0; this.beatT = 99; return { ok: true, msg: 'Conectando con ' + u.aula + '…' };
    },
    find() { const u = this.student(); if (!u) return; this.st = this.st === 'ok' ? 'ok' : 'buscando'; call('lanFind', u.cls.cid).catch(() => {}); setTimeout(() => this.readFound(), 2300); },
    readFound() {
      const u = this.student(); if (!u) return;
      call('lanFound').then((s) => {
        const list = parse(s, []).map((f) => { const p = String(f.r || '').split('|'); return { ip: f.ip, port: +p[0] || 47123, cid: p[1], info: parse(p.slice(2).join('|'), {}), age: f.age }; }).filter((f) => f.cid === u.cls.cid).sort((a, b) => a.age - b.age);
        if (list.length) { u.aula = list[0].ip + ':' + list[0].port; this.aulaName = list[0].info.name || ''; AC().save(); this.fails = 0; this.beatT = 99; }
        else if (this.st !== 'ok') this.st = 'no-encontrada';
      }).catch(() => {});
    },
    beat() {
      const tg = this.target(); if (!tg) { this.find(); return; }
      call('lanSend', tg.host, tg.port, this.key(), this.beatBody()).catch(() => {});
      setTimeout(() => call('lanSendState').then((s) => {
        s = parse(s, {});
        if (s.ok) { this.st = 'ok'; this.fails = 0; this.sinceOk = Date.now(); const i = parse(String(s.resp || '').slice(String(s.resp || '').indexOf('{')), {}); if (i.info && i.info.name) this.aulaName = i.info.name; }
        else { this.fails++; if (this.fails >= 2) this.st = 'sin-respuesta'; if (this.fails % 3 === 0) this.find(); }
      }).catch(() => {}), 1500);
    },
    statusText() {
      if (!this.student()) return '';
      if (!this.supported()) return '📡 Aula en vivo: solo en la app de Android o de PC';
      return { ok: '📡 Conectado al aula' + (this.aulaName ? ' «' + this.aulaName + '»' : ''), buscando: '📡 Buscando el aula en el Wi-Fi…', 'no-encontrada': '📡 No se encontró el aula: ¿mismo Wi-Fi que el profesor?', 'sin-respuesta': '📡 Sin respuesta del aula (¿el profesor tiene el juego abierto?)', off: '📡 Conectando…' }[this.st] || '';
    },
    // ---------- cada fotograma ----------
    tick(dt) {
      if (!this.supported() || !AC() || !AC().db) return;
      this.t += dt;
      if (AC().isTeacher()) {
        if (!this.serving && !this.starting && this.t > 1) { this.starting = true; this.startTeacher().then(() => { this.starting = false; }); }
        if ((this.pollT = (this.pollT || 0) + dt) > 1) { this.pollT = 0; this.pollTeacher(); }
        if (this.dirty && (this.saveT += dt) > 10) { this.saveT = 0; this.dirty = false; AC().save(); }
        return;
      }
      if (this.serving) this.stopTeacher();
      if (!this.student()) { this.st = 'off'; return; }
      const sc = CB.Engine.scene, changed = sc !== this.lastScene; this.lastScene = sc;
      this.beatT += dt;
      if (this.beatT >= BEAT || (changed && this.beatT > 1)) { this.beatT = 0; this.beat(); }
      if (!this.target() && (this.findT += dt) > FIND_EVERY) { this.findT = 0; this.find(); }
    },
    // cuando el estudiante responde una pregunta, el profesor lo ve enseguida
    nudge() { if (this.student()) this.beatT = BEAT; }
  };
})(window.CB);
