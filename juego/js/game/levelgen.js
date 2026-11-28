// Generación de niveles Run & Gun (deterministas por enfermedad) y escenarios del cuerpo humano.
(function (CB) {
  const U = CB.U, TAU = Math.PI * 2, W = CB.W, H = CB.H;

  // ---------- Temas visuales por órgano ----------
  CB.THEMES = {
    mucosa:   { sky: ['#f7cfc6', '#e8a49a'], far: '#e59a8f', mid: '#d9776b', ground: '#c95f55', top: '#f2b8ae', liquid: '#bfe08a', dF: 'folds', dM: 'cilia', fx: 'mucus', name: 'Mucosa' },
    teeth:    { sky: ['#f7d9d3', '#eaa9a6'], far: '#f3ead6', mid: '#d47a7a', ground: '#c46a6a', top: '#f5f0e1', liquid: '#cbe7f5', dF: 'teeth', dM: 'bumps', fx: 'saliva', name: 'Boca' },
    eye:      { sky: ['#eef7fb', '#bcd9e8'], far: '#7fb3d5', mid: '#e8b5b0', ground: '#e0b5aa', top: '#fff2ec', liquid: '#cfe9f7', dF: 'iris', dM: 'veins', fx: 'eye', name: 'Ojo' },
    ear:      { sky: ['#f5dcbd', '#e3b88a'], far: '#d9a46d', mid: '#c98e5a', ground: '#b9804f', top: '#f0cfa2', liquid: '#e9d38b', dF: 'spiral', dM: 'bumps', fx: 'sound', name: 'Oído' },
    lymph:    { sky: ['#edf3de', '#c9dcb0'], far: '#a9c78a', mid: '#8fb06a', ground: '#7b9c58', top: '#d6e8b8', liquid: '#e9f2d0', dF: 'nodes', dM: 'vessels', fx: 'lymph', name: 'Ganglio' },
    lung:     { sky: ['#f9dbe0', '#eab0bb'], far: '#e39aa8', mid: '#d47f90', ground: '#c46a7c', top: '#f7c6d0', liquid: '#f4e1c1', dF: 'alveoli', dM: 'bronchi', fx: 'breath', name: 'Pulmón' },
    alveoli:  { sky: ['#fbe3e8', '#f0bcc6'], far: '#eaa6b4', mid: '#d98b9c', ground: '#c97588', top: '#fad1da', liquid: '#f5e6c8', dF: 'alveoli', dM: 'alveoli', fx: 'breath', name: 'Alvéolos' },
    heart:    { sky: ['#e88b8b', '#b83b3b'], far: '#c75050', mid: '#a83434', ground: '#8e2a2a', top: '#e27272', liquid: '#7b1010', dF: 'muscle', dM: 'valves', fx: 'heart', name: 'Corazón' },
    neuron:   { sky: ['#3a3657', '#5b4d80'], far: '#5e5486', mid: '#7a6aa6', ground: '#6c5b8a', top: '#c9b8e8', liquid: '#7fb3d5', dF: 'neurons', dM: 'sparks', fx: 'neuro', name: 'Nervios' },
    brain:    { sky: ['#f4dbe4', '#d9a8c0'], far: '#e6b6cb', mid: '#c98fac', ground: '#b9799a', top: '#f2c9da', liquid: '#d6eaf8', dF: 'gyri', dM: 'neurons', fx: 'neuro', name: 'Cerebro' },
    gut:      { sky: ['#f5cfb0', '#e0a07a'], far: '#e3a882', mid: '#cf8a63', ground: '#b86b4b', top: '#f2c4a4', liquid: '#cddc39', dF: 'folds', dM: 'villi', fx: 'gut', name: 'Intestino' },
    liver:    { sky: ['#d07f66', '#8e3f2f'], far: '#a5503d', mid: '#8a3c2c', ground: '#6e2c1f', top: '#c66a52', liquid: '#c5a83a', dF: 'lobules', dM: 'bumps', fx: 'liver', name: 'Hígado' },
    pancreas: { sky: ['#f7e1b8', '#e2b77a'], far: '#e6c08a', mid: '#d4a466', ground: '#c2894a', top: '#f3d6a6', liquid: '#e8d48a', dF: 'lobules', dM: 'bumps', fx: 'hormone', name: 'Páncreas' },
    kidney:   { sky: ['#e09a88', '#a85a4a'], far: '#b86656', mid: '#9a4c3c', ground: '#7b3528', top: '#d4877a', liquid: '#f4e07a', dF: 'nephrons', dM: 'vessels', fx: 'filter', name: 'Riñón' },
    bladder:  { sky: ['#f6e8b5', '#e0c370'], far: '#e8cf86', mid: '#d6b460', ground: '#c9a04a', top: '#f3dd9a', liquid: '#f7e98e', dF: 'folds', dM: 'bumps', fx: 'bladder', name: 'Vejiga' },
    blood:    { sky: ['#a52424', '#5e0f0f'], far: '#7d1717', mid: '#b83232', ground: '#c45050', top: '#f5a3a3', liquid: '#5a0a0a', dF: 'vessel', dM: 'rbcs', fx: 'blood', name: 'Torrente sanguíneo' },
    skin:     { sky: ['#fde8d6', '#efc3a0'], far: '#e9b48e', mid: '#d99f78', ground: '#c98a62', top: '#f6d2b4', liquid: '#f6e7c1', dF: 'layers', dM: 'hairs', fx: 'skin', name: 'Piel' },
    marrow:   { sky: ['#f7e5cf', '#e6b98f'], far: '#efd2ae', mid: '#d9a679', ground: '#c9915f', top: '#f3dcbc', liquid: '#e6a08f', dF: 'trabeculae', dM: 'cells', fx: 'marrow', name: 'Médula ósea' }
  };

  // Dibujo de decoraciones de fondo
  function decor(ctx, kind, x, y, s, t, col, th) {
    const INK = CB.Art.INK;
    ctx.fillStyle = col; ctx.strokeStyle = 'rgba(26,16,8,0.45)'; ctx.lineWidth = 2;
    switch (kind) {
      case 'folds': ctx.beginPath(); ctx.ellipse(x, y, s * 1.4, s * 2.2, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(x, y + s * 0.3, s * 0.8, s * 1.6, 0, 0, TAU); ctx.stroke(); break;
      case 'cilia': for (let i = 0; i < 5; i++) { const bx = x + i * s * 0.35; ctx.beginPath(); ctx.moveTo(bx, H); ctx.quadraticCurveTo(bx + Math.sin(t * 2 + i + x) * s * 0.5, H - s * 2, bx + Math.sin(t * 2 + i + x * 0.1) * s, H - s * 3.2); ctx.lineWidth = 6; ctx.strokeStyle = col; ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(26,16,8,0.35)'; ctx.stroke(); } break;
      case 'teeth': ctx.fillStyle = col; CB.Art.roundRect(ctx, x - s, y - s * 2.5, s * 2, s * 3.5, s * 0.7); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(x - s * 0.6, y - s * 2.2, s * 0.3, s * 1.5); break;
      case 'bumps': ctx.beginPath(); ctx.arc(x, y + s, s * 1.4, Math.PI, TAU); ctx.fill(); ctx.stroke(); break;
      case 'iris': ctx.beginPath(); ctx.arc(x, y, s * 3, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(26,16,8,0.7)'; ctx.beginPath(); ctx.arc(x, y, s * (1.1 + 0.35 * (0.5 + 0.5 * Math.sin(t * 0.7 + x * 0.01))), 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.4)'; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * s * 1.4, y + Math.sin(a) * s * 1.4); ctx.lineTo(x + Math.cos(a) * s * 2.9, y + Math.sin(a) * s * 2.9); ctx.stroke(); } break;
      case 'veins': ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); for (let i = 0; i < 5; i++) ctx.lineTo(x + i * s * 0.6, y - s * 0.4 * Math.sin(i * 1.7 + x)); ctx.stroke(); break;
      case 'spiral': ctx.lineWidth = s * 0.35; ctx.strokeStyle = col; ctx.beginPath(); for (let a = 0; a < 14; a += 0.2) ctx.lineTo(x + Math.cos(a) * a * s * 0.2, y + Math.sin(a) * a * s * 0.2); ctx.stroke(); break;
      case 'nodes': s *= 1 + 0.06 * Math.sin(t * 2 + x); ctx.beginPath(); ctx.ellipse(x, y, s * 2, s * 1.4, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x + Math.cos(i) * s, y + Math.sin(i * 2) * s * 0.6, s * 0.25, 0, TAU); ctx.fill(); } break;
      case 'vessels': ctx.lineWidth = s * 0.5; ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(x - s * 2, y); ctx.bezierCurveTo(x - s, y - s * 2, x + s, y + s * 2, x + s * 2, y - s); ctx.stroke(); break;
      case 'alveoli': for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x + Math.cos(i * 1.05) * s * 1.1, y + Math.sin(i * 1.05) * s * 1.1, s * 0.75, 0, TAU); ctx.fill(); ctx.stroke(); } ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.arc(x, y, s * 0.6, 0, TAU); ctx.fill(); break;
      case 'bronchi': ctx.lineCap = 'round'; ctx.strokeStyle = col; const br = (bx, by, a, l, d) => { if (d > 3) return; const ex = bx + Math.cos(a) * l, ey = by + Math.sin(a) * l; ctx.lineWidth = 10 - d * 2.4; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke(); br(ex, ey, a - 0.5, l * 0.7, d + 1); br(ex, ey, a + 0.5, l * 0.7, d + 1); }; br(x, H, -Math.PI / 2, s * 2, 0); break;
      case 'muscle': ctx.strokeStyle = 'rgba(26,16,8,0.25)'; ctx.lineWidth = 3; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x, y + i * s * 0.6); ctx.quadraticCurveTo(x + s * 2, y + i * s * 0.6 - s, x + s * 4, y + i * s * 0.6); ctx.stroke(); } break;
      case 'valves': ctx.beginPath(); ctx.moveTo(x - s * 1.5, y); ctx.quadraticCurveTo(x, y + s * 2 + Math.sin(t * 3) * s * 0.5, x + s * 1.5, y); ctx.closePath(); ctx.fill(); ctx.stroke(); break;
      case 'neurons': ctx.strokeStyle = col; ctx.lineWidth = 3; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + x; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a) * s * 1.5, y + Math.sin(a) * s * 1.5 + s * 0.4, x + Math.cos(a) * s * 3, y + Math.sin(a) * s * 3); ctx.stroke(); const k = ((t * 0.9 + i * 0.37 + x * 0.001) % 1); const px = x + Math.cos(a) * s * 3 * (1 - k), py = y + Math.sin(a) * s * 3 * (1 - k); ctx.fillStyle = 'rgba(255,240,150,' + (0.9 - k * 0.5) + ')'; ctx.beginPath(); ctx.arc(px, py, 2.5 + (1 - k) * 1.5, 0, TAU); ctx.fill(); } ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, s * 0.7, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(26,16,8,0.45)'; ctx.lineWidth = 2; ctx.stroke(); break;
      case 'sparks': if (Math.sin(t * 6 + x) > 0.6) { ctx.strokeStyle = '#f9e79f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s * 0.5, y + s * 0.6); ctx.lineTo(x + s * 0.1, y + s * 0.8); ctx.lineTo(x + s * 0.7, y + s * 1.5); ctx.stroke(); } break;
      case 'gyri': ctx.lineWidth = s * 0.45; ctx.strokeStyle = col; ctx.beginPath(); for (let i = 0; i <= 12; i++) ctx.lineTo(x + i * s * 0.5, y + Math.sin(i * 1.3) * s * 0.9 + Math.cos(i * 0.6) * s * 0.5); ctx.stroke(); break;
      case 'villi': for (let i = 0; i < 4; i++) { const bx = x + i * s * 0.9, hgt = s * (3 + (i % 2)) * (1 + 0.18 * Math.sin(t * 2.2 - (x + i * 30) * 0.02)); ctx.save(); ctx.translate(bx + s * 0.35, H); ctx.rotate(Math.sin(t * 1.6 + x * 0.05 + i) * 0.12); ctx.fillStyle = col; CB.Art.roundRect(ctx, -s * 0.35, -hgt, s * 0.7, hgt + s, s * 0.35); ctx.fill(); ctx.stroke(); ctx.restore(); } break;
      case 'lobules': ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ctx.lineTo(x + Math.cos(a) * s * 1.6, y + Math.sin(a) * s * 1.6); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(26,16,8,0.25)'; ctx.beginPath(); ctx.arc(x, y, s * 0.3, 0, TAU); ctx.fill(); break;
      case 'nephrons': ctx.lineWidth = s * 0.35; ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(x, y - s, s * 0.8, 0, TAU); ctx.moveTo(x + s * 0.8, y - s); ctx.lineTo(x + s * 0.8, y + s * 2); ctx.arc(x + s * 1.4, y + s * 2, s * 0.6, Math.PI, 0, true); ctx.lineTo(x + s * 2, y - s * 0.5); ctx.stroke(); break;
      case 'vessel': ctx.fillStyle = col; ctx.fillRect(x, 0, s * 4, H); ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(x, 0, s * 0.6, H); break;
      case 'rbcs': { const ox = ((x + t * 60) % 3000); ctx.save(); ctx.translate(x, y + Math.sin(t + x) * 10); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, s * 1.3, s * 0.9, Math.sin(t + ox) * 0.4, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.6, s * 0.4, 0, 0, TAU); ctx.fill(); ctx.restore(); break; }
      case 'layers': ctx.strokeStyle = col; ctx.lineWidth = s * 0.5; for (let i = 0; i < 3; i++) { ctx.beginPath(); for (let k = 0; k <= 8; k++) ctx.lineTo(x + k * s * 0.8, y + i * s * 1.1 + Math.sin(k * 0.9 + i) * s * 0.35); ctx.stroke(); } break;
      case 'hairs': ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, H); ctx.quadraticCurveTo(x + s, H - s * 3, x + s * 0.4 + Math.sin(t + x) * 4, H - s * 5); ctx.stroke(); break;
      case 'trabeculae': ctx.beginPath(); ctx.arc(x, y, s * 1.8, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(160,90,60,0.35)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(x + Math.cos(i * 1.3) * s, y + Math.sin(i * 1.3) * s, s * 0.45, s * 0.3, i, 0, TAU); ctx.fill(); } break;
      case 'cells': y -= ((t * 18 + x * 0.7) % 260); ctx.beginPath(); ctx.arc(x, y, s * 0.8, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(100,50,100,0.35)'; ctx.beginPath(); ctx.arc(x + s * 0.2, y, s * 0.35, 0, TAU); ctx.fill(); break;
    }
  }

  // Latido "lub-dub" (0..1), unas 70 pulsaciones por minuto
  CB.heartbeat = (t) => { const ph = t % 0.86; return Math.max(Math.exp(-Math.pow(ph / 0.05, 2)), 0.65 * Math.exp(-Math.pow((ph - 0.19) / 0.05, 2))); };

  // Efectos animados del ambiente según el órgano (partículas en pantalla con paralaje)
  CB.drawThemeFX = function (ctx, lvl, camX, t, hb, br) {
    const th = lvl.theme, fx = th.fx;
    let dt = t - (lvl._lt == null ? t : lvl._lt); if (dt < 0 || dt > 0.1) dt = 0.016; lvl._lt = t;
    const dcam = camX - (lvl._lc == null ? camX : lvl._lc); lvl._lc = camX;
    const P = lvl.bgP || (lvl.bgP = []);
    const add = (o) => { if (P.length < 90) P.push(Object.assign({ age: 0, f: 0.45 }, o)); };
    const R = Math.random, rn = (a, b) => a + R() * (b - a);
    switch (fx) {
      case 'mucus': if (R() < dt * 1.6) add({ k: 'drip', x: rn(0, W), y: -10, vy: rn(60, 120), r: rn(4, 8), col: th.liquid }); if (R() < dt * 2) add({ k: 'dust', x: W + 10, y: rn(40, 420), vx: rn(-120, -60), vy: 0, r: rn(1.5, 3), col: 'rgba(255,255,255,0.6)' }); break;
      case 'saliva': case 'bladder': case 'gut': if (R() < dt * 3) add({ k: 'bubble', x: rn(0, W), y: H + 10, vy: rn(-70, -30), r: rn(3, 9), col: fx === 'gut' ? 'rgba(220,240,120,0.55)' : 'rgba(255,255,255,0.55)' }); break;
      case 'eye': if (R() < dt * 0.7) add({ k: 'drip', x: rn(0, W), y: -10, vy: rn(50, 90), r: rn(5, 9), col: 'rgba(200,235,255,0.8)' }); break;
      case 'sound': if (R() < dt * 0.9) add({ k: 'ring', x: rn(W * 0.6, W), y: rn(120, 380), r: 10, vr: 90, col: 'rgba(255,240,210,0.7)', life: 2.5 }); break;
      case 'lymph': case 'liver': case 'filter': case 'hormone': if (R() < dt * 4) add({ k: fx === 'hormone' ? 'hex' : 'flow', x: W + 10, y: rn(60, 440), vx: rn(-90, -40), vy: rn(-8, 8), r: rn(2.5, 5), col: fx === 'lymph' ? 'rgba(255,250,200,0.75)' : fx === 'liver' ? 'rgba(120,20,20,0.5)' : fx === 'filter' ? 'rgba(244,224,122,0.8)' : 'rgba(255,255,255,0.6)' }); break;
      case 'breath': { const dir = Math.cos(t * 1.3) > 0 ? 1 : -1; if (R() < dt * 5) add({ k: 'wisp', x: dir > 0 ? -20 : W + 20, y: rn(40, 400), vx: dir * rn(120, 220), vy: 0, r: rn(18, 40), col: 'rgba(255,255,255,0.22)' }); break; }
      case 'heart': if (hb > 0.7 && !lvl._beat) { lvl._beat = true; for (let i = 0; i < 6; i++) add({ k: 'flow', x: rn(0, W), y: rn(80, 420), vx: rn(-60, 60), vy: rn(-60, 60), r: rn(3, 6), col: 'rgba(255,200,200,0.7)', life: 1 }); } if (hb < 0.3) lvl._beat = false; break;
      case 'neuro': if (R() < dt * 2.5) add({ k: 'spark', x: W + 10, y: rn(60, 420), vx: rn(-420, -260), vy: 0, r: 3, col: 'rgba(255,240,150,0.95)', life: 2 }); break;
      case 'blood': if (R() < dt * 9) add({ k: 'rbc', x: W + 30, y: rn(30, 450), vx: rn(-380, -200), vy: rn(-15, 15), r: rn(7, 13), col: '#c0392b', rot: R() * 6 }); if (R() < dt * 3) add({ k: 'flow', x: W + 10, y: rn(30, 450), vx: rn(-300, -200), vy: 0, r: 2, col: 'rgba(255,220,180,0.7)' }); break;
      case 'skin': if (R() < dt * 0.8) add({ k: 'drip', x: rn(0, W), y: -10, vy: rn(30, 60), r: rn(4, 7), col: 'rgba(200,235,255,0.75)' }); break;
      case 'marrow': if (R() < dt * 2.5) add({ k: 'cell', x: rn(0, W), y: H + 15, vy: rn(-60, -30), vx: rn(-10, 10), r: rn(5, 9), col: R() < 0.6 ? 'rgba(214,69,65,0.65)' : 'rgba(250,245,235,0.8)' }); break;
    }
    // actualizar y dibujar
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i]; p.age += dt;
      p.x += (p.vx || 0) * dt - dcam * p.f; p.y += (p.vy || 0) * dt;
      if (p.k === 'drip') p.vy += 60 * dt;
      if (p.vr) p.r += p.vr * dt;
      if ((p.life && p.age > p.life) || p.y > H + 30 || p.y < -40 || p.x < -60 || p.x > W + 80) { P.splice(i, 1); continue; }
      const fade = p.life ? Math.max(0, 1 - p.age / p.life) : 1;
      ctx.globalAlpha = fade;
      switch (p.k) {
        case 'drip': ctx.fillStyle = p.col; ctx.beginPath(); ctx.moveTo(p.x, p.y - p.r * 2.2); ctx.quadraticCurveTo(p.x + p.r, p.y, p.x, p.y + p.r); ctx.quadraticCurveTo(p.x - p.r, p.y, p.x, p.y - p.r * 2.2); ctx.fill(); break;
        case 'bubble': ctx.strokeStyle = p.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x + Math.sin(p.age * 4 + p.r) * 4, p.y, p.r, 0, TAU); ctx.stroke(); break;
        case 'ring': ctx.strokeStyle = p.col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, Math.PI * 0.6, Math.PI * 1.4); ctx.stroke(); break;
        case 'wisp': ctx.fillStyle = p.col; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * 2, p.r * 0.5, 0, 0, TAU); ctx.fill(); break;
        case 'spark': ctx.strokeStyle = p.col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 40, p.y + Math.sin(p.age * 30) * 3); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, TAU); ctx.fill(); break;
        case 'rbc': ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot + p.age * 2); ctx.globalAlpha = 0.55 * fade; ctx.fillStyle = p.col; ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.3, p.r * 0.9, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(0, 0, p.r * 0.6, p.r * 0.4, 0, 0, TAU); ctx.fill(); ctx.restore(); break;
        case 'hex': ctx.strokeStyle = p.col; ctx.lineWidth = 1.5; ctx.beginPath(); for (let k = 0; k < 6; k++) ctx.lineTo(p.x + Math.cos(k * 1.047 + p.age) * p.r, p.y + Math.sin(k * 1.047 + p.age) * p.r); ctx.closePath(); ctx.stroke(); break;
        case 'cell': ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x + Math.sin(p.age * 2 + p.r) * 6, p.y, p.r, 0, TAU); ctx.fill(); break;
        default: ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    // superposiciones de pantalla
    if ((fx === 'heart' || fx === 'blood') && !(CB.Toon && CB.Toon.on('calm'))) { ctx.fillStyle = `rgba(200,30,30,${(hb * 0.12).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
    if (fx === 'breath') { ctx.fillStyle = `rgba(255,255,255,${(0.05 + br * 0.04).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
    if (fx === 'eye') { // parpadeo ocasional del ojo gigante
      const ph = t % 7; if (ph < 0.35) { const k = Math.sin(ph / 0.35 * Math.PI); ctx.fillStyle = 'rgba(160,90,80,0.55)'; ctx.fillRect(0, 0, W, H * 0.5 * k); ctx.fillRect(0, H - H * 0.5 * k, W, H * 0.5 * k); }
    }
    if (fx === 'gut') { // onda de peristalsis
      const wx = ((t * 160) % (W + 400)) - 200; const g2 = ctx.createRadialGradient(wx, H * 0.6, 10, wx, H * 0.6, 220); g2.addColorStop(0, 'rgba(120,40,20,0.14)'); g2.addColorStop(1, 'rgba(120,40,20,0)'); ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);
    }
  };

  // Primer plano: siluetas que cuelgan del techo y pasan más rápido que el juego (profundidad estilo Cuphead)
  CB.drawForeground = function (ctx, lvl, camX, t) {
    if (!CB.Art.hiQ() || lvl.flight) return;
    const th = lvl.theme, col = th.fx === 'neuro' ? 'rgba(20,16,35,0.88)' : 'rgba(40,14,8,0.82)';
    const sp = 520, off = (camX * 1.3) % sp, bt = CB.Toon && CB.Toon.on('beat') ? CB.Toon.beat().k * 10 : 0;
    ctx.fillStyle = col; ctx.strokeStyle = '#1a1008'; ctx.lineWidth = 3;
    for (let k = -1; k < W / sp + 2; k++) {
      const x = k * sp - off, seed = Math.floor((camX * 1.3 + x) / sp);
      const h = 28 + ((seed * 37) % 5) * 9 + bt, w = 120 + ((seed * 53) % 4) * 30;
      ctx.beginPath(); ctx.moveTo(x - w / 2, -5);
      ctx.bezierCurveTo(x - w * 0.4, h * 0.8, x - w * 0.15, h + Math.sin(t + seed) * 4, x, h + 6 + Math.sin(t * 1.3 + seed) * 4);
      ctx.bezierCurveTo(x + w * 0.15, h, x + w * 0.4, h * 0.7, x + w / 2, -5); ctx.closePath(); ctx.fill();
      // gota que cuelga
      const dl = (t * 0.7 + seed * 0.37) % 1;
      ctx.beginPath(); ctx.ellipse(x, h + 10 + dl * 14, 4, 5 + dl * 3, 0, 0, Math.PI * 2); ctx.fill();
    }
  };

  // Dónde ponerle ojos a cada tipo de decorado (estilo caricaturesco): desplazamiento vertical en múltiplos de su tamaño
  const FACE_AT = { folds: -0.7, teeth: -1.6, bumps: 0.3, nodes: -0.2, alveoli: 0, valves: 0.4, lobules: -0.3, trabeculae: -0.4 };
  // Fondo de paralaje
  CB.drawBackground = function (ctx, lvl, camX, t) {
    const th = lvl.theme, TC = CB.Toon ? CB.Toon.cfg() : {};
    if (TC.calm) t = t * 0.3; // modo Sobrio: el fondo se mueve más despacio
    const PS = (TC.faces || TC.react) && CB.Toon ? CB.Toon.playerScreen(camX) : null;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // halo central tipo foco de cine
    if (!lvl.flight) { ctx.fillStyle = 'rgba(255,250,235,0.18)'; ctx.beginPath(); ctx.ellipse(W / 2, H * 0.35, W * 0.45, H * 0.4, 0, 0, TAU); ctx.fill(); }
    const hb = CB.heartbeat(t), br = Math.sin(t * 1.3);
    const mod = th.fx === 'heart' || th.fx === 'blood' ? 1 + hb * 0.07 : (th.fx === 'breath' ? 1 + br * 0.07 : (th.fx === 'gut' ? 1 + Math.sin(t * 1.8) * 0.03 : 1));
    lvl.decor.forEach((layer, li) => {
      const off = camX * layer.f;
      let di = 0;
      for (const d of layer.items) {
        const x = d.x - off; di++;
        if (x < -200 || x > W + 200) continue;
        if (!TC.beat && !TC.react && !TC.faces) { decor(ctx, layer.kind, x, d.y, d.s * mod, t, layer.col, th); continue; }
        ctx.save();
        // el escenario baila al ritmo de la música (estilo Cuphead)
        if (TC.beat) CB.Toon.dance(ctx, x, d.y + d.s, di + li, li === 0 ? 0.5 : 1);
        // el entorno reacciona cuando el protagonista pasa cerca
        if (TC.react && PS && li > 0) { const dd = Math.abs(x - PS.x); if (dd < 130) { const k = 1 - dd / 130; ctx.translate(x, d.y + d.s); ctx.rotate(Math.sin(t * 16 + di) * 0.1 * k); ctx.scale(1 + k * 0.05, 1 - k * 0.05); ctx.translate(-x, -(d.y + d.s)); } }
        decor(ctx, layer.kind, x, d.y, d.s * mod, t, layer.col, th);
        // caras en el entorno: ojos que siguen al protagonista
        const fy = FACE_AT[layer.kind];
        if (TC.faces && fy != null && di % 2 === 0) CB.Toon.eyes(ctx, x, d.y + d.s * fy, Math.min(15, Math.max(6, d.s * 0.32)), PS ? PS.x : W / 2, PS ? PS.y : H / 2, di);
        ctx.restore();
      }
      // neblina atmosférica: aleja la capa lejana (profundidad)
      if (li === 0 && CB.Art.hiQ()) {
        const hz = ctx.createLinearGradient(0, 0, 0, H); hz.addColorStop(0, th.sky[0]); hz.addColorStop(1, th.sky[1]);
        ctx.globalAlpha = 0.38; ctx.fillStyle = hz; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
      }
    });
    // rayos de luz que se mecen (estilo foco de cine)
    if (CB.Art.hiQ() && th.fx !== 'neuro' && !lvl.flight) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        const bx = ((i * 380 - camX * 0.08) % (W + 400) + W + 400) % (W + 400) - 200, sw = Math.sin(t * 0.4 + i * 2) * 40;
        const g3 = ctx.createLinearGradient(bx, 0, bx + 160 + sw, H); g3.addColorStop(0, 'rgba(255,240,210,0.10)'); g3.addColorStop(1, 'rgba(255,240,210,0)');
        ctx.fillStyle = g3; ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx + 90, 0); ctx.lineTo(bx + 260 + sw, H); ctx.lineTo(bx + 120 + sw, H); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    CB.drawThemeFX(ctx, lvl, camX, t, hb, br);
    // partículas flotantes del ambiente
    if (TC.calm) return;
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 18; i++) { const px = ((i * 137 - camX * 0.7 + t * 20 * (i % 3 + 1)) % (W + 40) + W + 40) % (W + 40) - 20, py = (i * 71 + Math.sin(t + i) * 20) % H; ctx.beginPath(); ctx.arc(px, py, 2 + (i % 3), 0, TAU); ctx.fill(); }
  };

  function makeDecor(rng, th, len) {
    const layers = [];
    const far = { kind: th.dF, f: 0.25, col: th.far, items: [] }, mid = { kind: th.dM, f: 0.55, col: th.mid, items: [] };
    const span = (f) => len * f + W + 400;
    for (let x = -100; x < span(0.25); x += 140 + rng() * 160) far.items.push({ x, y: 120 + rng() * 220, s: 18 + rng() * 22 });
    for (let x = -100; x < span(0.55); x += 160 + rng() * 200) mid.items.push({ x, y: 230 + rng() * 200, s: 14 + rng() * 16 });
    if (th.dF === 'vessel') { far.items = []; for (let x = 0; x < span(0.25); x += 420) far.items.push({ x, y: 0, s: 14 }); }
    layers.push(far, mid);
    return layers;
  }

  // ---------- Generador de niveles ----------
  CB.LevelGen = {
    build(def, D, isCovid) {
      const rng = U.rng(U.hash(def.id) + 991);
      const r = (a, b) => a + rng() * (b - a);
      const pick = (arr) => arr[Math.floor(rng() * arr.length)];
      const organ = CB.ORGANS[def.organ] || CB.ORGANS.pulmon;
      const th = CB.THEMES[organ.theme] || CB.THEMES.lung;
      const pool = CB.ENEMY_POOLS[isCovid ? 'covid' : def.cat] || CB.ENEMY_POOLS.viral;
      const len = Math.round(4300 + D * 2600);
      const solids = [], movers = [], hazards = [], spawns = [], coinSpots = [], antigens = [], drippers = [], crushers = [];
      let x = 0, gy = 470;
      const ground = (x0, w, y) => { solids.push({ x: x0, y, w, h: H + 200 - y, ground: true }); };
      ground(0, 760, gy); x = 760;
      let segN = 0;
      const endArena = len - 1000;
      while (x < endArena) {
        segN++;
        const roll = rng();
        const gapP = 0.26 + D * 0.14;
        if (roll < gapP) {
          // foso (a veces con plataforma móvil)
          let gw = r(110, 150 + D * 50);
          const big = rng() < 0.25 + D * 0.25;
          if (big) {
            gw = r(230, 300);
            const vert = rng() < 0.4;
            const m = { x: x + gw / 2 - 60, y: gy - 10, w: 120, h: 18, oneWay: true, mover: true, plat: true, ax: vert ? 0 : gw / 2 - 70, ay: vert ? 65 : 0, sp: r(0.8, 1.3), ph: rng() * 6, bx: x + gw / 2 - 60, by: gy - (vert ? 65 : 20) };
            movers.push(m); solids.push(m);
          } else if (rng() < 0.45) antigens.push({ x: x + gw / 2, y: gy - 120, r: 16, t: rng() * 6, cd: 0 });
          if (rng() < 0.4) coinSpots.push({ x: x + gw / 2, y: gy - 150 });
          x += gw;
          gy = U.clamp(gy + pick([-40, -20, 0, 0, 20, 40]), 400, 480);
        }
        // segmento de suelo
        const sw = r(300, 560);
        ground(x, sw, gy);
        const feature = rng();
        if (feature < 0.35) {
          // plataformas elevadas
          const n = rng() < 0.5 ? 1 : 2;
          for (let i = 0; i < n; i++) {
            const pw = r(120, 190), px = x + r(30, Math.max(40, sw - pw - 30)), py = gy - r(115, 150) - i * 100;
            solids.push({ x: px, y: py, w: pw, h: 18, oneWay: true, plat: true });
            if (rng() < 0.55) coinSpots.push({ x: px + pw / 2, y: py - 40 });
            if (rng() < 0.45 + D * 0.3) spawns.push({ type: pick(pool.turret), x: px + pw / 2, y: py - 22 });
          }
        } else if (feature < 0.55 && segN > 1) {
          // obstáculo: espinas / cristales en el suelo
          const hw = r(50, 80 + D * 40);
          hazards.push({ x: x + sw / 2 - hw / 2, y: gy - 22, w: hw, h: 22, kind: 'spikes' });
          if (rng() < 0.5) antigens.push({ x: x + sw / 2, y: gy - 120, r: 16, t: rng() * 6, cd: 0 });
        } else if (feature < 0.72) {
          // escalón
          const sh = r(50, 70);
          solids.push({ x: x + sw * 0.45, y: gy - sh, w: sw * 0.4, h: sh + 4, ground: true, step: true });
          if (rng() < 0.4) coinSpots.push({ x: x + sw * 0.65, y: gy - sh - 60 });
        } else if (D > 0.3 && rng() < 0.6) {
          // válvula aplastante
          crushers.push({ x: x + sw / 2 - 40, w: 80, top: 0, bot: gy, t: rng() * 4, period: r(2.6, 3.4) - D * 0.6 });
        }
        // enemigos del segmento
        const nG = (rng() < 0.6 + D * 0.3 ? 1 : 0) + (rng() < D * 0.5 ? 1 : 0);
        for (let i = 0; i < nG; i++) spawns.push({ type: pick(pool.ground), x: x + r(80, sw - 40), y: gy - 30 });
        if (rng() < 0.45 + D * 0.35) spawns.push({ type: pick(pool.air), x: x + r(100, sw), y: r(160, 300) });
        if (segN % 3 === 0 && rng() < 0.7) { const sp = pick(pool.special); spawns.push({ type: sp, x: x + sw * 0.6, y: CB.ENEMY_TYPES[sp].beh === 'hider' ? r(200, 320) : gy - CB.ENEMY_TYPES[sp].r }); }
        if (rng() < 0.12 + D * 0.15) drippers.push({ x: x + r(60, sw - 60), t: rng() * 3, period: r(1.8, 2.6) - D * 0.5 });
        x += sw;
      }
      // arena final con el foco de la enfermedad
      gy = 470;
      ground(x, len - x + 400, gy);
      const coreX = len - 260;
      // garantizar 5 monedas
      while (coinSpots.length < 5) coinSpots.push({ x: r(900, endArena), y: r(250, 360) });
      const step = Math.floor(coinSpots.length / 5);
      const coins = [];
      for (let i = 0; i < 5; i++) { const c = coinSpots[Math.min(coinSpots.length - 1, i * step + Math.floor(rng() * step))]; coins.push({ id: def.id + '_c' + i, x: c.x, y: c.y, taken: CB.Save.data.coins[def.id + '_c' + i] }); }
      return {
        len, solids, movers, hazards, spawns, coins, antigens, drippers, crushers,
        theme: th, organ, decor: makeDecor(rng, th, len),
        core: { x: coreX, y: gy, r: 54, hp: Math.round(90 + D * 160), maxHp: Math.round(90 + D * 160), t: 0, fireT: 2, spawnT: 4, active: false, cat: isCovid ? 'covid' : def.cat }
      };
    },
    // Arena de jefe (una pantalla)
    arena(bdef) {
      const organ = CB.ORGANS[bdef.organ] || CB.ORGANS.pulmon;
      const th = CB.THEMES[bdef.theme || organ.theme] || CB.THEMES.lung;
      const rng = U.rng(U.hash(bdef.id));
      const solids = [{ x: -200, y: 470, w: W + 400, h: 300, ground: true }];
      for (const p of bdef.plats || []) solids.push({ x: p[0], y: p[1], w: p[2], h: 18, oneWay: true, plat: true });
      return { len: W, solids, movers: [], hazards: [], spawns: [], coins: [], antigens: [], drippers: [], crushers: [], theme: th, organ, decor: makeDecor(rng, th, W), core: null };
    }
  };
  CB.drawDecor = decor;
  CB.LevelGen.makeDecor = makeDecor;
})(window.CB);
