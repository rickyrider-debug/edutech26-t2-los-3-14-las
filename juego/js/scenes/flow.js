// Flujo de juego: fin de etapa, calificación, guardado, desbloqueos, Boss Rush y mundo COVID-19.
// Incluye las pantallas de victoria, derrota, desbloqueos y tarjetas entre etapas.
(function (CB) {
  const U = CB.U, W = CB.W, H = CB.H, TAU = Math.PI * 2;

  const snapshot = () => {
    const st = new Set();
    for (const isl of CB.everyIsland()) for (const id of isl.order) if (CB.stageUnlocked(id)) st.add(id);
    return { stages: st, islands: [1, 2, 3, 4, 5].filter((n) => CB.islandUnlocked(n)), skins: CB.Save.data.skins.slice() };
  };

  const G = CB.Game = {
    grade(L) {
      const s = L.stats, P = L.player;
      const par = L.isBoss ? 100 + L.D * 80 : 70 + L.D * 70;
      const time = U.clamp(1 - (s.time - par) / par, 0, 1) * 30;
      const hp = (P.hp / P.maxHp) * 35;
      const parry = Math.min(s.parries, 3) / 3 * 15;
      const skill = Math.min(s.ex + s.supers * 2, 4) / 4 * 10;
      const nohit = s.hits === 0 ? 10 : 0;
      const pts = time + hp + parry + skill + nohit;
      const g = pts >= 95 ? 'S' : pts >= 86 ? 'A+' : pts >= 78 ? 'A' : pts >= 72 ? 'A-' : pts >= 66 ? 'B+' : pts >= 58 ? 'B' : pts >= 50 ? 'B-' : pts >= 38 ? 'C' : 'D';
      return { g, pts: Math.round(pts) };
    },
    // Guarda la victoria y devuelve la lista de desbloqueos
    recordWin(id, L, gr) {
      const S = CB.Save, before = snapshot(), unlocks = [];
      const first = !S.isCleared(id);
      S.data.cleared[id] = true;
      if (!S.data.grades[id] || S.gradeRank(gr.g) > S.gradeRank(S.data.grades[id])) S.data.grades[id] = gr.g;
      let atp = 0;
      for (const c of L.coins) if (c.got && !S.data.coins[c.id]) { S.data.coins[c.id] = true; atp++; }
      if (first && L.isBoss) atp += 10;
      if (first && !L.isBoss) atp += 2;
      const tutIsl = (CB.islandOf(id) || {}).id === 0;
      if (first && id === 'tux') atp += 15; // graduación de la Academia
      if (first && L.isSave) atp += Math.min(L.def.captives || 5, L.stats.saved || 0) + (L.stats.golden ? 2 : 0); // +1 ATP por célula rescatada, +2 por la jaula dorada
      S.data.atp += atp;
      S.markSeen('d:' + id);
      const skins = CB.checkSkinUnlocks();
      const after = snapshot();
      for (const n of after.islands) if (!before.islands.includes(n)) unlocks.push({ kind: 'island', n, label: n === 5 ? '¡MUNDO SECRETO: COVID-19: THE LAST BREATH!' : '¡Nueva isla: ' + CB.ISLANDS[n - 1].name + '!' });
      for (const s of after.stages) if (!before.stages.has(s) && (CB.islandOf(s) || {}).id !== 5) { const d = CB.stageById(s); if (d) unlocks.push({ kind: 'stage', id: s, label: ((CB.islandOf(s) || {}).id === 0 || d.kind === 'save' ? '' : d.kind === 'boss' ? 'Jefe: ' : 'Nivel: ') + d.name }); }
      for (const sk of skins) unlocks.push({ kind: 'skin', skin: sk, label: sk.unlock.type === 'save' ? '¡Personaje rescatado: ' + sk.name + '!' : 'Skin: ' + sk.name });
      if (first && !tutIsl && !L.isSave) unlocks.push({ kind: 'enc', label: 'Enciclopedia: ' + (L.def.name) });
      if (first && id === 'tux') unlocks.push({ kind: 'title', label: '¡GRADUADO DE LA ACADEMIA! +15 ATP' });
      const isl = CB.islandOf(id);
      if (L.isBoss && isl && isl.id <= 4 && isl.bosses.every((b) => S.isCleared(b)) && isl.bosses.length > 0 && first) unlocks.push({ kind: 'rush', label: 'Boss Rush de ' + isl.name });
      S.save();
      return { unlocks, atp };
    },
    stageEnded(L, won) {
      const c = L.c;
      if (c.mode === 'rush') return this.rushEnded(L, won);
      if (c.mode === 'covid') return this.covidEnded(L, won);
      if (won) {
        const gr = this.grade(L);
        const res = this.recordWin(c.id, L, gr);
        CB.Engine.go(() => new ResultsScene({ L, won: true, grade: gr, atp: res.atp, unlocks: res.unlocks, next: () => this.afterResults(c.id, res.unlocks) }));
      } else {
        const prog = L.progress();
        CB.Engine.go(() => new DefeatScene({ L, prog, retry: () => CB.LevelScene.create({ id: c.id, mode: 'normal' }), map: () => new CB.OverworldScene({ island: CB.islandOf(c.id).id, focus: c.id }) }));
      }
    },
    afterResults(id, unlocks) {
      const map = () => new CB.OverworldScene({ island: CB.islandOf(id).id, focus: id });
      const after = () => (unlocks.length ? new UnlockScene({ unlocks, next: map }) : map());
      // REPASO ACADÉMICO: una pregunta sobre la enfermedad superada (examen de la isla si era el jefe)
      return CB.withQuiz ? CB.withQuiz(id, after) : after();
    },
    nextStage(id) { const isl = CB.islandOf(id); const i = isl.order.indexOf(id); return isl.order[i + 1]; },
    // ----- Boss Rush -----
    rushStart(list) { return new CB.LevelScene({ id: list[0], mode: 'rush', carry: { hp: CB.Save.maxHp(), meter: 0, time: 0, idx: 0, list } }); },
    rushEnded(L, won) {
      const k = L.c.carry, time = k.time + L.stats.time;
      if (won && k.idx < k.list.length - 1) {
        const carry = { hp: Math.min(L.player.maxHp, L.player.hp + 1), meter: L.player.meter, time, idx: k.idx + 1, list: k.list };
        CB.Engine.go(() => new CardScene({ title: '¡JEFE ' + (k.idx + 1) + ' DE ' + k.list.length + ' DERROTADO!', sub: 'Siguiente: ' + CB.BOSSES[k.list[k.idx + 1]].name + ' · +1 HP', next: () => new CB.LevelScene({ id: k.list[k.idx + 1], mode: 'rush', carry }) }));
      } else if (won) {
        const key = k.list.join(',');
        const best = CB.Save.data.rush[key];
        const rec = !best || time < best; if (rec) CB.Save.data.rush[key] = time;
        if (!CB.Save.data.rush['done:' + key]) { CB.Save.data.rush['done:' + key] = true; CB.Save.data.atp += 15; }
        CB.Save.save();
        CB.Engine.go(() => new ResultsScene({ L, won: true, rush: { time, rec, n: k.list.length }, grade: this.grade(L), atp: 0, unlocks: [], next: () => new CB.OverworldScene({ island: CB.islandOf(k.list[0]).id }) }));
      } else {
        CB.Engine.go(() => new DefeatScene({ L, prog: k.idx / k.list.length, n: k.list.length, msg: 'Boss Rush: caíste ante el jefe ' + (k.idx + 1) + ' de ' + k.list.length, retry: () => this.rushStart(k.list), map: () => new CB.OverworldScene({ island: CB.islandOf(k.list[0]).id }) }));
      }
    },
    // ----- Mundo COVID-19: una sola vida -----
    covidStart() { CB.Save.data.covid.attempts++; CB.Save.save(); return { id: CB.COVID.order[0], mode: 'covid', carry: { hp: CB.Save.maxHp(), meter: 0, time: 0, idx: 0 } }; },
    covidEnded(L, won) {
      const k = L.c.carry, order = CB.COVID.order, S = CB.Save;
      if (won) {
        S.markSeen('d:' + L.c.id);
        if (L.isBoss) S.markSeen(L.def.id);
        S.data.covid.best = Math.max(S.data.covid.best, k.idx + 1);
        // monedas del mundo COVID
        for (const c of L.coins) if (c.got && !S.data.coins[c.id]) { S.data.coins[c.id] = true; S.data.atp++; }
        S.save();
        if (k.idx < order.length - 1) {
          const carry = { hp: L.player.hp, meter: L.player.meter, time: k.time + L.stats.time, idx: k.idx + 1 };
          const nx = CB.stageById(order[k.idx + 1]);
          const card = () => new CardScene({ title: 'ETAPA SUPERADA', sub: 'Siguiente: ' + nx.name + ' · Vida: ' + carry.hp + ' (no se recupera)', note: nx.info || nx.title, next: () => new CB.LevelScene({ id: order[k.idx + 1], mode: 'covid', carry }) });
          CB.Engine.go(() => (CB.withQuiz ? CB.withQuiz(L.c.id, card) : card())); // pregunta de repaso entre etapas
        } else {
          const first = !S.data.covid.done;
          for (const id of order) S.data.cleared[id] = true;
          S.data.covid.done = true; if (first) S.data.atp += 50;
          const gr = this.grade(L);
          if (!S.data.grades.b11 || S.gradeRank(gr.g) > S.gradeRank(S.data.grades.b11)) S.data.grades.b11 = gr.g;
          S.save();
          const unlocks = first ? [{ kind: 'enc', label: 'Enciclopedia: SARS-CoV-2 y vacunación' }, { kind: 'title', label: '¡Título: Guardián del Último Aliento! (+50 ATP)' }] : [];
          CB.Engine.go(() => new ResultsScene({ L, won: true, covid: { time: k.time + L.stats.time }, grade: gr, atp: first ? 50 : 0, unlocks, next: () => { const after = () => (unlocks.length ? new UnlockScene({ unlocks, next: () => new CB.OverworldScene({ island: 5 }) }) : new CB.OverworldScene({ island: 5 })); return CB.withQuiz ? CB.withQuiz(L.c.id, after) : after(); } }));
        }
      } else {
        S.data.covid.best = Math.max(S.data.covid.best, k.idx); S.save();
        CB.Engine.go(() => new DefeatScene({ L, prog: k.idx / order.length, n: order.length, msg: 'Una sola vida: vuelves al inicio de COVID-19. Tu progreso en las islas está a salvo.', retryLabel: 'Empezar de nuevo', retry: () => new CB.LevelScene(this.covidStart()), map: () => new CB.OverworldScene({ island: 5 }) }));
      }
    }
  };

  // ---------- Pantalla de victoria ----------
  class ResultsScene {
    constructor(o) { this.o = o; this.t = 0; this.touch = false; }
    enter() { CB.Audio.play('results'); CB.Audio.sfx('win'); this.menu = new CB.Menu([{ label: 'Continuar', action: () => CB.Engine.go(this.o.next) }], W - 300, H - 86, 240, 50); }
    update(dt) { this.t += dt; if (this.t > 1.0) this.menu.update(); }
    onPointer(x, y, type) { if (this.t > 1.0) this.menu.pointer(x, y, type); }
    draw(ctx) {
      const A = CB.Art, o = this.o, L = o.L, s = L.stats, t = this.t;
      CB.drawMenuBg(ctx, '#d9a45f', '#e8bd78');
      // Protagonista bailando (animación de victoria)
      ctx.save(); ctx.translate(200, 400); ctx.scale(2.6, 2.6);
      CB.drawCell(ctx, L.player.skin, 0, 0, { t: CB.time, dir: 1, squash: 1 + Math.sin(CB.time * 8) * 0.08, mood: 'grin', aimX: 1, aimY: 0.1 + Math.sin(CB.time * 4) * 0.15, run: Math.sin(CB.time * 2) > 0 }); // brazo hacia fuera, sin tapar la cara
      ctx.restore();
      A.panel(ctx, 380, 40, 540, 400, '#fff6e0', 18);
      const title = L.isSave ? '¡RESCATE COMPLETADO!' : L.isTutorial ? '¡CLASE APROBADA!' : L.def.exam ? '¡EXAMEN APROBADO!' : o.rush ? '¡BOSS RUSH COMPLETADO!' : o.covid ? '¡EL ÚLTIMO ALIENTO ES TUYO!' : (L.isBoss ? '¡JEFE DERROTADO!' : '¡INFECCIÓN CONTROLADA!');
      A.text(ctx, title, 650, 82, o.covid ? 26 : 32, '#c8322b', 'center', A.INK, 'title');
      A.text(ctx, L.def.name, 650, 118, 18, A.INK, 'center', false);
      const rows = L.isTutorial ? [['Ejercicios completados', L.tstations.length + ' / ' + L.tstations.length], ['Tiempo', U.fmtTime(s.time)], ['Parrys', s.parries], ['Habilidades usadas', (s.ex + s.supers) + ''], ['ATP ganado', '+' + o.atp]]
        : o.rush ? [['Jefes derrotados', o.rush.n], ['Tiempo total', U.fmtTime(o.rush.time) + (o.rush.rec ? '  ¡RÉCORD!' : '')], ['Vida restante', L.player.hp + ' / ' + L.player.maxHp]]
        : o.covid ? [['Tiempo total', U.fmtTime(o.covid.time)], ['Vida restante', L.player.hp + ' / ' + L.player.maxHp], ['Parrys', s.parries], ['ATP', '+' + o.atp]]
        : [['Tiempo', U.fmtTime(s.time)], ['Vida restante', L.player.hp + ' / ' + L.player.maxHp], ['Parrys', Math.min(3, s.parries) + ' / 3'], ['Habilidades usadas', (s.ex + s.supers) + ''], L.isSave ? ['Células rescatadas', (s.saved || 0) + ' / ' + (L.def.captives || 5) + (s.golden ? ' + ⭐' : '')] : ['Enemigos eliminados', s.kills], ['ATP ganado', '+' + o.atp]];
      rows.forEach((r, i) => {
        if (t < 0.3 + i * 0.18) return;
        A.text(ctx, r[0], 420, 160 + i * 38, 20, A.INK, 'left', false);
        ctx.strokeStyle = 'rgba(26,16,8,0.3)'; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.moveTo(420, 175 + i * 38); ctx.lineTo(880, 175 + i * 38); ctx.stroke(); ctx.setLineDash([]);
        A.text(ctx, String(r[1]), 880, 160 + i * 38, 20, '#2e5e8a', 'right', false);
      });
      if (t > 1.4) {
        const k = U.easeOutBack(Math.min(1, (t - 1.4) * 2.5));
        A.text(ctx, L.isTutorial ? 'RESULTADO' : 'CALIFICACIÓN', 650, 395, 18, A.INK, 'center', false);
        ctx.save(); ctx.translate(820, 385); ctx.rotate(-0.15); ctx.scale(k, k);
        ctx.strokeStyle = '#c8322b'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.stroke();
        if (L.isTutorial) { ctx.rotate(0.1); A.text(ctx, 'APROBADO', 0, 2, 16, '#c8322b', 'center', false, 'title'); } else A.text(ctx, o.grade.g, 0, 2, 44, '#c8322b', 'center', false, 'title');
        ctx.restore();
        if (t > 1.42 && !this.stamped) { this.stamped = true; CB.Audio.sfx('boom'); CB.FX.shake(4, 0.15); }
      }
      if (t > 1.0) this.menu.draw(ctx);
      if (o.unlocks && o.unlocks.length) A.text(ctx, '¡Hay ' + o.unlocks.length + ' desbloqueo(s) nuevo(s)!', 650, H - 40, 18, '#fff6e0', 'right');
    }
  }

  // ---------- Pantalla de derrota ----------
  // ---------- Pantalla de derrota (estilo Cuphead) ----------
  // Muestra al retador que te venció con su frase de reto, el avance logrado en una línea con hitos
  // (fases del jefe, tramos del nivel o etapas del Boss Rush/COVID), tu récord, estadísticas y un consejo.
  const TAUNTS = {
    viral: ['¡Me copio más rápido de lo que disparas! ¿Otra ronda, glóbulo?', '¡Ja! Mis copias y yo nos quedamos con este órgano.', '¿Eso fue un ataque o un estornudo?'],
    bacterial: ['¡Somos millones y seguimos dividiéndonos! ¡Vuelve si te atreves!', 'Mi pared celular aguanta más que tú, novato.', '¡Esta colonia no se desaloja tan fácil!'],
    fungal: ['Mis esporas ya echaron raíces. ¡Inténtalo otra vez!', 'Crezco despacio… pero nunca me rindo. ¿Y tú?', '¡Aquí huele a humedad y a derrota! ¡La tuya!'],
    parasitic: ['¡Este cuerpo ahora es mi hotel! ¿Vienes a pagar la cuenta?', 'Me escondí, me multipliqué y tú ni te enteraste.', '¡Vuelve cuando aprendas a buscar bien!'],
    inflammatory: ['¡Más fuego! ¡Más hinchazón! ¡Esto apenas empieza!', 'Tanta alarma… ¡y tú caíste primero!', '¿Calor? ¡Te falta aguante, recluta!'],
    organ: ['Este órgano ya está agotado… igual que tú.', '¡Lento pero seguro, te gané!', '¿Otra vuelta? Aquí te espero sentadito.'],
    tumor: ['Yo no paro de crecer. ¿Tú te quedas en el suelo?', 'Las reglas del cuerpo no van conmigo. ¡Atrápame!', '¡Copias y más copias! ¿No puedes con todas?'],
    autoimmune: ['¡Ups! Ataqué lo que no debía… ¡y a ti también!', '¿Amigo o enemigo? ¡Ni yo lo sé!', '¡Confusión total! ¿Quieres otra?'],
    neuro: ['Perdí el hilo… pero no la pelea. ¡Ja!', '¿Qué decía? Ah, sí: ¡PERDISTE!', 'Mis señales van lentas, pero te alcanzaron.'],
    hematologic: ['¡La sangre es mi territorio! ¿Regresas?', '¡Te hice un nudo de fibrina!', 'Sin coágulo no hay victoria. ¡Otra vez!'],
    covid: ['Mi llave Spike abre cualquier puerta. ¿Y la tuya?', 'Una sola vida, glóbulo. ¡Solo una! Vuelve a empezar.', '¡Me encantan los alvéolos! ¿Vas a sacarme de aquí?'],
    flight: ['¡Esta ruta es mía, pilotito! ¡Vuelve a despegar!', '¡Turbulencias! ¿Te mareaste, glóbulo?', '¡Ni con alas me alcanzas!'],
    save: ['¡Te alcanzó la ola de infección! ¡Ja!', '¡Corre más rápido la próxima vez, glóbulo!', '¡Aquí nadie sale de la jaula sin mi permiso!'],
    boss: ['¡Ja! ¿Eso es todo, glóbulo? ¡Vuelve cuando aprendas a esquivar!', '¡Ni siquiera calenté! ¿Revancha?', '¡Aquí mando yo! Inténtalo de nuevo… si te atreves.']
  };
  CB.DEFEAT_TAUNTS = TAUNTS;
  // Quién te venció: el jefe, el guardián de la ruta o el foco de la enfermedad
  function challengerOf(L) {
    const d = L.def, flight = d.kind === 'flight' || !!(L.lvl && L.lvl.flight);
    if (L.boss && L.boss.def) return { kind: 'boss', def: L.boss.def, flight, name: L.boss.def.name, title: L.boss.def.title };
    if (flight) { const g = CB.FLIGHT_BOSSES && CB.FLIGHT_BOSSES[d.guardian]; if (g) return { kind: 'boss', def: g, flight: true, name: g.name, title: 'Guardián de la ruta' }; }
    const cat = (L.core && L.core.cat) || d.cat || 'viral';
    if (d.kind === 'save') return { kind: 'core', cat, name: d.jailer, title: 'Carcelero · tiene a ' + CB.skinById(d.reward).name };
    return { kind: 'core', cat, name: 'El Foco de ' + d.name, title: (CB.CATS[cat] || { name: 'COVID-19' }).name };
  }
  function tauntFor(L, ch, prog) {
    const rng = U.rng(U.hash(L.def.id + ':' + Math.floor(CB.time / 4)));
    if (ch.kind === 'boss') {
      const bp = ch.flight ? (L.boss ? (prog - 0.85) / 0.15 : -1) : prog;
      const ph = ch.def.phases ? ch.def.phases.filter((p) => 1 - p <= bp + 1e-6).length : 1;
      const extra = bp < 0 ? '¡Ni siquiera llegaste hasta mi guarida!' : ch.def.phases && ph < ch.def.phases.length ? '¡Y ni siquiera viste mi fase ' + (ph + 1) + '!' : '¡Casi me tenías… CASI!';
      const base = rng() < 0.5 ? ch.def.quote : U.pick(ch.flight ? TAUNTS.flight : TAUNTS.boss);
      return base + ' ' + extra;
    }
    if (L.def.kind === 'save') return U.pick(TAUNTS.save) + ' ' + (L.stats.saved ? 'Liberaste a ' + L.stats.saved + ', pero ' + CB.skinById(L.def.reward).name + ' sigue en mi jaula.' : '¡' + CB.skinById(L.def.reward).name + ' sigue en mi jaula!');
    const list = TAUNTS[ch.cat] || TAUNTS.viral;
    return list[Math.floor(rng() * list.length)] + (prog > 0.8 ? ' ¡Estuviste cerquita del foco!' : '');
  }
  // Consejo según cómo jugaste (prioriza lo que más te ayudará)
  CB.deathTip = function (L, prog) {
    const s = L.stats || {}, P = L.player || {}, flight = L.def.kind === 'flight' || !!(L.lvl && L.lvl.flight), isBoss = !!(L.isBoss || L.boss);
    const tips = [];
    if (L.isSave && L.gate && !L.gate.open && L.player && L.player.x > L.gate.x - 700) tips.push(['🚪', 'La Puerta del Alcaide', 'La puerta solo se abre derrotando al Alcaide (el que lleva la llave dorada). Mientras está cerrada la ola avanza despacio: aprovecha para usar tu EX contra él.']);
    if (L.isSave && L.cages && L.cages.some((c) => c.lockedBy && !c.lockedBy.dead && !c.dead)) tips.push(['🔑', 'Jaulas con candado', 'Las jaulas con candado no se rompen a disparos: primero derrota al microbio que lleva la llave flotando sobre la cabeza.']);
    if (L.mu && L.mu.kind === 'weak') { const best = CB.bestAgainst(L.isCovid ? 'covid' : L.def.cat).filter((k) => CB.Save.hasSkin(k.id)).map((k) => k.name); tips.push(['▼', 'Tu célula está en desventaja', (P.skin || {}).name + ' es débil contra ' + CB.catShort(L.isCovid ? 'covid' : L.def.cat) + ' (−25 % de daño). ' + (best.length ? 'Prueba con ' + best.slice(0, 2).join(' o ') + ': ¡tienen ventaja aquí!' : 'Busca en «Personajes y skins» una célula fuerte contra este enemigo.')]); }
    if ((s.caught || 0) >= 1) tips.push(['🏃', '¡No te detengas!', 'En los Run and Save una ola de infección te persigue: sigue avanzando y rompe las jaulas mientras corres. Disparar hacia delante sin parar te abre camino.']);
    if ((s.falls || 0) >= 1 && !flight) tips.push(['🕳', 'Cuidado con los fosos', 'Saltar y luego ESQUIVAR en el aire te lleva mucho más lejos. Si ves una estrella rosa sobre un foso, ¡haz parry para impulsarte!']);
    if (isBoss && !s.parries) tips.push(['✿', 'Usa el parry', 'Lo ROSA se para con un segundo SALTO en el aire: te protege, te impulsa y llena una carta de golpe.']);
    if (!s.ex && !s.supers && (P.meter >= 100 || s.parries >= 1)) tips.push(['⚡', 'No guardes tus cartas', 'Tenías cartas llenas sin usar. Pulsa EX para lanzar «' + CB.exFor(P.skin || CB.skinById('neutrofilo')).name + '»; con las 5 llenas lanzas el SÚPER y eres invulnerable un momento.']);
    if ((s.hits || 0) >= 3 && (s.dashes || 0) < 3) tips.push(['»', 'Esquiva a través del peligro', 'Mientras esquivas eres INVULNERABLE: puedes atravesar disparos y enemigos si lo haces justo a tiempo.']);
    if (isBoss && P.weapon === 0 && L.stats.time > 25) tips.push(['⇄', 'Prueba la otra arma', 'La Ráfaga enzimática dispara 3 gránulos en abanico: hace mucho daño si te acercas al jefe entre ataque y ataque.']);
    if (flight) tips.push(['✈', 'Encógete para esquivar', 'Mantén ESQUIVE: el avión se encoge y pasa por huecos pequeños, y aún puedes disparar de cerca. En las venas, acércate a las válvulas cuando estén abiertas.']);
    if (!isBoss && !flight && prog < 0.35) tips.push(['↓', 'Agáchate y avanza con calma', 'Los disparos bajos pasan por encima si mantienes ABAJO. No hace falta correr: limpia el camino antes de avanzar.']);
    if (CB.PHARMACY && CB.Save.data.atp >= 30 && !CB.Save.data.pharm.owned.length && tips.length < 2) tips.push(['✚', 'Pasa por la Farmacia', 'Tienes ' + CB.Save.data.atp + ' ATP. En la Farmacia puedes comprar armas, medallones y súpers: por ejemplo, Sulfato ferroso hace tu esquive más seguro y Epinefrina te vuelve invencible.']);
    const passive = CB.SKINS.find((k) => k.special && CB.Save.hasSkin(k.id) && k.id !== (P.skin || {}).id);
    if (passive && tips.length < 2) tips.push(['★', 'Cambia de célula', 'Tienes al ' + passive.name + ': ' + passive.special.name + '. Cada célula tiene su propio EX; cámbiala en «Personajes y skins».']);
    const cat = CB.CATS[L.def.cat];
    if (cat && cat.mech) tips.push(['📖', 'Conoce a tu enemigo', cat.mech]);
    tips.push(['💪', '¡Cada intento cuenta!', 'Ya conoces sus ataques. Observa los avisos antes de cada golpe y vuelve a intentarlo.']);
    return { icon: tips[0][0], title: tips[0][1], text: tips[0][2] };
  };
  class DefeatScene {
    constructor(o) { this.o = o; this.t = 0; this.touch = false; }
    enter() {
      const o = this.o, L = o.L, S = CB.Save.data;
      this.ch = challengerOf(L);
      this.taunt = tauntFor(L, this.ch, o.prog);
      this.tip = CB.deathTip(L, o.prog);
      // récord de avance (solo niveles normales)
      const key = L.c && L.c.mode === 'normal' ? L.def.id : null;
      S.bestProg = S.bestProg || {};
      this.best = key ? S.bestProg[key] || 0 : null;
      this.record = key && o.prog > this.best + 0.01;
      if (this.record) { S.bestProg[key] = o.prog; CB.Save.save(); }
      this.markers = this.buildMarkers();
      if (this.ch.kind === 'boss') try { this.sub = CB.Showcase.bossSubject(this.ch.def, this.ch.flight); } catch (e) { this.sub = null; }
      // menú horizontal
      const m = this.menu = new CB.Menu([
        { label: '↻ ' + (o.retryLabel || 'Reintentar'), action: () => CB.Engine.go(o.retry) },
        { label: '⌂ Volver al mapa', action: () => CB.Engine.go(o.map) }
      ], 408, 470, 254, 50, 16, { size: 19 });
      m.rect = (i) => ({ x: m.x + i * (m.w + m.gap), y: m.y, w: m.w, h: m.h });
      m.update = () => { const I = CB.Input; if (I.hit('left') || I.hit('up')) m.move(-1); if (I.hit('right') || I.hit('down')) m.move(1); if (I.hit('confirm') || I.hit('jump')) m.activate(m.sel); };
    }
    // Hitos de la línea de avance
    buildMarkers() {
      const o = this.o, L = o.L, ch = this.ch, mk = [];
      if (o.n) {
        const n = o.n;
        for (let i = 1; i < n; i++) mk.push({ p: i / n, label: (L.c.mode === 'rush' ? 'Jefe ' : 'Etapa ') + (i + 1) });
      } else if (ch.kind === 'boss' && !ch.flight && ch.def.phases) {
        ch.def.phases.slice(1).forEach((p, i) => mk.push({ p: 1 - p, label: 'Fase ' + (i + 2) }));
      } else if (ch.flight) { mk.push({ p: 0.85, label: 'Guardián' }); mk.push({ p: 0.42, label: 'Mitad' }); }
      else { mk.push({ p: 0.33, label: '' }); mk.push({ p: 0.66, label: '' }); mk.push({ p: 0.9, label: 'Foco' }); }
      return mk;
    }
    update(dt) { this.t += dt; if (this.t > 1.0) this.menu.update(); }
    onPointer(x, y, type) { if (this.t > 1.0) this.menu.pointer(x, y, type); }
    drawChallenger(ctx, cx, cy, t) {
      const A = CB.Art, ch = this.ch;
      ctx.save();
      // marco ovalado dorado con rayos (retrato del retador)
      ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, 128, 150, 0, 0, TAU); ctx.clip();
      const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, 170); g.addColorStop(0, '#f6e2b8'); g.addColorStop(1, '#b8875a'); ctx.fillStyle = g; ctx.fillRect(cx - 140, cy - 160, 280, 320);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      for (let i = 0; i < 14; i++) { const a = t * 0.25 + i / 14 * TAU; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, 220, a, a + 0.18); ctx.closePath(); ctx.fill(); }
      const bob = Math.sin(t * 2.4) * 5, laugh = Math.abs(Math.sin(t * 9)) * 0.04;
      if (ch.kind === 'boss' && this.sub) {
        // el jefe se ríe en su pose de reposo
        ctx.save(); ctx.translate(cx, cy + 108 + bob); ctx.scale(0.95 + laugh, 0.95 - laugh); this.sub.poses[0].draw(ctx); ctx.restore();
      } else {
        const cat = CB.CATS[ch.cat] || { col: '#d35454' }, pool = CB.ENEMY_POOLS[ch.cat] || CB.ENEMY_POOLS.viral, look = CB.ENEMY_TYPES[pool.ground[0]].look;
        ctx.globalAlpha = 0.85; A.blob(ctx, cx, cy + 92, 96, 24, t, cat.col, 0.15, 6); ctx.globalAlpha = 1;
        ctx.save(); ctx.translate(cx, cy + 20 + bob); ctx.scale(1 + laugh, 1 - laugh);
        CB.drawLook(ctx, look, 0, 0, 62, t, cat.col, { mood: 'grin', dir: -1, legs: false, noLegs: true });
        A.hat(ctx, 'crown', 0, -82, 46);
        ctx.restore();
      }
      ctx.restore();
      ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(cx, cy, 130, 152, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = A.INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cx, cy, 136, 158, 0, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.ellipse(cx, cy, 124, 146, 0, 0, TAU); ctx.stroke();
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; A.star(ctx, cx + Math.cos(a) * 130, cy + Math.sin(a) * 152, 7, 3, 5, '#fff6c8'); }
      // placa con el nombre
      A.panel(ctx, cx - 140, cy + 150, 280, 50, '#c8322b', 10);
      let size = 19; ctx.font = A.font(size, 'title'); while (ctx.measureText(ch.name).width > 260 && size > 11) { size--; ctx.font = A.font(size, 'title'); }
      A.text(ctx, ch.name, cx, cy + 167, size, '#fff6e0', 'center', false, 'title');
      A.text(ctx, ch.title || '', cx, cy + 188, 11, '#ffd84a', 'center', false);
      ctx.restore();
    }
    draw(ctx) {
      const A = CB.Art, o = this.o, L = o.L, t = CB.time, TT = this.t;
      // fondo: viñeta oscura y rayos que giran despacio
      CB.drawMenuBg(ctx, '#3b2a1e', '#4a3424');
      const vg = ctx.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 620); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      // título que cae y rebota
      const k = U.easeOutBack(Math.min(1, TT * 2.2));
      ctx.save(); ctx.translate(W / 2 + 110, 50); ctx.rotate(-0.03 + Math.sin(t * 2) * 0.015); ctx.scale(k, k);
      A.text(ctx, '¡TE NOQUEARON!', 0, 0, 52, '#e8574a', 'center', A.INK, 'title', 9);
      ctx.restore();
      A.text(ctx, L.def.name, W / 2 + 110, 88, 17, '#fff6e0', 'center', A.INK);
      // retador (entra desde la izquierda)
      const sl = U.easeOutBack(Math.min(1, Math.max(0, TT - 0.15) * 2.4));
      ctx.save(); ctx.translate((1 - sl) * -360, 0); this.drawChallenger(ctx, 192, 236, t); ctx.restore();
      // bocadillo con la frase de reto (se escribe letra a letra)
      const bx = 400, by = 104, bw = 534, bh = 84;
      if (TT > 0.4) {
        A.panel(ctx, bx, by, bw, bh, '#fff6e0', 16);
        ctx.fillStyle = '#fff6e0'; ctx.strokeStyle = A.INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx + 4, by + 30); ctx.lineTo(bx - 34, by + 58); ctx.lineTo(bx + 4, by + 52); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillRect(bx + 1, by + 32, 6, 18);
        const shown = this.taunt.slice(0, Math.floor((TT - 0.4) * 45));
        A.wrap(ctx, '«' + shown + (shown.length < this.taunt.length ? '' : '»'), bx + 18, by + 16, bw - 36, this.taunt.length > 110 ? 14 : 16, A.INK, this.taunt.length > 110 ? 18 : 21);
      }
      // línea de avance con hitos (estilo Cuphead)
      const px = 400, py = 198, pw = 534, ph = 104;
      A.panel(ctx, px, py, pw, ph, '#f6ead0', 14);
      A.text(ctx, 'TU AVANCE', px + 16, py + 18, 13, '#8a5a3a', 'left', false);
      const lx = px + 40, lw = pw - 96, ly = py + 58, prog = U.clamp(o.prog, 0, 1), kk = Math.min(prog, Math.max(0, TT - 0.5) * 0.9);
      ctx.strokeStyle = 'rgba(26,16,8,0.25)'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.setLineDash([2, 14]); ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + lw, ly); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = '#e8574a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + lw * kk, ly); ctx.stroke();
      ctx.lineCap = 'butt';
      A.text(ctx, '🏳', lx - 18, ly - 4, 20, A.INK, 'center', false);
      for (const m of this.markers) {
        const mx = lx + lw * m.p, passed = kk >= m.p;
        ctx.fillStyle = passed ? '#ffd84a' : '#bfb3a0'; ctx.beginPath(); ctx.arc(mx, ly, 9, 0, TAU); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 2.5; ctx.stroke();
        if (m.label) A.text(ctx, m.label, mx, ly + 24, 11, passed ? '#2e7d32' : '#8a8073', 'center', false);
      }
      // meta: el retador en miniatura
      ctx.save(); ctx.translate(lx + lw + 26, ly);
      ctx.fillStyle = '#c8322b'; ctx.beginPath(); ctx.arc(0, 0, 20, 0, TAU); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 3; ctx.stroke();
      A.text(ctx, this.ch.kind === 'boss' ? '☠' : '👑', 0, 1, 18, '#fff6e0', 'center', false);
      ctx.restore();
      // récord anterior (fantasma)
      if (this.best != null && this.best > 0.02) { const bxp = lx + lw * this.best; ctx.globalAlpha = 0.5; ctx.save(); ctx.translate(bxp, ly - 6); ctx.scale(0.5, 0.5); CB.drawCell(ctx, L.player.skin, 0, 0, { t, dir: 1, mood: 'happy', squash: 1 }); ctx.restore(); ctx.globalAlpha = 1; A.text(ctx, 'récord', bxp, ly - 46, 10, '#8a5a3a', 'center', false); }
      if (this.record && kk >= prog) { ctx.save(); ctx.translate(px + pw - 150, py + 18); ctx.rotate(-0.06); ctx.scale(1 + Math.sin(t * 6) * 0.05, 1 + Math.sin(t * 6) * 0.05); A.panel(ctx, -66, -12, 132, 24, '#ffd84a', 8); A.text(ctx, '¡NUEVO RÉCORD!', 0, 1, 13, '#c8322b', 'center', false); ctx.restore(); }
      // tú: la célula que avanza por la línea
      ctx.save(); ctx.translate(lx + lw * kk, ly - 6 - Math.abs(Math.sin(t * 6)) * (kk < prog ? 6 : 0)); ctx.scale(0.62, 0.62); CB.drawCell(ctx, L.player.skin, 0, 0, { t, dir: 1, mood: kk < prog ? 'happy' : 'hurt', run: kk < prog, ph: t * 14, squash: 1 }); ctx.restore();
      A.text(ctx, Math.round(kk * 100) + '%', px + pw - 16, py + 18, 18, '#c8322b', 'right', false, 'title');
      if (o.msg) A.text(ctx, o.msg, px + pw / 2, py + ph - 10, 11, '#5a4632', 'center', false);
      // estadísticas
      const s = L.stats, chips = [['⏱', U.fmtTime(s.time)], ['☠', (s.kills || 0) + ''], ['✿', (s.parries || 0) + ''], ['⚡', ((s.ex || 0) + (s.supers || 0)) + ''], ['💔', (s.hits || 0) + '']];
      const names = ['Tiempo', 'Derrotados', 'Parrys', 'EX/Súper', 'Golpes'];
      chips.forEach(([ic, v], i) => { const cx = 400 + i * 108, cy = 312; A.panel(ctx, cx, cy, 98, 46, '#fff6e0', 10); A.text(ctx, ic + ' ' + v, cx + 49, cy + 18, 15, A.INK, 'center', false); A.text(ctx, names[i], cx + 49, cy + 36, 10, '#8a5a3a', 'center', false); });
      // consejo
      const tp = this.tip, ty = 370;
      A.panel(ctx, 400, ty, 534, 86, '#2e5e8a', 14);
      ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(436, ty + 43, 24, 0, TAU); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 3; ctx.stroke();
      A.text(ctx, tp.icon, 436, ty + 44, 22, A.INK, 'center', false);
      A.text(ctx, 'CONSEJO: ' + tp.title.toUpperCase(), 472, ty + 18, 14, '#ffd84a', 'left', false);
      A.wrap(ctx, tp.text, 472, ty + 32, 448, 13, '#fff6e0', 16);
      // dato de anatomía (pequeño, abajo a la izquierda)
      const orgKey = L.def.organ, fact = orgKey && CB.anatomyFact(orgKey);
      if (fact && CB.ORGANS[orgKey]) { A.panel(ctx, 24, 470, 340, 54, '#fff6e0', 10); A.wrap(ctx, '💡 ' + CB.ORGANS[orgKey].name + ': ' + fact, 34, 476, 322, 11, A.INK, 13); }
      if (this.t > 1.0) this.menu.draw(ctx);
    }
  }
  CB.DefeatScene = DefeatScene;

  // ---------- Pantalla de desbloqueos ----------
  class UnlockScene {
    constructor(o) { this.o = o; this.t = 0; this.i = 0; this.touch = false; }
    enter() { CB.Audio.sfx('unlock'); }
    adv() { if (this.t < 0.5) return; this.i++; this.t = 0; if (this.i >= this.o.unlocks.length) CB.Engine.go(this.o.next); else CB.Audio.sfx('unlock'); }
    update(dt) { this.t += dt; if (CB.Input.hit('confirm') || CB.Input.hit('back')) this.adv(); }
    onPointer(x, y, type) { if (type === 'down') this.adv(); }
    draw(ctx) {
      const A = CB.Art, u = this.o.unlocks[Math.min(this.i, this.o.unlocks.length - 1)];
      CB.drawMenuBg(ctx, '#2e5e8a', '#3a70a0');
      A.text(ctx, '¡DESBLOQUEADO!', W / 2, 80, 56, '#ffd84a', 'center', A.INK, 'title', 9);
      const k = U.easeOutBack(Math.min(1, this.t * 3));
      ctx.save(); ctx.translate(W / 2, 270); ctx.scale(k, k);
      A.panel(ctx, -300, -120, 600, 240, '#fff6e0', 20);
      if (u.kind === 'skin') { ctx.save(); ctx.translate(-170, 70); ctx.scale(2.2, 2.2); CB.drawCell(ctx, u.skin, 0, 0, { t: CB.time, dir: 1, mood: 'grin', squash: 1 + Math.sin(CB.time * 6) * 0.05 }); ctx.restore(); A.wrap(ctx, (u.skin.special ? '★ ' + u.skin.special.name + '. ' : '') + '⚡ EX: ' + CB.exFor(u.skin).name + ' · ✈ ' + CB.exFor(u.skin).plane, -60, 10, 330, 15, A.INK, 19); }
      else { const icon = { island: '🏝', stage: '📍', enc: '📖', rush: '👑', title: '🏆' }[u.kind] || '★'; A.text(ctx, icon, 0, -30, 60, A.INK, 'center', false); }
      A.text(ctx, u.label, u.kind === 'skin' ? 110 : 0, u.kind === 'skin' ? -60 : 70, u.label.length > 34 ? 18 : 24, '#c8322b', 'center', false);
      ctx.restore();
      A.text(ctx, (this.i + 1) + ' / ' + this.o.unlocks.length + '  ·  Pulsa para continuar', W / 2, H - 50, 18, '#fff6e0');
    }
  }

  // ---------- Tarjeta entre etapas (Boss Rush / COVID) ----------
  class CardScene {
    constructor(o) { this.o = o; this.t = 0; this.touch = false; }
    enter() { CB.Audio.sfx('win'); }
    update(dt) { this.t += dt; if ((this.t > 0.8 && (CB.Input.hit('confirm'))) || this.t > 3.5) { if (!this.gone) { this.gone = true; CB.Engine.go(this.o.next); } } }
    onPointer(x, y, type) { if (type === 'down' && this.t > 0.8 && !this.gone) { this.gone = true; CB.Engine.go(this.o.next); } }
    draw(ctx) {
      const A = CB.Art, o = this.o;
      CB.drawMenuBg(ctx, '#3b2a1e', '#4a3424');
      A.text(ctx, o.title, W / 2, 190, 40, '#ffd84a', 'center', A.INK, 'title', 8);
      A.text(ctx, o.sub, W / 2, 260, 22, '#fff6e0');
      if (o.note) A.wrap(ctx, o.note, W / 2 - 330, 300, 660, 17, '#f3e7cf', 22, 'center');
      A.text(ctx, 'Continúa en ' + Math.max(0, Math.ceil(3.5 - this.t)) + '…', W / 2, 440, 16, '#d9c9a6');
    }
  }
  CB.ResultsScene = ResultsScene; CB.DefeatScene = DefeatScene; CB.UnlockScene = UnlockScene; CB.CardScene = CardScene;
})(window.CB);
