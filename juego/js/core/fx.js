// Efectos: partículas, explosiones de caricatura, temblor de cámara, textos flotantes
// y el filtro de película antigua (grano, viñeta, rayas y parpadeo).
(function (CB) {
  const U = CB.U, W = CB.W, H = CB.H;
  const INK = '#1a1008';
  const DECOR = { dot: 1, spark: 1, puff: 1, star: 1 }; // partículas que se pueden reducir en gama media

  const FX = CB.FX = {
    parts: [], texts: [], shakeT: 0, shakeMag: 0, hitstop: 0, flashT: 0, flashCol: '#fff',
    grain: [], vignette: null, scratches: [],
    init() {
      for (let k = 0; k < 4; k++) {
        const c = document.createElement('canvas'); c.width = 320; c.height = 180;
        const g = c.getContext('2d'); const img = g.createImageData(320, 180);
        for (let i = 0; i < img.data.length; i += 4) {
          const v = Math.random() * 255;
          img.data[i] = v; img.data[i + 1] = v * 0.92; img.data[i + 2] = v * 0.8;
          img.data[i + 3] = Math.random() < 0.5 ? 0 : 60;
        }
        g.putImageData(img, 0, 0);
        this.grain.push(c);
      }
      const v = document.createElement('canvas'); v.width = W; v.height = H;
      const vg = v.getContext('2d');
      const rg = vg.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
      rg.addColorStop(0, 'rgba(30,15,0,0)'); rg.addColorStop(1, 'rgba(30,15,0,0.62)');
      vg.fillStyle = rg; vg.fillRect(0, 0, W, H);
      this.vignette = v;
    },
    clear() { this.parts.length = 0; this.texts.length = 0; this.shakeT = 0; this.hitstop = 0; this.flashT = 0; },
    shake(mag, t) {
      if (!CB.Save.data.opts.shake) return;
      this.shakeMag = Math.max(this.shakeMag * (this.shakeT > 0 ? 1 : 0), mag); this.shakeT = Math.max(this.shakeT, t);
    },
    flash(col, t) { this.flashCol = col; this.flashT = t; this.flashMax = t; },
    shakeOffset() {
      if (this.shakeT <= 0) return { x: 0, y: 0 };
      return { x: U.rand(-1, 1) * this.shakeMag, y: U.rand(-1, 1) * this.shakeMag };
    },
    add(p) {
      // GAMA MEDIA: la mitad de las partículas decorativas (puntos, chispas, humo, estrellas) y como mucho 160 a la vez;
      // las que avisan de algo (destellos, anillos, onomatopeyas, células rescatadas…) salen siempre
      if (CB.Engine && CB.Engine.media && CB.Engine.media()) {
        if (DECOR[p.type] && (this.skipN = (this.skipN || 0) + 1) % 2 === 0) return p;
        if (this.parts.length > 160) this.parts.shift();
      }
      if (this.parts.length > 600) this.parts.shift();
      p.life = p.life || 0.5; p.max = p.life; p.grav = p.grav || 0; p.size = p.size || 4; p.rot = p.rot || 0; p.vr = p.vr || 0;
      this.parts.push(p); return p;
    },
    burst(x, y, n, col, speed, opts) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, s = U.rand(0.3, 1) * (speed || 200);
        this.add(Object.assign({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: U.rand(0.25, 0.6), size: U.rand(2, 5), col: col || '#fff', type: 'dot', grav: 300 }, opts || {}));
      }
    },
    sparks(x, y, col, n) { for (let i = 0; i < (n || 4); i++) { const a = Math.random() * 6.28; this.add({ x, y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, life: 0.18, size: 3, col: col || '#fff6c8', type: 'spark' }); } },
    puff(x, y, size, col) {
      for (let i = 0; i < 4; i++) this.add({ x: x + U.rand(-size, size) * 0.5, y: y + U.rand(-size, size) * 0.4, vx: U.rand(-40, 40), vy: U.rand(-60, -10), life: U.rand(0.35, 0.6), size: size * U.rand(0.35, 0.6), col: col || '#f3e7cf', type: 'puff' });
    },
    explosion(x, y, size, col) {
      size = size || 40;
      this.add({ x, y, vx: 0, vy: 0, life: 0.35, size: size * 1.4, col: '#fff6c8', type: 'ring' });
      this.add({ x, y, vx: 0, vy: 0, life: 0.18, size: size * 0.9, col: '#fff', type: 'flashball' });
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + Math.random(); this.add({ x, y, vx: Math.cos(a) * size * 4, vy: Math.sin(a) * size * 4, life: U.rand(0.4, 0.7), size: size * U.rand(0.3, 0.5), col: col || '#f3e7cf', type: 'puff', drag: 4 }); }
      for (let i = 0; i < 5; i++) { const a = Math.random() * 6.28; this.add({ x, y, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380 - 100, life: U.rand(0.4, 0.8), size: U.rand(5, 9), col: '#ffd84a', type: 'star', grav: 600, vr: U.rand(-10, 10) }); }
      this.shake(Math.min(12, size / 5), 0.2);
    },
    text(str, x, y, col, size, o) { this.texts.push({ str, x, y, col: col || '#fff6e0', size: size || 22, life: 0.9, max: 0.9, pop: o && o.pop }); },
    update(dt) {
      if (this.shakeT > 0) { this.shakeT -= dt; if (this.shakeT <= 0) this.shakeMag = 0; }
      if (this.flashT > 0) this.flashT -= dt;
      for (let i = this.parts.length - 1; i >= 0; i--) {
        const p = this.parts[i];
        p.life -= dt;
        if (p.life <= 0) { this.parts.splice(i, 1); continue; }
        if (p.drag) { p.vx *= Math.max(0, 1 - p.drag * dt); p.vy *= Math.max(0, 1 - p.drag * dt); }
        p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      }
      for (let i = this.texts.length - 1; i >= 0; i--) { const t = this.texts[i]; t.life -= dt; t.y -= 40 * dt; if (t.life <= 0) this.texts.splice(i, 1); }
    },
    // Dibuja partículas en coordenadas de mundo (la escena ya aplicó la cámara)
    draw(ctx) {
      const A = CB.Art;
      for (const p of this.parts) {
        const k = p.life / p.max;
        ctx.globalAlpha = Math.min(1, k * 2);
        switch (p.type) {
          case 'dot': ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * k + 0.5, 0, 6.28); ctx.fill(); break;
          case 'spark': ctx.strokeStyle = p.col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); ctx.stroke(); break;
          case 'puff': {
            const r = p.size * (1.2 - k * 0.5);
            ctx.fillStyle = p.col; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.28); ctx.fill(); ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(p.x - r * 0.3, p.y - r * 0.3, r * 0.3, 0, 6.28); ctx.fill();
            break;
          }
          case 'ring': ctx.strokeStyle = p.col; ctx.lineWidth = 6 * k + 1; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.2 - k), 0, 6.28); ctx.stroke(); break;
          case 'flashball': ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.6 + (1 - k)), 0, 6.28); ctx.fill(); break;
          case 'star': ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); A.star(ctx, 0, 0, p.size, p.size * 0.45, 5, p.col); ctx.restore(); break;
          case 'net': ctx.strokeStyle = p.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.3 - k * 0.3), 0, 6.28); ctx.stroke(); break;
          case 'impact': { // estallido dentado tipo historieta
            const r = p.size * (0.7 + (1 - k) * 0.6);
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.max - p.life);
            A.star(ctx, 0, 0, r, r * 0.55, 10, p.col); A.star(ctx, 0, 0, r * 0.6, r * 0.32, 10, '#fff6e0', p.col);
            ctx.restore(); break;
          }
          case 'word': if (CB.Toon) CB.Toon.drawWord(ctx, p); break;
          case 'freed': { // célula rescatada que sale corriendo y saltando de alegría
            const age = p.max - p.life; ctx.globalAlpha = Math.min(1, p.life * 2);
            CB.drawCell(ctx, CB.skinById(p.skin), p.x, p.y - Math.abs(Math.sin(age * 7)) * 26, { t: CB.time, dir: p.vx >= 0 ? 1 : -1, run: true, ph: age * 14, mood: 'grin', squash: 1, aimX: 0, aimY: -1 });
            if (age < 1.2) CB.Art.text(ctx, p.str || '¡Gracias!', p.x, p.y - 84 - Math.abs(Math.sin(age * 7)) * 26, 14, '#fff6e0', 'center', CB.Art.INK);
            ctx.globalAlpha = 1; break;
          }
          case 'ghostring': ctx.strokeStyle = p.col; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size, p.size * 0.35, 0, 0, 6.28); ctx.stroke(); break;
        }
      }
      ctx.globalAlpha = 1;
      for (const t of this.texts) {
        ctx.globalAlpha = Math.min(1, t.life / t.max * 2);
        if (t.pop) { const k = U.easeOutBack(Math.min(1, (t.max - t.life) / 0.18)); ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(-0.08); ctx.scale(k, k); A.text(ctx, t.str, 0, 0, t.size, t.col, 'center', A.INK, 'title', 6); ctx.restore(); }
        else A.text(ctx, t.str, t.x, t.y, t.size, t.col);
      }
      ctx.globalAlpha = 1;
    },
    // Filtro de dibujo animado antiguo
    drawOverlay(ctx) {
      if (this.flashT > 0) { ctx.globalAlpha = Math.max(0, this.flashT / this.flashMax) * 0.7; ctx.fillStyle = this.flashCol; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
      if (!CB.Save.data.opts.filter) return;
      const fr = Math.floor(CB.time * 24) % this.grain.length;
      ctx.globalAlpha = 0.38; ctx.drawImage(this.grain[fr], 0, 0, W, H);
      ctx.globalAlpha = 1; ctx.drawImage(this.vignette, 0, 0);
      // rayas verticales de película
      if (Math.random() < 0.08) this.scratches.push({ x: Math.random() * W, life: U.rand(0.05, 0.3), w: U.rand(0.6, 1.8) });
      ctx.strokeStyle = 'rgba(40,25,10,0.35)';
      for (let i = this.scratches.length - 1; i >= 0; i--) {
        const s = this.scratches[i]; s.life -= 1 / 60;
        if (s.life <= 0) { this.scratches.splice(i, 1); continue; }
        ctx.lineWidth = s.w; ctx.beginPath(); ctx.moveTo(s.x, 0); ctx.lineTo(s.x + U.rand(-3, 3), H); ctx.stroke();
      }
      // polvo
      if (Math.random() < 0.3) { ctx.fillStyle = 'rgba(30,18,6,0.5)'; ctx.beginPath(); ctx.arc(Math.random() * W, Math.random() * H, U.rand(0.8, 2.2), 0, 6.28); ctx.fill(); }
      // parpadeo
      ctx.fillStyle = `rgba(255,236,190,${(Math.random() * 0.045).toFixed(3)})`; ctx.fillRect(0, 0, W, H);
    }
  };
})(window.CB);
