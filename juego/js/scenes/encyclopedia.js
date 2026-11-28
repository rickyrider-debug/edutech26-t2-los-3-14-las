// Enciclopedia que se desbloquea progresivamente.
(function (CB) {
  const U = CB.U, W = CB.W, H = CB.H;

  CB.CONCEPTS = [
    { id: 'virus-vs-bacteria', name: '¿Virus o bacteria?', text: 'Las bacterias son células vivas y pueden tratarse con antibióticos. Los virus no son células y necesitan invadir una para multiplicarse; los antibióticos no les hacen nada. Contra algunos virus hay antivirales y vacunas.', req: () => true },
    { id: 'fagocitosis', name: 'Fagocitosis', text: 'Proceso por el que una célula (como un neutrófilo o un macrófago) rodea a un microbio con su membrana, lo encierra y lo destruye con enzimas.', req: () => true },
    { id: 'inflamacion', name: 'Inflamación', text: 'Respuesta de defensa con calor, enrojecimiento, hinchazón y dolor. Lleva células inmunitarias al lugar del daño. Es útil, pero si se descontrola puede dañar al cuerpo.', req: () => CB.Save.clearedCount() >= 1 },
    { id: 'fiebre', name: 'Fiebre', text: 'Aumento controlado de la temperatura del cuerpo que ayuda a combatir infecciones. Si es muy alta o dura mucho, hay que consultar a un profesional de salud.', req: () => CB.Save.clearedCount() >= 2 },
    { id: 'antibioticos', name: 'Resistencia a antibióticos', text: 'Cuando se usan antibióticos de más o de forma incompleta, sobreviven las bacterias más resistentes y se multiplican. Por eso deben usarse solo cuando un profesional los indica.', req: () => CB.Save.isCleared('i3l5') || CB.Save.isCleared('b4') },
    { id: 'vacunas', name: 'Vacunas', text: 'Enseñan al sistema inmune a reconocer un microbio, o una parte de él, sin causar la enfermedad. Así el cuerpo responde rápido si se encuentra con el microbio real.', req: () => CB.Save.isCleared('i2l2') || CB.Save.isCleared('c7') },
    { id: 'memoria', name: 'Memoria inmunológica', text: 'Tras una infección o una vacuna quedan linfocitos B y T de memoria. Si el mismo microbio vuelve, la respuesta es mucho más rápida y fuerte.', req: () => CB.Save.isCleared('c7') || CB.Save.hasSkin('tmemoria') },
    { id: 'ace2', name: 'Receptor ACE2', text: 'Proteína en la superficie de células de las vías respiratorias, los pulmones y otros órganos. La proteína Spike del SARS-CoV-2 se une a ella para entrar en la célula.', req: () => CB.Save.isCleared('c1') },
    { id: 'sarscov2', name: 'SARS-CoV-2', text: 'Virus de ARN con envoltura de la familia de los coronavirus; causa la COVID-19. Se transmite sobre todo por gotitas y aerosoles respiratorios. Vacunas, ventilación y lavado de manos reducen el contagio.', req: () => CB.islandUnlocked(5) },
    { id: 'cancer', name: 'Cáncer: no es una infección', text: 'El cáncer se origina en células propias con cambios en su ADN. No se contagia. El sistema inmune puede reconocer algunas células tumorales, y las inmunoterapias aprovechan eso.', req: () => CB.Save.isCleared('i4l1') },
    { id: 'autoinmunidad', name: 'Autoinmunidad', text: 'Normalmente el sistema inmune "tolera" al propio cuerpo. En las enfermedades autoinmunes esa tolerancia falla y ataca tejidos sanos.', req: () => CB.Save.isCleared('i4l6') }
  ];
  CB.EXTRA_CELLS = [
    { id: 'rbc', name: 'Glóbulo rojo (eritrocito)', text: 'Transporta oxígeno gracias a la hemoglobina. No tiene núcleo y tiene forma de disco con el centro hundido. Vive unos 120 días.' },
    { id: 'plaqueta', name: 'Plaqueta', text: 'Fragmento celular que ayuda a formar coágulos para detener los sangrados.' },
    { id: 'anticuerpo', name: 'Anticuerpo', text: 'Proteína en forma de Y fabricada por linfocitos B y células plasmáticas. Se une a un antígeno específico como una llave a su cerradura.' }
  ];

  // Datos biológicos reales de cada célula (aproximados) para la ficha técnica
  CB.CELL_FACTS = {
    neutrofilo: { size: '12–15 µm', fam: 'Granulocito', life: 'Horas a pocos días', amount: '40–70 % de los leucocitos', home: 'Sangre → tejidos inflamados', weapon: 'Fagocitosis, enzimas y redes NET' },
    macrofago: { size: '≈ 20–50 µm', fam: 'Fagocito (viene del monocito)', life: 'Meses o más', amount: 'Vive en los tejidos', home: 'Tejidos de todo el cuerpo', weapon: 'Fagocitosis y presentar antígenos' },
    linfoT: { size: '7–10 µm', fam: 'Linfocito', life: 'Semanas a años', amount: '20–40 % (todos los linfocitos)', home: 'Ganglios, sangre y timo', weapon: 'Coordina (CD4) o elimina células infectadas (CD8)' },
    linfoB: { size: '7–10 µm', fam: 'Linfocito', life: 'Semanas a años', amount: '20–40 % (todos los linfocitos)', home: 'Ganglios, bazo y médula ósea', weapon: 'Anticuerpos (al madurar)' },
    nk: { size: '≈ 10–12 µm', fam: 'Linfocito citotóxico innato', life: 'Días a semanas', amount: '5–15 % de los linfocitos', home: 'Sangre y bazo', weapon: 'Perforina y granzimas' },
    eosinofilo: { size: '12–17 µm', fam: 'Granulocito', life: 'Horas en sangre; días en tejidos', amount: '1–4 % de los leucocitos', home: 'Intestino, pulmones, piel', weapon: 'Gránulos tóxicos contra parásitos' },
    basofilo: { size: '10–14 µm', fam: 'Granulocito', life: 'Horas a pocos días', amount: 'Menos del 1 %', home: 'Sangre', weapon: 'Histamina (alergia e inflamación)' },
    monocito: { size: '12–20 µm', fam: 'Agranulocito (fagocito)', life: '1–3 días en sangre', amount: '2–8 % de los leucocitos', home: 'Sangre → se convierte en macrófago', weapon: 'Fagocitosis' },
    dendritica: { size: '10–15 µm (con largas prolongaciones)', fam: 'Presentadora de antígenos', life: 'Días a semanas', amount: 'Pocas, en piel y mucosas', home: 'Piel y mucosas → ganglios', weapon: 'Enseña los antígenos a los linfocitos T' },
    mastocito: { size: '8–20 µm', fam: 'Célula de tejido con gránulos', life: 'Meses', amount: 'No circula: vive en tejidos', home: 'Piel, mucosas y vasos', weapon: 'Histamina y heparina' },
    plasmatica: { size: '8–20 µm', fam: 'Linfocito B maduro', life: 'Días a años', amount: 'Médula ósea y ganglios', home: 'Médula ósea y ganglios', weapon: 'Miles de anticuerpos por segundo' },
    tmemoria: { size: '7–10 µm', fam: 'Linfocito T de memoria', life: 'Años a décadas', amount: 'Pequeña reserva entrenada', home: 'Ganglios y tejidos', weapon: 'Respuesta rápida ante un microbio conocido' },
    treg: { size: '7–10 µm', fam: 'Linfocito T regulador (CD4, FOXP3)', life: 'Semanas a años', amount: '≈ 5–10 % de los linfocitos T CD4', home: 'Ganglios, sangre y tejidos', weapon: 'Frena respuestas exageradas y evita la autoinmunidad' },
    kupffer: { size: '≈ 15–20 µm o más', fam: 'Macrófago residente del hígado', life: 'Meses o más', amount: 'Los macrófagos de tejido más abundantes', home: 'Sinusoides del hígado', weapon: 'Filtra la sangre que llega del intestino' },
    microglia: { size: 'Cuerpo pequeño con muchas ramificaciones', fam: 'Macrófago residente del sistema nervioso', life: 'Años (se renueva lentamente)', amount: '≈ 5–12 % de las células del cerebro', home: 'Cerebro y médula espinal', weapon: 'Vigila, fagocita restos y poda conexiones' },
    rbc: { size: '6–8 µm', fam: 'Eritrocito (sin núcleo)', life: '≈ 120 días', amount: '≈ 4–6 millones por µL de sangre', home: 'Sangre', weapon: 'Hemoglobina: lleva oxígeno' },
    plaqueta: { size: '2–3 µm', fam: 'Fragmento de célula', life: '7–10 días', amount: '150 000–450 000 por µL', home: 'Sangre', weapon: 'Tapón y coágulo' },
    anticuerpo: { size: '≈ 10 nm (una proteína)', fam: 'Inmunoglobulina (forma de Y)', life: 'Semanas (IgG)', amount: 'Millones de tipos distintos', home: 'Sangre y mucosas', weapon: 'Marca a los microbios para destruirlos' }
  };
  const BEH_ES = { walk: 'Camina y se da la vuelta en los bordes', hop: 'Salta hacia ti', fly: 'Vuela y te persigue', turret: 'Torreta: dispara desde su sitio', charge: 'Avisa y embiste en línea recta', spawner: 'Fabrica más enemigos', pod: 'Suelta nubes de esporas', hider: 'Se esconde dentro de un glóbulo rojo', confused: 'Se enfada si te acercas', block: 'Muro: bloquea el paso', wave: 'Vuela en formación', dummy: 'Diana de práctica: no ataca' };
  const CAT_THEME = { viral: 'mucosa', bacterial: 'lung', fungal: 'skin', parasitic: 'blood', inflammatory: 'heart', organ: 'liver', tumor: 'liver', autoimmune: 'lymph', neuro: 'brain', hematologic: 'marrow', covid: 'alveoli', tutorial: 'marrow' };
  const INFECTIOUS = { viral: 1, bacterial: 1, fungal: 1, parasitic: 1, covid: 1 };
  const SC = () => CB.Showcase;
  const firstLook = (cat) => { const pool = CB.ENEMY_POOLS[cat] || CB.ENEMY_POOLS.viral, k = pool.ground[0]; return { look: CB.ENEMY_TYPES[k].look, col: CB.ENEMY_TYPES[k].col }; };
  const airLook = (cat) => { const pool = CB.ENEMY_POOLS[cat] || CB.ENEMY_POOLS.viral, k = pool.air[0]; return { look: CB.ENEMY_TYPES[k].look, col: CB.ENEMY_TYPES[k].col }; };
  const enemyNames = (cat) => { const pool = CB.ENEMY_POOLS[cat] || {}; return [...new Set([].concat(pool.ground || [], pool.air || [], pool.turret || [], pool.special || []))].map((k) => CB.ENEMY_TYPES[k].name); };
  // Personajes de cada concepto (para la vitrina)
  const CONCEPT_SHOW = {
    'virus-vs-bacteria': () => SC().pairSubject({ look: 'virus', col: '#7fb069' }, { look: 'bacteria', col: '#6fa8dc' }, 'mucosa', ['Virus y bacteria', 'Cara a cara', '¡A comparar!']),
    fagocitosis: () => SC().pairSubject({ skin: CB.skinById('macrofago') }, { look: 'bacteria', col: '#6fa8dc', r: 22 }, 'lymph', ['Te veo…', '¡Te engullo!', '¡ÑAM!']),
    inflamacion: () => SC().pairSubject({ look: 'cytokine', col: '#f39c12' }, { look: 'sludge', col: '#e67e22' }, 'heart', ['Calor y rubor', 'Tormenta de citocinas', 'Hinchazón']),
    fiebre: () => SC().pairSubject({ skin: CB.skinById('neutrofilo') }, { look: 'cytokine', col: '#e8574a' }, 'heart', ['Sube la temperatura', 'Defensas activas', 'El microbio se frena']),
    antibioticos: () => SC().pairSubject({ look: 'coccus', col: '#5d8ec7' }, { look: 'bacteria', col: '#2e86c1' }, 'lung', ['Bacterias', 'Sobreviven las resistentes', 'Se multiplican']),
    vacunas: () => SC().pairSubject({ syringe: true }, { look: 'antibody', col: '#f7dc6f' }, 'lymph', ['La vacuna', 'Anticuerpos listos', 'Memoria']),
    memoria: () => SC().pairSubject({ skin: CB.skinById('tmemoria') }, { look: 'virus', col: '#7fb069' }, 'lymph', ['Te recuerdo', '¡Respuesta rápida!', 'Derrotado']),
    ace2: () => SC().pairSubject({ look: 'corona', col: '#d35454' }, { look: 'infected', col: '#e8b8b0' }, 'alveoli', ['La llave Spike', 'Se une a ACE2', 'Célula infectada']),
    sarscov2: () => SC().lookSubject('corona', '#d35454', 44, 'alveoli'),
    cancer: () => SC().pairSubject({ look: 'tumor', col: '#a569bd' }, { skin: CB.skinById('nk') }, 'liver', ['Célula propia alterada', 'La célula NK ataca', '¡Detectada!']),
    autoinmunidad: () => SC().pairSubject({ look: 'immune', col: '#f4d03f' }, { look: 'antibody', col: '#f7dc6f' }, 'lymph', ['Confusión', 'Ataca lo propio', 'Tolerancia rota'])
  };

  class EncyclopediaScene {
    constructor(back) { this.back = back; this.tab = 0; this.sel = 0; this.scroll = 0; this.touch = false; this.page = 0; this.ang = 0; this.spin = true; this.drag = null; this.poseT = 0; }
    enter() { CB.Audio.play('map'); this.build(); }
    build() {
      const S = CB.Save, seen = S.data.seen, ALL = !!S.data.opts.debugUnlock;
      const all = CB.allIslands().flatMap((i) => i.levels);
      const cleared = (id) => S.isCleared(id) || seen['d:' + id];
      const orgSeen = (k) => all.some((l) => l.organ === k && cleared(l.id)) || CB.allIslands().some((i) => i.bosses.some((b) => CB.BOSSES[b].organ === k && S.isCleared(b)));
      const cats = Object.keys(CB.CATS).filter((k) => k !== 'tutorial');
      this.tabs = [
        { name: 'Enfermedades', items: all.map((l) => ({ name: l.name, ok: cleared(l.id), body: () => this.disease(l).concat(this.quizLine(l.id)), spec: () => this.diseaseSpec(l), show: () => { const f = firstLook(l.cat); return SC().pairSubject(Object.assign({ crown: true, r: 34 }, f), null, (CB.ORGANS[l.organ] || {}).theme || 'lung', ['Foco de la enfermedad', 'Atacando', '¡Debilitado!']); } })) },
        { name: 'Microbios y tipos', items: cats.map((k) => ({ name: CB.CATS[k].name, ok: all.some((l) => l.cat === k && cleared(l.id)), body: () => [CB.CATS[k].enc, '🎮 En el juego: ' + CB.CATS[k].mech], spec: () => this.catSpec(k, all), show: () => SC().pairSubject(firstLook(k), airLook(k), CAT_THEME[k] || 'lung', ['Por tierra y aire', 'Atacando', 'Golpeados']) }))
          .concat(CB.CONCEPTS.map((c) => ({ name: c.name, ok: c.req(), body: () => [c.text], spec: () => ({ rows: [['Tipo', 'Concepto clave'], ['Se desbloquea', 'Jugando y aprendiendo']], stamp: 'CONCEPTO' }), show: CONCEPT_SHOW[c.id] || (() => SC().cellSubject(CB.skinById('neutrofilo'))) }))) },
        { name: 'Células', items: CB.SKINS.map((s) => ({ name: s.name, ok: S.hasSkin(s.id), body: () => [s.bio, s.special ? '★ Habilidad pasiva: ' + s.special.name + ' — ' + s.special.desc : 'Mismas estadísticas que el neutrófilo.', '🔫 Disparo propio: ' + CB.shotFor(s).name + ' — ' + CB.shotFor(s).desc, (CB.MATCHUPS[s.id] ? '⚔ Fuerte contra ' + CB.MATCHUPS[s.id].strong.map(CB.catShort).join(', ') + '; débil contra ' + CB.MATCHUPS[s.id].weak.map(CB.catShort).join(', ') + '. ' + CB.MATCHUPS[s.id].why : ''), '⚡ Ataque especial (EX): ' + CB.exFor(s).name + ' — ' + CB.exFor(s).desc, '✈ En avión: ' + CB.exFor(s).plane + '.'], skin: s, spec: () => this.cellSpec(s), show: () => SC().cellSubject(s) }))
          .concat(CB.EXTRA_CELLS.filter((c) => !CB.SKINS.some((s) => s.id === c.id)).map((c) => ({ name: c.name, ok: true, body: () => [c.text], spec: () => this.factSpec(c.id, 'CÉLULA ALIADA'), show: () => c.id === 'rbc' ? SC().lookSubject('rbc', '#d64541', 40, 'blood', { mood: 'happy' }) : c.id === 'plaqueta' ? SC().lookSubject('clot', '#e59866', 30, 'blood', { mood: 'happy' }) : SC().lookSubject('antibody', '#f7dc6f', 38, 'lymph', { mood: 'happy' }) }))) },
        { name: 'Anatomía', items: this.anatomyItems(orgSeen) },
        { name: 'Enemigos', items: Object.keys(CB.ENEMY_TYPES).map((k) => ({ name: CB.ENEMY_TYPES[k].name, ok: !!seen[k], body: () => [CB.ENEMY_TYPES[k].enc], look: k, spec: () => this.enemySpec(k), show: () => { const d = CB.ENEMY_TYPES[k], cat = Object.keys(CB.ENEMY_POOLS).find((c) => Object.values(CB.ENEMY_POOLS[c]).some((a) => a.includes(k))); return SC().lookSubject(d.look, d.col, Math.min(44, Math.max(30, d.r * 1.8)), CAT_THEME[cat] || 'marrow', d.friendly || d.harmless ? { mood: 'happy' } : null); } })) },
        { name: 'Jefes', items: Object.keys(CB.BOSSES).map((k) => ({ name: CB.BOSSES[k].name, ok: !!seen[k] || S.isCleared(k), body: () => { const b = CB.BOSSES[k]; return [b.title + '. ' + b.personality, b.enc, S.isCleared(k) ? 'Mejor nota: ' + (S.data.grades[k] || '—') : 'Aún no lo derrotas.'].concat(this.quizLine(k)); }, spec: () => this.bossSpec(CB.BOSSES[k], false), show: () => SC().bossSubject(CB.BOSSES[k], false) }))
          .concat(Object.keys(CB.FLIGHT_BOSSES || {}).map((k) => ({ name: '✈ ' + CB.FLIGHT_BOSSES[k].name, ok: !!seen[k], body: () => { const b = CB.FLIGHT_BOSSES[k]; return [b.title + '. ' + b.personality, b.enc]; }, spec: () => this.bossSpec(CB.FLIGHT_BOSSES[k], true), show: () => SC().bossSubject(CB.FLIGHT_BOSSES[k], true) }))) }
      ];
      if (ALL) for (const tb of this.tabs) for (const it of tb.items) it.ok = true; // código secreto / modo prueba
      this.sel = U.clamp(this.sel, 0, this.tabs[this.tab].items.length - 1);
    }
    onCheat() { this.build(); }
    // Repaso académico: la pregunta de esa enfermedad/jefe (con su respuesta, si ya la dominas)
    quizLine(id) {
      const Z = CB.QUIZ, q = Z && Z.Q[id]; if (!q) return [];
      const d = Z.data()[id];
      return [d === 1 ? '📚 Repaso dominado ✔ ' + q.q + ' → ' + q.a[0] + '.' : d === 0 ? '📚 Repaso pendiente: fallaste su pregunta. Vuelve a superar esta etapa para intentarlo otra vez.' : '📚 Repaso: al superar esta etapa te haremos una pregunta sobre ella.'];
    }
    anatomyItems(orgSeen) {
      const S = CB.Save, items = [];
      const all = CB.allIslands().flatMap((i) => i.levels);
      for (const k of Object.keys(CB.ORGANS)) {
        const o = CB.ORGANS[k], a = CB.ANATOMY_ORGANS[k] || {};
        items.push({ name: '● ' + o.name, ok: orgSeen(k), body: () => [
          o.enc,
          '📍 Dónde está: ' + (a.where || ''),
          '⚙ Funciones: ' + (a.fn || []).join(' '),
          '🛡 Defensas: ' + (a.defense || ''),
          '💡 ¿Sabías que…? ' + (a.fact || ''),
          'Sistema: ' + o.sys + '.'
        ], spec: () => { const lv = all.filter((l) => l.organ === k), bs = Object.values(CB.BOSSES).filter((b) => b.organ === k); return { rows: [['Sistema', o.sys], ['Escenario del juego', (CB.THEMES[o.theme] || {}).name || o.theme], ['Funciones', (a.fn || []).length + ' principales'], ['Enfermedades aquí', lv.length ? lv.length + ': ' + lv.slice(0, 2).map((l) => l.name).join(', ') + (lv.length > 2 ? '…' : '') : 'Ninguna en el juego'], ['Jefes aquí', bs.length ? bs.map((b) => b.name).join(', ') : '—']], bars: [['Presencia en el juego', Math.min(1, (lv.length + bs.length * 2) / 8)]], stamp: 'ÓRGANO' }; },
          show: () => SC().bodySubject([k], o.theme, '📍 ' + o.name) });
      }
      CB.ANATOMY_SYSTEMS.forEach((sy, i) => items.push({ name: '◆ ' + sy.name, ok: i === 0 || sy.organs.some((k) => orgSeen(k)) || S.clearedCount() >= 12 + i, body: () => [sy.text, 'Lo forman: ' + sy.parts],
        spec: () => ({ rows: [['Órganos en el juego', sy.organs.map((k) => (CB.ORGANS[k] || {}).name).filter(Boolean).join(', ') || '—'], ['Partes', sy.parts]], bars: [['Órganos marcados', Math.min(1, sy.organs.length / 6)]], stamp: 'SISTEMA' }),
        show: () => SC().bodySubject(sy.organs, (CB.ORGANS[sy.organs[0]] || {}).theme || 'blood', sy.name) }));
      for (const p of CB.ANATOMY_PARTS) items.push({ name: '▪ ' + p.name, ok: p.stage ? S.isCleared(p.stage) : (!p.org || orgSeen(p.org)), body: () => [p.text],
        spec: () => ({ rows: [['Pertenece a', p.org ? (CB.ORGANS[p.org] || {}).name : p.stage ? 'Ruta de vuelo (' + ((CB.stageById(p.stage) || {}).name || '') + ')' : 'Todo el cuerpo']], stamp: 'ESTRUCTURA' }),
        show: () => p.stage ? SC().cellSubject(CB.skinById(CB.Save.data.skin)) : SC().bodySubject(p.org ? [p.org] : [], p.org ? (CB.ORGANS[p.org] || {}).theme : 'blood', p.name) });
      return items;
    }
    disease(l) {
      const cat = CB.CATS[l.cat], org = CB.ORGANS[l.organ];
      return ['Tipo: ' + cat.name + '.', 'Causa: ' + l.agent + '.', 'Órgano principal: ' + org.name + ' (' + org.sys.toLowerCase() + ').', l.info, '💡 Anatomía: ' + CB.anatomyFact(l.organ), 'Ante síntomas, consulta siempre a un profesional de salud.'];
    }
    // ---------- Fichas técnicas ----------
    diseaseSpec(l) {
      const S = CB.Save, cat = CB.CATS[l.cat], org = CB.ORGANS[l.organ] || {}, isl = CB.islandOf(l.id) || {};
      const idx = isl.levels ? isl.levels.findIndex((x) => x.id === l.id) + 1 : 0;
      const coins = [0, 1, 2, 3, 4].filter((i) => S.data.coins[l.id + '_c' + i]).length;
      return { color: cat.col, rows: [['Tipo', cat.name], ['Origen', INFECTIOUS[l.cat] ? 'Un microbio (infección)' : 'El propio cuerpo u otros factores'], ['Causa', l.agent], ['Órgano', org.name + ' · ' + (org.sys || '')], ['Isla', (isl.name || '') + (idx ? ' · nivel ' + idx + ' de ' + isl.levels.length : '')], ['Enemigos', enemyNames(l.cat).slice(0, 3).join(', ')], ['Tu récord', (S.data.grades[l.id] ? 'Nota ' + S.data.grades[l.id] : 'Sin completar') + ' · ⚡ ' + coins + '/5']],
        bars: [['Reto del juego', CB.stageDifficulty(l.id) * 0.8 + 0.2, '★'.repeat(Math.round(CB.stageDifficulty(l.id) * 4) + 1)]], stamp: cat.short };
    }
    catSpec(k, all) {
      const c = CB.CATS[k], n = all.filter((l) => l.cat === k).length;
      return { color: c.col, rows: [['Clase', c.name], ['Origen', INFECTIOUS[k] ? 'Microbio (infección)' : 'No es una infección'], ['Enfermedades', n + ' en el juego'], ['Enemigos', enemyNames(k).join(', ')], ['Mecánica', c.mech]], stamp: c.short };
    }
    cellSpec(s) {
      const f = CB.CELL_FACTS[s.id] || {}, ex = CB.exFor(s);
      return { color: s.planeCol, rows: [['Familia', f.fam], ['Tamaño real', f.size], ['Vive', f.life], ['Cantidad', f.amount], ['Hogar', f.home], ['Arma natural', f.weapon], ['Disparo propio', CB.shotFor(s).name], ['Fuerte contra', ((CB.MATCHUPS[s.id] || {}).strong || []).map(CB.catShort).join(', ')], ['Débil contra', ((CB.MATCHUPS[s.id] || {}).weak || []).map(CB.catShort).join(', ')], ['EX en el juego', ex.name], ['EX del avión', ex.plane], ['Habilidad', s.special ? '★ ' + s.special.name : 'Ninguna (estándar)'], ['Cómo se consigue', CB.unlockText(s.unlock)]], stamp: CB.Save.hasSkin(s.id) ? 'RECLUTADA' : 'POR RECLUTAR' };
    }
    factSpec(id, stamp) { const f = CB.CELL_FACTS[id] || {}; return { rows: [['Familia', f.fam], ['Tamaño real', f.size], ['Vive', f.life], ['Cantidad', f.amount], ['Dónde', f.home], ['Función', f.weapon]], stamp }; }
    enemySpec(k) {
      const d = CB.ENEMY_TYPES[k], beh = d.beh;
      const cat = Object.keys(CB.ENEMY_POOLS).find((c) => Object.values(CB.ENEMY_POOLS[c]).some((a) => a.includes(k)));
      const shoots = beh === 'turret' || beh === 'pod' || d.shoots || beh === 'confused';
      return { color: d.col, rows: [['Comportamiento', BEH_ES[beh] || beh], ['Aparece en', cat ? Object.keys(CB.ENEMY_POOLS).filter((c) => Object.values(CB.ENEMY_POOLS[c]).some((a) => a.includes(k))).map((c) => (CB.CATS[c] || { name: 'COVID-19' }).name).join(', ') : d.friendly ? 'Rutas por capilares' : 'Academia (tutorial)'], ['Ataque', d.friendly || d.harmless ? 'Ninguno' : shoots ? 'Disparos a distancia' : 'Contacto'], ['Especial', d.multiply ? 'Se multiplica' : d.split ? 'Se parte en dos' : d.spawn ? 'Fabrica: ' + CB.ENEMY_TYPES[d.spawn].name : beh === 'block' ? 'Bloquea el paso' : d.friendly ? 'Aliado: no le dispares' : '—']],
        bars: [['Vida', Math.min(1, d.hp / 50), d.hp + ''], ['Tamaño', Math.min(1, d.r / 34)], ['Velocidad', Math.min(1, (d.speed || 0) / 200), d.speed ? '' : 'fijo'], ['Peligro', d.friendly || d.harmless ? 0 : Math.min(1, (d.hp / 50 + (shoots ? 0.4 : 0.15) + (d.speed || 0) / 400))]],
        stamp: d.friendly ? 'ALIADO' : d.harmless ? 'PRÁCTICA' : 'AMENAZA' };
    }
    bossSpec(b, flight) {
      const isl = flight ? CB.everyIsland().find((i) => (i.flights || []).some((f) => f.guardian === b.id)) : CB.ISLANDS.find((i) => i.bosses.includes(b.id)) || (b.id === 'b11' ? CB.COVID : null);
      const route = flight && isl ? (isl.flights.find((f) => f.guardian === b.id) || {}).name : null;
      const poses = [...new Set((b.ai.toString().match(/setPose\('(\w+)'/g) || []))].length;
      const maxHp = Math.max(...Object.values(CB.BOSSES).map((x) => x.hp));
      return { color: b.col, rows: [['Título', b.title], ['Lugar', flight ? (route || 'Ruta de vuelo') : ((CB.ORGANS[b.organ] || {}).name || '')], ['Isla', isl ? isl.name : '—'], ['Personalidad', b.personality], ['Frase', '«' + b.quote + '»']],
        bars: [['Vida', Math.min(1, b.hp / maxHp), b.hp + ''], ['Fases', b.phases.length / 4, b.phases.length + ''], ['Ataques especiales', Math.min(1, (poses + 1) / 4)]], stamp: flight ? 'JEFE AÉREO' : 'JEFE' };
    }
    // ---------- Disposición ----------
    tabRect(i) { return { x: 20 + i * 153, y: 66, w: 147, h: 36 }; }
    rowRect(i) { return { x: 22, y: 118 + i * 34, w: 254, h: 30 }; }
    stageRect() { return { x: 304, y: 110, w: 284, h: 392 }; }
    pageRect(i) { return { x: 612 + i * 104, y: 118, w: 98, h: 26 }; }
    rows() { return 11; }
    resetView() { this.page = 0; this.poseT = 0; }
    update(dt) {
      const I = CB.Input, items = this.tabs[this.tab].items;
      dt = dt || 1 / 60;
      if (I.hit('left') || I.hit('swap')) { this.tab = (this.tab + this.tabs.length - 1) % this.tabs.length; this.sel = 0; this.scroll = 0; this.resetView(); CB.Audio.sfx('select'); }
      if (I.hit('right')) { this.tab = (this.tab + 1) % this.tabs.length; this.sel = 0; this.scroll = 0; this.resetView(); CB.Audio.sfx('select'); }
      if (I.hit('up')) { this.sel = (this.sel + items.length - 1) % items.length; this.resetView(); CB.Audio.sfx('select'); }
      if (I.hit('down')) { this.sel = (this.sel + 1) % items.length; this.resetView(); CB.Audio.sfx('select'); }
      if (I.hit('confirm') || I.hit('jump')) { this.page ^= 1; CB.Audio.sfx('select'); }
      if (I.hit('shoot') || I.hit('ex')) this.nextPose();
      if (I.hit('dash') || I.hit('lock')) { this.spin = !this.spin; CB.Audio.sfx('select'); }
      if (this.sel < this.scroll) this.scroll = this.sel;
      if (this.sel >= this.scroll + this.rows()) this.scroll = this.sel - this.rows() + 1;
      // giro del pedestal y cambio automático de pose
      if (this.spin && !this.drag) this.ang += dt * 0.9;
      const it = items[this.sel], sub = it && it.ok ? SC().subjectFor(it) : null;
      if (sub) { this.poseT += dt; if (this.poseT > 2.6) { this.poseT = 0; sub.pi = (sub.pi + 1) % sub.poses.length; } sub.auto = this.spin; }
      if (I.hit('back')) { CB.Audio.sfx('back'); CB.Engine.go(this.back); }
    }
    nextPose(d) { const it = this.tabs[this.tab].items[this.sel], sub = it && it.ok ? SC().subjectFor(it) : null; if (!sub) return; sub.pi = (sub.pi + (d || 1) + sub.poses.length) % sub.poses.length; this.poseT = 0; CB.Audio.sfx('select'); }
    onPointer(x, y, type) {
      const st = this.stageRect();
      if (type === 'move') { if (this.drag) { this.ang += (x - this.drag.x) * 0.025; if (Math.abs(x - this.drag.x0) > 6) this.drag.moved = true; this.drag.x = x; } return; }
      if (type === 'up') { if (this.drag && !this.drag.moved) this.nextPose(x < st.x + st.w / 2 && y < st.y + 64 ? -1 : 1); this.drag = null; return; }
      if (type !== 'down') return;
      if (CB.hitBack(x, y)) { CB.Audio.sfx('back'); CB.Engine.go(this.back); return; }
      for (let i = 0; i < this.tabs.length; i++) if (CB.inRect(x, y, this.tabRect(i))) { this.tab = i; this.sel = 0; this.scroll = 0; this.resetView(); CB.Audio.sfx('select'); return; }
      for (let i = 0; i < 2; i++) if (CB.inRect(x, y, this.pageRect(i))) { this.page = i; CB.Audio.sfx('select'); return; }
      if (CB.inRect(x, y, st)) { this.drag = { x, x0: x, moved: false }; return; }
      const items = this.tabs[this.tab].items;
      for (let i = 0; i < this.rows(); i++) if (CB.inRect(x, y, this.rowRect(i)) && items[this.scroll + i]) { this.sel = this.scroll + i; this.resetView(); CB.Audio.sfx('select'); return; }
      if (CB.inRect(x, y, { x: 270, y: 118, w: 28, h: 60 })) { this.scroll = Math.max(0, this.scroll - this.rows()); this.sel = this.scroll; this.resetView(); }
      if (CB.inRect(x, y, { x: 270, y: 430, w: 28, h: 60 })) { this.scroll = Math.min(Math.max(0, items.length - this.rows()), this.scroll + this.rows()); this.sel = this.scroll; this.resetView(); }
    }
    draw(ctx) {
      const A = CB.Art, t = CB.time;
      CB.drawMenuBg(ctx, '#c7b299', '#d6c4ac');
      CB.drawBack(ctx);
      A.text(ctx, 'ENCICLOPEDIA', W / 2 + 60, 34, 32, '#fff6e0', 'center', A.INK, 'title', 6);
      const tot = this.tabs.reduce((s, tb) => s + tb.items.length, 0), got = this.tabs.reduce((s, tb) => s + tb.items.filter((i) => i.ok).length, 0);
      A.text(ctx, got + '/' + tot + ' descubiertas', W - 20, 26, 15, '#fff6e0', 'right');
      if (CB.QUIZ) { const pr = CB.QUIZ.progress(); A.text(ctx, '📚 Repaso: ' + pr.ok + '/' + pr.total + ' dominadas', W - 20, 46, 13, '#ffd84a', 'right'); }
      this.tabs.forEach((tb, i) => { const r = this.tabRect(i); A.panel(ctx, r.x, r.y, r.w, r.h, i === this.tab ? '#ffd84a' : '#fff6e0', 10); A.text(ctx, tb.name, r.x + r.w / 2, r.y + r.h / 2 + 1, 14, A.INK, 'center', false); });
      const items = this.tabs[this.tab].items;
      // lista
      A.panel(ctx, 14, 110, 284, 392, '#fff6e0', 12);
      for (let i = 0; i < this.rows(); i++) {
        const it = items[this.scroll + i]; if (!it) break;
        const r = this.rowRect(i), sel = this.scroll + i === this.sel;
        if (sel) { ctx.fillStyle = '#ffd84a'; A.roundRect(ctx, r.x, r.y, r.w, r.h, 6); ctx.fill(); }
        let nm = it.ok ? it.name : '???'; ctx.font = A.font(14); while (ctx.measureText(nm).width > r.w - 30 && nm.length > 4) nm = nm.slice(0, -2); if (nm !== (it.ok ? it.name : '???')) nm = nm.trim() + '…';
        A.text(ctx, nm, r.x + 8, r.y + r.h / 2 + 1, 14, it.ok ? A.INK : '#8a8073', 'left', false);
        if (!it.ok) A.text(ctx, '🔒', r.x + r.w - 12, r.y + r.h / 2, 12, A.INK, 'center', false);
      }
      if (items.length > this.rows()) { A.text(ctx, '▲', 285, 140, 16, A.INK, 'center', false); A.text(ctx, '▼', 285, 470, 16, A.INK, 'center', false); }
      const it = items[this.sel], st = this.stageRect();
      // vitrina 2.5D
      const sub = it && it.ok ? SC().subjectFor(it) : null;
      if (sub) SC().drawStage(ctx, st, sub, this.ang, t, sub.poses[sub.pi % sub.poses.length].name);
      else {
        A.panel(ctx, st.x, st.y, st.w, st.h, '#3a2214', 12);
        ctx.save(); ctx.globalAlpha = 0.5; ctx.translate(st.x + st.w / 2, st.y + 300); ctx.scale(Math.cos(t), 1); CB.drawLook(ctx, 'virus', 0, -60, 46, t, '#5a4632', { mood: 'sleepy' }); ctx.restore();
        A.text(ctx, '?', st.x + st.w / 2, st.y + 170, 90, '#8a8073', 'center', A.INK, 'title', 6);
        A.text(ctx, 'Personaje sin descubrir', st.x + st.w / 2, st.y + st.h - 30, 14, '#fff6e0', 'center', A.INK);
      }
      // ficha técnica / información
      A.panel(ctx, 598, 110, 346, 392, '#f6ead0', 12);
      if (!it) return;
      if (!it.ok) {
        A.text(ctx, '???', 771, 220, 60, '#8a8073', 'center', false, 'title');
        A.wrap(ctx, 'Sigue jugando para descubrir esta entrada: supera niveles, derrota jefes, encuentra enemigos y desbloquea células.', 620, 290, 300, 15, '#5a4632', 20, 'center');
        return;
      }
      ['FICHA', 'INFO'].forEach((n, i) => { const r = this.pageRect(i); ctx.fillStyle = i === this.page ? '#c8322b' : '#e6d6b8'; A.roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 2; ctx.stroke(); A.text(ctx, n, r.x + r.w / 2, r.y + r.h / 2 + 1, 13, i === this.page ? '#fff' : A.INK, 'center', false); });
      const tx = 614, tw = 316;
      let size = it.name.length > 24 ? 17 : 21;
      ctx.font = A.font(size, 'title'); while (ctx.measureText(it.name).width > tw && size > 12) { size--; ctx.font = A.font(size, 'title'); }
      A.text(ctx, it.name, tx, 164, size, '#c8322b', 'left', false, 'title');
      if (this.page === 0 && it.spec) this.drawSpec(ctx, it.spec(), tx, 184, tw, t);
      else {
        const paras = it.body(), maxY = 494; let y = 184, sz = 15;
        for (; sz > 10; sz--) { ctx.save(); ctx.globalAlpha = 0; let yy = y; for (const p of paras) yy = A.wrap(ctx, p, tx, yy, tw, sz, A.INK, sz * 1.3) + sz * 0.4; ctx.restore(); if (yy <= maxY) break; }
        for (const p of paras) y = A.wrap(ctx, p, tx, y, tw, sz, p.startsWith('💡') ? '#2e5e8a' : p.startsWith('📚') ? '#2e7d32' : A.INK, sz * 1.3) + sz * 0.4;
      }
      A.text(ctx, 'SALTO/Enter: ficha ↔ info · DISPARO: pose · ESQUIVE: giro', W / 2 + 140, 522, 11, '#fff6e0', 'center', A.INK);
    }
    // Ficha técnica: filas, barras de estadísticas y sello de tinta
    drawSpec(ctx, sp, x, y, w, t) {
      const A = CB.Art, INK = A.INK, rows = sp.rows || [], bars = sp.bars || [];
      // cuánto espacio hay: reduce la letra si hace falta
      const fit = (sz) => { ctx.save(); ctx.globalAlpha = 0; let yy = y; for (const [k, v] of rows) { if (v == null || v === '') continue; yy = A.wrap(ctx, String(v), x + 112, yy, w - 112, sz, INK, sz * 1.22) + 4; } ctx.restore(); return yy + bars.length * 24; };
      let sz = 13; while (sz > 10 && fit(sz) > 470) sz--;
      if (sp.color) { ctx.fillStyle = sp.color; A.roundRect(ctx, x + w - 34, y - 34, 26, 16, 5); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); }
      for (const [k, v] of rows) {
        if (v == null || v === '') continue;
        A.text(ctx, k.toUpperCase(), x, y + sz * 0.6, Math.max(9, sz - 3), '#8a5a3a', 'left', false);
        const ny = A.wrap(ctx, String(v), x + 112, y, w - 112, sz, INK, sz * 1.22);
        ctx.strokeStyle = 'rgba(26,16,8,0.18)'; ctx.setLineDash([2, 4]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, ny + 1); ctx.lineTo(x + w, ny + 1); ctx.stroke(); ctx.setLineDash([]);
        y = ny + 4;
      }
      y += 6;
      for (const [k, v, lab] of bars) {
        const bw = w - 150, bx = x + 112, seg = 10;
        A.text(ctx, k.toUpperCase(), x, y + 8, 10, '#8a5a3a', 'left', false);
        ctx.fillStyle = 'rgba(26,16,8,0.12)'; A.roundRect(ctx, bx, y, bw, 15, 5); ctx.fill();
        // barra en "pastillas" que se encienden (estilo marcador antiguo)
        const on = Math.round(U.clamp(v, 0, 1) * seg);
        for (let i = 0; i < seg; i++) { ctx.fillStyle = i < on ? (i >= 7 ? '#c8322b' : i >= 4 ? '#e8a33a' : '#2e7d32') : 'rgba(255,255,255,0.5)'; A.roundRect(ctx, bx + 2 + i * (bw - 4) / seg, y + 2, (bw - 4) / seg - 2, 11, 3); ctx.fill(); }
        ctx.strokeStyle = INK; ctx.lineWidth = 2; A.roundRect(ctx, bx, y, bw, 15, 5); ctx.stroke();
        A.text(ctx, lab != null ? lab : Math.round(U.clamp(v, 0, 1) * 5) + '/5', bx + bw + 6, y + 8, 11, INK, 'left', false);
        y += 22;
      }
      // sello de tinta
      if (sp.stamp) {
        ctx.save(); ctx.translate(x + w - 64, 470); ctx.rotate(-0.18); ctx.globalAlpha = 0.78;
        ctx.font = A.font(15, 'title'); const sw = ctx.measureText(sp.stamp).width + 22;
        ctx.strokeStyle = '#c8322b'; ctx.lineWidth = 3; A.roundRect(ctx, -sw / 2, -15, sw, 30, 6); ctx.stroke(); ctx.lineWidth = 1.5; A.roundRect(ctx, -sw / 2 + 4, -11, sw - 8, 22, 4); ctx.stroke();
        A.text(ctx, sp.stamp, 0, 1, 15, '#c8322b', 'center', false, 'title');
        ctx.restore();
      }
    }
  }
  CB.EncyclopediaScene = EncyclopediaScene;
})(window.CB);
