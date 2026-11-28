// Pantalla de REPASO ACADÉMICO (v2.10): pregunta tras superar cada enfermedad y EXAMEN DE LA ISLA tras cada jefe.
// Muestra la pregunta en una pizarra, 3 respuestas, y después la retroalimentación: si acertaste, cuál era la
// correcta y POR QUÉ. Acertar por primera vez una pregunta da +1 ATP; el primer examen perfecto de una isla, +3 ATP.
(function (CB) {
  const W = CB.W, H = CB.H, TAU = Math.PI * 2;
  const LETTERS = ['A', 'B', 'C', 'D'];

  class QuizScene {
    // o: { items: [preguntas], next: () => escena, title, sub, examIsland }
    constructor(o) { this.o = o; this.touch = false; this.t = 0; this.i = 0; this.sel = 0; this.phase = 'ask'; this.score = 0; this.atp = 0; this.item = CB.QUIZ.deal(o.items[0]); this.lines = null; }
    enter() { CB.Audio.play('map'); CB.Audio.sfx('select'); }
    get exam() { return this.o.items.length > 1; }
    choose(k) {
      if (this.phase !== 'ask' || this.t < 0.45) return;
      const it = this.item, ok = k === it.right;
      this.sel = k; this.chosen = k; this.ok = ok; this.phase = 'fb'; this.t = 0;
      const got = CB.QUIZ.answer(it, ok); this.gain = got; this.atp += got;
      this.rec = CB.Accounts ? CB.Accounts.record(it.key, ok) : null; // PUNTAJE: sube al acertar, baja al fallar
      if (CB.Aula) CB.Aula.nudge(); // el profesor lo ve en el Aula en vivo enseguida
      if (ok) { this.score++; CB.Audio.sfx(got ? 'unlock' : 'coin'); CB.FX.flash && CB.FX.flash('#fff6c8', 0.15); } else CB.Audio.sfx('deny');
    }
    advance() {
      if (this.t < 0.45) return;
      if (this.phase === 'fb') {
        if (this.i < this.o.items.length - 1) { this.i++; this.item = CB.QUIZ.deal(this.o.items[this.i]); this.sel = 0; this.phase = 'ask'; this.t = 0; CB.Audio.sfx('select'); return; }
        if (this.exam) { // resumen del examen
          const key = 'exam:' + this.o.examIsland, d = CB.QUIZ.data();
          this.perfect = this.score === this.o.items.length;
          if (this.perfect && d[key] !== 1) { d[key] = 1; this.bonus = 3; CB.Save.data.atp += 3; this.atp += 3; CB.Save.save(true); CB.Audio.sfx('win'); } else CB.Audio.sfx(this.perfect ? 'unlock' : 'confirm');
          this.phase = 'end'; this.t = 0;
          // CELLBOUND Alerta (hackathon): envía el resultado del examen a n8n → dificultad adaptativa + alerta al docente
          if (CB.N8N) { const isl = CB.islandOf && CB.islandOf(this.o.stageId); CB.N8N.report({ isla: this.o.examIsland, tema: (isl ? isl.name : 'Isla ' + this.o.examIsland) + (this.o.sub ? ' · ' + this.o.sub : ''), correctas: this.score, total: this.o.items.length, muertes: this.o.deaths || 0 }); }
          return;
        }
      }
      if (this.gone) return; this.gone = true; CB.Audio.sfx('confirm'); CB.Engine.go(this.o.next);
    }
    update(dt) {
      this.t += dt; const I = CB.Input;
      if (this.phase === 'ask') {
        const n = this.item.opts.length;
        if (I.hit('up') || I.hit('left')) { this.sel = (this.sel + n - 1) % n; CB.Audio.sfx('select'); }
        if (I.hit('down') || I.hit('right')) { this.sel = (this.sel + 1) % n; CB.Audio.sfx('select'); }
        if (I.hit('confirm') || I.hit('jump') || I.hit('shoot')) this.choose(this.sel);
      } else if (I.hit('confirm') || I.hit('jump') || I.hit('shoot') || I.hit('back')) this.advance();
    }
    optRect(k) { const y0 = this.optY || 178; return { x: 268, y: y0 + k * 60, w: 660, h: 52 }; }
    contRect() { return { x: 712, y: 478, w: 220, h: 48 }; }
    onPointer(x, y, type) {
      if (type !== 'down') return;
      if (this.phase === 'ask') { for (let k = 0; k < this.item.opts.length; k++) if (CB.inRect(x, y, this.optRect(k))) { this.sel = k; this.choose(k); return; } return; }
      this.advance(); // en la retroalimentación, tocar en cualquier sitio continúa
    }
    // texto que cabe en n líneas: baja el tamaño si hace falta
    fit(ctx, s, w, size, maxLines, min) {
      const A = CB.Art;
      for (let sz = size; sz >= (min || 11); sz--) {
        ctx.font = A.font(sz); const words = s.split(' '), lines = []; let line = '';
        for (const wd of words) { const tst = line ? line + ' ' + wd : wd; if (ctx.measureText(tst).width > w && line) { lines.push(line); line = wd; } else line = tst; }
        if (line) lines.push(line);
        if (lines.length <= maxLines || sz === (min || 11)) return { lines, size: sz };
      }
    }
    drawLines(ctx, f, x, y, col, align, lh) {
      const A = CB.Art; ctx.font = A.font(f.size); ctx.fillStyle = col; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
      f.lines.forEach((l, i) => ctx.fillText(l, x, y + i * (lh || f.size * 1.22)));
    }
    draw(ctx) {
      const A = CB.Art, t = CB.time, it = this.item, o = this.o;
      // pizarra verde con marco de madera
      CB.drawMenuBg(ctx, '#35573f', '#3d6248');
      ctx.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.ellipse(160 + i * 130, 120 + (i % 3) * 140, 90, 14, -0.2, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = '#8a5a2e'; ctx.lineWidth = 12; ctx.strokeRect(6, 6, W - 12, H - 12); ctx.strokeStyle = A.INK; ctx.lineWidth = 3; ctx.strokeRect(1, 1, W - 2, H - 2); ctx.strokeRect(12, 12, W - 24, H - 24);
      // cinta de título
      const title = this.exam ? '📝 EXAMEN DE LA ISLA · ' + (this.phase === 'end' ? 'RESULTADO' : 'PREGUNTA ' + (this.i + 1) + ' DE ' + o.items.length) : '📚 REPASO ACADÉMICO';
      A.panel(ctx, W / 2 - 250, 18, 500, 44, '#c8322b', 10);
      A.text(ctx, title, W / 2, 41, 20, '#fff6e0', 'center', false, 'title');
      const sub = it.from ? 'Sobre: ' + it.from : o.sub; if (sub && this.phase !== 'end') A.text(ctx, sub, W / 2, 76, 14, '#f3e7cf', 'center', false);
      // la célula protagonista reacciona
      const skin = CB.skinById(CB.Save.data.skin), cx = 132, cy = this.phase === 'end' ? 330 : 360;
      const mood = this.phase === 'ask' ? 'happy' : this.phase === 'end' ? (this.perfect ? 'grin' : 'happy') : (this.ok ? 'grin' : 'hurt');
      const hop = this.phase !== 'ask' && (this.ok || this.perfect) ? Math.abs(Math.sin(t * 7)) * -14 : 0;
      ctx.save(); ctx.translate(cx, cy + hop); ctx.scale(1.25, 1.25);
      CB.drawCell(ctx, skin, 0, 0, { t, dir: 1, mood, squash: 1 + Math.sin(t * 5) * 0.03, aimX: 1, aimY: this.phase === 'ask' ? -0.12 : 0.12 }); // brazo hacia fuera: con aimY −1 el guante tapaba la cara
      ctx.restore();
      if (this.phase === 'ask') { // bocadillo pensando
        ctx.fillStyle = '#fff6e0'; ctx.strokeStyle = A.INK; ctx.lineWidth = 2.5;
        for (const [x, y, r] of [[160, 300, 5], [172, 286, 8]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke(); }
        ctx.beginPath(); ctx.ellipse(190, 254, 40, 26, 0, 0, TAU); ctx.fill(); ctx.stroke(); A.text(ctx, '?', 190, 256, 30, '#c8322b', 'center', false, 'title');
      }
      // puntaje y nota (con cuenta) o progreso académico (sin cuenta)
      const st = CB.Accounts && CB.Accounts.stats();
      if (st) {
        A.text(ctx, 'Puntaje', cx, 432, 13, '#f3e7cf', 'center', false);
        A.text(ctx, String(st.score), cx, 456, 26, '#ffd84a', 'center', false, 'title');
        A.text(ctx, 'Nota ' + st.grade.txt, cx, 482, 15, st.grade.pass ? '#9fe0b0' : '#ffb2a8', 'center', false);
        const r = this.rec; if (r && !r.none && !r.practice && this.phase === 'fb' && this.t < 1.6) { const k = this.t / 1.6; ctx.globalAlpha = 1 - k; A.text(ctx, (r.raw > 0 ? '+' : '−') + Math.abs(r.raw), cx + 66, 446 - k * 30, 24, r.raw > 0 ? '#7fe0a0' : '#ff8a80', 'center', A.INK, 'title', 4); ctx.globalAlpha = 1; }
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; A.roundRect(ctx, cx - 80, 496, 160, 12, 6); ctx.fill();
        ctx.fillStyle = st.grade.pass ? '#7fe0a0' : '#ffb26b'; A.roundRect(ctx, cx - 80, 496, Math.max(10, 160 * st.grade.pct), 12, 6); ctx.fill();
        ctx.strokeStyle = A.INK; ctx.lineWidth = 2; A.roundRect(ctx, cx - 80, 496, 160, 12, 6); ctx.stroke();
      } else {
        const pr = CB.QUIZ.progress();
        A.text(ctx, 'Dominadas', cx, 456, 13, '#f3e7cf', 'center', false);
        A.text(ctx, pr.ok + ' / ' + pr.total, cx, 476, 20, '#ffd84a', 'center', false, 'title');
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; A.roundRect(ctx, cx - 80, 492, 160, 12, 6); ctx.fill();
        ctx.fillStyle = '#7fe0a0'; A.roundRect(ctx, cx - 80, 492, Math.max(10, 160 * pr.ok / pr.total), 12, 6); ctx.fill();
        ctx.strokeStyle = A.INK; ctx.lineWidth = 2; A.roundRect(ctx, cx - 80, 492, 160, 12, 6); ctx.stroke();
      }
      if (this.phase === 'end') return this.drawEnd(ctx, t);
      // pregunta
      const fq = this.fit(ctx, it.q, 640, 22, 3, 15);
      A.panel(ctx, 254, 92, 688, 24 + fq.lines.length * fq.size * 1.25, '#fff6e0', 12);
      this.drawLines(ctx, fq, 274, 92 + 12 + fq.size * 0.62, A.INK, 'left', fq.size * 1.25);
      this.optY = 92 + 24 + fq.lines.length * fq.size * 1.25 + 14;
      // respuestas
      it.opts.forEach((op, k) => {
        const r = this.optRect(k), sel = this.phase === 'ask' && k === this.sel;
        let col = sel ? '#ffd84a' : '#f6ead0';
        if (this.phase === 'fb') col = op.ok ? '#9fe0b0' : k === this.chosen ? '#f4a3a0' : '#cfc3ad';
        const bob = sel ? Math.sin(t * 8) * 2 : 0;
        ctx.save(); ctx.translate(sel ? 6 : 0, bob);
        A.panel(ctx, r.x, r.y, r.w, r.h, col, 10);
        ctx.fillStyle = this.phase === 'fb' && op.ok ? '#2e7d32' : this.phase === 'fb' && k === this.chosen ? '#c8322b' : '#2e5e8a';
        ctx.beginPath(); ctx.arc(r.x + 26, r.y + r.h / 2, 16, 0, TAU); ctx.fill(); ctx.strokeStyle = A.INK; ctx.lineWidth = 2.5; ctx.stroke();
        A.text(ctx, this.phase === 'fb' && op.ok ? '✔' : this.phase === 'fb' && k === this.chosen ? '✘' : LETTERS[k], r.x + 26, r.y + r.h / 2 + 1, 16, '#fff6e0', 'center', false);
        const f = this.fit(ctx, op.s, r.w - 70, 17, 2, 12);
        this.drawLines(ctx, f, r.x + 54, r.y + r.h / 2 - (f.lines.length - 1) * f.size * 0.6, A.INK, 'left', f.size * 1.2);
        if (sel) A.glove(ctx, r.x - 18, r.y + r.h / 2, 11, Math.sin(t * 8) * 0.15, '#fff');
        ctx.restore();
      });
      if (this.phase === 'ask') {
        const cf = CB.Accounts && CB.Accounts.current() ? CB.Accounts.cfg() : null, rule = cf ? (CB.Accounts.current().m && CB.Accounts.current().m[it.key] ? 'Ya la dominas: es práctica, no cambia tu puntaje' : 'Acierto +' + cf.plus + ' puntos · Error −' + cf.minus + ' puntos') : null;
        A.text(ctx, rule || (this.exam ? 'Responde las ' + o.items.length + ' preguntas · +1 ATP por cada acierto nuevo · 3/3 = +3 ATP extra' : 'Elige una respuesta · +1 ATP si aciertas por primera vez'), 598, this.optY + it.opts.length * 60 + 10, 13, '#f3e7cf', 'center', false);
        return;
      }
      // retroalimentación
      const fy = this.optY + it.opts.length * 60 + 4, fh = Math.min(H - 70 - fy, 150);
      A.panel(ctx, 254, fy, 688, fh, '#fff6e0', 12);
      const r = this.rec, pts = !r || r.none ? '' : r.practice ? (this.ok ? '  · práctica: ya la dominabas' : '  · práctica: no resta') : '  ' + (r.raw > 0 ? '+' : '−') + Math.abs(r.raw) + (Math.abs(r.raw) === 1 ? ' punto' : ' puntos');
      const head = this.ok ? '✔ ¡CORRECTO!' + pts + (this.gain ? '  · +' + this.gain + ' ATP' : '') : '✘ No exactamente' + pts + '. La correcta es la verde.';
      A.text(ctx, head, 274, fy + 18, 17, this.ok ? '#2e7d32' : '#c8322b', 'left', false);
      const fw = this.fit(ctx, 'Por qué: ' + it.why, 648, 16, Math.max(2, Math.floor((fh - 40) / 19)), 12);
      this.drawLines(ctx, fw, 274, fy + 44, '#3b2a1e', 'left', fw.size * 1.22);
      // sello
      const k = Math.min(1, this.t / 0.25);
      ctx.save(); ctx.translate(132, 214); ctx.rotate(-0.18); ctx.scale(1.6 - 0.6 * k, 1.6 - 0.6 * k); ctx.globalAlpha = k;
      A.panel(ctx, -86, -24, 172, 48, this.ok ? '#2e7d32' : '#c8322b', 10);
      A.text(ctx, this.ok ? '¡BIEN!' : '¡CASI!', 0, 2, 26, '#fff6e0', 'center', false, 'title');
      ctx.restore();
      const cr = this.contRect(); A.button(ctx, cr.x, cr.y, cr.w, cr.h, this.i < o.items.length - 1 ? 'Siguiente ▶' : this.exam ? 'Ver resultado ▶' : 'Continuar ▶', this.t > 0.45, { size: 18 });
    }
    drawEnd(ctx, t) {
      const A = CB.Art, n = this.o.items.length;
      A.panel(ctx, 280, 100, 640, 330, '#fff6e0', 14);
      A.text(ctx, this.perfect ? '¡EXAMEN PERFECTO!' : this.score >= n - 1 ? '¡MUY BIEN!' : '¡SIGUE REPASANDO!', 600, 150, 32, this.perfect ? '#2e7d32' : '#c8322b', 'center', false, 'title');
      for (let k = 0; k < n; k++) A.star(ctx, 600 + (k - (n - 1) / 2) * 80, 222 + Math.sin(t * 4 + k) * 4, 30, 13, 5, k < this.score ? '#ffd84a' : '#cfc3ad');
      A.text(ctx, this.score + ' de ' + n + ' respuestas correctas', 600, 285, 22, A.INK, 'center', false);
      A.text(ctx, this.atp ? '+' + this.atp + ' ATP' + (this.bonus ? ' (incluye +3 por examen perfecto)' : '') : 'Las preguntas que falles volverán a salir: ¡así se aprende!', 600, 322, 16, '#2e5e8a', 'center', false);
      const st = CB.Accounts && CB.Accounts.stats();
      A.text(ctx, st ? 'Tu puntaje: ' + st.score + ' · Tu nota: ' + st.grade.txt : 'Repasa cualquier tema en la Enciclopedia.', 600, 360, st ? 18 : 14, st ? (st.grade.pass ? '#2e7d32' : '#c8322b') : '#5a4632', 'center', false);
      if (CB.N8N && CB.N8N.status) A.text(ctx, CB.N8N.status, 600, 398, 14, '#2e5e8a', 'center', false);
      const cr = this.contRect(); A.button(ctx, cr.x, cr.y, cr.w, cr.h, 'Continuar ▶', this.t > 0.45, { size: 18 });
    }
  }

  // Construye la escena de preguntas para una etapa superada (o devuelve null si no toca)
  QuizScene.forStage = (id, next) => {
    const Z = CB.QUIZ;
    if (!Z || !Z.enabled() || !Z.hasQuiz(id)) return null;
    const def = CB.stageById(id), isl = CB.islandOf(id);
    if (def.kind === 'boss' && isl && isl.id <= 4) {
      const items = Z.exam(id); if (!items.length) return null;
      return new QuizScene({ items, next, examIsland: isl.id, stageId: id, sub: def.name });
    }
    const q = Z.pick(id); if (!q) return null;
    return new QuizScene({ items: [q], next, sub: (def.kind === 'flight' ? 'Ruta: ' : def.kind === 'save' ? '' : 'Enfermedad: ') + def.name.replace('Run and Save: ', 'Rescate: ') });
  };
  // Igual, pero si no hay pregunta devuelve directamente la escena siguiente
  CB.withQuiz = (id, next) => QuizScene.forStage(id, next) || next();
  CB.QuizScene = QuizScene;
})(window.CB);
