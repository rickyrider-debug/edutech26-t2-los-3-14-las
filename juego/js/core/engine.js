// CELLBOUND: THE MICROSCOPIC BATTLE — núcleo del motor
// Bucle principal, escalado del canvas, escenas, transición "iris" estilo años 30 y utilidades.
window.CB = window.CB || {};
(function (CB) {
  const W = 960, H = 540;
  CB.W = W; CB.H = H;
  const MEDIA_RES = 1.25; // gama media: resolución interna máxima (1,25 × 960×540 = 1200×675)

  const U = CB.U = {
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp: (a, b, t) => a + (b - a) * t,
    rand: (a, b) => a + Math.random() * (b - a),
    randi: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
    pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
    approach: (v, t, d) => (v < t ? Math.min(v + d, t) : Math.max(v - d, t)),
    dist: (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1),
    overlap: (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y,
    circRect(cx, cy, r, b) {
      const nx = U.clamp(cx, b.x, b.x + b.w), ny = U.clamp(cy, b.y, b.y + b.h);
      return (cx - nx) * (cx - nx) + (cy - ny) * (cy - ny) < r * r;
    },
    segDist(px, py, x1, y1, x2, y2) {
      const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1;
      const t = U.clamp(((px - x1) * dx + (py - y1) * dy) / l2, 0, 1);
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    },
    easeOut: (t) => 1 - (1 - t) * (1 - t),
    easeOutBack(t) { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
    rng(seed) {
      let s = seed >>> 0;
      return function () {
        s += 0x6D2B79F5; let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    },
    hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; },
    fmtTime(s) { const m = Math.floor(s / 60), r = Math.floor(s % 60); return m + ':' + (r < 10 ? '0' : '') + r; }
  };

  CB.time = 0;

  const E = CB.Engine = {
    canvas: null, ctx: null, res: 1, scene: null, trans: null, mouse: { x: -1, y: -1 },
    init() {
      this.canvas = document.getElementById('game');
      this.ctx = this.canvas.getContext('2d');
      window.addEventListener('resize', () => this.resize());
      window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
      this.resize();
      const c = this.canvas;
      const send = (e, type) => {
        const p = this.toGame(e); this.mouse = p;
        if (type === 'down') { CB.Audio.unlock(); CB.Input.lastDevice = e.pointerType === 'touch' ? 'touch' : 'mouse'; if (e.pointerType === 'touch' && !CB.Touch.seenTouch) { CB.Touch.seenTouch = true; this.touchWant = null; } }
        if (this.scene && this.scene.onPointer && !this.trans) this.scene.onPointer(p.x, p.y, type);
      };
      // toque reenviado desde la zona del joystick táctil (por ejemplo, «caminar hasta aquí» en el mundo 2.5D)
      this.tapAt = (clientX, clientY) => { const ev = { clientX, clientY, pointerType: 'touch' }; send(ev, 'down'); send(ev, 'up'); };
      c.addEventListener('pointerdown', (e) => send(e, 'down'));
      c.addEventListener('pointermove', (e) => send(e, 'move'));
      c.addEventListener('pointerup', (e) => send(e, 'up'));
      c.addEventListener('contextmenu', (e) => e.preventDefault());
      this.last = performance.now();
      requestAnimationFrame((t) => this.frame(t));
    },
    resize() {
      const c = this.canvas;
      const vw = window.innerWidth, vh = window.innerHeight;
      const s = Math.min(vw / W, vh / H);
      c.style.width = Math.floor(W * s) + 'px';
      c.style.height = Math.floor(H * s) + 'px';
      // Resolución interna: la de la pantalla (hasta 3× en pantallas grandes, 4K o pizarras) multiplicada por la escala
      // ADAPTABLE (resScale), que baja si el equipo va lento y vuelve a subir cuando va sobrado.
      // GAMA MEDIA (Android): como mucho 1,25× (resMedia), y baja hasta 1× si aun así va lento.
      const dpr = window.devicePixelRatio || 1;
      const q = this.quality();
      const ideal = Math.min(3, s * dpr);
      if (this.resScale == null) this.resScale = Math.min(1, 2 / Math.max(1, ideal)); // empieza como máximo en 2× y sube si va sobrado
      if (this.resMedia == null) this.resMedia = MEDIA_RES;
      const k = q === 'auto' ? this.resScale : 1;
      this.res = q === 'baja' ? 1 : q === 'media' ? U.clamp(Math.min(ideal, this.resMedia), 1, MEDIA_RES) : U.clamp(ideal * k, 1, 3);
      this.resIdeal = ideal;
      const cw = Math.round(W * this.res), ch = Math.round(H * this.res);
      if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
    },
    quality() { return CB.Save && CB.Save.data ? CB.Save.data.opts.quality : 'auto'; },
    media() { return this.quality() === 'media'; },
    // CALIDAD ADAPTABLE (opción «Automática»): mide el tiempo entre fotogramas y el de cálculo+dibujo.
    // Lento ~1,2 s → baja la resolución un 15 % (hasta la mitad); si aun así va lento, apaga la tinta y los detalles
    // (lowPerf). Sobrado ~4 s → lo recupera, primero los detalles y luego la resolución. Si una subida vuelve a ir
    // lenta enseguida, espera más antes de intentarlo otra vez (no oscila).
    // Arreglo (gama media): antes el tiempo llegaba recortado a 1/30 s y los equipos de menos de 30 fps NUNCA bajaban
    // la calidad; ahora se mide el tiempo real (los saltos de más de 0,25 s, como cambiar de app, no cuentan).
    adapt(dt, work) {
      const q = this.quality();
      if (q === 'media') return this.adaptMedia(dt, work);
      if (q !== 'auto') { if (this.lowPerf) { this.lowPerf = false; this.resize(); } return; }
      if (CB.time < 3 || this.trans || dt > 0.25) { this.slowT = this.fastT = 0; return; } // cargas y tirones sueltos no cuentan
      this.aDt = (this.aDt || 1 / 60) * 0.94 + dt * 0.06; this.aWork = (this.aWork || 4) * 0.94 + work * 0.06;
      if ((this.aCool = Math.max(0, (this.aCool || 0) - dt)) > 0) return;
      const slow = this.aDt > 1 / 48 || this.aWork > 16, fast = this.aDt < 1 / 56 && this.aWork < 7;
      this.slowT = slow ? (this.slowT || 0) + dt : 0; this.fastT = fast ? (this.fastT || 0) + dt : 0;
      const now = CB.time;
      if (this.slowT > 1.2) {
        this.slowT = 0; this.aCool = 2;
        if (this.lastUp && now - this.lastUp < 8) this.upWait = Math.min(40, (this.upWait || 4) * 2); // la subida falló: esperar más
        if (this.resScale > 0.55 && this.res > 1.01) { this.resScale = Math.max(0.5, this.resScale - 0.15); this.resize(); }
        else if (!this.lowPerf) { this.lowPerf = true; this.resize(); }
      } else if (this.fastT > (this.upWait || 4)) {
        this.fastT = 0; this.aCool = 2.5; this.lastUp = now;
        if (this.lowPerf) { this.lowPerf = false; this.resize(); }
        else if (this.res < this.resIdeal - 0.01) { this.resScale = Math.min(1, this.resScale + 0.15); this.resize(); }
      }
    },
    // GAMA MEDIA: la meta son 30 fps. dt = tiempo real entre fotogramas DIBUJADOS (~1/30 s), work = cálculo + dibujo.
    // Si no llega (más de 1/26 s entre dibujos o más de 26 ms de trabajo) baja la resolución hasta 1×; si sobra, la recupera.
    adaptMedia(dt, work) {
      if (this.lowPerf) { this.lowPerf = false; }
      if (CB.time < 3 || this.trans || dt > 0.25) { this.slowT = this.fastT = 0; return; }
      this.mDt = (this.mDt || 1 / 30) * 0.9 + dt * 0.1; this.mWork = (this.mWork || 8) * 0.9 + work * 0.1;
      if ((this.aCool = Math.max(0, (this.aCool || 0) - dt)) > 0) return;
      const slow = this.mDt > 1 / 26 || this.mWork > 26, fast = this.mDt < 1 / 29 && this.mWork < 12;
      this.slowT = slow ? (this.slowT || 0) + dt : 0; this.fastT = fast ? (this.fastT || 0) + dt : 0;
      if (this.slowT > 1.2 && this.resMedia > 1.001) { this.slowT = 0; this.aCool = 2; this.resMedia = Math.max(1, this.resMedia - 0.125); this.resize(); }
      else if (this.fastT > 6 && this.resMedia < MEDIA_RES - 0.001) { this.fastT = 0; this.aCool = 3; this.resMedia = Math.min(MEDIA_RES, this.resMedia + 0.125); this.resize(); }
    },
    toGame(e) {
      const r = this.canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
    },
    setScene(s) {
      if (this.scene && this.scene.exit) this.scene.exit();
      this.scene = s;
      CB.FX.clear();
      if (s.enter) s.enter();
      this.touchWant = this.wantTouch(s); CB.Touch.show(this.touchWant);
    },
    wantTouch(s) { return !!(s && s.touch && !s.paused && !(s.explore && s.menu)); },
    // Transición de iris (círculo que se cierra y se abre)
    go(makeScene, cx, cy) {
      if (this.trans) return;
      this.trans = { phase: 'close', t: 0, make: makeScene, cx: cx == null ? W / 2 : cx, cy: cy == null ? H / 2 : cy };
      CB.Audio.sfx('iris');
    },
    // Un paso de juego (lógica): entrada, escena, guardado, efectos y transición
    step(dt) {
      CB.time += dt;
      CB.Input.update();
      CB.Audio.tick();
      if (this.scene && this.scene.update) this.scene.update(dt);
      // en pausa (o con el menú del mundo abierto) los controles táctiles se apagan; al continuar vuelven
      const tw = this.wantTouch(this.scene); if (tw !== this.touchWant) { this.touchWant = tw; CB.Touch.show(tw); }
      CB.Save.tick(dt); if (CB.Aula) CB.Aula.tick(dt); // tiempo de juego del archivo + guardado automático cada 30 s
      CB.FX.update(dt);
      this.updateTrans(dt);
    },
    render() {
      const ctx = this.ctx;
      ctx.setTransform(this.res, 0, 0, this.res, 0, 0);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      if (this.scene && this.scene.draw) this.scene.draw(ctx);
      CB.FX.drawOverlay(ctx);
      this.drawToast(ctx);
      CB.Save.drawIndicator(ctx); // «Guardando…»
      this.drawTrans(ctx);
    },
    frame(now) {
      const raw = Math.max(0, (now - this.last) / 1000); this.last = now;
      try {
        if (this.media()) {
          // GAMA MEDIA: 30 FPS. Se dibuja 1 de cada 2 refrescos de pantalla (la mitad de trabajo para el celular), pero la
          // lógica sigue avanzando en pasos de 1/60 s (2 por dibujo): saltos, balas y choques funcionan igual que a 60 FPS.
          this.acc = Math.min(0.1, (this.acc || 0) + raw);
          if (this.acc >= 1 / 30 - 0.004) {
            const since = this.acc, n = Math.max(1, Math.min(2, Math.round(since * 60)));
            this.acc = 0;
            const work0 = performance.now();
            for (let i = 0; i < n; i++) this.step(1 / 60);
            this.render(); this.frames = (this.frames || 0) + 1;
            if (!this.freezeQuality) this.adapt(since, performance.now() - work0);
          }
        } else {
          this.acc = 0;
          let dt = raw;
          if (dt > 1 / 30) dt = 1 / 30;
          const work0 = performance.now();
          this.step(dt);
          this.render(); this.frames = (this.frames || 0) + 1;
          if (!this.freezeQuality) this.adapt(raw, performance.now() - work0);
        }
      } catch (err) {
        console.error(err);
        this.lastError = err;
      }
      requestAnimationFrame((t) => this.frame(t));
    },
    // Aviso flotante (mando conectado, código secreto…) visible en cualquier pantalla
    drawToast(ctx) {
      const tt = CB.Input.toast; if (!tt) return;
      const A = CB.Art, k = Math.min(1, tt.t * 2), s = tt.icon + ' ' + tt.s;
      ctx.font = A.font(17); const w = Math.max(240, ctx.measureText(s).width + 40);
      ctx.globalAlpha = k;
      A.panel(ctx, W / 2 - w / 2, 58, w, 42, '#fff6e0', 10);
      A.text(ctx, s, W / 2, 80, 17, A.INK, 'center', false);
      ctx.globalAlpha = 1;
    },
    updateTrans(dt) {
      const tr = this.trans; if (!tr) return;
      tr.t += dt;
      if (tr.phase === 'close' && tr.t >= 0.42) {
        const s = tr.make(); if (s) this.setScene(s);
        tr.phase = 'hold'; tr.t = 0; tr.cx = W / 2; tr.cy = H / 2;
      } else if (tr.phase === 'hold' && tr.t >= 0.12) { tr.phase = 'open'; tr.t = 0; }
      else if (tr.phase === 'open' && tr.t >= 0.42) this.trans = null;
    },
    drawTrans(ctx) {
      const tr = this.trans; if (!tr) return;
      const maxR = Math.hypot(W, H);
      let r;
      if (tr.phase === 'close') r = maxR * (1 - U.easeOut(Math.min(1, tr.t / 0.42)));
      else if (tr.phase === 'hold') r = 0;
      else r = maxR * U.easeOut(Math.min(1, tr.t / 0.42));
      ctx.save();
      ctx.fillStyle = '#120a04';
      ctx.beginPath(); ctx.rect(0, 0, W, H);
      if (r > 0) ctx.arc(tr.cx, tr.cy, r, 0, Math.PI * 2, true);
      ctx.fill('evenodd');
      ctx.restore();
    }
  };
})(window.CB);
