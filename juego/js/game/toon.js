// ESTILO CARICATURESCO Y ENTORNO DINÁMICO (Configuración → Estilo caricaturesco)
// Ajustes que vuelven el mundo más "dibujo animado de los años 30": el escenario baila al ritmo de la música,
// los objetos del fondo tienen ojos que te siguen, todo se estira y aplasta más, aparecen onomatopeyas,
// el entorno reacciona cuando pasas y hay líneas de velocidad. También hay un modo "Sobrio" con menos
// movimiento de fondo (útil si el movimiento marea). Los efectos se aplican en el fondo, el mundo 2.5D,
// el protagonista, los enemigos y los efectos (levelgen, overworld, player, enemies, level).
(function (CB) {
  const U = CB.U, TAU = Math.PI * 2;
  const FLAGS = ['beat', 'faces', 'squash', 'words', 'react', 'lines'];
  const PRESETS = {
    sobrio: { beat: false, faces: false, squash: false, words: false, react: false, lines: false, calm: true },
    clasico: { beat: false, faces: false, squash: false, words: false, react: false, lines: false, calm: false },
    caricatura: { beat: true, faces: true, squash: true, words: true, react: true, lines: true, calm: false }
  };
  const PRESET_NAMES = { sobrio: 'Sobrio (menos movimiento)', clasico: 'Clásico', caricatura: '¡Caricatura total!', personal: 'Personalizado' };
  const WORDS = {
    kill: ['¡PUM!', '¡PLAF!', '¡ZAS!', '¡POP!', '¡CATAPLÁN!', '¡PAF!'],
    hurt: ['¡AY!', '¡OUCH!', '¡UF!'],
    parry: ['¡PLING!', '¡BOING!'],
    dash: ['¡FIU!', '¡ZUUM!'],
    ex: ['¡KA-BOOM!', '¡BAM!'],
    super: ['¡SÚPER!', '¡KAPOW!'],
    land: ['¡TOC!'],
    boss: ['¡K.O.!']
  };
  const COLS = ['#ffd84a', '#ff9ec7', '#9fd3ff', '#b6e88a'];
  let lastWord = -9;

  const Toon = {
    FLAGS, PRESETS, PRESET_NAMES,
    // Configuración actual (con valores por defecto si la partida es antigua)
    cfg() {
      const o = CB.Save && CB.Save.data ? CB.Save.data.opts : {};
      const t = o.toon || {};
      return Object.assign({ preset: 'clasico' }, PRESETS[t.preset] || PRESETS.clasico, t);
    },
    on(flag) { return !!this.cfg()[flag]; },
    setPreset(name) { const o = CB.Save.data.opts; o.toon = Object.assign({ preset: name }, PRESETS[name]); },
    toggle(flag) {
      const o = CB.Save.data.opts, c = this.cfg(); c[flag] = !c[flag];
      // si coincide con un estilo predefinido, se muestra su nombre; si no, "Personalizado"
      c.preset = Object.keys(PRESETS).find((k) => FLAGS.every((f) => !!PRESETS[k][f] === !!c[f]) && !!PRESETS[k].calm === !!c.calm) || 'personal';
      o.toon = c;
    },
    // Pulso de la música (0..1) y si este tiempo es par o impar
    beat() { return CB.Audio && CB.Audio.beat ? CB.Audio.beat() : { k: 0, n: 0 }; },
    // Onomatopeya de historieta (si está activada)
    word(x, y, kind, force) {
      if (!this.on('words')) return;
      if (!force && CB.time - lastWord < 0.22) return;
      lastWord = CB.time;
      const list = WORDS[kind] || WORDS.kill;
      CB.FX.add({ type: 'word', str: U.pick(list), x: x + U.rand(-10, 10), y, vx: U.rand(-20, 20), vy: -70, drag: 2, life: 0.8, size: kind === 'super' || kind === 'ex' || kind === 'boss' ? 26 : 20, col: kind === 'hurt' ? '#e8574a' : U.pick(COLS), rot: U.rand(-0.25, 0.25) });
    },
    // Dibujo de la onomatopeya (lo llama CB.FX.draw)
    drawWord(ctx, p) {
      const A = CB.Art, k = p.life / p.max, pop = U.easeOutBack(Math.min(1, (p.max - p.life) / 0.16));
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(pop, pop); ctx.globalAlpha = Math.min(1, k * 3);
      ctx.font = A.font(p.size, 'title'); const w = ctx.measureText(p.str).width;
      A.star(ctx, 0, 0, w * 0.58 + 12, w * 0.44 + 4, 12, p.col);
      A.text(ctx, p.str, 0, 1, p.size, '#fff6e0', 'center', A.INK, 'title', 5);
      ctx.restore(); ctx.globalAlpha = 1;
    },
    // Ojitos de dibujo animado que miran a (lx, ly) y parpadean
    eyes(ctx, x, y, s, lx, ly, seed) {
      const A = CB.Art, blink = ((CB.time + seed * 1.7) % 4.3) < 0.13;
      const dx = U.clamp((lx - x) / 300, -1, 1), dy = U.clamp((ly - y) / 300, -1, 1);
      for (const side of [-1, 1]) {
        if (blink) { ctx.strokeStyle = A.INK; ctx.lineWidth = Math.max(1.5, s * 0.18); ctx.beginPath(); ctx.moveTo(x + side * s * 0.55 - s * 0.32, y); ctx.lineTo(x + side * s * 0.55 + s * 0.32, y); ctx.stroke(); }
        else A.pieEye(ctx, x + side * s * 0.55, y, s * 0.42, s * 0.58, dx, dy, false);
      }
    },
    // Transformación para "bailar" al ritmo: rebote y balanceo alrededor de la base (x, y)
    dance(ctx, x, y, i, amt) {
      const b = this.beat(), a = amt || 1, side = ((i + b.n) % 2 ? 1 : -1);
      ctx.translate(x, y); ctx.rotate(side * 0.05 * a * (0.4 + b.k)); ctx.scale(1 + b.k * 0.07 * a, 1 - b.k * 0.07 * a); ctx.translate(-x, -y);
    },
    // Tiempo para animaciones de fondo (más lento en modo Sobrio)
    bgTime(t) { return this.on('calm') ? t * 0.3 : t; },
    // Posición en pantalla del protagonista (para que el entorno lo mire y reaccione)
    playerScreen(camX) {
      const sc = CB.Engine && CB.Engine.scene, P = sc && sc.player;
      return P ? { x: P.x - (camX || 0), y: (P.cy != null ? P.cy : P.y - 26) } : { x: -9999, y: 270 };
    }
  };
  CB.Toon = Toon;
})(window.CB);
