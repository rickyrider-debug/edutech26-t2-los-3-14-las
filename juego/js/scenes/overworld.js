// MUNDO 2.5D DE CADA ISLA
// Cada isla es el cuerpo de una persona tumbada en el mar de plasma. El protagonista camina libremente por ella:
// cada enfermedad, jefe o ruta de vuelo es un lugar al que se llega caminando. Hay habitantes que hablan,
// cristales de ATP escondidos, un objetivo con flecha y un minimapa.
// Todo se construye automáticamente a partir de los datos de la isla (world.js), así que añadir islas o
// niveles nuevos no requiere dibujar mapas a mano.
(function (CB) {
  const U = CB.U, W = CB.W, H = CB.H, TAU = Math.PI * 2;
  const TOP = 260;
  const MK = 1 / 8; // resolución de la máscara de tierra

  // Decoración según el escenario del órgano más cercano
  const DECOR_BY_THEME = { mucosa: 'cilia', teeth: 'tooth', eye: 'lash', ear: 'shell', lymph: 'node', lung: 'grape', alveoli: 'grape', heart: 'muscle', neuron: 'neuron', brain: 'neuron', gut: 'villus', liver: 'lobule', pancreas: 'lobule', kidney: 'bean', bladder: 'bean', blood: 'rbcpond', skin: 'hair', marrow: 'bone' };

  // Habitantes de cada isla (aspecto tomado de las skins)
  const NPCS = [
    { id: 'guia', name: 'Mónica la Monocito', skin: 'monocito', role: 'guide' },
    { id: 'profe', name: 'Profesora Eosina', skin: 'eosinofilo', role: 'anatomy' },
    { id: 'sarge', name: 'Sargento Basilio', skin: 'basofilo', role: 'tips' },
    { id: 'rojelio', name: 'Rojelio, glóbulo rojo', skin: null, role: 'blood' }
  ];

  // ---------- Construcción del mundo (se guarda en caché por isla) ----------
  function buildWorld(isl) {
    const rng = U.rng(U.hash('isla' + isl.id) + 3);
    // el tamaño del cuerpo crece con el número de etapas, para que cada isla tenga espacio para explorar
    const BODY_H = isl.bodyH || Math.round(Math.max(2600, 1700 + isl.order.length * 100)), WORLD_W = Math.round(BODY_H * 0.62), CX = WORLD_W / 2, WORLD_H = TOP + BODY_H + 320;
    // máscara de tierra a baja resolución
    const mw = Math.ceil(WORLD_W * MK), mh = Math.ceil(WORLD_H * MK);
    const mc = document.createElement('canvas'); mc.width = mw; mc.height = mh;
    const mx = mc.getContext('2d');
    CB.drawBody(mx, CX * MK, TOP * MK, BODY_H * MK, '#fff', { sand: '#fff' });
    const data = mx.getImageData(0, 0, mw, mh).data, land = new Uint8Array(mw * mh);
    for (let i = 0; i < mw * mh; i++) land[i] = data[i * 4 + 3] > 120 ? 1 : 0;
    const landAt = (x, y) => { const ix = Math.floor(x * MK), iy = Math.floor(y * MK); return ix >= 0 && iy >= 0 && ix < mw && iy < mh && land[iy * mw + ix] === 1; };
    const organPos = (k) => { const o = CB.ORGANS[k] || CB.ORGANS.pulmon; return { x: CX + o.pos[0] * BODY_H, y: TOP + o.pos[1] * BODY_H }; };

    // lugares (niveles, jefes, rutas)
    const sites = isl.order.map((id, idx) => {
      const d = CB.stageById(id), p = organPos(d.mapOrgan || d.organ);
      return { id, d, idx, x: p.x + (rng() - 0.5) * 30, y: p.y + (rng() - 0.5) * 30, kind: d.kind, organ: d.mapOrgan || d.organ, r: d.kind === 'boss' ? 70 : 55 };
    });
    const project = (p) => { for (let i = 0; i < 80 && !(landAt(p.x, p.y) && landAt(p.x, p.y + 50) && landAt(p.x - 40, p.y) && landAt(p.x + 40, p.y)); i++) { const dx = CX - p.x; if (Math.abs(dx) > 12) p.x += Math.sign(dx) * 12; else p.y += Math.sign(TOP + BODY_H * 0.35 - p.y) * 12; } };
    for (let it = 0; it < 140; it++) {
      for (let i = 0; i < sites.length; i++) for (let j = i + 1; j < sites.length; j++) {
        const a = sites[i], b = sites[j]; let dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy);
        const min = (a.kind === 'boss' || b.kind === 'boss') ? 230 : 180;
        if (dd < min) { if (dd < 0.01) { dx = Math.cos(i * 7 + j); dy = Math.sin(i * 7 + j); dd = 1; } const push = (min - dd) / 2; a.x -= dx / dd * push; a.y -= dy / dd * push; b.x += dx / dd * push; b.y += dy / dd * push; }
      }
      if (it % 10 === 9) sites.forEach(project);
    }
    sites.forEach(project);
    const dock = { x: CX, y: TOP + BODY_H * 1.035, kind: 'dock', r: 60 };
    // Coliseo del Boss Rush (sobre la cabeza)
    const rush = isl.id >= 1 && isl.id <= 4 ? { x: CX, y: TOP - 40, kind: 'rush', r: 70 } : null;
    // Farmacia (islas 1–4): junto al muelle, para comprar antes de entrar
    let shop = null;
    if (isl.id >= 1 && isl.id <= 4) {
      shop = { x: CX + 170, y: TOP + BODY_H * 0.9, kind: 'shop', r: 60 };
      for (let it = 0; it < 60; it++) { for (const s2 of sites) { const dx = shop.x - s2.x, dy = shop.y - s2.y, dd = Math.hypot(dx, dy) || 1; if (dd < 170) { shop.x += dx / dd * (170 - dd) * 0.5; shop.y += dy / dd * (170 - dd) * 0.5; } } project(shop); }
    }

    // red de caminos: árbol de expansión mínima desde el muelle (rutas cortas, legibles y sin enredos)
    const nodes = [dock].concat(sites, rush ? [rush] : [], shop ? [shop] : []);
    const inT = [true].concat(nodes.slice(1).map(() => false)), edges = [];
    for (let k = 1; k < nodes.length; k++) {
      let best = null, bd = 1e18;
      for (let i = 0; i < nodes.length; i++) if (inT[i]) for (let j = 0; j < nodes.length; j++) if (!inT[j]) {
        // cruzar el mar cuesta más: los puentes solo aparecen cuando hacen falta
        const A = nodes[i], B = nodes[j]; let d = Math.hypot(A.x - B.x, A.y - B.y), sea = 0;
        for (let q = 1; q < 8; q++) if (!landAt(U.lerp(A.x, B.x, q / 8), U.lerp(A.y, B.y, q / 8))) sea++;
        d *= 1 + sea * 0.35; if (d < bd) { bd = d; best = [i, j]; }
      }
      inT[best[1]] = true; edges.push(best);
    }
    const roads = edges.map(([i, j], e) => {
      const A = nodes[i], B = nodes[j], len = Math.hypot(B.x - A.x, B.y - A.y), steps = Math.max(3, Math.ceil(len / 22));
      const bow = (rng() - 0.5) * 0.3 * len, nx = -(B.y - A.y) / (len || 1), ny = (B.x - A.x) / (len || 1);
      const pts = [];
      for (let k = 0; k <= steps; k++) { const t = k / steps, b2 = 4 * t * (1 - t) * bow, pt = { x: U.lerp(A.x, B.x, t) + nx * b2, y: U.lerp(A.y, B.y, t) + ny * b2 + (A.kind === 'dock' || B.kind === 'dock' ? 0 : 0) }; pt.bridge = !landAt(pt.x, pt.y); pts.push(pt); }
      return pts;
    });
    const path = [].concat(...roads);
    // punto de llegada al bajar del barco: sobre el camino que sale del muelle
    const dockRoad = roads.find((r) => Math.hypot(r[0].x - dock.x, r[0].y - dock.y) < 1) || roads[0];
    const spawn = dockRoad.find((q) => Math.hypot(q.x - dock.x, q.y - dock.y) > 80) || dockRoad[dockRoad.length - 1];

    const nearPath = (x, y, d) => { for (const p of path) if (Math.abs(p.x - x) < d && Math.abs(p.y - y) < d && Math.hypot(p.x - x, p.y - y) < d) return true; return false; };
    const walkable = (x, y) => landAt(x, y) || nearPath(x, y, 42);
    const farFrom = (x, y, d) => !sites.some((s) => Math.hypot(s.x - x, s.y - y) < d) && Math.hypot(dock.x - x, dock.y - y) > d;
    const nearestTheme = (x, y) => { let best = 'skin', bd = 1e9; for (const k in CB.ORGANS) { const p = organPos(k), dd = (p.x - x) ** 2 + (p.y - y) ** 2; if (dd < bd) { bd = dd; best = CB.ORGANS[k].theme; } } return best; };

    // decoración
    const decor = [];
    const maxDecor = Math.round(45 * (BODY_H / 1000) ** 2);
    for (let tries = 0; tries < maxDecor * 6 && decor.length < maxDecor; tries++) {
      const x = 120 + rng() * (WORLD_W - 240), y = TOP - 100 + rng() * (BODY_H + 160);
      if (!landAt(x, y) || nearPath(x, y, 75) || !farFrom(x, y, 120)) continue;
      const th = nearestTheme(x, y);
      decor.push({ x, y, kind: rng() < 0.18 ? (rng() < 0.5 ? 'rock' : 'cellbush') : (DECOR_BY_THEME[th] || 'hair'), s: 0.75 + rng() * 0.6, ph: rng() * 6, col: (CB.THEMES[th] || CB.THEMES.skin).mid, col2: (CB.THEMES[th] || CB.THEMES.skin).top });
    }
    // zonas de órganos (biomas) usados en esta isla
    const organs = [...new Set(sites.map((s) => s.organ))];
    const biomes = organs.map((k) => { const p = organPos(k), th = CB.THEMES[CB.ORGANS[k].theme] || CB.THEMES.skin; return { k, x: p.x, y: p.y, r: 150, col: th.top, col2: th.ground, name: CB.ORGANS[k].name }; });
    // habitantes
    const npcs = NPCS.map((n, i) => {
      let at = i === 0 ? { x: dock.x + 90, y: dock.y - 90 } : path[Math.floor(path.length * (0.18 + i * 0.22))] || dock;
      const p = { x: at.x + (i === 0 ? 0 : 70 * (i % 2 ? 1 : -1)), y: at.y + 20 };
      if (!walkable(p.x, p.y)) { p.x = at.x; p.y = at.y; }
      return Object.assign({}, n, { x: p.x, y: p.y, hx: p.x, hy: p.y, t: rng() * 6, dir: 1 });
    });
    // cristales de ATP escondidos
    const crystals = [];
    for (let tries = 0; tries < 2000 && crystals.length < 5; tries++) {
      const x = 120 + rng() * (WORLD_W - 240), y = TOP - 60 + rng() * (BODY_H + 100);
      if (!landAt(x, y) || nearPath(x, y, 160) || !farFrom(x, y, 200) || crystals.some((c) => Math.hypot(c.x - x, c.y - y) < 300)) continue;
      crystals.push({ id: 'ow' + isl.id + '_c' + crystals.length, x, y });
    }
    // minimapa pre-dibujado
    const mm = document.createElement('canvas'); mm.width = 150; mm.height = 165;
    const mmx = mm.getContext('2d'), mk = Math.min(150 / WORLD_W, 165 / WORLD_H), mox = (150 - WORLD_W * mk) / 2, moy = (165 - WORLD_H * mk) / 2;
    mmx.fillStyle = 'rgba(79,142,163,0.9)'; mmx.fillRect(0, 0, 150, 165);
    CB.drawBody(mmx, CX * mk + mox, TOP * mk + moy, BODY_H * mk, isl.col || '#e8b49a', { sand: '#f0d9a0' });
    return { BODY_H, CX, WORLD_W, WORLD_H, mox, moy, roads, spawn: { x: spawn.x, y: spawn.y }, sites, dock, rush, shop, path, decor, biomes, npcs, crystals, landAt, walkable, mm, mk };
  }

  // ---------- Dibujo de lugares ----------
  function drawSite(ctx, s, t, state, near) {
    const A = CB.Art, INK = A.INK, x = s.x, y = s.y;
    // sombra
    ctx.fillStyle = 'rgba(30,10,5,0.28)'; ctx.beginPath(); ctx.ellipse(x, y + 4, s.r * 1.1, s.r * 0.32, 0, 0, TAU); ctx.fill();
    ctx.save();
    if (state === 'locked') ctx.globalAlpha = 0.6;
    // plataforma de piedra
    ctx.fillStyle = '#cdb89a'; ctx.beginPath(); ctx.ellipse(x, y, s.r * 0.95, s.r * 0.3, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#a8916f'; ctx.beginPath(); ctx.ellipse(x, y + 6, s.r * 0.95, s.r * 0.3, 0, 0, Math.PI); ctx.fill(); ctx.stroke();
    if (s.kind === 'lesson' || (s.d && s.d.exam)) {
      // escuela de la Academia (o el aula del examen final)
      const exam = s.d.exam, dy = y - 8, wall = state === 'locked' ? '#b8ad9c' : exam ? '#c8322b' : '#f3dcbc', roof = state === 'locked' ? '#8a8073' : exam ? '#5a2a2a' : '#2e5e8a';
      ctx.fillStyle = wall; ctx.fillRect(x - 44, dy - 70, 88, 70); A.volume(ctx, x, dy - 40, 50, 0.6); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.strokeRect(x - 44, dy - 70, 88, 70);
      ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(x - 56, dy - 66); ctx.lineTo(x, dy - 118); ctx.lineTo(x + 56, dy - 66); ctx.closePath(); ctx.fill(); ctx.stroke();
      // campanario con campana que se balancea
      ctx.fillStyle = wall; ctx.fillRect(x - 12, dy - 140, 24, 26); ctx.strokeRect(x - 12, dy - 140, 24, 26);
      ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(x - 18, dy - 138); ctx.lineTo(x, dy - 160); ctx.lineTo(x + 18, dy - 138); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.translate(x, dy - 136); ctx.rotate(state === 'next' ? Math.sin(t * 8) * 0.5 : 0); ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.moveTo(-7, 14); ctx.quadraticCurveTo(-7, 2, 0, 2); ctx.quadraticCurveTo(7, 2, 7, 14); ctx.closePath(); ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
      // puerta y pizarra con el número
      ctx.fillStyle = '#6b3d1f'; ctx.fillRect(x - 12, dy - 34, 24, 34); ctx.strokeRect(x - 12, dy - 34, 24, 34);
      ctx.fillStyle = '#2f4f3a'; ctx.fillRect(x + 18, dy - 58, 22, 18); ctx.strokeRect(x + 18, dy - 58, 22, 18);
      A.text(ctx, String(s.d.n || ''), x + 29, dy - 48, 12, '#fff', 'center', false);
      ctx.fillStyle = '#fff6c8'; ctx.fillRect(x - 38, dy - 58, 18, 16); ctx.strokeRect(x - 38, dy - 58, 18, 16);
      if (exam) { A.panel(ctx, x - 40, dy - 98, 80, 20, '#fff6e0', 6); A.text(ctx, 'EXAMEN', x, dy - 88, 12, '#c8322b', 'center', false); }
      else A.hat(ctx, 'graduate', x - 30, dy - 70, 22);
    } else if (s.kind === 'level') {
      const cat = CB.CATS[s.d.cat] || CB.CATS.viral, col = state === 'locked' ? '#9a8f80' : cat.col;
      const dy = y - 10, R = 40;
      // cúpula
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, dy - R * 0.6, R, R * 1.05, 0, Math.PI, TAU); ctx.lineTo(x + R, dy); ctx.lineTo(x - R, dy); ctx.closePath(); ctx.fill(); A.volume(ctx, x, dy - R * 0.7, R); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke();
      // techo según el tipo de enfermedad
      const top = dy - R * 1.65;
      switch (s.d.cat) {
        case 'viral': A.spikes(ctx, x, dy - R * 0.62, R * 0.95, 8, 10, t * 0.3, INK, '#fff6e0'); break;
        case 'bacterial': ctx.fillStyle = col; A.roundRect(ctx, x - 26, top - 6, 52, 22, 11); ctx.fill(); ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); for (let k = 0; k < 5; k++) ctx.lineTo(x + 26 + k * 6, top + 5 + Math.sin(t * 8 + k) * 4); ctx.stroke(); break;
        case 'fungal': ctx.fillStyle = '#b5a642'; ctx.beginPath(); ctx.ellipse(x, top + 8, 50, 26, 0, Math.PI, TAU); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff6e0'; for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.arc(x + k * 22, top - 4 + Math.abs(k) * 6, 5, 0, TAU); ctx.fill(); } break;
        case 'parasitic': ctx.fillStyle = '#b07cc6'; ctx.beginPath(); ctx.moveTo(x, top - 26); ctx.quadraticCurveTo(x + 26, top + 6, x, top + 14); ctx.quadraticCurveTo(x - 26, top + 6, x, top - 26); ctx.fill(); ctx.stroke(); break;
        case 'tumor': for (const k of [-1, 0, 1]) A.blob(ctx, x + k * 18, top + 4 - (k === 0 ? 10 : 0), 16, 14, t + k, '#bb8fce', 0.1); break;
        case 'autoimmune': for (const k of [-1, 0, 1]) { ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + k * 18, top + 14); ctx.lineTo(x + k * 18, top); ctx.lineTo(x + k * 18 - 7, top - 10); ctx.moveTo(x + k * 18, top); ctx.lineTo(x + k * 18 + 7, top - 10); ctx.stroke(); ctx.strokeStyle = '#f7dc6f'; ctx.lineWidth = 3; ctx.stroke(); } break;
        case 'neuro': ctx.strokeStyle = '#aab7b8'; ctx.lineWidth = 4; ctx.beginPath(); for (let k = 0; k < 24; k++) { const a = k * 0.8 + t; ctx.lineTo(x + Math.cos(a) * (10 + k), top + 4 + Math.sin(a) * 10); } ctx.stroke(); break;
        case 'organ': ctx.fillStyle = '#8d6e63'; for (let k = 0; k < 3; k++) { ctx.fillRect(x - 20 + k * 4, top + 4 - k * 10, 40 - k * 8, 10); ctx.strokeRect(x - 20 + k * 4, top + 4 - k * 10, 40 - k * 8, 10); } break;
        case 'inflammatory': A.star(ctx, x, top + 2, 22, 11, 6, '#f39c12'); break;
        case 'hematologic': for (let k = 0; k < 3; k++) { ctx.fillStyle = '#d64541'; ctx.beginPath(); ctx.ellipse(x, top + 12 - k * 9, 22 - k * 3, 7, 0, 0, TAU); ctx.fill(); ctx.stroke(); } break;
      }
      // puerta y ventana
      ctx.fillStyle = '#2b1a10'; ctx.beginPath(); ctx.ellipse(x, dy, 14, 24, 0, Math.PI, TAU); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = state === 'locked' ? '#555' : '#fff6c8'; ctx.beginPath(); ctx.arc(x + 22, dy - 30, 6, 0, TAU); ctx.fill(); ctx.stroke();
      // letrero con el número
      ctx.fillStyle = '#6b3d1f'; ctx.fillRect(x - 54, dy - 20, 4, 26);
      A.panel(ctx, x - 70, dy - 34, 34, 22, '#fff6e0', 6); A.text(ctx, String((s.d && s.levelNum) || ''), x - 53, dy - 22, 13, INK, 'center', false);
    } else if (s.kind === 'boss') {
      const col = state === 'locked' ? '#7f7a72' : '#5b4a3a', dy = y - 8;
      ctx.fillStyle = col; A.roundRect(ctx, x - 46, dy - 120, 92, 120, 10); ctx.fill(); A.volume(ctx, x, dy - 70, 60, 0.8); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke();
      for (let k = 0; k < 4; k++) { ctx.fillStyle = col; ctx.fillRect(x - 46 + k * 26, dy - 134, 16, 16); ctx.strokeRect(x - 46 + k * 26, dy - 134, 16, 16); }
      const cat = CB.CATS[s.d.cat] || CB.CATS.viral;
      const look = CB.ENEMY_TYPES[(CB.ENEMY_POOLS[s.d.cat] || CB.ENEMY_POOLS.viral).ground[0]].look;
      CB.drawLook(ctx, look, x, dy - 66, 26, t, state === 'locked' ? '#9a8f80' : cat.col, { mood: 'angry', legs: false, noLegs: true });
      ctx.fillStyle = '#2b1a10'; ctx.beginPath(); ctx.ellipse(x, dy, 18, 26, 0, Math.PI, TAU); ctx.closePath(); ctx.fill(); ctx.stroke();
      // bandera con calavera
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 40, dy - 134); ctx.lineTo(x + 40, dy - 178); ctx.stroke();
      ctx.fillStyle = '#c8322b'; ctx.beginPath(); ctx.moveTo(x + 40, dy - 178); ctx.quadraticCurveTo(x + 62, dy - 172 + Math.sin(t * 5) * 4, x + 76, dy - 168); ctx.lineTo(x + 40, dy - 156); ctx.fill(); ctx.stroke();
      A.text(ctx, '☠', x + 54, dy - 166, 12, '#fff', 'center', false);
    } else if (s.kind === 'save') {
      // torre-prisión con el personaje a rescatar asomado tras los barrotes (Run and Save)
      const dy = y - 8, wall = state === 'locked' ? '#9a8f80' : '#7a6a5a', freed = state === 'done';
      ctx.fillStyle = wall; ctx.beginPath(); ctx.moveTo(x - 40, dy); ctx.lineTo(x - 34, dy - 118); ctx.lineTo(x + 34, dy - 118); ctx.lineTo(x + 40, dy); ctx.closePath(); ctx.fill(); A.volume(ctx, x, dy - 60, 50, 0.7); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.strokeStyle = 'rgba(26,16,8,0.3)'; ctx.lineWidth = 2; for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.moveTo(x - 38, dy - k * 24); ctx.lineTo(x + 38, dy - k * 24); ctx.stroke(); }
      for (let k = 0; k < 4; k++) { ctx.fillStyle = wall; ctx.fillRect(x - 36 + k * 20, dy - 132, 12, 16); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(x - 36 + k * 20, dy - 132, 12, 16); }
      // ventana con el prisionero
      ctx.fillStyle = '#2b1a10'; ctx.beginPath(); ctx.ellipse(x, dy - 74, 22, 26, 0, 0, TAU); ctx.fill(); ctx.stroke();
      const sk = CB.skinById(s.d.reward);
      if (!freed) { ctx.save(); ctx.beginPath(); ctx.ellipse(x, dy - 74, 21, 25, 0, 0, TAU); ctx.clip(); ctx.translate(x, dy - 52); ctx.scale(0.6, 0.6); CB.drawCell(ctx, sk, 0, 0, { t, dir: 1, mood: state === 'locked' ? 'sleepy' : 'scared', squash: 1, aimX: 0, aimY: -1 }); ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; for (const k of [-10, 0, 10]) { ctx.beginPath(); ctx.moveTo(x + k, dy - 98); ctx.lineTo(x + k, dy - 50); ctx.stroke(); } }
      else { ctx.save(); ctx.translate(x + 50, y - Math.abs(Math.sin(t * 5)) * 10); ctx.scale(0.7, 0.7); CB.drawCell(ctx, sk, 0, 0, { t, dir: -1, mood: 'grin', squash: 1, aimX: 0, aimY: -1 }); ctx.restore(); }
      ctx.fillStyle = '#2b1a10'; ctx.beginPath(); ctx.ellipse(x, dy, 14, 22, 0, Math.PI, TAU); ctx.closePath(); ctx.fill(); ctx.stroke();
      // bandera SOS / bandera de libertad
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 30, dy - 132); ctx.lineTo(x + 30, dy - 176); ctx.stroke();
      ctx.fillStyle = freed ? '#7cb342' : '#e8574a'; ctx.beginPath(); ctx.moveTo(x + 30, dy - 176); ctx.lineTo(x + 70, dy - 168 + Math.sin(t * 5) * 3); ctx.lineTo(x + 30, dy - 156); ctx.closePath(); ctx.fill(); ctx.stroke();
      A.text(ctx, freed ? '✔' : 'SOS', x + 46, dy - 166, 10, '#fff', 'center', false);
    } else if (s.kind === 'flight') {
      const dy = y - 6;
      ctx.fillStyle = state === 'locked' ? '#8d949a' : '#6f8fa8'; ctx.beginPath(); ctx.ellipse(x, dy, 52, 56, 0, Math.PI, TAU); ctx.closePath(); ctx.fill(); A.volume(ctx, x, dy - 30, 50); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.strokeStyle = 'rgba(26,16,8,0.35)'; ctx.lineWidth = 2; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x + k * 18, dy); ctx.lineTo(x + k * 12, dy - 54 + Math.abs(k) * 8); ctx.stroke(); }
      ctx.fillStyle = '#1f2a33'; ctx.beginPath(); ctx.ellipse(x, dy, 30, 34, 0, Math.PI, TAU); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      ctx.save(); ctx.translate(x - 4, dy - 8); ctx.scale(0.7, 0.7); CB.drawPlane(ctx, { skin: CB.skinById(CB.Save.data.skin) }, 0, 0, { t, bank: Math.sin(t * 2) * 0.05 }); ctx.restore();
      // manga de viento
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 60, dy); ctx.lineTo(x + 60, dy - 70); ctx.stroke();
      ctx.fillStyle = '#e8574a'; ctx.beginPath(); ctx.moveTo(x + 60, dy - 70); ctx.lineTo(x + 92, dy - 64 + Math.sin(t * 6) * 3); ctx.lineTo(x + 60, dy - 56); ctx.fill(); ctx.stroke();
    } else if (s.kind === 'dock') {
      ctx.restore(); ctx.save();
      ctx.fillStyle = '#8b5a2b'; for (let k = 0; k < 6; k++) { ctx.fillRect(x - 40, y - 10 + k * 16, 80, 12); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(x - 40, y - 10 + k * 16, 80, 12); }
      ctx.save(); ctx.translate(x + 80, y + 70 + Math.sin(t * 2) * 4); ctx.fillStyle = '#c8322b'; ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(40, 0); ctx.lineTo(28, 18); ctx.lineTo(-28, 18); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); ctx.strokeRect(-2, -50, 4, 50); ctx.fillStyle = '#fff6e0'; ctx.beginPath(); ctx.moveTo(2, -48); ctx.lineTo(30, -10); ctx.lineTo(2, -10); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    } else if (s.kind === 'shop') { // Farmacia: casita con cruz verde y letrero
      const dy = y - 4;
      ctx.fillStyle = '#e9f5ee'; ctx.fillRect(x - 52, dy - 78, 104, 78); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(x - 52, dy - 78, 104, 78);
      ctx.fillStyle = '#2e8b57'; ctx.beginPath(); ctx.moveTo(x - 62, dy - 76); ctx.lineTo(x + 62, dy - 76); ctx.lineTo(x + 50, dy - 98); ctx.lineTo(x - 50, dy - 98); ctx.closePath(); ctx.fill(); ctx.stroke();
      for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? '#fff' : '#2e8b57'; ctx.fillRect(x - 52 + k * 17.3, dy - 76, 17.3, 10); } ctx.strokeRect(x - 52, dy - 76, 104, 10);
      ctx.fillStyle = '#8b5a2b'; ctx.fillRect(x - 14, dy - 44, 28, 44); ctx.strokeRect(x - 14, dy - 44, 28, 44);
      ctx.fillStyle = '#bfe3f2'; ctx.fillRect(x - 44, dy - 56, 22, 22); ctx.strokeRect(x - 44, dy - 56, 22, 22); ctx.fillRect(x + 22, dy - 56, 22, 22); ctx.strokeRect(x + 22, dy - 56, 22, 22);
      const on = Math.sin(t * 3) > -0.5, cy = dy - 124, r = 16, a = r / 3;
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, dy - 98); ctx.lineTo(x, cy + r); ctx.stroke();
      ctx.fillStyle = on ? '#3fbf6a' : '#2a7a45'; ctx.beginPath(); ctx.moveTo(x - a, cy - r); ctx.lineTo(x + a, cy - r); ctx.lineTo(x + a, cy - a); ctx.lineTo(x + r, cy - a); ctx.lineTo(x + r, cy + a); ctx.lineTo(x + a, cy + a); ctx.lineTo(x + a, cy + r); ctx.lineTo(x - a, cy + r); ctx.lineTo(x - a, cy + a); ctx.lineTo(x - r, cy + a); ctx.lineTo(x - r, cy - a); ctx.lineTo(x - a, cy - a); ctx.closePath(); ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
      A.text(ctx, 'FARMACIA', x, dy - 87, 10, '#fff', 'center', INK);
    } else if (s.kind === 'rush') {
      ctx.fillStyle = state === 'locked' ? '#9a8f80' : '#d9c7a0';
      for (let k = 0; k < 7; k++) { const a = Math.PI + k / 6 * Math.PI, cx = x + Math.cos(a) * 60, cy = y - 10 + Math.sin(a) * 18; ctx.fillRect(cx - 8, cy - 70, 16, 70); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(cx - 8, cy - 70, 16, 70); }
      ctx.fillStyle = '#b8a27a'; ctx.fillRect(x - 70, y - 96, 140, 16); ctx.strokeRect(x - 70, y - 96, 140, 16);
      CB.Art.hat(ctx, 'crown', x, y - 98, 34);
    }
    ctx.restore();
    // estados: superado / siguiente / bloqueado
    if (state === 'done' && s.kind !== 'dock') {
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - s.r * 0.75, y - 4); ctx.lineTo(x - s.r * 0.75, y - 70); ctx.stroke();
      ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.moveTo(x - s.r * 0.75, y - 70); ctx.lineTo(x - s.r * 0.75 + 30, y - 62 + Math.sin(t * 5) * 3); ctx.lineTo(x - s.r * 0.75, y - 52); ctx.fill(); ctx.stroke();
      const gr = CB.Save.data.grades[s.id]; if (gr) A.text(ctx, gr, x - s.r * 0.75 + 12, y - 62, 11, INK, 'center', false);
    }
    if (state === 'locked') A.text(ctx, '🔒', x, y - 40, 26, INK, 'center', false);
    if (state === 'next') { const b = Math.sin(t * 6) * 6, hy = s.kind === 'boss' ? 200 : (s.kind === 'lesson' || (s.d && s.d.exam)) ? 214 : 140; ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.moveTo(x - 14, y - hy + b); ctx.lineTo(x + 14, y - hy + b); ctx.lineTo(x, y - hy + 20 + b); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); }
    if (near) { ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 4; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 30; ctx.beginPath(); ctx.ellipse(x, y + 2, s.r * 1.15, s.r * 0.4, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0; }
  }

  // decoración 2.5D (sprites verticales con sombra)
  let OWP = null; // posición del protagonista (para que el entorno lo mire y reaccione)
  const FACE_KINDS = { rock: 18, cellbush: 16, node: 18, bean: 18, lobule: 16, grape: 26, tooth: 26, muscle: 30 };
  function drawDecor(ctx, d, t) {
    const TC = CB.Toon ? CB.Toon.cfg() : {};
    if (!TC.beat && !TC.faces && !TC.react) return drawDecor0(ctx, d, t);
    ctx.save();
    if (TC.beat) CB.Toon.dance(ctx, d.x, d.y, Math.round(d.x / 37), 1);
    if (TC.react && OWP) { const dd = Math.hypot(d.x - OWP.x, d.y - OWP.y); if (dd < 90) { const k = 1 - dd / 90; ctx.translate(d.x, d.y); ctx.rotate(Math.sin(t * 16 + d.ph) * 0.12 * k); ctx.translate(-d.x, -d.y); } }
    drawDecor0(ctx, d, t);
    if (TC.faces && FACE_KINDS[d.kind] && OWP) CB.Toon.eyes(ctx, d.x, d.y - FACE_KINDS[d.kind] * d.s, 5 * d.s + 1, OWP.x, OWP.y - 30, d.ph * 3);
    ctx.restore();
  }
  function drawDecor0(ctx, d, t) {
    const A = CB.Art, INK = A.INK, x = d.x, y = d.y, s = d.s;
    ctx.fillStyle = 'rgba(30,10,5,0.22)'; ctx.beginPath(); ctx.ellipse(x, y + 2, 22 * s, 7 * s, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    switch (d.kind) {
      case 'cilia': case 'hair': for (let k = -2; k <= 2; k++) { ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + k * 6 * s, y); ctx.quadraticCurveTo(x + k * 8 * s + Math.sin(t * 2 + d.ph + k) * 8, y - 30 * s, x + k * 9 * s + Math.sin(t * 2 + d.ph + k) * 14, y - 52 * s); ctx.stroke(); ctx.strokeStyle = d.kind === 'hair' ? '#6d4c41' : d.col2; ctx.lineWidth = 3; ctx.stroke(); } break;
      case 'villus': for (let k = -1; k <= 1; k++) { ctx.save(); ctx.translate(x + k * 14 * s, y); ctx.rotate(Math.sin(t * 1.5 + d.ph + k) * 0.12); ctx.fillStyle = d.col2; A.roundRect(ctx, -7 * s, -48 * s, 14 * s, 48 * s, 7 * s); ctx.fill(); ctx.stroke(); ctx.restore(); } break;
      case 'grape': for (let k = 0; k < 5; k++) { const a = k * 1.25; A.blob(ctx, x + Math.cos(a) * 12 * s, y - 26 * s + Math.sin(a) * 10 * s, 12 * s * (1 + 0.06 * Math.sin(t * 1.3)), 12 * s, t + k, d.col2, 0.04); } break;
      case 'neuron': ctx.strokeStyle = d.col; ctx.lineWidth = 3; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.5; ctx.beginPath(); ctx.moveTo(x, y - 18 * s); ctx.lineTo(x + Math.cos(a) * 34 * s, y - 18 * s + Math.sin(a) * 34 * s); ctx.stroke(); } A.blob(ctx, x, y - 18 * s, 11 * s, 11 * s, t, d.col2, 0.05); if (Math.sin(t * 3 + d.ph) > 0.7) { ctx.fillStyle = '#fff6a0'; ctx.beginPath(); ctx.arc(x, y - 52 * s, 4, 0, TAU); ctx.fill(); } break;
      case 'tooth': ctx.fillStyle = '#f5f0e1'; A.roundRect(ctx, x - 14 * s, y - 46 * s, 28 * s, 46 * s, 10 * s); ctx.fill(); A.volume(ctx, x, y - 26 * s, 22 * s); ctx.stroke(); break;
      case 'lash': ctx.strokeStyle = INK; ctx.lineWidth = 4; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x + k * 8, y); ctx.quadraticCurveTo(x + k * 12, y - 30 * s, x + k * 18 + 8, y - 44 * s); ctx.stroke(); } break;
      case 'shell': ctx.strokeStyle = d.col; ctx.lineWidth = 6 * s; ctx.beginPath(); for (let a = 0; a < 11; a += 0.3) ctx.lineTo(x + Math.cos(a) * a * 2.2 * s, y - 20 * s + Math.sin(a) * a * 2.2 * s); ctx.stroke(); break;
      case 'node': A.blob(ctx, x, y - 18 * s, 22 * s, 16 * s, t, d.col2, 0.05); break;
      case 'muscle': ctx.fillStyle = d.col; A.roundRect(ctx, x - 18 * s, y - 50 * s * (1 + CB.heartbeat(t) * 0.08), 36 * s, 50 * s, 12 * s); ctx.fill(); ctx.stroke(); ctx.strokeStyle = 'rgba(26,16,8,0.3)'; ctx.beginPath(); for (let k = 1; k < 4; k++) { ctx.moveTo(x - 16 * s, y - k * 12 * s); ctx.lineTo(x + 16 * s, y - k * 12 * s - 4); } ctx.stroke(); break;
      case 'lobule': ctx.fillStyle = d.col2; ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; ctx.lineTo(x + Math.cos(a) * 20 * s, y - 16 * s + Math.sin(a) * 14 * s); } ctx.closePath(); ctx.fill(); A.volume(ctx, x, y - 16 * s, 20 * s); ctx.stroke(); break;
      case 'bean': ctx.fillStyle = d.col; ctx.beginPath(); ctx.ellipse(x, y - 18 * s, 20 * s, 14 * s, 0.3, 0, TAU); ctx.fill(); A.volume(ctx, x, y - 18 * s, 20 * s); ctx.stroke(); break;
      case 'rbcpond': ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.ellipse(x, y - 4, 30 * s, 10 * s, 0, 0, TAU); ctx.fill(); ctx.stroke(); for (let k = 0; k < 3; k++) { ctx.fillStyle = '#d64541'; ctx.beginPath(); ctx.ellipse(x - 14 * s + k * 14 * s, y - 6 + Math.sin(t * 2 + k) * 2, 6 * s, 3 * s, 0, 0, TAU); ctx.fill(); } break;
      case 'bone': ctx.fillStyle = '#f3e7cf'; ctx.fillRect(x - 5 * s, y - 40 * s, 10 * s, 40 * s); ctx.strokeRect(x - 5 * s, y - 40 * s, 10 * s, 40 * s); for (const k of [-1, 1]) { ctx.beginPath(); ctx.arc(x + k * 6 * s, y - 44 * s, 7 * s, 0, TAU); ctx.fill(); ctx.stroke(); } break;
      case 'rock': ctx.fillStyle = '#b9a58a'; ctx.beginPath(); ctx.moveTo(x - 20 * s, y); ctx.lineTo(x - 12 * s, y - 22 * s); ctx.lineTo(x + 6 * s, y - 28 * s); ctx.lineTo(x + 20 * s, y); ctx.closePath(); ctx.fill(); A.volume(ctx, x, y - 14 * s, 22 * s); ctx.stroke(); break;
      case 'cellbush': A.blob(ctx, x, y - 16 * s, 18 * s, 16 * s, t + d.ph, d.col2, 0.08); ctx.globalAlpha = 0.5; ctx.fillStyle = d.col; ctx.beginPath(); ctx.arc(x + 4 * s, y - 14 * s, 6 * s, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; break;
    }
  }


  // Capa estática del terreno: se dibuja una sola vez por mosaico y se reutiliza (rendimiento en móviles)
  function drawTerrain(ctx, w, isl, x0, y0, x1, y1) {
    const A = CB.Art, CX = w.CX, BODY_H = w.BODY_H;
    // espuma en la orilla
    ctx.save(); ctx.translate(0, 80); ctx.globalAlpha = 0.3; CB.drawBody(ctx, CX, TOP, BODY_H, '#ffffff', { sand: '#ffffff' }); ctx.restore(); ctx.globalAlpha = 1;
    // acantilado (relieve 2.5D): el cuerpo extruido hacia abajo
    for (const [dy, col, sand] of [[66, '#3b2418', '#5a3a22'], [48, '#4f3122', '#7a5a38'], [31, '#64402c', '#9a7a4e'], [15, '#7a5038', '#b8955e']]) { ctx.save(); ctx.translate(0, dy); CB.drawBody(ctx, CX, TOP, BODY_H, col, { sand }); ctx.restore(); }
    // superficie
    CB.drawBody(ctx, CX, TOP, BODY_H, isl.col || '#e8b49a', { sand: '#f0d9a0' });
    // textura de células
    ctx.fillStyle = 'rgba(26,16,8,0.08)';
    for (let x = Math.floor(x0 / 70) * 70; x < x1 + 70; x += 70) for (let y = Math.floor(y0 / 60) * 60; y < y1 + 60; y += 60) { const ox = ((x * 13 + y * 7) % 30) - 15; if (w.landAt(x + ox, y)) { ctx.beginPath(); ctx.ellipse(x + ox, y, 14, 8, 0, 0, TAU); ctx.fill(); } }
    // biomas de cada órgano + nombre pintado en el suelo
    for (const b of w.biomes) {
      if (b.x < x0 - 260 || b.x > x1 + 260 || b.y < y0 - 260 || b.y > y1 + 260) continue;
      ctx.globalAlpha = 0.5; A.blob(ctx, b.x, b.y, b.r, b.r * 0.75, b.x, b.col, 0.1, 6, 0.01); ctx.globalAlpha = 1;
      ctx.globalAlpha = 0.28; A.text(ctx, b.name.toUpperCase(), b.x, b.y + b.r * 0.55, 30, b.col2, 'center', false, 'title'); ctx.globalAlpha = 1;
    }
    // camino y puentes
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const strokePath = (lw, col) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); for (const r of w.roads) r.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); };
    strokePath(62, '#1a1008'); strokePath(54, '#e8cfa0');
    for (const r of w.roads) for (let i = 0; i < r.length; i++) { const p = r[i]; if (!p.bridge) continue; const q = r[Math.min(r.length - 1, i + 1)], q0 = r[Math.max(0, i - 1)]; if (q === p && q0 !== p) { /* último punto */ } const qq = q === p ? q0 : q, a = q === p ? Math.atan2(p.y - qq.y, p.x - qq.x) : Math.atan2(q.y - p.y, q.x - p.x); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(a); ctx.fillStyle = '#8b5a2b'; ctx.fillRect(-6, -30, 12, 60); ctx.strokeStyle = '#1a1008'; ctx.lineWidth = 2; ctx.strokeRect(-6, -30, 12, 60); ctx.restore(); }
    ctx.setLineDash([14, 16]); strokePath(4, 'rgba(26,16,8,0.25)'); ctx.setLineDash([]);
  }
  const TS = 512, PAD = 2;
  function terrainTile(w, isl, ix, iy) {
    const res = Math.min(2, CB.Engine.res || 1), key = ix + ',' + iy;
    if (w.tileRes !== res) { w.tiles = new Map(); w.tileRes = res; }
    let tile = w.tiles.get(key);
    if (tile) { w.tiles.delete(key); w.tiles.set(key, tile); return tile; } // LRU
    tile = document.createElement('canvas'); const px = Math.ceil((TS + PAD * 2) * res); tile.width = px; tile.height = px;
    const c = tile.getContext('2d'); c.scale(res, res); c.translate(-ix * TS + PAD, -iy * TS + PAD);
    drawTerrain(c, w, isl, ix * TS - PAD, iy * TS - PAD, (ix + 1) * TS + PAD, (iy + 1) * TS + PAD);
    w.tiles.set(key, tile);
    while (w.tiles.size > 16) w.tiles.delete(w.tiles.keys().next().value);
    return tile;
  }

  // ---------- Escena ----------
  class OverworldScene {
    constructor(o) { o = o || {}; const S = CB.Save.data; this.islandId = o.island != null ? o.island : (S.lastIsland != null ? S.lastIsland : 1); if (!CB.islandById(this.islandId) || !CB.islandUnlocked(this.islandId)) this.islandId = 1; this.focus = o.focus; this.touch = true; this.explore = true; this.t = 0; }
    enter() {
      const isl = this.isl = CB.islandById(this.islandId);
      CB._owCache = CB._owCache || {};
      this.w = CB._owCache[isl.id] || (CB._owCache[isl.id] = buildWorld(isl));
      let lv = 0; for (const s of this.w.sites) if (s.kind === 'level') s.levelNum = ++lv;
      CB.Save.data.lastIsland = isl.id; CB.Save.save();
      CB.Audio.play('map');
      // posición inicial: frente al lugar del que vienes, la última posición o el muelle
      const S = CB.Save.data; S.owPos = S.owPos || {};
      const site = this.focus && this.w.sites.find((s) => s.id === this.focus);
      let p = site ? { x: site.x, y: site.y + 85 } : (S.owPos[isl.id] || this.w.spawn);
      if (!this.w.walkable(p.x, p.y)) p = site ? { x: site.x, y: site.y + 50 } : this.w.spawn;
      if (!this.w.walkable(p.x, p.y)) p = this.w.spawn;
      this.p = { x: p.x, y: p.y, vx: 0, vy: 0, dir: 1, ph: 0, t: 0 };
      this.cam = { x: this.p.x - W / 2, y: this.p.y - H / 2 };
      this.dialog = null; this.menu = null; this.msg = null; this.walkTo = null;
      S.owTalk = S.owTalk || {}; S.owIntro = S.owIntro || {};
      if (!S.owIntro[isl.id]) { S.owIntro[isl.id] = true; CB.Save.save(); this.openDialog(this.w.npcs[0], true); }
    }
    // ----- estado de cada lugar -----
    siteState(s) {
      if (s.kind === 'dock' || s.kind === 'shop') return 'open';
      if (s.kind === 'rush') return (CB.Save.data.opts.debugUnlock || this.isl.bosses.every((b) => CB.Save.isCleared(b))) ? 'open' : 'locked';
      if (this.isl.id === 5) return s.idx === 0 ? (CB.Save.data.covid.done ? 'done' : 'next') : (s.idx < CB.Save.data.covid.best ? 'done' : 'locked');
      if (CB.Save.isCleared(s.id)) return 'done';
      if (!CB.stageUnlocked(s.id)) return 'locked';
      return s === this.objective() ? 'next' : 'open';
    }
    objective() {
      if (this.isl.id === 5) return this.w.sites[0];
      return this.w.sites.find((s) => s.kind !== 'flight' && s.kind !== 'save' && CB.stageUnlocked(s.id) && !CB.Save.isCleared(s.id)) || this.w.sites.find((s) => CB.stageUnlocked(s.id) && !CB.Save.isCleared(s.id)) || null;
    }
    nearest() {
      let best = null, bd = 1e9;
      const all = this.w.sites.concat([this.w.dock], this.w.rush ? [this.w.rush] : [], this.w.shop ? [this.w.shop] : []);
      for (const s of all) { const d = Math.hypot(s.x - this.p.x, s.y + 20 - this.p.y); if (d < bd) { bd = d; best = s; } }
      const npc = this.w.npcs.reduce((a, n) => { const d = Math.hypot(n.x - this.p.x, n.y - this.p.y); return d < a.d ? { n, d } : a; }, { n: null, d: 1e9 });
      if (npc.d < 70 && npc.d < bd) return { npc: npc.n };
      return bd < (best.kind === 'boss' ? 120 : 100) ? { site: best } : null;
    }
    // ----- diálogos -----
    npcLines(n, intro) {
      const isl = this.isl, S = CB.Save;
      const obj = this.objective();
      const facts = [...new Set(this.w.sites.map((s) => s.organ))].map((k) => CB.ORGANS[k].name + ': ' + CB.anatomyFact(k)).filter((f) => f.length > 8);
      const cats = [...new Set(this.w.sites.filter((s) => s.d && s.kind === 'level').map((s) => s.d.cat))];
      const ex = CB.exFor(CB.skinById(S.data.skin));
      switch (n.role) {
        case 'guide': if (isl.tutorial) return intro ? [
          '¡Hola, recluta! Soy ' + n.name + '. Bienvenido a la ISLA MÉDULA, la Academia de la Médula Ósea.',
          isl.story,
          'Cada escuela es una clase corta: lee los carteles y haz los ejercicios. Las barreras se abren cuando lo consigues. El hangar es la escuela de vuelo y en la cabeza te espera el examen final.',
          'Arriba verás tu OBJETIVO con una flecha. Acércate a una escuela y pulsa SALTO para entrar. Cuando te gradúes, zarpa desde el muelle hacia la Isla Tomás.'
        ] : [obj ? 'Tu siguiente clase: «' + (obj.d ? obj.d.name : '') + '». Sigue la flecha amarilla.' : '¡Eres un neutrófilo graduado! Ve al muelle y zarpa hacia la Isla Tomás. Puedes volver a repasar las clases cuando quieras.', 'Recuerda: lo ROSA se para con un segundo SALTO en el aire, y mientras esquivas eres invulnerable.'];
          return intro ? [
          '¡Hola, recluta! Soy ' + n.name + '. Bienvenido al organismo de ' + isl.person + (isl.age ? ', ' + isl.age + ' años' : '') + '.',
          isl.story,
          'Camina por la isla: cada casita es una enfermedad, cada torre un jefe y cada hangar una ruta de vuelo. Acércate y pulsa SALTO para entrar.',
          'Arriba verás tu OBJETIVO con una flecha y, a la derecha, el minimapa. ¡Busca también los 5 cristales de ATP escondidos!'
        ] : [obj ? 'Tu siguiente misión: «' + (obj.d ? obj.d.name : '') + '». Sigue la flecha amarilla.' : '¡Has limpiado toda la isla! Prueba el Coliseo del Boss Rush, arriba de la cabeza.', 'Si quieres volver al archipiélago, ve al muelle de los pies.'];
        case 'anatomy': return ['Soy la ' + n.name + '. ¡Me encanta la anatomía!'].concat(U.rng(Math.floor(CB.time))() < 2 ? facts.slice(0, 3).map((f) => '💡 ' + f) : []);
        case 'tips': return ['¡Firmes, recluta! ' + n.name + ' al habla.', 'Tu ataque especial ahora es «' + ex.name + '»: ' + ex.desc, 'Salta y vuelve a pulsar SALTO sobre los objetos ROSAS para hacer parry y llenar tus cartas.'].concat(cats.slice(0, 2).map((c) => CB.CATS[c].name + ': ' + CB.CATS[c].mech));
        case 'blood': return ['¡Hola! Soy un glóbulo rojo: llevo oxígeno a todas las células gracias a la hemoglobina.', 'Vivo unos 120 días y ni siquiera tengo núcleo. Los hangares de la isla te llevan a volar por venas y arterias.', 'En las arterias el latido empuja; en las venas hay válvulas; en los capilares pasamos en fila. ¡No nos dispares!'];
      }
      return ['...'];
    }
    openDialog(n, intro) { this.dialog = { n, lines: this.npcLines(n, intro), i: 0, t: 0 }; CB.Save.data.owTalk[this.isl.id + n.id] = 1; CB.Audio.sfx('select'); }
    // ----- acciones -----
    interact() {
      const nr = this.nearest(); if (!nr) return;
      if (nr.npc) { this.openDialog(nr.npc); return; }
      const s = nr.site;
      if (s.kind === 'dock') { CB.Audio.sfx('confirm'); this.savePos(); CB.Engine.go(() => new CB.MapScene({})); return; }
      if (s.kind === 'shop') { CB.Audio.sfx('confirm'); this.savePos(); const id = this.isl.id; CB.Engine.go(() => new CB.PharmacyScene(() => new OverworldScene({ island: id }))); return; }
      if (s.kind === 'rush') { if (this.siteState(s) === 'locked') { this.flash('Derrota a todos los jefes de la isla para abrir el Coliseo.'); CB.Audio.sfx('deny'); return; } CB.Audio.sfx('confirm'); this.savePos(); CB.Engine.go(() => CB.Game.rushStart(this.isl.bosses.slice())); return; }
      const st = this.siteState(s);
      if (st === 'locked') { CB.Audio.sfx('deny'); this.flash(this.isl.id === 5 ? 'COVID-19 siempre empieza desde la primera etapa.' : 'Bloqueado: supera primero la etapa anterior del camino.'); return; }
      CB.Audio.sfx('confirm'); this.savePos();
      const sx = s.x - this.cam.x, sy = s.y - 30 - this.cam.y;
      if (this.isl.id === 5) CB.Engine.go(() => new CB.LevelScene(CB.Game.covidStart()), sx, sy);
      else CB.Engine.go(() => CB.LevelScene.create({ id: s.id, mode: 'normal' }), sx, sy);
    }
    savePos() { CB.Save.data.owPos[this.isl.id] = { x: Math.round(this.p.x), y: Math.round(this.p.y) }; CB.Save.save(); }
    flash(s) { this.msg = { s, t: 2.6 }; }
    openMenu() {
      const go = (f) => () => { this.savePos(); CB.Engine.go(f); };
      this.menu = new CB.Menu([
        { label: 'Continuar', action: () => { this.menu = null; } },
        { label: 'Mapa de etapas', action: go(() => new CB.MapScene({ island: this.isl.id })) },
        { label: 'Archipiélago', action: go(() => new CB.MapScene({})) },
        { label: 'Personajes y skins', action: go(() => new CB.SkinsScene(() => new OverworldScene({ island: this.isl.id }))) },
        { label: 'Farmacia ✚', action: go(() => new CB.PharmacyScene(() => new OverworldScene({ island: this.isl.id }))) },
        { label: 'Enciclopedia', action: go(() => new CB.EncyclopediaScene(() => new OverworldScene({ island: this.isl.id }))) },
        { label: 'Configuración', action: go(() => new CB.SettingsScene(() => new OverworldScene({ island: this.isl.id }))) },
        { label: 'Menú principal', action: go(() => new CB.TitleScene(true)) }
      ], W / 2 - 150, 92, 300, 42, 7, { size: 18 });
      CB.Audio.sfx('select');
    }
    onCheat() { /* el estado de los lugares se recalcula solo */ }
    update(dt) {
      const I = CB.Input; this.t += dt;
      if (this.msg) { this.msg.t -= dt; if (this.msg.t <= 0) this.msg = null; }
      if (this.menu) { this.menu.update(); if (I.hit('back') || I.hit('pause')) this.menu = null; return; }
      if (this.dialog) {
        this.dialog.t += dt;
        if ((I.hit('confirm') || I.hit('jump') || I.hit('shoot')) && this.dialog.t > 0.2) { this.dialog.i++; this.dialog.t = 0; CB.Audio.sfx('select'); if (this.dialog.i >= this.dialog.lines.length) this.dialog = null; }
        if (I.hit('back')) this.dialog = null;
        return;
      }
      if (I.hit('pause') || I.hit('back')) { this.openMenu(); return; }
      if (I.hit('confirm') || I.hit('jump')) this.interact();
      // movimiento libre en 8 direcciones
      // dirección analógica: con el joystick táctil o la palanca puedes caminar en cualquier ángulo y a la velocidad que marques
      const st = I.stick(); let ax = st.x, ay = st.y;
      if (ax || ay) this.walkTo = null;
      else if (this.walkTo) { const dx = this.walkTo.x - this.p.x, dy = this.walkTo.y - this.p.y, d = Math.hypot(dx, dy); if (d < 10) { this.walkTo = null; if (this.walkTo === null && this.pendingInteract) { this.pendingInteract = false; this.interact(); } } else { ax = dx / d; ay = dy / d; } }
      const mag = Math.min(1, Math.hypot(ax, ay)), l = Math.hypot(ax, ay) || 1, sp = (I.down('dash') ? 360 : 240) * (mag > 0 ? Math.max(0.35, mag) : 1);
      const p = this.p;
      p.vx = U.approach(p.vx, ax / l * sp, 1800 * dt); p.vy = U.approach(p.vy, ay / l * sp, 1800 * dt);
      const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
      const walk = this.w.walkable;
      const okAt = (x, y) => walk(x, y) && walk(x - 12, y) && walk(x + 12, y) && !this.blocked(x, y);
      if (okAt(nx, p.y)) p.x = nx; else { p.vx = 0; if (this.walkTo) this.walkTo = null; }
      if (okAt(p.x, ny)) p.y = ny; else { p.vy = 0; if (this.walkTo) this.walkTo = null; }
      const spd = Math.hypot(p.vx, p.vy);
      if (Math.abs(p.vx) > 20) p.dir = p.vx > 0 ? 1 : -1;
      if (spd > 20) { const prev = p.ph; p.ph += spd * dt / 19; if (Math.floor(prev / Math.PI) !== Math.floor(p.ph / Math.PI)) CB.FX.add({ x: p.x - p.dir * 8, y: p.y - 2, vx: -p.vx * 0.1, vy: -20, life: 0.3, size: 4, col: '#f3e7cf', type: 'puff' }); }
      p.t += dt;
      // habitantes que pasean
      for (const n of this.w.npcs) { n.t += dt; const tx = n.hx + Math.sin(n.t * 0.4) * 40, ox = n.x; n.x = U.lerp(n.x, tx, dt); n.dir = n.x > ox ? 1 : -1; }
      // cristales de ATP
      for (const c of this.w.crystals) {
        if (CB.Save.data.coins[c.id]) continue;
        if (Math.hypot(c.x - p.x, c.y - 10 - p.y) < 48) { CB.Save.data.coins[c.id] = true; CB.Save.data.atp += 3; CB.Save.save(); CB.Audio.sfx('coin'); this.flash('¡Cristal de ATP! +3 ATP (' + this.crystalsFound() + '/5)'); CB.FX.burst(c.x, c.y - 30, 14, '#ffd84a', 260); }
      }
      // cámara suave
      this.cam.x = U.lerp(this.cam.x, U.clamp(p.x - W / 2, 0, this.w.WORLD_W - W), Math.min(1, dt * 5));
      this.cam.y = U.lerp(this.cam.y, U.clamp(p.y - H / 2 - 30, -80, this.w.WORLD_H - H), Math.min(1, dt * 5));
    }
    crystalsFound() { return this.w.crystals.filter((c) => CB.Save.data.coins[c.id]).length; }
    blocked(x, y) { for (const s of this.w.sites) if (Math.abs(s.x - x) < s.r * 0.8 && y < s.y + 6 && y > s.y - 28) return true; return false; }
    onPointer(x, y, type) {
      if (type !== 'down') return;
      if (this.menu) { this.menu.pointer(x, y, type); return; }
      if (this.dialog) { this.dialog.i++; if (this.dialog.i >= this.dialog.lines.length) this.dialog = null; return; }
      if (CB.inRect(x, y, { x: W - 60, y: H - 60, w: 50, h: 50 })) { this.openMenu(); return; }
      const wx = x + this.cam.x, wy = y + this.cam.y;
      // tocar un lugar o un habitante: caminar hacia él y entrar/hablar
      const all = this.w.sites.concat([this.w.dock], this.w.rush ? [this.w.rush] : [], this.w.shop ? [this.w.shop] : []);
      const hit = all.find((s) => Math.abs(s.x - wx) < s.r && wy < s.y + 20 && wy > s.y - 140);
      const npc = this.w.npcs.find((n) => Math.hypot(n.x - wx, n.y - 30 - wy) < 40);
      const nr = this.nearest();
      if ((hit && nr && nr.site === hit) || (npc && nr && nr.npc === npc)) { this.interact(); return; }
      if (hit) { this.walkTo = { x: hit.x, y: hit.y + 60 }; this.pendingInteract = true; return; }
      if (npc) { this.walkTo = { x: npc.x + 40, y: npc.y + 10 }; this.pendingInteract = true; return; }
      this.walkTo = { x: wx, y: wy }; this.pendingInteract = false;
    }
    // ----- dibujo -----
    draw(ctx) {
      const t = CB.time, A = CB.Art, cam = this.cam, isl = this.isl, w = this.w;
      // mar de plasma
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#7fb8c9'); g.addColorStop(1, '#3f7f96'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
      for (let i = 0; i < 40; i++) { const sx = ((i * 173 - cam.x * 0.9 + t * 12) % (W + 80) + W + 80) % (W + 80) - 40, sy = ((i * 97 - cam.y * 0.9) % (H + 60) + H + 60) % (H + 60) - 30; ctx.beginPath(); ctx.arc(sx, sy + Math.sin(t + i) * 3, 10 + (i % 3) * 4, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
      ctx.save(); ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
      // terreno estático (acantilados, superficie, biomas, camino) desde mosaicos pre-dibujados
      this.drawTerrainTiles(ctx);
      // entidades ordenadas por profundidad (Y)
      OWP = this.p;
      const ents = [];
      const vis = (x, y, m) => x > cam.x - m && x < cam.x + W + m && y > cam.y - m && y < cam.y + H + m * 1.6;
      for (const d of w.decor) if (vis(d.x, d.y, 80)) ents.push({ y: d.y, f: () => drawDecor(ctx, d, t) });
      const nr = this.nearest();
      for (const s of w.sites.concat([w.dock], w.rush ? [w.rush] : [], w.shop ? [w.shop] : [])) if (vis(s.x, s.y, 200)) ents.push({ y: s.y, f: () => drawSite(ctx, s, t, this.siteState(s), nr && nr.site === s) });
      for (const c of w.crystals) if (!CB.Save.data.coins[c.id] && vis(c.x, c.y, 60)) ents.push({ y: c.y, f: () => { const b = Math.sin(t * 3 + c.x) * 6; ctx.fillStyle = 'rgba(30,10,5,0.25)'; ctx.beginPath(); ctx.ellipse(c.x, c.y, 14, 5, 0, 0, TAU); ctx.fill(); ctx.save(); ctx.translate(c.x, c.y - 30 + b); ctx.rotate(Math.sin(t * 2) * 0.2); ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(12, 0); ctx.lineTo(0, 18); ctx.lineTo(-12, 0); ctx.closePath(); ctx.fill(); A.volume(ctx, 0, 0, 14); ctx.strokeStyle = A.INK; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore(); if (Math.random() < 0.05) CB.FX.sparks(c.x, c.y - 30, '#fff6c8', 1); } });
      for (const n of w.npcs) if (vis(n.x, n.y, 80)) ents.push({ y: n.y, f: () => { const dz = CB.Toon && CB.Toon.on('beat'); if (dz) { ctx.save(); CB.Toon.dance(ctx, n.x, n.y, n.id.length, 1.2); } this.drawNpc(ctx, n, t, nr && nr.npc === n); if (dz) ctx.restore(); } });
      const p = this.p;
      ents.push({ y: p.y, f: () => { ctx.fillStyle = 'rgba(30,10,5,0.3)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 1, 20, 6, 0, 0, TAU); ctx.fill(); const TC = CB.Toon ? CB.Toon.cfg() : {}, mv = Math.hypot(p.vx, p.vy) > 30; let sq = 1; if (TC.squash && mv) sq *= 1 + Math.sin(p.ph * 2) * 0.08; if (TC.beat && !mv) sq *= 1 - CB.Toon.beat().k * 0.09; CB.drawCell(ctx, CB.skinById(CB.Save.data.skin), p.x, p.y, { t: p.t, dir: p.dir, run: mv, ph: p.ph, mood: 'happy', squash: sq, lean: p.vx / 240 * 0.08 * (TC.squash ? 2 : 1) }); } });
      ents.sort((a, b) => a.y - b.y).forEach((e) => e.f());
      if (this.walkTo) { ctx.strokeStyle = 'rgba(255,246,224,0.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(this.walkTo.x, this.walkTo.y, 16 + Math.sin(t * 8) * 3, 6, 0, 0, TAU); ctx.stroke(); }
      CB.FX.draw(ctx);
      ctx.restore();
      this.drawHUD(ctx, t, nr);
    }
    drawTerrainTiles(ctx) {
      const cam = this.cam;
      for (let iy = Math.floor((cam.y) / TS); iy <= Math.floor((cam.y + H) / TS); iy++) for (let ix = Math.floor(cam.x / TS); ix <= Math.floor((cam.x + W) / TS); ix++) {
        if (ix < 0 || iy < 0 || ix * TS > this.w.WORLD_W || iy * TS > this.w.WORLD_H) continue;
        const tl = terrainTile(this.w, this.isl, ix, iy), r = this.w.tileRes; ctx.drawImage(tl, PAD * r, PAD * r, TS * r, TS * r, ix * TS, iy * TS, TS + 1, TS + 1);
      }
    }
    drawNpc(ctx, n, t, near) {
      const A = CB.Art;
      ctx.fillStyle = 'rgba(30,10,5,0.28)'; ctx.beginPath(); ctx.ellipse(n.x, n.y + 1, 18, 5, 0, 0, TAU); ctx.fill();
      if (n.skin) CB.drawCell(ctx, CB.skinById(n.skin), n.x, n.y, { t: n.t, dir: n.dir, run: true, ph: n.t * 4, mood: 'happy', squash: 1 });
      else { CB.drawLook(ctx, 'rbc', n.x, n.y - 26, 20, n.t, '#d64541', { hidden: false }); A.face(ctx, n.x, n.y - 28, 14, { mood: 'happy' }); A.shoe(ctx, n.x - 9, n.y, n.dir, '#5a1010'); A.shoe(ctx, n.x + 9, n.y, n.dir, '#5a1010'); }
      if (!CB.Save.data.owTalk[this.isl.id + n.id]) { A.panel(ctx, n.x - 12, n.y - 96 + Math.sin(t * 5) * 3, 24, 26, '#ffd84a', 8); A.text(ctx, '!', n.x, n.y - 83 + Math.sin(t * 5) * 3, 18, A.INK, 'center', false); }
      if (near) { ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(n.x, n.y + 1, 26, 8, 0, 0, TAU); ctx.stroke(); }
    }
    drawHUD(ctx, t, nr) {
      const A = CB.Art, isl = this.isl, w = this.w;
      // nombre de la isla
      A.panel(ctx, 12, 10, 300, 52, '#fff6e0', 12);
      A.text(ctx, isl.id === 5 ? 'COVID-19: THE LAST BREATH' : isl.tutorial ? 'ISLA MÉDULA · ACADEMIA' : isl.name.toUpperCase(), 26, 28, isl.id === 5 ? 15 : 20, '#c8322b', 'left', false, 'title');
      A.text(ctx, (isl.person || '') + ' · ⚡ ' + CB.Save.data.atp + ' ATP · 💎 ' + this.crystalsFound() + '/5', 26, 50, 13, A.INK, 'left', false);
      // objetivo con flecha
      const obj = this.objective();
      const ow = 360, ox = W / 2 - ow / 2 + 40;
      A.panel(ctx, ox, 10, ow, 40, '#ffd84a', 12);
      A.text(ctx, obj ? 'OBJETIVO: ' + (obj.d ? obj.d.name : '') : isl.tutorial ? '¡GRADUADO! Zarpa desde el muelle' : '¡ISLA COMPLETADA! Visita el Coliseo', ox + ow / 2, 31, obj && obj.d && obj.d.name.length > 26 ? 13 : 15, A.INK, 'center', false);
      if (obj) {
        const sx = obj.x - this.cam.x, sy = obj.y - 60 - this.cam.y;
        if (sx < 30 || sx > W - 30 || sy < 70 || sy > H - 30) {
          const cx = W / 2, cy = H / 2, a = Math.atan2(sy - cy, sx - cx), ex = U.clamp(cx + Math.cos(a) * 420, 40, W - 40), ey = U.clamp(cy + Math.sin(a) * 230, 80, H - 40);
          ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-12, -14); ctx.lineTo(-6, 0); ctx.lineTo(-12, 14); ctx.closePath(); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
        }
      }
      // minimapa
      const mx = W - 166, my = 10;
      A.panel(ctx, mx, my, 156, 171, '#fff6e0', 10);
      ctx.drawImage(w.mm, mx + 3, my + 3);
      const mk = w.mk;
      for (const s of w.sites) { const st = this.siteState(s); ctx.fillStyle = st === 'done' ? '#ffd84a' : st === 'locked' ? '#8a8073' : st === 'next' ? '#e8574a' : '#2e5e8a'; ctx.beginPath(); ctx.arc(mx + 3 + w.mox + s.x * mk, my + 3 + w.moy + s.y * mk, s.kind === 'boss' ? 4 : 3, 0, TAU); ctx.fill(); }
      for (const c of w.crystals) if (!CB.Save.data.coins[c.id] && Math.hypot(c.x - this.p.x, c.y - this.p.y) < 500) { ctx.fillStyle = '#ffd84a'; ctx.fillRect(mx + 3 + w.mox + c.x * mk - 1, my + 3 + w.moy + c.y * mk - 1, 3, 3); }
      ctx.fillStyle = '#fff'; ctx.strokeStyle = A.INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(mx + 3 + w.mox + this.p.x * mk, my + 3 + w.moy + this.p.y * mk, 4 + Math.sin(t * 6), 0, TAU); ctx.fill(); ctx.stroke();
      // tarjeta de interacción
      if (nr && !this.dialog && !this.menu) {
        let title, sub, act;
        if (nr.npc) { title = nr.npc.name; sub = 'Habitante de la isla'; act = 'Hablar'; }
        else {
          const s = nr.site, st = this.siteState(s);
          if (s.kind === 'dock') { title = 'Muelle'; sub = 'Vuelve al archipiélago'; act = 'Zarpar'; }
          else if (s.kind === 'shop') { title = 'Farmacia ✚'; sub = 'Armas, medallones y súpers con nombre de medicamento'; act = 'Entrar'; }
          else if (s.kind === 'rush') { title = 'Coliseo del Boss Rush'; sub = st === 'locked' ? '🔒 Derrota a todos los jefes de la isla' : 'Todos los jefes de la isla seguidos'; act = 'Entrar'; }
          else {
            const d = s.d, cat = CB.CATS[d.cat] || CB.CATS.viral;
            title = d.name; act = st === 'locked' ? 'Bloqueado' : 'Entrar';
            sub = (d.kind === 'save' ? '🆘 Run and Save (opcional) · rescata a ' + CB.skinById(d.reward).name : d.kind === 'lesson' ? '🎓 Clase ' + d.n + ' · ' + d.agent : d.exam ? '🎓 Examen final · ¡aquí sí cuenta tu vida!' : d.tutorial ? '✈ Clase ' + d.n + ' · ' + d.agent : d.kind === 'boss' ? '☠ JEFE · ' + d.title : d.kind === 'flight' ? '✈ Ruta de vuelo (opcional)' : cat.name + ' · ' + (CB.ORGANS[d.organ] || {}).name) + (CB.Save.data.grades[s.id] ? ' · Nota ' + CB.Save.data.grades[s.id] : '') + (st === 'locked' ? ' · 🔒' : '');
          }
        }
        const pw = 520, px = W / 2 - pw / 2, py = H - 92;
        A.panel(ctx, px, py, pw, 76, '#fff6e0', 14);
        A.text(ctx, title, px + 18, py + 24, title.length > 30 ? 16 : 20, '#c8322b', 'left', false);
        A.text(ctx, sub.length > 70 ? sub.slice(0, 68) + '…' : sub, px + 18, py + 52, 13, A.INK, 'left', false);
        const bw = CB.drawPrompt(ctx, 'jump', px + pw - 120, py + 38, 16);
        A.text(ctx, act, px + pw - 120 + bw / 2 + 6, py + 39, 16, A.INK, 'left', false);
      } else if (!this.dialog && !this.menu) {
        const I = CB.Input, hint = (CB.Touch.visible || I.lastDevice === 'touch') ? 'Joystick o toca el suelo para caminar · toca un lugar para entrar · ☰ menú' : (I.lastDevice === 'pad' && I.padConnected) ? 'Stick para caminar · ' + I.label('jump') + ' entrar/hablar · ' + I.label('dash') + ' correr · ' + I.label('pause') + ' menú' : 'Muévete con ' + [I.label('up'), I.label('left'), I.label('down'), I.label('right')].join(' ') + ' · ' + I.label('jump') + ' entrar/hablar · ' + I.label('dash') + ' correr · ' + I.label('pause') + ' menú · o haz clic en el suelo';
        A.text(ctx, hint, W / 2, H - 18, 13, '#fff6e0');
      }
      // botón de menú (táctil)
      A.panel(ctx, W - 60, H - 60, 50, 50, '#fff6e0', 10); A.text(ctx, '☰', W - 35, H - 34, 24, A.INK, 'center', false);
      if (this.msg) { A.panel(ctx, W / 2 - 260, 60, 520, 40, '#2e5e8a', 10); A.text(ctx, this.msg.s, W / 2, 81, 15, '#fff6e0', 'center', false); }
      // diálogo
      if (this.dialog) {
        const d = this.dialog, n = d.n, line = d.lines[d.i] || '';
        A.panel(ctx, 40, H - 170, W - 80, 150, '#fff6e0', 16);
        ctx.save(); ctx.translate(110, H - 52); ctx.scale(1.6, 1.6);
        if (n.skin) CB.drawCell(ctx, CB.skinById(n.skin), 0, 0, { t, dir: 1, mood: 'happy', squash: 1 }); else { CB.drawLook(ctx, 'rbc', 0, -26, 20, t, '#d64541', { hidden: false }); A.face(ctx, 0, -28, 14, { mood: 'happy' }); }
        ctx.restore();
        A.text(ctx, n.name, 190, H - 146, 18, '#c8322b', 'left', false);
        const shown = line.slice(0, Math.floor(d.t * 70) + 1);
        A.wrap(ctx, shown, 190, H - 128, W - 300, 15, A.INK, 20);
        A.text(ctx, (d.i + 1) + '/' + d.lines.length + ' ▶', W - 70, H - 36, 13, '#5a4632', 'right', false);
      }
      if (this.menu) { ctx.fillStyle = 'rgba(20,10,4,0.6)'; ctx.fillRect(0, 0, W, H); A.panel(ctx, W / 2 - 190, 34, 380, 468, '#f6ead0', 16); A.text(ctx, 'MENÚ', W / 2, 62, 26, '#c8322b', 'center', false, 'title'); this.menu.draw(ctx); }
    }
  }
  CB.OverworldScene = OverworldScene;
  CB.OW = { TOP, buildWorld };
})(window.CB);
