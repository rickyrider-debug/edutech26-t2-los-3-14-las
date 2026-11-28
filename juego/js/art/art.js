// Herramientas de dibujo "rubber hose": tubos, guantes, zapatos, ojos de pastel, caras y formas celulares.
(function (CB) {
  const INK = '#1a1008';
  const TAU = Math.PI * 2;
  const U2 = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));

  const A = CB.Art = {
    INK, TAU,
    PAPER: '#f6ead0', CREAM: '#fff6e0',
    font(size, fam) { return `${size}px ${fam === 'title' ? '"Rye", "Georgia", serif' : '"Lilita One", "Arial Black", sans-serif'}`; },
    text(ctx, s, x, y, size, fill, align, stroke, fam, lw) {
      ctx.font = A.font(size, fam);
      ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      if (stroke !== false) { ctx.lineWidth = lw || Math.max(3, size / 5); ctx.strokeStyle = stroke || INK; ctx.strokeText(s, x, y); }
      ctx.fillStyle = fill || A.CREAM; ctx.fillText(s, x, y);
    },
    // Texto en varias líneas dentro de un ancho
    wrap(ctx, s, x, y, maxW, size, fill, lh, align) {
      ctx.font = A.font(size);
      const words = s.split(' '); let line = ''; let yy = y;
      ctx.textAlign = align || 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = fill || INK;
      const dx = align === 'center' ? x + maxW / 2 : align === 'right' ? x + maxW : x;
      for (const w of words) {
        const test = line ? line + ' ' + w : w;
        if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, dx, yy); line = w; yy += lh || size * 1.25; }
        else line = test;
      }
      if (line) { ctx.fillText(line, dx, yy); yy += lh || size * 1.25; }
      return yy;
    },
    roundRect(ctx, x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    },
    panel(ctx, x, y, w, h, fill, r) {
      ctx.fillStyle = 'rgba(26,16,8,0.55)'; A.roundRect(ctx, x + 6, y + 7, w, h, r || 14); ctx.fill();
      ctx.fillStyle = fill || A.PAPER; A.roundRect(ctx, x, y, w, h, r || 14); ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    },
    button(ctx, x, y, w, h, label, sel, opts) {
      opts = opts || {};
      const bob = sel ? Math.sin(CB.time * 8) * 2 : 0;
      ctx.save(); ctx.translate(0, bob);
      A.panel(ctx, x, y, w, h, opts.disabled ? '#bfb3a0' : (sel ? (opts.selCol || '#ffd84a') : (opts.col || A.PAPER)), 12);
      A.text(ctx, label, x + w / 2, y + h / 2 + 2, opts.size || 22, opts.disabled ? '#7d705f' : (sel ? INK : INK), 'center', false);
      if (sel) { A.glove(ctx, x - 22, y + h / 2, 11, Math.sin(CB.time * 8) * 0.15, '#fff'); }
      ctx.restore();
    },
    hose(ctx, x1, y1, x2, y2, bend, w, col) {
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
      const cx = mx - dy / L * bend, cy = my + dx / L * bend;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.strokeStyle = INK; ctx.lineWidth = w + 5; ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
    },
    // Guante blanco con dedo índice apuntando (pistola de dedo)
    glove(ctx, x, y, r, ang, col, fist) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang || 0);
      ctx.fillStyle = col || '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      if (!fist) { ctx.beginPath(); ctx.ellipse(r * 1.0, -r * 0.2, r * 0.7, r * 0.33, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.9, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(r * 0.15, -r * 0.78, r * 0.28, r * 0.42, -0.5, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * 0.15, r * 0.2); ctx.lineTo(r * 0.4, r * 0.25); ctx.stroke();
      ctx.restore();
    },
    shoe(ctx, x, y, dir, col) {
      ctx.fillStyle = col || '#7a2416'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(x + dir * 5, y - 6, 12, 7.5, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(x + dir * 8, y - 9, 4, 2, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = INK; ctx.fillRect(x - 9, y - 2, 18, 2.5);
    },
    // Ojo "de pastel" de los años 30
    pieEye(ctx, x, y, rx, ry, lx, ly, blink, sclera) {
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      if (blink) { ctx.beginPath(); ctx.moveTo(x - rx, y); ctx.quadraticCurveTo(x, y + ry * 0.5, x + rx, y); ctx.stroke(); return; }
      ctx.fillStyle = sclera || '#fff'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); ctx.stroke();
      const px = x + lx * rx * 0.35, py = y + ly * ry * 0.3;
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(px, py, rx * 0.55, ry * 0.65, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = sclera || '#fff';
      ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, ry * 0.7, -1.25, -0.55); ctx.closePath(); ctx.fill();
    },
    // Cara expresiva: mood = happy | angry | hurt | dead | grin | scared | dizzy | smug | sleepy
    face(ctx, x, y, s, o) {
      o = o || {};
      const mood = o.mood || 'happy', lx = o.lx || 0, ly = o.ly || 0;
      const ex = s * 0.3, ey = -s * 0.12, rx = s * 0.2, ry = s * 0.3;
      if (mood === 'dead') {
        ctx.strokeStyle = INK; ctx.lineWidth = 3;
        for (const sx of [-1, 1]) { const cx = x + sx * ex, cy = y + ey; ctx.beginPath(); ctx.moveTo(cx - 6, cy - 6); ctx.lineTo(cx + 6, cy + 6); ctx.moveTo(cx + 6, cy - 6); ctx.lineTo(cx - 6, cy + 6); ctx.stroke(); }
      } else if (mood === 'dizzy') {
        ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
        for (const sx of [-1, 1]) { const cx = x + sx * ex, cy = y + ey; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); for (let a = 0; a < 12; a += 0.4) { const r = a * 0.7; ctx.lineTo(cx + Math.cos(a + CB.time * 8 * sx) * r * s / 40, cy + Math.sin(a + CB.time * 8 * sx) * r * s / 40); } ctx.stroke(); }
      } else {
        const blink = o.blink || mood === 'sleepy';
        A.pieEye(ctx, x - ex, y + ey, rx, ry, lx, ly, blink, o.sclera);
        A.pieEye(ctx, x + ex, y + ey, rx, ry, lx, ly, blink, o.sclera);
        if (mood === 'angry' || mood === 'smug') {
          ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x - ex - rx * 1.1, y + ey - ry * 1.15); ctx.lineTo(x - ex + rx, y + ey - ry * (mood === 'smug' ? 1.1 : 0.7)); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x + ex + rx * 1.1, y + ey - ry * 1.15); ctx.lineTo(x + ex - rx, y + ey - ry * (mood === 'smug' ? 1.1 : 0.7)); ctx.stroke();
        }
        if (mood === 'scared' || mood === 'hurt') {
          ctx.strokeStyle = INK; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(x - ex - rx, y + ey - ry * 0.9); ctx.lineTo(x - ex + rx, y + ey - ry * 1.3); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x + ex + rx, y + ey - ry * 0.9); ctx.lineTo(x + ex - rx, y + ey - ry * 1.3); ctx.stroke();
        }
      }
      // Boca
      const my = y + s * 0.32;
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.fillStyle = '#5b1010';
      if (mood === 'happy' || mood === 'grin') {
        ctx.beginPath(); ctx.moveTo(x - s * 0.32, my - s * 0.05); ctx.quadraticCurveTo(x, my + s * (mood === 'grin' ? 0.42 : 0.32), x + s * 0.32, my - s * 0.05); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e8575a'; ctx.beginPath(); ctx.ellipse(x, my + s * 0.12, s * 0.12, s * 0.06, 0, 0, TAU); ctx.fill();
      } else if (mood === 'angry') {
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.rect(x - s * 0.28, my - s * 0.04, s * 0.56, s * 0.18); ctx.fill(); ctx.stroke();
        ctx.beginPath(); for (let i = 1; i < 4; i++) { ctx.moveTo(x - s * 0.28 + i * s * 0.14, my - s * 0.04); ctx.lineTo(x - s * 0.28 + i * s * 0.14, my + s * 0.14); } ctx.stroke();
      } else if (mood === 'hurt' || mood === 'scared') {
        ctx.beginPath(); ctx.ellipse(x, my + s * 0.05, s * 0.12, s * 0.16, 0, 0, TAU); ctx.fill(); ctx.stroke();
      } else if (mood === 'smug') {
        ctx.beginPath(); ctx.moveTo(x - s * 0.25, my); ctx.quadraticCurveTo(x + s * 0.05, my + s * 0.12, x + s * 0.3, my - s * 0.1); ctx.stroke();
      } else if (mood === 'dead' || mood === 'dizzy') {
        ctx.beginPath(); ctx.moveTo(x - s * 0.25, my + s * 0.05); for (let i = 0; i <= 6; i++) ctx.lineTo(x - s * 0.25 + i * s * 0.083, my + (i % 2 ? -1 : 1) * s * 0.05); ctx.stroke();
      } else { ctx.beginPath(); ctx.moveTo(x - s * 0.2, my); ctx.lineTo(x + s * 0.2, my); ctx.stroke(); }
    },
    // Membrana celular ondulante
    blob(ctx, x, y, rx, ry, t, fill, wob, n, lw) {
      wob = wob == null ? 0.06 : wob; n = n || 9;
      ctx.beginPath();
      const steps = 40;
      for (let i = 0; i <= steps; i++) {
        const a = i / steps * TAU;
        const k = 1 + Math.sin(a * n + t * 3) * wob * 0.5 + Math.sin(a * 3 - t * 2) * wob * 0.5;
        const px = x + Math.cos(a) * rx * k, py = y + Math.sin(a) * ry * k;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); A.volume(ctx, x, y, Math.max(rx, ry)); }
      ctx.strokeStyle = INK; ctx.lineWidth = lw || 3; ctx.stroke();
    },
    // Sombreado de volumen: brillo arriba a la izquierda y sombra abajo a la derecha (usa el trazado actual)
    // detalles caros (tinta, sombras, brillos, halo, neblina, luces de escenario): no en calidad Baja ni en Gama media
    hiQ() { const q = CB.Save && CB.Save.data && CB.Save.data.opts.quality; return q !== 'baja' && q !== 'media' && !(CB.Engine && CB.Engine.lowPerf); },
    volume(ctx, x, y, r, strength) {
      if (!A.hiQ() || r < 5) return;
      const k = strength == null ? 1 : strength;
      const g = ctx.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.05, x + r * 0.1, y + r * 0.1, r * 1.25);
      g.addColorStop(0, `rgba(255,255,255,${0.42 * k})`); g.addColorStop(0.42, 'rgba(255,255,255,0)');
      g.addColorStop(0.75, 'rgba(60,25,10,0)'); g.addColorStop(1, `rgba(60,25,10,${0.32 * k})`);
      ctx.fillStyle = g; ctx.fill();
    },
    shine(ctx, x, y, r) {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.ellipse(x - r * 0.38, y - r * 0.42, r * 0.22, r * 0.13, -0.6, 0, TAU); ctx.fill();
    },
    // Espículas tipo virus
    spikes(ctx, x, y, r, n, len, t, col, knob) {
      ctx.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + t;
        const x1 = x + Math.cos(a) * r * 0.9, y1 = y + Math.sin(a) * r * 0.9, x2 = x + Math.cos(a) * (r + len), y2 = y + Math.sin(a) * (r + len);
        ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.fillStyle = knob || col; ctx.strokeStyle = INK; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x2, y2, Math.max(2.5, len * 0.32), 0, TAU); ctx.fill(); ctx.stroke();
      }
    },
    star(ctx, x, y, r1, r2, n, fill, stroke) {
      ctx.beginPath();
      for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = i / (n * 2) * TAU - Math.PI / 2; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
      ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke || INK; ctx.lineWidth = 2; ctx.stroke();
    },
    // Jeringa: la aguja apunta en la dirección "ang" desde (x, y). push = 0..1 (émbolo).
    // inner(wx, wy) dibuja el contenido (el protagonista) dentro del cilindro, en coordenadas del mundo.
    syringe(ctx, x, y, ang, push, inner) {
      const L = (lx, ly) => [x + Math.cos(ang) * lx - Math.sin(ang) * ly, y + Math.sin(ang) * lx + Math.cos(ang) * ly];
      const stopper = -212 + push * 140;           // posición del tapón (local, negativo = hacia atrás)
      const frame = () => { ctx.translate(x, y); ctx.rotate(ang); };
      ctx.save(); frame();
      ctx.lineJoin = 'round'; ctx.strokeStyle = INK;
      // aguja
      ctx.fillStyle = '#d5dbdb'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-48, -2.5); ctx.lineTo(-48, 2.5); ctx.closePath(); ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
      // cono / base de la aguja
      ctx.fillStyle = '#7fb3d5'; ctx.beginPath(); ctx.moveTo(-48, -6); ctx.lineTo(-62, -12); ctx.lineTo(-62, 12); ctx.lineTo(-48, 6); ctx.closePath(); ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
      // cilindro (vidrio)
      ctx.fillStyle = 'rgba(234,246,255,0.55)'; A.roundRect(ctx, -222, -30, 160, 60, 8); ctx.fill();
      // líquido
      ctx.fillStyle = 'rgba(255,126,182,0.55)'; ctx.fillRect(stopper + 8, -26, -64 - (stopper + 8), 52);
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-80 - i * 22 + Math.sin(CB.time * 6 + i) * 3, -12 + (i % 2) * 18, 3, 0, TAU); ctx.fill(); }
      // émbolo
      ctx.fillStyle = '#3b2a1e'; ctx.fillRect(stopper, -26, 10, 52); ctx.lineWidth = 2.5; ctx.strokeRect(stopper, -26, 10, 52);
      ctx.fillStyle = '#e8e2d0'; ctx.fillRect(stopper - 150, -7, 150, 14); ctx.strokeRect(stopper - 150, -7, 150, 14);
      ctx.fillStyle = '#c8322b'; A.roundRect(ctx, stopper - 166, -34, 16, 68, 6); ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
      // contenido
      const lx = U2(stopper + 60, -110, push), [wx, wy] = L(lx, 0);
      if (inner) inner(wx, wy);
      ctx.save(); frame();
      ctx.strokeStyle = INK; ctx.lineWidth = 4; A.roundRect(ctx, -222, -30, 160, 60, 8); ctx.stroke();
      // marcas de graduación y brillo
      ctx.lineWidth = 2; for (let i = 0; i < 7; i++) { const mx = -80 - i * 20; ctx.beginPath(); ctx.moveTo(mx, -30); ctx.lineTo(mx, i % 2 ? -22 : -16); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(-210, 14, 130, 5);
      // aletas
      ctx.fillStyle = '#7fb3d5'; A.roundRect(ctx, -230, -44, 10, 88, 4); ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
    },
    // Sombrero / accesorios
    hat(ctx, kind, x, y, s, col, t) {
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      switch (kind) {
        case 'captain':
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x, y, s * 0.9, s * 0.35, 0, Math.PI, TAU); ctx.fill(); ctx.stroke();
          ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(x + s * 0.2, y + 2, s * 0.75, s * 0.14, 0.1, 0, TAU); ctx.fill();
          ctx.fillStyle = '#ffd84a'; A.star(ctx, x, y - s * 0.2, s * 0.18, s * 0.08, 5, '#ffd84a'); break;
        case 'tophat':
          ctx.fillStyle = col || INK; ctx.fillRect(x - s * 0.45, y - s * 1.05, s * 0.9, s); ctx.strokeRect(x - s * 0.45, y - s * 1.05, s * 0.9, s);
          ctx.fillStyle = '#b02a2a'; ctx.fillRect(x - s * 0.45, y - s * 0.32, s * 0.9, s * 0.18);
          ctx.fillStyle = col || INK; ctx.beginPath(); ctx.ellipse(x, y, s * 0.8, s * 0.16, 0, 0, TAU); ctx.fill(); ctx.stroke(); break;
        case 'crown':
          ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.moveTo(x - s * 0.6, y); ctx.lineTo(x - s * 0.6, y - s * 0.55); ctx.lineTo(x - s * 0.3, y - s * 0.25); ctx.lineTo(x, y - s * 0.7); ctx.lineTo(x + s * 0.3, y - s * 0.25); ctx.lineTo(x + s * 0.6, y - s * 0.55); ctx.lineTo(x + s * 0.6, y); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#e8575a'; ctx.beginPath(); ctx.arc(x, y - s * 0.18, s * 0.1, 0, TAU); ctx.fill(); ctx.stroke(); break;
        case 'cap':
          ctx.fillStyle = col || '#c8322b'; ctx.beginPath(); ctx.arc(x, y, s * 0.55, Math.PI, TAU); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(x + s * 0.5, y - 1, s * 0.42, s * 0.12, 0, 0, TAU); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y - s * 0.55, s * 0.12, 0, TAU); ctx.fill(); ctx.stroke(); break;
        case 'bowler':
          ctx.fillStyle = col || '#3b2a1e'; ctx.beginPath(); ctx.arc(x, y - 1, s * 0.5, Math.PI, TAU); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(x, y, s * 0.78, s * 0.14, 0, 0, TAU); ctx.fill(); ctx.stroke(); break;
        case 'helmet':
          ctx.fillStyle = col || '#4a7bd0'; ctx.beginPath(); ctx.arc(x, y + 2, s * 0.62, Math.PI, TAU); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.fillRect(x - 2, y - s * 0.6, 4, s * 0.6); break;
        case 'beret':
          ctx.fillStyle = col || '#2d6a4f'; ctx.beginPath(); ctx.ellipse(x - 2, y - 3, s * 0.65, s * 0.25, -0.15, 0, TAU); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x, y - s * 0.28); ctx.lineTo(x + 2, y - s * 0.45); ctx.stroke(); break;
        case 'bow':
          ctx.fillStyle = col || '#e85a8a';
          ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x - s * 0.45, y - s * 0.35); ctx.lineTo(x - s * 0.45, y + s * 0.15); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + s * 0.45, y - s * 0.35); ctx.lineTo(x + s * 0.45, y + s * 0.15); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.arc(x, y - 4, s * 0.1, 0, TAU); ctx.fill(); ctx.stroke(); break;
        case 'headband':
          ctx.fillStyle = col || '#d93d3d'; ctx.fillRect(x - s * 0.6, y + 2, s * 1.2, s * 0.16); ctx.strokeRect(x - s * 0.6, y + 2, s * 1.2, s * 0.16);
          ctx.beginPath(); ctx.moveTo(x - s * 0.6, y + 6); ctx.lineTo(x - s * 0.95, y + 2 + Math.sin(t * 9) * 4); ctx.lineTo(x - s * 0.9, y + 12 + Math.sin(t * 9 + 1) * 4); ctx.closePath(); ctx.fill(); ctx.stroke(); break;
        case 'bandage': // curita en cruz (plaqueta)
          ctx.save(); ctx.translate(x, y - s * 0.12);
          for (const r of [-0.6, 0.6]) { ctx.save(); ctx.rotate(r); ctx.fillStyle = col || '#f3dcbc'; A.roundRect(ctx, -s * 0.55, -s * 0.15, s * 1.1, s * 0.3, s * 0.15); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(176,112,58,0.6)'; for (const d of [-0.35, 0.35]) { ctx.beginPath(); ctx.arc(s * d, 0, s * 0.04, 0, TAU); ctx.fill(); } ctx.restore(); }
          ctx.restore(); break;
        case 'kepi': // gorra de árbitro (linfocito T regulador)
          ctx.fillStyle = col || '#2f6f8f'; ctx.beginPath(); ctx.moveTo(x - s * 0.5, y); ctx.lineTo(x - s * 0.42, y - s * 0.6); ctx.lineTo(x + s * 0.42, y - s * 0.6); ctx.lineTo(x + s * 0.5, y); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.fillRect(x - s * 0.46, y - s * 0.22, s * 0.92, s * 0.12);
          ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(x + s * 0.32, y + 1, s * 0.4, s * 0.1, 0.08, 0, TAU); ctx.fill();
          A.star(ctx, x, y - s * 0.4, s * 0.13, s * 0.06, 5, '#ffd84a'); break;
        case 'safari': // casco de explorador (célula de Kupffer)
          ctx.fillStyle = col || '#c9a86a'; ctx.beginPath(); ctx.ellipse(x, y, s * 0.85, s * 0.2, 0, 0, TAU); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.arc(x, y - 1, s * 0.5, Math.PI, TAU); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#6b3d1f'; ctx.fillRect(x - s * 0.5, y - s * 0.16, s, s * 0.12);
          ctx.fillStyle = col || '#c9a86a'; ctx.beginPath(); ctx.arc(x, y - s * 0.52, s * 0.08, 0, TAU); ctx.fill(); ctx.stroke(); break;
        case 'graduate':
          ctx.fillStyle = col || INK; ctx.beginPath(); ctx.moveTo(x - s * 0.7, y - s * 0.3); ctx.lineTo(x, y - s * 0.55); ctx.lineTo(x + s * 0.7, y - s * 0.3); ctx.lineTo(x, y - s * 0.05); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillRect(x - s * 0.35, y - s * 0.25, s * 0.7, s * 0.25);
          ctx.strokeStyle = '#ffd84a'; ctx.beginPath(); ctx.moveTo(x, y - s * 0.3); ctx.lineTo(x + s * 0.55, y - s * 0.15); ctx.lineTo(x + s * 0.55, y + s * 0.15); ctx.stroke(); break;
      }
    }
  };
})(window.CB);
