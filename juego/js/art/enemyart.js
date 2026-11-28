// DETALLES DE LOS ENEMIGOS (v2.9) — personalidad «estilo Cuphead» encima del aspecto base de cada enemigo.
// Se dibuja dentro de CB.drawLook (ya trasladado al centro del enemigo, con r = radio visual y dir = hacia dónde mira),
// solo en el modo «rico» (enemigos y jefes). Brazos con guantes, accesorios, gestos al atacar y detalles biológicos.
(function (CB) {
  const TAU = Math.PI * 2, INK = '#1a1008';
  const ink = (ctx, w) => { ctx.strokeStyle = INK; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; };
  const tint = (c, k) => CB.U.tint(c, k);
  // brazos de manguera con guantes (ondean, saludan o se agitan al atacar)
  const arms = (ctx, A, r, t, dir, col, o, k) => {
    k = k || 1; const ang = o.charge ? -1.1 : 0, sw = Math.sin(t * 6) * 0.35;
    const w = Math.max(3, r * 0.17);
    A.arm(ctx, -r * 0.8 * k, r * 0.1, -r * 1.35 * k, -r * 0.05 + Math.sin(t * 6) * r * 0.25 + (o.charge ? -r * 0.5 : 0), r * 0.25, w, col, w * 1.7, Math.PI + sw + ang, !o.charge);
    A.arm(ctx, r * 0.8 * k, r * 0.1, r * 1.35 * k, -r * 0.05 + Math.cos(t * 6) * r * 0.25 + (o.charge ? -r * 0.5 : 0), -r * 0.25, w, col, w * 1.7, -sw - ang, !o.charge);
  };
  CB.lookExtras = function (ctx, look, r, t, o, dir, fill) {
    const A = CB.Art, col = o.flash ? '#fff' : tint(fill || '#888', -0.1);
    switch (look) {
      case 'virus': // viriones con brazos que se agitan y una gotita de moco
        arms(ctx, A, r, t, dir, col, o, 0.95); break;
      case 'corona': // mini corona y brazos
        arms(ctx, A, r, t, dir, col, o, 0.95);
        A.hat(ctx, 'crown', dir * r * 0.05, -r * 1.05, r * 0.7); break;
      case 'bacteria': case 'spiral': { // bacilo marchante: brazo que balancea y tambor/bandera
        const sw = Math.sin(t * 10);
        A.arm(ctx, -dir * r * 0.2, r * 0.25, -dir * r * 0.6 + sw * r * 0.25, r * 0.65, -dir * r * 0.2, Math.max(3, r * 0.16), col, r * 0.3, Math.PI / 2, true);
        if (look === 'spiral' && o.state === 'go') { ctx.strokeStyle = 'rgba(255,246,224,0.85)'; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-dir * r * 1.3, (i - 1) * r * 0.4); ctx.lineTo(-dir * r * 2.1, (i - 1) * r * 0.4); ctx.stroke(); } }
        break;
      }
      case 'coccus': { // coco artillero: casco y cañón que apunta y retrocede al disparar
        const rec = o.state === 'fire' ? -r * 0.25 : 0, cx = dir * r * 1.05 + dir * rec;
        ctx.save(); ctx.translate(cx, r * 0.15); ctx.scale(dir, 1);
        ctx.fillStyle = '#4d5656'; A.roundRect(ctx, -r * 0.2, -r * 0.2, r * 0.75, r * 0.4, r * 0.1); ctx.fill(); ink(ctx, 2.5); ctx.stroke();
        ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(r * 0.55, 0, r * 0.08, r * 0.17, 0, 0, TAU); ctx.fill();
        if (o.charge) { ctx.fillStyle = `rgba(255,216,74,${o.charge})`; ctx.beginPath(); ctx.arc(r * 0.6, 0, r * 0.2 * o.charge, 0, TAU); ctx.fill(); }
        ctx.restore();
        A.hat(ctx, 'helmet', -dir * r * 0.15, -r * 0.62, r * 0.95, '#6b7b3a');
        if (o.state === 'fire') { A.star(ctx, dir * r * 1.75, r * 0.15, r * 0.4, r * 0.18, 6, '#fff6c8'); A.text(ctx, '¡PUM!', dir * r * 1.6, -r * 0.7, Math.max(10, r * 0.5), '#ffd84a', 'center', INK); }
        break;
      }
      case 'mushroom': // hongo caminante con brazos y esporitas que caen del sombrero
        arms(ctx, A, r * 0.85, t, dir, '#f3e7cf', o, 0.8);
        ctx.fillStyle = 'rgba(232,220,138,0.9)'; for (let i = 0; i < 3; i++) { const k = (t * 0.7 + i / 3) % 1; ctx.beginPath(); ctx.arc((i - 1) * r * 0.5, -r * 0.1 + k * r * 1.2, 2.5, 0, TAU); ctx.fill(); }
        break;
      case 'spore': { // espora con pelusa y alitas
        for (const sd of [-1, 1]) { ctx.save(); ctx.translate(sd * r * 0.85, -r * 0.35); ctx.rotate(sd * (0.4 + Math.sin(t * 22) * 0.45)); ctx.fillStyle = 'rgba(255,253,242,0.85)'; ctx.beginPath(); ctx.ellipse(sd * r * 0.35, 0, r * 0.45, r * 0.22, 0, 0, TAU); ctx.fill(); ink(ctx, 2); ctx.stroke(); ctx.restore(); }
        break;
      }
      case 'pod': // cápsula que se infla y suelta una nube de esporas
        if (o.charge) { ctx.fillStyle = `rgba(232,220,138,${0.4 + o.charge * 0.5})`; for (let i = 0; i < 5; i++) { const an = i / 5 * TAU + t * 3; ctx.beginPath(); ctx.arc(Math.cos(an) * r * 0.7, -r * 0.8 + Math.sin(an) * r * 0.25, r * 0.18 * o.charge, 0, TAU); ctx.fill(); } }
        A.vein(ctx, r * 0.55, -r * 0.75, r * 0.18, t); break;
      case 'worm': { // gusano con segmentos, antenas y (si embiste) cinta de luchador
        ctx.strokeStyle = 'rgba(26,16,8,0.35)'; ctx.lineWidth = 2; for (let i = 1; i <= 7; i++) { const px = -dir * i * r * 0.22, py = Math.sin(t * 10 - i * 0.8) * r * 0.25; ctx.beginPath(); ctx.arc(px, py, r * 0.42, -1.2, 1.2); ctx.stroke(); }
        for (const sd of [-1, 1]) { ink(ctx, 2.5); ctx.beginPath(); ctx.moveTo(dir * r * 0.2 + sd * r * 0.25, -r * 0.6); ctx.quadraticCurveTo(dir * r * 0.4 + sd * r * 0.5, -r * 1.1, dir * r * 0.3 + sd * r * 0.6, -r * 1.25 + Math.sin(t * 8 + sd) * 3); ctx.stroke(); ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(dir * r * 0.3 + sd * r * 0.6, -r * 1.25 + Math.sin(t * 8 + sd) * 3, r * 0.12, 0, TAU); ctx.fill(); ink(ctx, 1.5); ctx.stroke(); }
        if (o.state === 'wind' || o.state === 'go') A.hat(ctx, 'headband', 0, -r * 0.55, r, '#d93d3d', t);
        break;
      }
      case 'rbc': // glóbulo rojo: brillo del borde
        ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(-r * 0.55, -r * 0.42, r * 0.25, r * 0.09, -0.35, 0, TAU); ctx.fill(); break;
      case 'cytokine': { // citocina mensajera con megáfono gritando la alarma
        ctx.save(); ctx.translate(dir * r * 0.95, r * 0.25); ctx.scale(dir, 1); ctx.rotate(-0.2);
        ctx.fillStyle = '#e8574a'; ctx.beginPath(); ctx.moveTo(0, -r * 0.18); ctx.lineTo(r * 0.75, -r * 0.45); ctx.lineTo(r * 0.75, r * 0.45); ctx.lineTo(0, r * 0.18); ctx.closePath(); ctx.fill(); ink(ctx, 2.5); ctx.stroke();
        ctx.fillStyle = '#fff6e0'; ctx.beginPath(); ctx.ellipse(r * 0.75, 0, r * 0.12, r * 0.45, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
        A.glove(ctx, dir * r * 0.95, r * 0.45, r * 0.3, dir > 0 ? 0 : Math.PI, '#fff', true);
        if (Math.sin(t * 4) > 0) A.text(ctx, '¡ALARMA!', dir * r * 2.1, -r * 0.4, Math.max(9, r * 0.55), '#ffd84a', 'center', INK);
        break;
      }
      case 'sludge': { // lodo: gotas que caen y burbujas que revientan
        for (let i = 0; i < 3; i++) { const k = (t * 0.9 + i / 3) % 1; ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse((i - 1) * r * 0.55, r * 0.55 + k * r * 0.5, r * 0.09, r * 0.13 + k * r * 0.05, 0, 0, TAU); ctx.fill(); ink(ctx, 1.5); ctx.stroke(); }
        for (let i = 0; i < 2; i++) { const k = (t * 1.3 + i * 0.5) % 1; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc((i ? 0.45 : -0.3) * r, -r * 0.6 - k * r * 0.4, r * 0.1 * (1 - k * 0.5), 0, TAU); ctx.fill(); ctx.stroke(); }
        arms(ctx, A, r * 0.8, t, dir, col, o, 1.1); break;
      }
      case 'toxin': { // torreta de toxinas: barril con calavera y goteo verde
        ctx.fillStyle = '#fff6e0'; ctx.beginPath(); ctx.arc(0, r * 0.6, r * 0.18, 0, TAU); ctx.fill(); ink(ctx, 1.8); ctx.stroke();
        ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-r * 0.06, r * 0.58, r * 0.04, 0, TAU); ctx.arc(r * 0.06, r * 0.58, r * 0.04, 0, TAU); ctx.fill();
        for (let i = 0; i < 2; i++) { const k = (t * 0.8 + i * 0.5) % 1; ctx.fillStyle = '#9be36a'; ctx.beginPath(); ctx.ellipse((i ? -1 : 1) * r * 0.5, r * 0.25 + k * r * 0.5, r * 0.07, r * 0.11, 0, 0, TAU); ctx.fill(); ink(ctx, 1.5); ctx.stroke(); }
        if (o.state === 'fire') A.star(ctx, dir * r * 1.5, -r * 0.12, r * 0.4, r * 0.18, 6, '#c6f08a');
        break;
      }
      case 'crystal': // cristal con facetas y destello
        ctx.strokeStyle = 'rgba(26,16,8,0.3)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -r * 1.2); ctx.lineTo(0, r * 1.2); ctx.moveTo(-r * 0.8, 0); ctx.lineTo(r * 0.8, 0); ctx.stroke();
        if (Math.sin(t * 3) > 0.7) A.star(ctx, r * 0.45, -r * 0.7, r * 0.28, r * 0.08, 4, '#fff'); break;
      case 'scar': { // muro de cicatriz con puntos de sutura y curitas
        const h = r * 2.4; ink(ctx, 2.5);
        for (let i = 0; i < 2; i++) { const yy = h * 0.1 + i * h * 0.17; ctx.beginPath(); ctx.moveTo(-r * 0.5, yy); ctx.lineTo(r * 0.5, yy + 4); ctx.stroke(); for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * r * 0.2 - 3, yy - 5); ctx.lineTo(k * r * 0.2 + 3, yy + 7); ctx.stroke(); } }
        A.bandage(ctx, r * 0.45, h * 0.32, r * 0.5, 0.3); break;
      }
      case 'plaque': { // placa de proteína: costra agrietada
        const h = r * 2.4; A.crack(ctx, -r * 0.6, h * 0.1, r * 0.8, 2); A.crack(ctx, -r * 0.2, -h * 0.35, r * 0.6, 5); break;
      }
      case 'tumor': // célula tumoral: brazos (si se piden) y núcleos que se dividen
        if (o.arms) arms(ctx, A, r * 0.9, t, dir, col, o, 1);
        ctx.fillStyle = 'rgba(60,20,80,0.45)'; ctx.beginPath(); ctx.arc(r * 0.35, -r * 0.45, r * 0.12, 0, TAU); ctx.arc(r * 0.55, -r * 0.35, r * 0.1, 0, TAU); ctx.fill(); break;
      case 'immune': // linfocito confundido: signos de interrogación y estrellitas
        A.text(ctx, '?', -dir * r * 0.9, -r * 1.2 + Math.sin(t * 4) * 3, Math.max(12, r * 0.8), '#f9e79f', 'center', INK);
        for (let i = 0; i < 3; i++) { const an = t * 3 + i * 2.1; A.star(ctx, Math.cos(an) * r * 0.9, -r * 1.05 + Math.sin(an) * r * 0.2, r * 0.18, r * 0.08, 5, '#ffd84a'); }
        arms(ctx, A, r * 0.85, t * 1.6, dir, col, o, 1); break;
      case 'antibody': // autoanticuerpo con «ojos» en las puntas buscando a quién pegarse
        for (const sd of [-1, 1]) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sd * r * 0.8, -r * 1.0, r * 0.18, 0, TAU); ctx.fill(); ink(ctx, 2); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(sd * r * 0.8 + Math.sin(t * 3) * 2, -r * 1.0, r * 0.08, 0, TAU); ctx.fill(); }
        break;
      case 'tangle': // ovillo con aguja de tejer
        ctx.save(); ctx.rotate(-0.6); ink(ctx, 5); ctx.beginPath(); ctx.moveTo(-r * 0.2, -r * 0.2); ctx.lineTo(r * 1.1, -r * 0.2); ctx.stroke(); ctx.strokeStyle = '#d5dbdb'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.fillStyle = '#e8574a'; ctx.beginPath(); ctx.arc(r * 1.12, -r * 0.2, r * 0.12, 0, TAU); ctx.fill(); ink(ctx, 1.5); ctx.stroke(); ctx.restore(); break;
      case 'blast': { // blasto inmaduro: gorrito de bebé y chupete (¡todavía no ha madurado!)
        ctx.fillStyle = '#aed6f1'; ctx.beginPath(); ctx.arc(0, -r * 0.35, r * 0.95, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); ctx.fill(); ink(ctx, 2.5); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -r * 1.3, r * 0.14, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f5b7b1'; ctx.beginPath(); ctx.ellipse(dir * r * 0.15, r * 0.38, r * 0.28, r * 0.13, 0, 0, TAU); ctx.fill(); ink(ctx, 2); ctx.stroke();
        ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(dir * r * 0.15, r * 0.52, r * 0.1, 0, TAU); ctx.fill(); ctx.stroke();
        arms(ctx, A, r * 0.85, t * 1.3, dir, col, o, 1); break;
      }
      case 'clot': // coágulo atrapado en su propia red de fibrina
        ctx.strokeStyle = 'rgba(245,203,167,0.9)'; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-r * 1.1, -r * 0.6 + i * r * 0.4); ctx.quadraticCurveTo(0, -r * 0.3 + i * r * 0.4 + Math.sin(t * 3 + i) * 5, r * 1.1, -r * 0.6 + i * r * 0.4); ctx.stroke(); }
        arms(ctx, A, r * 0.9, t, dir, col, o, 1); break;
      case 'infected': // célula infectada con termómetro y sudor
        ctx.save(); ctx.translate(r * 0.45, r * 0.42); ctx.rotate(0.6); ctx.fillStyle = '#fffdf2'; A.roundRect(ctx, -3, -4, r * 0.6, 8, 4); ctx.fill(); ink(ctx, 2); ctx.stroke(); ctx.fillStyle = '#e74c3c'; ctx.fillRect(0, -1.5, r * 0.4, 3); ctx.beginPath(); ctx.arc(-1, 0, 5, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
        A.sweat(ctx, -r * 0.75, -r * 0.45 + ((t * 25) % 10), r * 0.09); break;
    }
  };
})(window.CB);
