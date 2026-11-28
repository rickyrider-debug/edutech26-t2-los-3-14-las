// Protagonista (neutrófilo) y skins desbloqueables.
// La mayoría son cosméticas (mismas estadísticas). Las marcadas con "special" tienen una habilidad
// inspirada en una función biológica real.
(function (CB) {
  CB.SKINS = [
    { id: 'neutrofilo', planeCol: '#c8322b', name: 'Neutrófilo', body: '#f4ead2', shade: '#dccaa4', nucleus: 'lobed', ncol: '#8f6db5', gran: '#e9d8b0', acc: 'cap', accCol: '#c8322b', shoe: '#7a2416',
      unlock: { type: 'start' }, special: null,
      bio: 'El glóbulo blanco más abundante. Llega primero a una infección, fagocita microbios y puede lanzar redes de ADN (NETs) que los atrapan. Su núcleo tiene varios lóbulos.' },
    { id: 'macrofago', planeCol: '#8a5a3a', name: 'Macrófago', body: '#ecc79b', shade: '#cf9f6c', nucleus: 'kidney', ncol: '#8a5a3a', gran: '#d9a676', acc: 'bowler', accCol: '#3b2a1e', shoe: '#2f2416',
      unlock: { type: 'boss', id: 'b1' }, special: { id: 'phago', name: 'Fagocitosis', desc: 'Tu esquive engulle y destruye a los enemigos pequeños que atraviesa.' },
      bio: 'Célula grande que vive en los tejidos. Engulle (fagocita) microbios y restos celulares y avisa a otras células con señales químicas.' },
    { id: 'linfoT', planeCol: '#4a7bd0', name: 'Linfocito T', body: '#cfe3f2', shade: '#9fc0dc', nucleus: 'big', ncol: '#3d5f8f', gran: null, acc: 'helmet', accCol: '#4a7bd0', shoe: '#22314f',
      unlock: { type: 'levels', n: 4 }, special: null,
      bio: 'Reconoce fragmentos de microbios (antígenos) que le presentan otras células. Los T colaboradores coordinan la defensa y los T citotóxicos eliminan células infectadas.' },
    { id: 'linfoB', planeCol: '#7cb342', name: 'Linfocito B', body: '#e3f0d0', shade: '#b8d39a', nucleus: 'big', ncol: '#4f7a3a', gran: null, acc: 'antibodies', accCol: '#ffd84a', shoe: '#2c4a1e',
      unlock: { type: 'boss', id: 'b2' }, special: { id: 'opson', name: 'Anticuerpos', desc: 'Tus disparos marcan a los enemigos (opsonización): reciben +35% de daño durante 3 s.' },
      bio: 'Produce anticuerpos: proteínas en forma de Y que se pegan a los microbios para neutralizarlos y marcarlos para que otras células los destruyan.' },
    { id: 'nk', planeCol: '#b03a7a', name: 'Célula NK', body: '#f2d4e4', shade: '#d9a3c2', nucleus: 'round', ncol: '#7d3c64', gran: '#b03a7a', acc: 'headband', accCol: '#1a1008', shoe: '#3a1430',
      unlock: { type: 'boss', id: 'b3' }, special: { id: 'perforin', name: 'Perforina', desc: 'Tus gránulos atraviesan a los enemigos y siguen su camino.' },
      bio: 'Linfocito "asesino natural". Detecta células infectadas o tumorales y las destruye con perforina (abre poros) y granzimas.' },
    { id: 'eosinofilo', planeCol: '#e8673a', name: 'Eosinófilo', body: '#f6dcc8', shade: '#e2b293', nucleus: 'bilobed', ncol: '#6b4aa0', gran: '#e8673a', acc: 'beret', accCol: '#b8461f', shoe: '#5a2010',
      unlock: { type: 'atp', cost: 25 }, special: null,
      bio: 'Especialista contra parásitos grandes como los gusanos: libera gránulos tóxicos. También participa en alergias y asma.' },
    { id: 'basofilo', planeCol: '#5e35b1', name: 'Basófilo', body: '#e3dbf2', shade: '#beb0dc', nucleus: 'bilobed', ncol: '#3e2d6b', gran: '#3a2470', acc: 'bowler', accCol: '#3a2470', shoe: '#1d1238',
      unlock: { type: 'atp', cost: 30 }, special: null,
      bio: 'El glóbulo blanco menos abundante. Libera histamina y otras sustancias que participan en la inflamación y en las reacciones alérgicas.' },
    { id: 'monocito', planeCol: '#6a5a8f', name: 'Monocito', body: '#efe3d6', shade: '#d3bfa8', nucleus: 'kidney', ncol: '#6a5a8f', gran: null, acc: 'graduate', accCol: '#1a1008', shoe: '#30243f',
      unlock: { type: 'levels', n: 10 }, special: null,
      bio: 'Viaja por la sangre. Al entrar en los tejidos se transforma en macrófago o en célula dendrítica.' },
    { id: 'dendritica', planeCol: '#e0a526', name: 'Célula dendrítica', body: '#f7e6b8', shade: '#e0c47c', nucleus: 'round', ncol: '#8a6d1a', gran: null, acc: 'arms', accCol: '#e0c47c', shoe: '#4a3a10',
      unlock: { type: 'atp', cost: 40 }, special: null,
      bio: 'Mensajera del sistema inmune: captura antígenos en los tejidos y viaja a los ganglios linfáticos para presentárselos a los linfocitos T.' },
    { id: 'mastocito', planeCol: '#e85a8a', name: 'Mastocito', body: '#f4d6d6', shade: '#dba8a8', nucleus: 'round', ncol: '#7a2f45', gran: '#7a2f45', acc: 'bow', accCol: '#e85a8a', shoe: '#4a1424',
      unlock: { type: 'boss', id: 'b5' }, special: null,
      bio: 'Vive en piel, pulmones e intestino. Sus gránulos llenos de histamina provocan la reacción alérgica y ayudan a alertar contra parásitos.' },
    { id: 'plasmatica', planeCol: '#43a047', name: 'Célula plasmática', body: '#e0eed8', shade: '#b5cf9f', nucleus: 'eccentric', ncol: '#3e5f2b', gran: null, acc: 'antibodies', accCol: '#9fd36a', shoe: '#22361a',
      unlock: { type: 'boss', id: 'b7' }, special: null,
      bio: 'Es un linfocito B maduro convertido en "fábrica" de anticuerpos: puede producir miles por segundo.' },
    { id: 'tmemoria', planeCol: '#22314f', name: 'Linfocito T de memoria', body: '#d6e6f7', shade: '#a6c3e3', nucleus: 'big', ncol: '#2b4a7a', gran: null, acc: 'tophat', accCol: '#22314f', shoe: '#15203a',
      unlock: { type: 'boss', id: 'b10' }, special: { id: 'memory', name: 'Memoria inmunológica', desc: 'En etapas que ya superaste empiezas con 2 cartas de habilidad llenas.' },
      bio: 'Recuerda a un microbio que ya enfrentó y responde más rápido y más fuerte si vuelve a aparecer. Es la base de las vacunas.' },
    // ---- Personajes que solo se consiguen rescatándolos en los niveles «Run and Save» ----
    { id: 'plaqueta', planeCol: '#d9822b', name: 'Plaqueta', body: '#f6d3a8', shade: '#e0ad75', nucleus: 'none', ncol: '#b0703a', gran: '#b0703a', acc: 'bandage', accCol: '#f3dcbc', shoe: '#6b3d1f',
      unlock: { type: 'save', id: 'rs1' }, special: { id: 'clot', name: 'Tapón', desc: 'La primera vez que caes a un foso en cada nivel no pierdes vida: ¡tapas el agujero!' },
      bio: 'No es una célula completa: es un fragmento sin núcleo que se desprende de los megacariocitos de la médula ósea. Tapa las heridas formando un tapón, ayuda a crear el coágulo y también libera sustancias que avisan al sistema inmune.' },
    { id: 'treg', planeCol: '#2f6f8f', name: 'Linfocito T regulador', body: '#d4ecef', shade: '#9fcbd2', nucleus: 'big', ncol: '#2f5f6f', gran: null, acc: 'kepi', accCol: '#2f6f8f', shoe: '#173640',
      unlock: { type: 'save', id: 'rs2' }, special: null,
      bio: 'El «árbitro» del sistema inmune: frena las respuestas exageradas y evita que las defensas ataquen al propio cuerpo (tolerancia). Cuando faltan o fallan, aparecen enfermedades autoinmunes.' },
    { id: 'kupffer', planeCol: '#7a4a2a', name: 'Célula de Kupffer', body: '#e9c39a', shade: '#c99466', nucleus: 'kidney', ncol: '#6b3f22', gran: '#c27a4a', acc: 'safari', accCol: '#c9a86a', shoe: '#3a2414',
      unlock: { type: 'save', id: 'rs3' }, special: { id: 'phago', name: 'Filtro', desc: 'Como todo macrófago, tu esquive engulle y destruye a los enemigos pequeños que atraviesa.' },
      bio: 'Macrófago que vive dentro del hígado, en los sinusoides. Filtra la sangre que llega desde el intestino y se come bacterias, restos y glóbulos rojos viejos.' },
    { id: 'microglia', planeCol: '#7d5ba6', name: 'Microglía', body: '#e8dcf2', shade: '#c4aedc', nucleus: 'eccentric', ncol: '#5a3f80', gran: null, acc: 'arms', accCol: '#c4aedc', shoe: '#2e2140',
      unlock: { type: 'save', id: 'rs4' }, special: null,
      bio: 'La célula inmune del cerebro y la médula espinal. Con sus finas ramificaciones vigila sin parar, se come restos y microbios y «poda» conexiones entre neuronas que ya no se usan.' }
  ];
  CB.skinById = (id) => CB.SKINS.find((s) => s.id === id) || CB.SKINS[0];

  CB.unlockText = (u) => {
    if (u.type === 'start') return 'Disponible desde el inicio';
    if (u.type === 'levels') return `Supera ${u.n} niveles`;
    if (u.type === 'atp') return `Cuesta ${u.cost} ATP`;
    if (u.type === 'boss') { const b = CB.BOSSES && CB.BOSSES[u.id]; return 'Derrota a ' + (b ? b.name : 'un jefe'); }
    if (u.type === 'save') { const d = CB.stageById && CB.stageById(u.id), isl = CB.islandOf && CB.islandOf(u.id); return 'Run and Save · ' + (isl ? isl.name : '') + (d ? '' : ''); }
    return '';
  };

  // Desbloqueos automáticos (niveles/jefes). Devuelve las skins nuevas.
  CB.checkSkinUnlocks = () => {
    const S = CB.Save, got = [];
    for (const sk of CB.SKINS) {
      if (S.hasSkin(sk.id)) continue;
      const u = sk.unlock;
      if ((u.type === 'levels' && S.clearedCount() >= u.n) || ((u.type === 'boss' || u.type === 'save') && S.isCleared(u.id))) {
        S.data.skins.push(sk.id); got.push(sk);
      }
    }
    if (got.length) S.save();
    return got;
  };

  // ---------- Dibujo de la célula protagonista ----------
  // pose: { t, dir, run, ph (fase de zancada), air, vy, duck, aimX, aimY, mood, squash, lean, spin, parry, skid, shootT, blink }
  CB.drawCell = function (ctx, skin, x, y, pose) {
    const A = CB.Art, INK = A.INK, t = pose.t || 0, dir = pose.dir || 1;
    const sq = pose.squash || 1;
    const duck = pose.duck;
    const bodyR = 21;
    const run = !!pose.run && !pose.air && !duck;
    const ph = pose.ph != null ? pose.ph : t * 12;
    const s1 = Math.sin(ph), c1 = Math.cos(ph);
    const rising = pose.air && (pose.vy || 0) < -120, falling = pose.air && !rising;

    ctx.save();
    // Inclinación desde los pies (correr, esquivar, derrapar)
    if (pose.lean) { ctx.translate(x, y); ctx.rotate(pose.lean); ctx.translate(-x, -y); }
    // Tambaleo al recibir daño
    if (pose.hurt) { ctx.translate(x, y - 30); ctx.rotate(Math.sin(t * 28) * 0.11 * pose.hurt - (pose.dir || 1) * 0.12 * pose.hurt); ctx.translate(-x, -(y - 30)); } // tambaleo suave (antes muy brusco)
    // Giro completo (parry)
    if (pose.spin) { ctx.translate(x, y - 32); ctx.rotate(pose.spin); ctx.translate(-x, -(y - 32)); }

    // Altura del cuerpo: rebote al correr, respiración en reposo
    let by = y - (duck ? 22 : 46);
    if (run) by -= Math.abs(c1) * 4 - 1;
    else if (!pose.air && !duck) by += Math.sin(t * 3.2) * 1.4;
    const sx = 1 / Math.sqrt(sq), sy = sq;
    const hipY = by + bodyR * 0.62 * sy;

    // ----- Piernas (tubos) y zapatos -----
    const legCol = skin.shade;
    if (duck) {
      A.hose(ctx, x - 7, hipY - 2, x - 13, y - 4, -4, 5, legCol); A.hose(ctx, x + 7, hipY - 2, x + 13, y - 4, 4, 5, legCol);
      A.shoe(ctx, x - 13, y, dir, skin.shoe); A.shoe(ctx, x + 13, y, dir, skin.shoe);
    } else {
      let f1x, f1y, f2x, f2y, k1 = 7, k2 = 7;
      if (run) {
        // zancada: un pie adelante mientras el otro empuja atrás; el que va por el aire se levanta
        f1x = x + s1 * 15 * dir; f2x = x - s1 * 15 * dir;
        f1y = y - Math.max(0, c1) * 10; f2y = y - Math.max(0, -c1) * 10;
        k1 = 9 + Math.max(0, c1) * 6; k2 = 9 + Math.max(0, -c1) * 6;
      } else if (rising) {
        // rodillas recogidas
        f1x = x - 4 + dir * 6; f1y = y - 16; f2x = x + 8 + dir * 4; f2y = y - 9; k1 = 14; k2 = 12;
      } else if (falling) {
        // piernas abiertas que se agitan
        const w = Math.sin(t * 22) * 3;
        f1x = x - 12; f1y = y + 1 + w; f2x = x + 12; f2y = y - 3 - w; k1 = 4; k2 = 4;
      } else if (pose.skid) {
        f1x = x + dir * 16; f1y = y; f2x = x - dir * 4; f2y = y; k1 = -6; k2 = 6;
      } else {
        // reposo: pies separados, leve balanceo
        f1x = x - 9; f2x = x + 9; f1y = f2y = y; k1 = 6; k2 = 6;
      }
      // pierna trasera primero
      const back = dir > 0 ? [[x - 6, f1x, f1y, k1], [x + 6, f2x, f2y, k2]] : [[x + 6, f2x, f2y, k2], [x - 6, f1x, f1y, k1]];
      for (const [hx, fx, fy, k] of back) { A.hose(ctx, hx, hipY, fx, fy - 5, k * dir, 5, legCol); A.shoe(ctx, fx, fy, dir, skin.shoe); }
    }

    // ----- Brazo trasero -----
    const shoulderY = by + 3;
    let bhx, bhy;
    if (pose.hurt) { bhx = x - dir * 24; bhy = shoulderY - 18 + Math.sin(t * 30) * 5; }
    else if (run) { bhx = x - dir * 22 - s1 * 10 * dir; bhy = shoulderY + 14 - Math.abs(s1) * 4; }
    else if (falling) { bhx = x - dir * 26; bhy = shoulderY - 16 + Math.sin(t * 25) * 4; }
    else if (rising) { bhx = x - dir * 24; bhy = shoulderY - 6; }
    else { bhx = x - dir * 25; bhy = shoulderY + 15 + Math.sin(t * 3.2) * 2; }
    A.hose(ctx, x - dir * 14, shoulderY, bhx, bhy, -8 * dir, 5, skin.shade);
    A.glove(ctx, bhx - dir * 1, bhy + 2, 6.5, dir > 0 ? Math.PI : 0, '#fff', true);

    // Prolongaciones de célula dendrítica
    if (skin.acc === 'arms') {
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i - 2.5) * 0.55 + Math.sin(t * 3 + i) * 0.1;
        const x1 = x + Math.cos(a) * bodyR * 0.8, y1 = by + Math.sin(a) * bodyR * 0.8, x2 = x + Math.cos(a) * (bodyR + 15), y2 = by + Math.sin(a) * (bodyR + 15);
        ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = skin.accCol; ctx.lineWidth = 4; ctx.stroke();
      }
    }

    // ----- Cuerpo celular -----
    ctx.save(); ctx.translate(x, by); ctx.scale(sx, sy);
    A.blob(ctx, 0, 0, bodyR, bodyR, t, pose.parry ? '#ffd1e6' : (pose.hurt && Math.floor(t * 10) % 2 ? '#ff8f8f' : skin.body), skin.id === 'macrofago' ? 0.12 : 0.05, skin.id === 'macrofago' ? 5 : 9);
    if (skin.gran) {
      ctx.fillStyle = skin.gran;
      for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 6 + (i % 3) * 4.5; ctx.beginPath(); ctx.arc(Math.cos(a) * r - dir * 3, Math.sin(a) * r + 6, 1.8, 0, 6.28); ctx.fill(); }
    }
    ctx.globalAlpha = 0.55; ctx.fillStyle = skin.ncol;
    const nx = -dir * 7, ny = 8;
    switch (skin.nucleus) {
      case 'lobed': for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(nx - 6 + i * 6, ny + (i % 2) * 3, 3.6, 0, 6.28); ctx.fill(); } ctx.fillRect(nx - 6, ny, 12, 2); break;
      case 'bilobed': ctx.beginPath(); ctx.arc(nx - 4, ny, 4.2, 0, 6.28); ctx.arc(nx + 4, ny + 1, 4.2, 0, 6.28); ctx.fill(); break;
      case 'kidney': ctx.beginPath(); ctx.ellipse(nx, ny, 8, 5, 0.2, 0, 6.28); ctx.fill(); ctx.globalAlpha = 1; ctx.fillStyle = skin.body; ctx.beginPath(); ctx.arc(nx + 2, ny - 4, 3.5, 0, 6.28); ctx.fill(); break;
      case 'big': ctx.beginPath(); ctx.arc(nx + dir * 2, ny - 2, 9, 0, 6.28); ctx.fill(); break;
      case 'eccentric': ctx.beginPath(); ctx.arc(nx - dir * 4, ny + 2, 6, 0, 6.28); ctx.fill(); break;
      case 'none': break; // plaqueta: fragmento sin núcleo
      default: ctx.beginPath(); ctx.arc(nx, ny, 5.5, 0, 6.28); ctx.fill();
    }
    ctx.globalAlpha = 1;
    A.shine(ctx, 0, 0, bodyR);
    let mood = pose.mood || 'happy';
    if (pose.parry) mood = 'grin';
    else if (pose.hurt) mood = pose.hurt > 0.5 ? 'dizzy' : 'hurt';
    else if (falling && mood === 'happy') mood = 'scared';
    A.face(ctx, dir * 6, -4, 20, { mood, lx: dir * 0.8 + (pose.aimX || 0) * 0.2, ly: falling ? 0.6 : (pose.aimY || 0), blink: pose.blink });
    ctx.restore();

    // ----- Accesorios -----
    const hy = by - bodyR * sy + 3;
    const hatBob = run ? -Math.abs(c1) * 2 : (rising ? 3 : 0);
    if (skin.acc === 'antibodies') {
      for (let i = -1; i <= 1; i++) {
        const ax = x + i * 11, ay = hy + Math.abs(i) * 4;
        ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax, ay - 8); ctx.moveTo(ax, ay - 8); ctx.lineTo(ax - 5, ay - 14); ctx.moveTo(ax, ay - 8); ctx.lineTo(ax + 5, ay - 14); ctx.stroke();
        ctx.strokeStyle = skin.accCol; ctx.lineWidth = 2.5; ctx.stroke();
      }
    } else if (skin.acc && skin.acc !== 'arms') {
      A.hat(ctx, skin.acc, x - dir * 2, hy + 2 + hatBob, 22, skin.accCol, t);
    }

    // ----- Brazo delantero (apunta con el dedo, o palmada en el parry) -----
    let ax = pose.aimX == null ? dir : pose.aimX, ay = pose.aimY || 0;
    if (pose.parry) { ax = dir * 0.35; ay = -1; }
    const al = Math.hypot(ax, ay) || 1;
    const sxp = x + dir * 12, syp = shoulderY + (duck ? 4 : 6);
    const reach = pose.parry ? 24 : 18;
    const recoil = pose.shootT > 0 ? -3 : 0;
    const hx = sxp + ax / al * (reach + recoil), hyp = syp + ay / al * (reach + recoil) + (pose.shootT > 0 ? 0 : 2);
    A.hose(ctx, sxp, syp, hx, hyp, 5 * dir, 5, skin.shade);
    if (pose.parry) {
      // mano abierta con los dedos separados
      ctx.save(); ctx.translate(hx, hyp); ctx.rotate(Math.atan2(ay, ax) + Math.PI / 2);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      for (let i = -1.5; i <= 1.5; i++) { ctx.beginPath(); ctx.ellipse(i * 4.5, -9, 2.6, 6, i * 0.15, 0, 6.28); ctx.fill(); ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(0, 0, 8, 7.5, 0, 0, 6.28); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else A.glove(ctx, hx, hyp, 7, Math.atan2(ay, ax), '#fff');
    ctx.restore();
    return { gunX: hx + ax / al * 12, gunY: hyp + ay / al * 12 };
  };
})(window.CB);
