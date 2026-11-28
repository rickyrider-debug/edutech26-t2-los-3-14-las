// TINTA Y VOLUMEN (v2.9): post-proceso «estilo Cuphead» para jefes, guardianes y enemigos.
// Se dibuja la figura en un lienzo aparte y, sobre su silueta, se añade:
//   1) sombra propia en los bordes de abajo a la derecha (como si la luz viniera de arriba a la izquierda),
//   2) brillo de borde arriba a la izquierda,
//   3) un CONTORNO EXTERIOR GRUESO (la línea de tinta que rodea toda la figura, más gruesa que las de dentro),
//   4) el destello blanco al recibir un golpe.
// Con calidad «baja» (o si el equipo va lento) se dibuja directo, sin post-proceso.
(function (CB) {
  const pool = {}, cache = new Map(); let useN = 0;
  // lienzos de trabajo reutilizables, uno por tamaño (copiar desde un lienzo enorme para dibujar algo pequeño es lento)
  const cv = (k, w, h) => {
    const W2 = Math.ceil(w / 48) * 48, H2 = Math.ceil(h / 48) * 48, key = k + W2 + 'x' + H2;
    let c = pool[key];
    if (!c) {
      // como mucho 14 lienzos: se suelta el que lleva más tiempo sin usarse (ahorra memoria en móviles en partidas largas)
      const keys = Object.keys(pool);
      if (keys.length >= 14) { let old = keys[0]; for (const k2 of keys) if (pool[k2].used < pool[old].used) old = k2; pool[old].width = pool[old].height = 0; delete pool[old]; }
      c = pool[key] = document.createElement('canvas'); c.width = W2; c.height = H2;
    }
    c.used = ++useN;
    return c;
  };
  let filterOK = null;
  const testFilter = () => { try { const c = document.createElement('canvas').getContext('2d'); c.filter = 'blur(2px)'; return c.filter === 'blur(2px)'; } catch (e) { return false; } };
  let blendOK = null;
  const testBlend = () => { try { const c = document.createElement('canvas').getContext('2d'); c.globalCompositeOperation = 'multiply'; return c.globalCompositeOperation === 'multiply'; } catch (e) { return false; } };

  const Ink = CB.Ink = {
    off: false, stats: { calls: 0, reused: 0, measured: 0, px: 0, clipped: 0, checked: 0, misses: 0 },
    INK: '#1a1008',
    enabled() { return !Ink.off && CB.Art.hiQ(); },
    // box: rectángulo (en coordenadas del mundo) que contiene la figura. draw(c) la dibuja en c como si fuera ctx.
    render(ctx, box, draw, o) {
      o = o || {};
      if (!Ink.enabled()) { draw(ctx); return; }
      if (filterOK === null) { filterOK = testFilter(); blendOK = testBlend(); }
      const pad = 10, bx = Math.floor(box.x - pad), by = Math.floor(box.y - pad), bw = Math.ceil(box.w + pad * 2), bh = Math.ceil(box.h + pad * 2);
      // nitidez: la figura se dibuja a la resolución de la pantalla (antes fija en 1,15–1,35×, borrosa en pantallas
      // nítidas), con un tope de 1,6 millones de píxeles por figura
      const er = (CB.Engine && CB.Engine.res) || 1, res = Math.max(Math.min(er, 1), Math.min(er, o.res || 3, Math.sqrt(1.6e6 / Math.max(1, bw * bh))));
      const pw = Math.max(2, Math.ceil(bw * res)), ph = Math.max(2, Math.ceil(bh * res)), kx = bw / pw, ky = bh / ph;
      const A = cv('a', pw, ph), M = cv('m', pw, ph), a = A.getContext('2d'), m = M.getContext('2d');
      a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-over'; a.globalAlpha = 1; a.filter = 'none'; a.clearRect(0, 0, pw, ph);
      a.setTransform(res, 0, 0, res, -bx * res, -by * res);
      a.save(); draw(a); a.restore();
      a.setTransform(1, 0, 0, 1, 0, 0);
      Ink.stats.calls++;
      // Memoria por figura (o.key): recorte ajustado y sombreado de los fotogramas anteriores
      let C = null;
      if (o.key != null) {
        C = cache.get(o.key);
        if (!C) { C = { n: 0 }; cache.set(o.key, C); }
        C.used = ++useN;
        if (cache.size > 48) for (const [kk, v] of cache) if (useN - v.used > 600) { if (v.S) v.S.width = v.L.width = 0; cache.delete(kk); }
      }
      // RECORTE (v2.11.5): las cajas de los jefes son casi de pantalla completa, pero la figura ocupa menos.
      // Cada 8 fotogramas (o si cambia la pose, «o.sig», o el tamaño) se mide dónde hay figura en una copia
      // diminuta y TODAS las copias y fusiones de la tinta se hacen solo en ese recorte (+ margen).
      let R = { x: 0, y: 0, w: pw, h: ph };
      if (C && pw * ph > 90000) {
        // el recorte acompaña a la figura (o.ax, o.ay = su posición): si se desplaza dentro de su caja, el recorte también
        const ax = o.ax != null ? o.ax : 0, ay = o.ay != null ? o.ay : 0;
        const moved = C.R && Math.hypot((ax - C.ax) - (bx - C.bx), (ay - C.ay) - (by - C.by)) * res;
        if (!C.R || C.pw !== pw || C.ph !== ph || C.sig !== o.sig || C.n % 2 === 0 || moved > C.mg * 0.5) {
          const sc = 8, tw = Math.ceil(pw / sc), th = Math.ceil(ph / sc), T = cv('t', tw, th), t = T.getContext('2d');
          t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = 'copy'; t.drawImage(A, 0, 0, pw, ph, 0, 0, tw, th); t.globalCompositeOperation = 'source-over';
          let x0 = tw, y0 = th, x1 = -1, y1 = -1;
          try {
            const d = t.getImageData(0, 0, tw, th).data;
            for (let yy = 0; yy < th; yy++) for (let xx = 0; xx < tw; xx++) if (d[(yy * tw + xx) * 4 + 3] > 4) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
          } catch (e) { x0 = 0; y0 = 0; x1 = tw - 1; y1 = th - 1; }
          if (x1 < 0) { x0 = 0; y0 = 0; x1 = tw - 1; y1 = th - 1; }
          // ¿se habría salido del recorte usado hasta ahora? → esta figura necesita más margen (aprende por figura)
          if (C.Rlast && C.pw === pw && C.ph === ph) {
            const L0 = C.Rlast, miss = x0 * sc < L0.x || y0 * sc < L0.y || (x1 + 1) * sc > L0.x + L0.w || (y1 + 1) * sc > L0.y + L0.h;
            C.k = miss ? Math.min(4, (C.k || 1) * 1.6) : Math.max(1, (C.k || 1) * 0.995);
            if (miss) Ink.stats.misses++;
          }
          const mg = (Math.max(pw, ph) * 0.12 + 18 * res) * (C.k || 1); // margen para lo que cambie antes de volver a medir
          const rx0 = Math.max(0, Math.floor(x0 * sc - mg)), ry0 = Math.max(0, Math.floor(y0 * sc - mg)), rx1 = Math.min(pw, Math.ceil((x1 + 1) * sc + mg)), ry1 = Math.min(ph, Math.ceil((y1 + 1) * sc + mg));
          C.R = { x: rx0, y: ry0, w: Math.max(2, rx1 - rx0), h: Math.max(2, ry1 - ry0) }; C.pw = pw; C.ph = ph; C.sig = o.sig; C.mg = mg; C.ax = ax; C.ay = ay; C.bx = bx; C.by = by; Ink.stats.measured++;
          R = C.R;
        } else {
          const sx = Math.round(((ax - C.ax) - (bx - C.bx)) * res), sy = Math.round(((ay - C.ay) - (by - C.by)) * res);
          // unión del recorte medido (partes quietas) y del desplazado con la figura (partes que la acompañan)
          const x0 = Math.max(0, C.R.x + Math.min(0, sx)), y0 = Math.max(0, C.R.y + Math.min(0, sy)), x1 = Math.min(pw, C.R.x + C.R.w + Math.max(0, sx)), y1 = Math.min(ph, C.R.y + C.R.h + Math.max(0, sy));
          R = { x: x0, y: y0, w: Math.max(2, x1 - x0), h: Math.max(2, y1 - y0) };
        }
      }
      if (C) C.Rlast = R;
      Ink.stats.px += R.w * R.h;
      if (Ink.debugClip && C && C.R) { // solo para pruebas: ¿quedó algún píxel de la figura fuera del recorte?
        const dd = a.getImageData(0, 0, pw, ph).data; let out = 0;
        for (let yy = 0; yy < ph; yy += 2) for (let xx = 0; xx < pw; xx += 2) if (dd[(yy * pw + xx) * 4 + 3] > 40 && (xx < R.x || yy < R.y || xx >= R.x + R.w || yy >= R.y + R.h)) out++;
        Ink.stats.clipped += out; Ink.stats.checked++;
      }
      // copia de la silueta (para recortar las sombras y para el contorno)
      m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-over'; m.globalAlpha = 1; m.clearRect(R.x, R.y, R.w, R.h); m.drawImage(A, R.x, R.y, R.w, R.h, R.x, R.y, R.w, R.h);
      const k = Ink.noPass ? 0 : (o.light == null ? 1 : o.light);
      if (k > 0) {
        // las sombras son difusas: se calculan a baja resolución (mucho más rápido) y se reescalan
        const q = 0.4, qw = Math.max(2, Math.ceil(pw * q)), qh = Math.max(2, Math.ceil(ph * q)), qx = qw / pw, qy = qh / ph;
        const Q = cv('q', qw, qh), b = Q.getContext('2d');
        const size = Math.min(bw, bh), d = Math.max(2, Math.min(9, size * 0.045)) * res * q, sb = Math.max(1, Math.min(12, size * 0.06)) * res * q;
        // CACHÉ DE SOMBREADO: la luz y la sombra son difusas y casi no cambian de un fotograma a otro: cada figura las
        // recalcula cada «o.every» fotogramas y entre medias reutiliza las suyas
        let fresh = true;
        if (C && o.every > 1) {
          if (!C.S) { C.S = document.createElement('canvas'); C.L = document.createElement('canvas'); }
          fresh = C.n % o.every === 0 || C.S.width !== qw || C.S.height !== qh || !!o.flash !== !!C.flash || C.sigS !== o.sig;
          C.flash = !!o.flash; C.sigS = o.sig;
          if (fresh) { C.S.width = C.L.width = qw; C.S.height = C.L.height = qh; }
        }
        const qR = { x: Math.floor(R.x * qx), y: Math.floor(R.y * qy), w: Math.min(qw, Math.ceil(R.w * qx) + 2), h: Math.min(qh, Math.ceil(R.h * qy) + 2) };
        const pass = (col, dx, dy, mode, alpha, keep) => {
          let src = Q;
          if (!keep || fresh) {
            b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.filter = 'none'; b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, qw, qh);
            b.fillStyle = col; b.fillRect(qR.x, qR.y, qR.w, qR.h);
            b.globalCompositeOperation = 'destination-out'; if (filterOK) b.filter = `blur(${sb.toFixed(1)}px)`;
            b.drawImage(M, 0, 0, pw, ph, dx, dy, qw, qh);
            b.filter = 'none'; b.globalCompositeOperation = 'destination-in'; b.drawImage(M, 0, 0, pw, ph, 0, 0, qw, qh);
            if (keep) { const kc = keep.getContext('2d'); kc.setTransform(1, 0, 0, 1, 0, 0); kc.globalCompositeOperation = 'copy'; kc.drawImage(Q, 0, 0); kc.globalCompositeOperation = 'source-over'; }
          } else { src = keep; Ink.stats.reused++; }
          a.globalCompositeOperation = blendOK ? mode : 'source-atop'; a.globalAlpha = blendOK ? alpha : alpha * 0.5;
          a.drawImage(src, qR.x, qR.y, qR.w, qR.h, qR.x / qx, qR.y / qy, qR.w / qx, qR.h / qy);
          a.globalCompositeOperation = 'source-over'; a.globalAlpha = 1;
        };
        pass(o.shadowCol || '#6b3a5c', -d, -d, 'multiply', 0.8 * k, C && C.S);   // sombra propia (borde inferior derecho)
        pass(o.lightCol || '#fff4cf', d * 0.8, d * 0.8, 'overlay', 0.75 * k, C && C.L); // brillo de borde (superior izquierdo)
        a.globalCompositeOperation = 'destination-in'; a.drawImage(M, R.x, R.y, R.w, R.h, R.x, R.y, R.w, R.h); a.globalCompositeOperation = 'source-over'; // nada se sale de la silueta
      }
      if (C) C.n++;
      if (o.flash) { a.globalCompositeOperation = 'source-atop'; a.fillStyle = 'rgba(255,255,255,0.72)'; a.fillRect(R.x, R.y, R.w, R.h); a.globalCompositeOperation = 'source-over'; }
      if (o.tint) { a.globalCompositeOperation = 'source-atop'; a.fillStyle = o.tint; a.fillRect(R.x, R.y, R.w, R.h); a.globalCompositeOperation = 'source-over'; }
      // contorno exterior grueso: la silueta en negro, desplazada alrededor, por debajo
      const size2 = Math.min(bw, bh), ow = Ink.noOutline ? 0 : o.outline == null ? Math.max(1.6, Math.min(3.4, size2 * 0.016)) : o.outline;
      const dx0 = bx + R.x * kx, dy0 = by + R.y * ky, dw = R.w * kx, dh = R.h * ky;
      ctx.save();
      if (ow > 0) {
        m.globalCompositeOperation = 'source-in'; m.fillStyle = Ink.INK; m.fillRect(R.x, R.y, R.w, R.h); m.globalCompositeOperation = 'source-over';
        const n = 4;
        for (let i = 0; i < n; i++) { const ang = i / n * Math.PI * 2 + Math.PI / 4; ctx.drawImage(M, R.x, R.y, R.w, R.h, dx0 + Math.cos(ang) * ow, dy0 + Math.sin(ang) * ow, dw, dh); }
      }
      if (o.alpha != null) ctx.globalAlpha *= o.alpha;
      ctx.drawImage(A, R.x, R.y, R.w, R.h, dx0, dy0, dw, dh);
      ctx.restore();
    },
    // Sombra de contacto en el suelo (se encoge si la figura está en el aire)
    floorShadow(ctx, x, floorY, w, height) {
      const k = Math.max(0.35, 1 - Math.max(0, height) / 420);
      ctx.save(); ctx.fillStyle = `rgba(30,10,20,${0.28 * k})`; ctx.beginPath(); ctx.ellipse(x, floorY, w * k, w * 0.2 * k, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  };
})(window.CB);
