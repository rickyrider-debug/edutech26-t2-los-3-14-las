// CUENTAS, PUNTAJE Y NOTAS (v2.11)
// - Al empezar se elige ESTUDIANTE o PROFESOR y se entra solo con el correo electrónico.
//   El profesor protege su panel con un PIN de 4 dígitos. Las cuentas viven en ESTE dispositivo (no hay servidor).
// - Cada cuenta tiene sus propios 3 archivos de guardado (la primera cuenta del dispositivo hereda las partidas de antes).
// - PUNTAJE: cada pregunta de repaso o de examen que aún no dominas SUMA al acertarla (y queda dominada)
//   y RESTA cada vez que la fallas. Las que ya dominas son práctica: no cambian el puntaje.
//   puntaje = aciertos × puntos por acierto − errores × puntos por error (puede ser negativo; la nota nunca baja de 0)
// - NOTA: la escala y las reglas las elige el profesor (0–10, 0–20, 0–100 o letras A–F; puntos por acierto y por
//   error; puntaje para la nota máxima; nota para aprobar). Las comparte con un CÓDIGO DE CLASE.
// - El estudiante envía su nota al profesor con un CÓDIGO DE NOTA; el profesor lo pega en su panel y ve la lista.
//   Los códigos llevan una suma de control para detectar cambios accidentales (no es una firma inviolable).
(function (CB) {
  const KEY = 'cellbound_accounts', SALT = 'cellbound-nota-v1';
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } } };
  const b64e = (s) => btoa(unescape(encodeURIComponent(s))), b64d = (s) => decodeURIComponent(escape(atob(s)));
  const sum = (s) => CB.U.hash(s + SALT).toString(36);
  const SCALES = {
    '10': { name: '0 a 10', max: 10, dec: 1 }, '20': { name: '0 a 20', max: 20, dec: 1 },
    '100': { name: '0 a 100', max: 100, dec: 0 }, 'AF': { name: 'Letras A–F', max: 0 }
  };
  // Letras con tildes y ñ. Se arma con RegExp (no como literal) para que un WebView antiguo sin «\p{L}» no deje de cargar el archivo.
  const MAIL_RE = (() => {
    try { return new RegExp('^[\\p{L}\\p{N}_][\\p{L}\\p{N}._%+-]*@[\\p{L}\\p{N}-]+(\\.[\\p{L}\\p{N}-]+)*\\.\\p{L}{2,}$', 'u'); }
    catch (e) { const L = 'A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u024F', N = '0-9'; return new RegExp('^[' + L + N + '_][' + L + N + '._%+-]*@[' + L + N + '-]+(\\.[' + L + N + '-]+)*\\.[' + L + ']{2,}$'); }
  })();
  const DEF = { name: 'Mi clase', scale: '10', plus: 10, minus: 5, target: 600, pass: 0.7 };

  const A = CB.Accounts = {
    SCALES, DEF, db: null, mem: null,
    load() {
      let d = null; try { d = JSON.parse(ls.get(KEY) || 'null'); } catch (e) {}
      if (!d || typeof d !== 'object') d = {};
      if (!d.users || typeof d.users !== 'object') d.users = {};
      this.db = d;
      // el estudiante queda con la sesión abierta; el profesor debe poner su PIN cada vez que abre el juego
      const u = d.cur && d.users[d.cur];
      if (u && u.role === 'student') this.activate(d.cur); else { d.cur = null; }
    },
    save() { if (!ls.set(KEY, JSON.stringify(this.db))) this.mem = JSON.stringify(this.db); },
    norm: (e) => String(e || '').trim().toLowerCase(),
    // correo razonable: letras (también ñ y tildes), números y . _ % + -; sin espacios, comillas, signos «=» ni caracteres invisibles
    valid: (e) => MAIL_RE.test(String(e || '').trim()) && String(e).trim().length <= 120,
    user(e) { return this.db.users[this.norm(e)] || null; },
    current() { return this.db && this.db.cur ? this.db.users[this.db.cur] : null; },
    email() { return this.db && this.db.cur; },
    isTeacher() { const u = this.current(); return !!u && u.role === 'teacher'; },
    isStudent() { const u = this.current(); return !!u && u.role === 'student'; },
    list() { return Object.keys(this.db.users).map((e) => Object.assign({ email: e }, this.db.users[e])).sort((a, b) => (b.last || 0) - (a.last || 0)); },
    pinHash: (email, pin) => CB.U.hash('pin:' + email + ':' + pin).toString(36),
    // Entrar (crea la cuenta si es nueva). Profesor: pin obligatorio (lo crea la primera vez).
    login(email, role, pin) {
      const e = this.norm(email);
      if (!this.valid(e)) return { ok: false, msg: 'Escribe un correo electrónico válido (por ejemplo, nombre@escuela.edu).' };
      let u = this.db.users[e];
      if (u && u.role !== role) return { ok: false, msg: 'Este correo ya está registrado aquí como ' + (u.role === 'teacher' ? 'PROFESOR' : 'ESTUDIANTE') + '.' };
      if (role === 'teacher') {
        if (!/^\d{4}$/.test(String(pin || ''))) return { ok: false, msg: 'El PIN debe tener 4 números.' };
        if (u && u.pin !== this.pinHash(e, pin)) return { ok: false, msg: 'PIN incorrecto.' };
      }
      const isNew = !u;
      if (!u) u = this.db.users[e] = { role, created: Date.now(), c: 0, w: 0, n: 0, m: {}, log: [], cls: null };
      if (role === 'teacher' && isNew) { u.pin = this.pinHash(e, pin); u.cfg = Object.assign({}, DEF); u.roster = {}; if (CB.Aula) { this.db.users[e] = u; this.db.cur = e; CB.Aula.classId(); } }
      u.last = Date.now(); this.db.cur = e;
      const adopt = !this.db.adopted; if (adopt) this.db.adopted = e; // la primera cuenta se queda con las partidas de antes
      this.save(); this.activate(e, adopt);
      return { ok: true, isNew, msg: isNew ? '¡Cuenta creada! Bienvenido, ' + e : 'Hola de nuevo, ' + e };
    },
    activate(e, adopt) { this.db.cur = e; if (CB.Save && CB.Save.setNamespace) CB.Save.setNamespace('u' + CB.U.hash(e).toString(36), adopt); },
    logout() { if (CB.Save && CB.Save.slot) CB.Save.save(true); this.db.cur = null; this.save(); if (CB.Save && CB.Save.setNamespace) CB.Save.setNamespace(null); },
    changePin(oldPin, newPin) {
      const u = this.current(), e = this.email(); if (!u || u.role !== 'teacher') return { ok: false, msg: 'Solo para profesores.' };
      if (u.pin !== this.pinHash(e, oldPin)) return { ok: false, msg: 'El PIN actual no es correcto.' };
      if (!/^\d{4}$/.test(String(newPin || ''))) return { ok: false, msg: 'El PIN nuevo debe tener 4 números.' };
      u.pin = this.pinHash(e, newPin); this.save(); return { ok: true, msg: 'PIN cambiado.' };
    },
    // ---------- Reglas de la nota ----------
    cfg(u) { u = u || this.current(); return Object.assign({}, DEF, u ? (u.role === 'teacher' ? u.cfg : u.cls) || {} : {}); },
    score(c, w, cfg) { cfg = cfg || this.cfg(); return (c || 0) * cfg.plus - (w || 0) * cfg.minus; }, // QA 2.11.3: antes se quedaba en 0 y el «−5» no se veía
    grade(score, cfg) {
      cfg = cfg || this.cfg(); const sc = SCALES[cfg.scale] || SCALES['10'], pct = Math.max(0, Math.min(1, score / Math.max(1, cfg.target)));
      let txt;
      if (cfg.scale === 'AF') txt = pct >= 0.9 ? 'A' : pct >= 0.8 ? 'B' : pct >= 0.7 ? 'C' : pct >= 0.6 ? 'D' : 'F';
      else txt = (pct * sc.max).toFixed(sc.dec).replace('.', ',') + '/' + sc.max;
      return { pct, txt, pass: pct >= cfg.pass, val: sc.max ? +(pct * sc.max).toFixed(sc.dec) : txt };
    },
    passText(cfg) { cfg = cfg || this.cfg(); return cfg.scale === 'AF' ? (cfg.pass >= 0.9 ? 'A' : cfg.pass >= 0.8 ? 'B' : cfg.pass >= 0.7 ? 'C' : cfg.pass >= 0.6 ? 'D' : 'F') : this.grade(cfg.pass * cfg.target, cfg).txt; },
    // Resumen de la cuenta activa (o de otra)
    stats(u) {
      u = u || this.current(); if (!u) return null;
      const cfg = this.cfg(u), score = this.score(u.c, u.w, cfg);
      return { c: u.c || 0, w: u.w || 0, n: u.n || 0, mastered: Object.keys(u.m || {}).length, score, cfg, grade: this.grade(score, cfg) };
    },
    // ---------- Respuestas ----------
    // key: pregunta. Devuelve { delta, practice }: suma al acertar una pregunta nueva, resta al fallar una que aún no dominas.
    record(key, ok) {
      const u = this.current(); if (!u) return { delta: 0, practice: false, none: true };
      const cfg = this.cfg(u), before = this.score(u.c, u.w, cfg);
      u.m = u.m || {}; u.n = (u.n || 0) + 1;
      const practice = !!u.m[key];
      if (!practice) { if (ok) { u.c = (u.c || 0) + 1; u.m[key] = 1; } else u.w = (u.w || 0) + 1; }
      u.log = (u.log || []).concat([[key, ok ? 1 : 0, Date.now()]]).slice(-400);
      this.save();
      return { delta: this.score(u.c, u.w, cfg) - before, practice, raw: practice ? 0 : ok ? cfg.plus : -cfg.minus };
    },
    // ---------- Códigos ----------
    classCode() {
      const u = this.current(); if (!u || u.role !== 'teacher') return '';
      if (CB.Aula) CB.Aula.classId(); // identificador de la clase (para el Aula en vivo)
      const c = Object.assign({}, this.cfg(u), { t: this.email() });
      if (CB.Aula && CB.Aula.address()) c.a = CB.Aula.address(); // dirección del aula en el Wi-Fi, si está abierta
      const json = JSON.stringify(c);
      return 'CBCLASE1:' + sum(json) + ':' + b64e(json);
    },
    parse(code, tag) {
      const p = String(code || '').trim().replace(/\s+/g, '').split(':');
      if (p.length !== 3 || p[0] !== tag) return null;
      try { const json = b64d(p[2]); if (sum(json) !== p[1]) return { bad: true }; return JSON.parse(json); } catch (e) { return null; }
    },
    joinClass(code) {
      const u = this.current(); if (!u) return { ok: false, msg: 'Primero inicia sesión.' };
      const c = this.parse(code, 'CBCLASE1');
      if (!c) return { ok: false, msg: 'Ese no es un código de clase de CELLBOUND (empieza por CBCLASE1).' };
      if (c.bad) return { ok: false, msg: 'El código está incompleto o cambiado. Pídelo otra vez a tu profesor.' };
      const okAddr = typeof c.a === 'string' && /^\d{1,3}(\.\d{1,3}){3}:\d{2,5}$/.test(c.a);
      u.cls = { cid: String(c.cid || '').replace(/[^A-Z0-9]/g, '').slice(0, 16), a: okAddr ? c.a : '', name: String(c.name || 'Clase').slice(0, 40), t: c.t, scale: SCALES[c.scale] ? c.scale : '10', plus: +c.plus || 10, minus: Math.max(0, +c.minus || 0), target: Math.max(10, +c.target || 600), pass: Math.min(1, Math.max(0, +c.pass || 0.7)) };
      if (u.aula && okAddr) u.aula = c.a; // nueva dirección del aula
      this.save(); return { ok: true, msg: 'Te uniste a «' + u.cls.name + '» (' + (c.t || 'profesor') + ').' };
    },
    reportCode() {
      const u = this.current(); if (!u) return '';
      const st = this.stats(u);
      let prog = 0; try { for (let n = 1; n <= 3; n++) { const d = CB.Save.readSlot(n); if (d) prog = Math.max(prog, CB.Save.progressPct(d)); } } catch (e) {}
      const r = { e: this.email(), c: st.c, w: st.w, n: st.n, m: st.mastered, pr: prog, cls: u.cls ? u.cls.name : '', t: u.cls ? u.cls.t : '', d: Date.now() };
      const json = JSON.stringify(r); return 'CBNOTA1:' + sum(json) + ':' + b64e(json);
    },
    // El profesor pega el código de un estudiante: se guarda (o actualiza) en su lista
    importReport(code) {
      const u = this.current(); if (!u || u.role !== 'teacher') return { ok: false, msg: 'Solo el profesor puede agregar notas.' };
      const r = this.parse(code, 'CBNOTA1');
      if (!r) return { ok: false, msg: 'Ese no es un código de nota de CELLBOUND (empieza por CBNOTA1).' };
      if (r.bad || !this.valid(r.e)) return { ok: false, msg: 'El código está incompleto o fue modificado. Pide al estudiante que lo envíe otra vez.' };
      u.roster = u.roster || {};
      const old = u.roster[r.e];
      if (old && old.d > r.d) return { ok: false, msg: 'Ya tienes una nota más reciente de ' + r.e + '.' };
      u.roster[r.e] = { c: +r.c || 0, w: +r.w || 0, n: +r.n || 0, m: +r.m || 0, pr: +r.pr || 0, cls: r.cls || '', t: r.t || '', d: +r.d || Date.now(), got: Date.now() };
      this.save();
      const g = this.grade(this.score(r.c, r.w), this.cfg());
      return { ok: true, email: r.e, msg: (old ? 'Nota actualizada: ' : 'Nota agregada: ') + r.e + ' → ' + g.txt + (r.t && r.t !== this.email() ? ' (ojo: es de la clase de ' + r.t + ')' : '') };
    },
    // El estudiante deja su clase (vuelve a la escala 0–10 por defecto)
    leaveClass() { const u = this.current(); if (!u || !u.cls) return { ok: false, msg: 'No estás en ninguna clase.' }; const n = u.cls.name; u.cls = null; this.save(); return { ok: true, msg: 'Saliste de «' + n + '».' }; },
    // Borra una cuenta de ESTE dispositivo: su registro y sus 3 archivos de guardado
    forget(email) {
      const e = this.norm(email), u = this.db.users[e]; if (!u) return { ok: false, msg: 'Esa cuenta no está en este dispositivo.' };
      const ns = 'u' + CB.U.hash(e).toString(36);
      if (this.db.cur === e) this.logout();
      for (let n = 1; n <= 3; n++) { try { localStorage.removeItem('cellbound_' + ns + '_slot_' + n); } catch (err) {} }
      delete this.db.users[e]; this.save();
      return { ok: true, msg: 'Cuenta ' + e + ' borrada de este dispositivo.' };
    },
    removeStudent(e) { const u = this.current(); if (u && u.roster) { delete u.roster[e]; this.save(); } },
    // Lista de la clase con la nota calculada con las reglas ACTUALES del profesor
    roster() {
      const u = this.current(); if (!u || u.role !== 'teacher') return [];
      const cfg = this.cfg(u);
      return Object.keys(u.roster || {}).map((e) => { const r = u.roster[e], score = this.score(r.c, r.w, cfg); return Object.assign({ email: e, score, grade: this.grade(score, cfg) }, r); }).sort((a, b) => a.email.localeCompare(b.email));
    },
    csv() {
      // celdas entre comillas; las que empiezan por = + - @ se neutralizan para que Excel no las tome como fórmulas
      const cfg = this.cfg(), q = (s) => { s = String(s); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
      const rows = [['Correo', 'Puntaje', 'Aciertos', 'Errores', 'Preguntas respondidas', 'Nota (' + SCALES[cfg.scale].name + ')', 'Aprobado', 'Avance del juego %', 'Fecha del código']];
      for (const r of this.roster()) rows.push([r.email, r.score, r.c, r.w, r.n, r.grade.txt, r.grade.pass ? 'Sí' : 'No', r.pr, new Date(r.d).toLocaleString()]);
      return rows.map((r) => r.map(q).join(';')).join('\r\n');
    }
  };
})(window.CB);
