// Guardado de progreso con 3 ARCHIVOS (como Cuphead) + exportar/importar partidas.
// - Cada archivo (1, 2, 3) guarda su propio progreso en localStorage ('cellbound_slot_N').
// - Opciones y controles son COMUNES a los tres archivos ('cellbound_meta').
// - Guardado AUTOMÁTICO: al terminar cada nivel, al comprar, al moverte por el mundo, cada 30 s de juego
//   y al salir o cambiar de app. Un icono «Guardando…» lo avisa en la esquina.
// - La partida antigua ('cellbound_save_v1', de antes de la 2.8) pasa sola al Archivo 1 y no se borra.
(function (CB) {
  const KEY = 'cellbound_save_v1', META = 'cellbound_meta', SLOTS = 3;
  // Cada cuenta (correo) tiene sus propios 3 archivos: 'cellbound_<cuenta>_slot_N'. Sin cuenta: 'cellbound_slot_N' (los de antes).
  const slotKey = (n) => 'cellbound_' + (CB.Save && CB.Save.ns ? CB.Save.ns + '_' : '') + 'slot_' + n;
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const freshControls = () => ({ kb: clone(CB.DEFAULT_KB), pad: clone(CB.DEFAULT_PAD), touch: clone(CB.DEFAULT_TOUCH), touchScale: 1 });
  const fresh = () => ({
    v: 1,
    cleared: {},      // id de etapa -> true
    grades: {},       // id -> mejor calificación
    coins: {},        // id de moneda -> true (ATP recogido por primera vez)
    atp: 0,
    hpUp: 0,          // mejoras de vida compradas (0..2) → 3..5 HP
    skins: ['neutrofilo'],
    skin: 'neutrofilo',
    seenStory: {}, owPos: {}, owTalk: {}, owIntro: {},
    seen: {},         // enemigos / jefes / agentes vistos (enciclopedia)
    rush: {},         // mejores tiempos de Boss Rush
    covid: { best: 0, done: false, attempts: 0 },
    lastIsland: 1,
    playTime: 0, savedAt: 0, createdAt: 0, // segundos jugados y fechas del archivo
    pharm: { owned: [], w2: 'enzimas', charm: null, sup: 'respiratorio' }, // Farmacia: compras y equipo
    quiz: {}, quizN: 0, quizOk: 0, // Repaso académico: pregunta -> 1 (dominada) / 0 (fallada); respuestas y aciertos
    controls: freshControls(),
    opts: { music: 0.6, sfx: 0.8, quiz: true, filter: true, touch: 'auto', joy: 'free', debugUnlock: false, shake: true, quality: 'auto', toon: { preset: 'clasico' } }
  });

  const S = CB.Save = {
    data: null, slot: null, ns: null, SLOTS, slotKey: (n) => slotKey(n), lastWrite: -9, autoT: 0, mem: {},
    // Arranque: ajustes comunes + migración de la partida antigua al Archivo 1. Aún no hay archivo elegido.
    load() {
      let meta = null; try { meta = JSON.parse(ls.get(META) || 'null'); } catch (e) {}
      if (!meta) {
        meta = { last: null };
        const old = ls.get(KEY);
        if (old && !ls.get('cellbound_slot_1')) { // migración: tu partida de antes queda como Archivo 1
          try { const d = this.merge(JSON.parse(old)); d.savedAt = d.savedAt || Date.now(); d.createdAt = d.createdAt || Date.now(); ls.set('cellbound_slot_1', JSON.stringify(d)); meta.last = 1; meta.opts = d.opts; meta.controls = d.controls; } catch (e) {}
        }
        ls.set(META, JSON.stringify(meta));
      }
      this.meta = meta; this.slot = null;
      this.data = fresh(); this.applyGlobal(this.data);
    },
    // Cambia de cuenta: sus archivos quedan aparte. adopt: copia a esta cuenta las partidas sin cuenta (las de antes de 2.11)
    setNamespace(ns, adopt) {
      if (this.slot) this.save(true);
      this.ns = ns || null; this.slot = null; this.data = this.applyGlobal(fresh());
      if (adopt && ns) for (let n = 1; n <= SLOTS; n++) { const old = ls.get('cellbound_slot_' + n); if (old && !ls.get(slotKey(n))) ls.set(slotKey(n), old); }
    },
    applyGlobal(d) { // opciones y controles compartidos por los 3 archivos
      const m = this.meta || {}, g = this.merge({ opts: m.opts || d.opts, controls: m.controls || d.controls });
      d.opts = g.opts; d.controls = g.controls; return d;
    },
    readSlot(n) { const raw = ls.get(slotKey(n)) || this.mem[slotKey(n)]; if (!raw) return null; try { return this.merge(JSON.parse(raw)); } catch (e) { return null; } },
    // Elegir archivo: carga su progreso (o crea uno nuevo si está vacío) y lo deja como «último usado»
    useSlot(n) {
      const d = this.readSlot(n);
      this.slot = n; this.data = this.applyGlobal(d || fresh());
      if (!d) { this.data.createdAt = Date.now(); }
      this.meta.last = n; this.save(true);
      if (CB.Touch && CB.Touch.applyLayout && CB.Touch.root) CB.Touch.applyLayout();
      // código escrito antes de elegir archivo: se aplica ahora (si ya estaba activo en este archivo, no se desactiva)
      const pc = CB.Input && CB.Input.pendingCheat; if (pc) { CB.Input.pendingCheat = null; if (!(pc === 'jajalol' && this.data.cheatUsed) && CB.CHEATS[pc]) CB.CHEATS[pc](); }
      return !d; // true = partida nueva
    },
    deleteSlot(n) {
      ls.del(slotKey(n)); delete this.mem[slotKey(n)];
      if (this.meta.last === n) this.meta.last = null;
      if (this.slot === n) { this.slot = null; this.data = this.applyGlobal(fresh()); }
      ls.set(META, JSON.stringify(this.meta));
    },
    // Resumen para la pantalla de archivos
    slotInfo(n) {
      const d = this.readSlot(n); if (!d) return { n, empty: true };
      const isl = (CB.islandById && CB.islandById(d.lastIsland)) || null;
      const bosses = Object.keys(d.cleared).filter((k) => /^b\d+$/.test(k)).length;
      return { n, empty: false, skin: d.skin, pct: this.progressPct(d), atp: d.atp, skins: d.skins.length, bosses, island: isl ? isl.name : '', playTime: d.playTime || 0, savedAt: d.savedAt || 0, covid: d.covid && d.covid.done };
    },
    // Porcentaje del juego completado: etapas superadas + personajes + mundo COVID-19
    progressPct(d) {
      d = d || this.data;
      const ids = CB.everyIsland ? CB.everyIsland().reduce((a, i) => a.concat(i.order), []) : [];
      const total = ids.length + (CB.SKINS ? CB.SKINS.length - 1 : 0) + 1;
      if (!total) return 0;
      const done = ids.filter((id) => d.cleared[id]).length + Math.max(0, (d.skins || []).length - 1) + (d.covid && d.covid.done ? 1 : 0);
      return Math.min(100, Math.floor(done / total * 100));
    },
    // Reloj de juego y guardado automático periódico (cada 30 s mientras juegas con un archivo)
    tick(dt) {
      if (!this.slot) return;
      this.data.playTime = (this.data.playTime || 0) + dt;
      if ((this.autoT += dt) >= 30) { this.autoT = 0; this.save(); }
    },
    // Icono «Guardando…» (como el de Cuphead) en la esquina inferior derecha
    drawIndicator(ctx) {
      const k = CB.time - this.lastWrite; if (k < 0 || k > 1.6 || !this.slot) return;
      const A = CB.Art, a = Math.min(1, k / 0.15, (1.6 - k) / 0.3), x = CB.W - 34, y = CB.H - 34;
      ctx.save(); ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = 'rgba(26,16,8,0.55)'; A.roundRect(ctx, x - 118, y - 20, 146, 40, 20); ctx.fill();
      ctx.translate(x, y); ctx.rotate(CB.time * 6);
      ctx.fillStyle = '#fff6e0'; ctx.strokeStyle = A.INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#b58ad0'; ctx.beginPath(); ctx.arc(4, -3, 5, 0, Math.PI * 2); ctx.arc(-4, 3, 4, 0, Math.PI * 2); ctx.fill();
      ctx.rotate(-CB.time * 6); ctx.translate(-x, -y);
      A.text(ctx, 'Guardando…', x - 26, y, 14, '#fff6e0', 'right', A.INK);
      ctx.restore();
    },
    merge(d) {
      if (!d || typeof d !== 'object' || Array.isArray(d)) d = {};
      const f = fresh();
      const out = Object.assign(f, d);
      out.opts = Object.assign(fresh().opts, d.opts || {});
      const c = d.controls || {};
      out.controls = { kb: Object.assign(clone(CB.DEFAULT_KB), c.kb || {}), pad: Object.assign(clone(CB.DEFAULT_PAD), c.pad || {}), touch: Object.assign(clone(CB.DEFAULT_TOUCH), c.touch || {}), touchScale: c.touchScale || 1 };
      out.covid = Object.assign(fresh().covid, d.covid || {});
      out.pharm = Object.assign(fresh().pharm, d.pharm || {}); if (!Array.isArray(out.pharm.owned)) out.pharm.owned = [];
      if (!Array.isArray(out.skins) || !out.skins.includes('neutrofilo')) out.skins = ['neutrofilo'].concat(Array.isArray(out.skins) ? out.skins : []);
      // datos dañados o de versiones viejas: cada campo vuelve a su tipo correcto para que nada se rompa
      for (const k of ['cleared', 'grades', 'coins', 'seenStory', 'owPos', 'owTalk', 'owIntro', 'seen', 'rush', 'quiz']) if (!out[k] || typeof out[k] !== 'object' || Array.isArray(out[k])) out[k] = {};
      for (const k of ['atp', 'hpUp', 'playTime', 'savedAt', 'createdAt', 'quizN', 'quizOk']) { const v = +out[k]; out[k] = isFinite(v) && v >= 0 ? v : 0; }
      out.atp = Math.floor(out.atp); out.hpUp = Math.min(2, Math.floor(out.hpUp));
      out.skins = out.skins.filter((x) => typeof x === 'string');
      if (typeof out.skin !== 'string' || !out.skins.includes(out.skin)) out.skin = 'neutrofilo';
      out.pharm.owned = out.pharm.owned.filter((x) => typeof x === 'string');
      if (typeof out.lastIsland !== 'number' || !isFinite(out.lastIsland)) out.lastIsland = 1;
      for (const k of ['music', 'sfx']) { const v = +out.opts[k]; out.opts[k] = isFinite(v) ? Math.max(0, Math.min(1, v)) : fresh().opts[k]; }
      if (!out.opts.toon || typeof out.opts.toon !== 'object') out.opts.toon = { preset: 'clasico' };
      return out;
    },
    // Guarda el progreso del archivo activo y los ajustes comunes. quiet: sin icono.
    save(quiet) {
      if (!this.data) return;
      this.meta = this.meta || { last: null }; this.meta.opts = this.data.opts; this.meta.controls = this.data.controls;
      ls.set(META, JSON.stringify(this.meta));
      if (!this.slot) return;
      this.data.savedAt = Date.now();
      const json = JSON.stringify(this.data);
      if (!ls.set(slotKey(this.slot), json)) this.mem[slotKey(this.slot)] = json; // sin almacenamiento: al menos en memoria
      this.autoT = 0;
      if (!quiet) this.lastWrite = CB.time || 0;
    },
    reset() { const o = this.data.opts, c = this.data.controls; this.data = fresh(); this.data.opts = o; this.data.controls = c; this.data.createdAt = Date.now(); this.save(); }, // borra solo el archivo activo
    resetControls() { this.data.controls = freshControls(); this.save(); },
    // Código de partida: JSON comprimido en base64 con marca y suma de control
    exportCode() {
      const json = JSON.stringify(this.data);
      const b64 = btoa(unescape(encodeURIComponent(json)));
      return 'CELLBOUND1:' + CB.U.hash(json).toString(36) + ':' + b64;
    },
    importCode(code) {
      code = (code || '').trim();
      const parts = code.split(':');
      if (parts.length !== 3 || parts[0] !== 'CELLBOUND1') throw new Error('El código no es una partida de CELLBOUND.');
      const json = decodeURIComponent(escape(atob(parts[2])));
      if (CB.U.hash(json).toString(36) !== parts[1]) throw new Error('El código está incompleto o dañado.');
      const d = JSON.parse(json);
      if (!d || typeof d !== 'object' || !d.cleared) throw new Error('Datos de partida no válidos.');
      const o = this.data.opts, c = this.data.controls; this.data = this.merge(d); this.data.opts = o; this.data.controls = c; this.save(); // al archivo activo
    },
    maxHp() { return 3 + Math.min(2, this.data.hpUp) + (this.data.pharm && this.data.pharm.charm === 'vitc' ? 1 : 0); }, // Vitamina C: +1
    isCleared(id) { return !!this.data.cleared[id]; },
    clearedCount() { return Object.keys(this.data.cleared).filter((k) => /^i\dl/.test(k)).length; },
    hasSkin(id) { return this.data.skins.includes(id); },
    markSeen(k) { if (!this.data.seen[k]) { this.data.seen[k] = 1; return true; } return false; },
    gradeRank(g) { return ['D', 'C', 'B-', 'B', 'B+', 'A-', 'A', 'A+', 'S'].indexOf(g); }
  };
})(window.CB);
