// Audio sintetizado con Web Audio: efectos y música "swing" tipo big band de los años 30 generada por código.
(function (CB) {
  const U = CB.U;
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const QUAL = { M: [0, 4, 7, 11], m: [0, 3, 7, 10], '7': [0, 4, 7, 10], d: [0, 3, 6, 9] };

  // Canciones: tonalidad (MIDI), tempo y progresión (un acorde por compás)
  const SONGS = {
    title:   { key: 60, bpm: 150, prog: [[0, 'M'], [9, 'm'], [2, 'm'], [7, '7'], [0, 'M'], [5, 'M'], [7, '7'], [0, 'M']], lead: 'square', mood: 1 },
    map:     { key: 65, bpm: 118, prog: [[0, 'M'], [5, 'M'], [0, 'M'], [7, '7'], [9, 'm'], [2, 'm'], [7, '7'], [0, 'M']], lead: 'triangle', mood: 0 },
    level:   { key: 55, bpm: 172, prog: [[0, 'm'], [5, 'm'], [7, '7'], [0, 'm'], [8, 'M'], [7, '7'], [0, 'm'], [7, '7']], lead: 'square', mood: 2 },
    level2:  { key: 57, bpm: 182, prog: [[0, 'm'], [3, 'M'], [5, 'm'], [7, '7'], [0, 'm'], [10, 'M'], [8, 'M'], [7, '7']], lead: 'sawtooth', mood: 2 },
    boss:    { key: 50, bpm: 196, prog: [[0, 'm'], [0, 'm'], [1, 'M'], [7, '7'], [0, 'm'], [5, 'm'], [6, 'd'], [7, '7']], lead: 'sawtooth', mood: 3 },
    final:   { key: 49, bpm: 204, prog: [[0, 'm'], [8, 'M'], [1, 'M'], [7, '7'], [0, 'm'], [6, 'd'], [5, 'm'], [7, '7']], lead: 'sawtooth', mood: 3 },
    flight:  { key: 58, bpm: 188, prog: [[0, 'M'], [5, 'M'], [9, 'm'], [7, '7'], [0, 'M'], [2, 'm'], [7, '7'], [0, 'M']], lead: 'square', mood: 1 },
    results: { key: 62, bpm: 140, prog: [[0, 'M'], [4, 'm'], [5, 'M'], [7, '7']], lead: 'triangle', mood: 1 }
  };

  const A = CB.Audio = {
    ctx: null, song: null, pending: null, lastSfx: {},
    unlock() {
      if (this.ctx) { if (this.ctx.state !== 'running' && this.ctx.state !== 'closed') this.ctx.resume().catch(() => {}); return; } // iOS: 'interrupted' tras llamadas o cambiar de app
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        const c = this.ctx = new AC();
        this.master = c.createGain(); this.master.connect(c.destination);
        this.musicG = c.createGain(); this.musicG.connect(this.master);
        this.sfxG = c.createGain(); this.sfxG.connect(this.master);
        const len = c.sampleRate * 1;
        this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        this.setVol();
        if (this.pending) { const p = this.pending; this.pending = null; this.play(p); }
      } catch (e) { this.ctx = null; }
    },
    setVol() {
      if (!this.ctx) return;
      const o = CB.Save.data.opts;
      this.musicG.gain.value = o.music * 0.32;
      this.sfxG.gain.value = o.sfx * 0.55;
    },
    tone(freq, dur, type, vol, slide, when, dest) {
      const c = this.ctx; if (!c) return;
      const t = when || c.currentTime;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(dest || this.sfxG);
      o.start(t); o.stop(t + dur + 0.02);
    },
    noise(dur, vol, freq, when, ftype, dest) {
      const c = this.ctx; if (!c) return;
      const t = when || c.currentTime;
      const s = c.createBufferSource(); s.buffer = this.noiseBuf;
      const f = c.createBiquadFilter(); f.type = ftype || 'lowpass'; f.frequency.value = freq || 1200;
      const g = c.createGain();
      g.gain.setValueAtTime(vol || 0.2, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(dest || this.sfxG);
      s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
    },
    sfx(name) {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      if (this.lastSfx[name] && now - this.lastSfx[name] < 0.035) return;
      this.lastSfx[name] = now;
      const r = Math.random() * 40;
      switch (name) {
        case 'shoot': this.tone(980 + r, 0.05, 'square', 0.05, -500); break;
        case 'spread': this.tone(620 + r, 0.07, 'triangle', 0.08, -300); this.noise(0.04, 0.04, 3000); break;
        case 'hit': this.tone(300 + r, 0.05, 'square', 0.05, -150); break;
        case 'pop': this.tone(500, 0.12, 'square', 0.12, 600); this.noise(0.12, 0.12, 1800); break;
        case 'boom': this.noise(0.5, 0.35, 600); this.tone(110, 0.4, 'sine', 0.3, -70); break;
        case 'bigboom': this.noise(1.1, 0.45, 450); this.tone(80, 0.9, 'sine', 0.4, -50); break;
        case 'jump': this.tone(330, 0.14, 'square', 0.08, 380); break;
        case 'land': this.noise(0.06, 0.05, 500); break;
        case 'dash': this.noise(0.2, 0.15, 2200, 0, 'bandpass'); this.tone(200, 0.15, 'sine', 0.06, 300); break;
        case 'parry': this.tone(1320, 0.18, 'triangle', 0.18); this.tone(1980, 0.25, 'triangle', 0.12, 0, now + 0.05); break;
        case 'hurt': this.tone(420, 0.3, 'sawtooth', 0.14, -300); this.noise(0.2, 0.12, 900); break;
        case 'coin': this.tone(1046, 0.08, 'square', 0.08); this.tone(1568, 0.16, 'square', 0.08, 0, now + 0.07); break;
        case 'ex': this.tone(220, 0.3, 'sawtooth', 0.12, 440); this.noise(0.25, 0.12, 1500); break;
        case 'super': for (let i = 0; i < 5; i++) this.tone(262 * Math.pow(1.26, i), 0.35, 'square', 0.1, 0, now + i * 0.06); this.noise(0.9, 0.25, 900); break;
        case 'select': this.tone(660, 0.06, 'square', 0.06); break;
        case 'confirm': this.tone(784, 0.07, 'square', 0.08); this.tone(1175, 0.12, 'square', 0.08, 0, now + 0.06); break;
        case 'back': this.tone(392, 0.1, 'square', 0.07, -120); break;
        case 'deny': this.tone(160, 0.2, 'square', 0.08); break;
        case 'iris': this.tone(500, 0.35, 'triangle', 0.05, -380); break;
        case 'roar': this.tone(90, 0.7, 'sawtooth', 0.22, 60); this.noise(0.7, 0.2, 400); break;
        case 'warn': this.tone(880, 0.09, 'square', 0.06); this.tone(880, 0.09, 'square', 0.06, 0, now + 0.12); break;
        case 'laser': this.tone(1500, 0.5, 'sawtooth', 0.07, -1200); break;
        case 'die': for (let i = 0; i < 4; i++) this.tone(392 / Math.pow(1.19, i), 0.22, 'triangle', 0.15, 0, now + i * 0.18); break;
        case 'win': [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.tone(f, 0.18, 'square', 0.1, 0, now + i * 0.1)); break;
        case 'ready': this.tone(523, 0.12, 'square', 0.1); this.tone(784, 0.3, 'square', 0.1, 0, now + 0.15); break;
        // presentación del jefe (art/stage.js): golpe de orquesta al aparecer la tarjeta y sello al empezar el combate
        case 'sting': [196, 247, 294].forEach((f) => this.tone(f, 0.45, 'sawtooth', 0.045, -6)); this.tone(98, 0.55, 'triangle', 0.12); this.noise(0.12, 0.07, 1400); break;
        case 'stamp': this.noise(0.16, 0.2, 380); this.tone(120, 0.2, 'sine', 0.22, -70); this.tone(784, 0.07, 'square', 0.035, 0, now + 0.03); break;
        case 'unlock': [659, 784, 988, 1319].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.12, 0, now + i * 0.08)); break;
        case 'shield': this.tone(1800, 0.06, 'triangle', 0.05); break;
        case 'inject': this.noise(0.35, 0.18, 2500, 0, 'bandpass'); this.tone(300, 0.3, 'sine', 0.12, 700); this.tone(900, 0.12, 'square', 0.06, 0, now + 0.28); break;
        case 'ouch': this.tone(620, 0.08, 'square', 0.1, -200); this.tone(300, 0.25, 'sawtooth', 0.12, -180, now + 0.06); break;
        case 'engine': this.tone(110 + r, 0.12, 'sawtooth', 0.03); break;
        case 'heal': [523, 784, 1046].forEach((f, i) => this.tone(f, 0.2, 'sine', 0.12, 0, now + i * 0.07)); break;
      }
    },
    // ----- Música -----
    play(name) {
      if (!this.ctx) { this.pending = name; return; }
      if (this.song && this.song.name === name) return;
      const def = SONGS[name]; if (!def) return;
      const rng = U.rng(U.hash(name) + 7);
      // Melodía: patrón pentatónico por compás, con motivo repetido (A A B A)
      const scale = def.mood === 0 || def.mood === 1 ? [0, 2, 4, 7, 9, 12, 14, 16] : [0, 3, 5, 7, 10, 12, 15, 17];
      const motif = (dens) => { const a = []; for (let i = 0; i < 8; i++) a.push(rng() < dens ? scale[Math.floor(rng() * scale.length)] : null); return a; };
      const mA = motif(0.55), mB = motif(0.65);
      const mel = [];
      for (let b = 0; b < def.prog.length; b++) mel.push(b % 4 === 2 ? mB : mA);
      this.song = { name, def, mel, step: 0, next: this.ctx.currentTime + 0.08 };
    },
    stop() { this.song = null; this.pending = null; },
    // Pulso de la música: k = 1 justo en el tiempo y baja hasta 0; n = número de tiempo (para alternar)
    beat() {
      const s = this.song, c = this.ctx;
      if (s && c && s.beats && s.beats.length) {
        const now = c.currentTime; let last = null, idx = 0;
        s.beats.forEach((b, i) => { if (b <= now) { last = b; idx = i; } });
        if (last != null) return { k: Math.exp(-(now - last) * 7), n: (s.step - (s.beats.length - idx) * 2) >> 1 };
      }
      const bpm = 120, ph = CB.time * bpm / 60; // sin audio: pulso por reloj
      return { k: Math.exp(-(ph % 1) * 60 / bpm * 7), n: Math.floor(ph) };
    },
    tick() {
      const s = this.song, c = this.ctx; if (!s || !c) return;
      const e8 = 60 / s.def.bpm / 2;
      let guard = 0;
      while (s.next < c.currentTime + 0.18 && guard++ < 16) {
        if (s.next < c.currentTime - 0.3) s.next = c.currentTime + 0.02; // tras suspensión
        this.playStep(s, s.step, s.next);
        if (s.step % 2 === 0) { (s.beats || (s.beats = [])).push(s.next); if (s.beats.length > 8) s.beats.shift(); } // pulsos para el escenario que baila
        s.next += (s.step % 2 === 0) ? e8 * 1.32 : e8 * 0.68; // swing
        s.step = (s.step + 1) % (s.def.prog.length * 8);
      }
    },
    playStep(s, step, t) {
      const d = s.def, bar = Math.floor(step / 8), i = step % 8;
      const [deg, q] = d.prog[bar];
      const root = d.key + deg, ch = QUAL[q];
      const out = this.musicG;
      const beatLen = 60 / d.bpm;
      // Bajo caminante en cada tiempo
      if (i % 2 === 0) {
        const walk = [0, ch[1], ch[2], (i === 6 ? 11 : ch[1])][i / 2];
        this.tone(mtof(root - 24 + walk), beatLen * 0.9, 'triangle', 0.32, 0, t, out);
      }
      // Bombo y escobillas
      if (i === 0 || i === 4) this.tone(70, 0.12, 'sine', 0.35, -30, t, out);
      this.noise(0.05, i % 2 ? 0.035 : 0.06, 6000, t, 'highpass', out);
      if (i === 2 || i === 6) this.noise(0.09, 0.08, 2500, t, 'bandpass', out);
      // Acordes "stab" en 2 y 4
      if (i === 2 || i === 6) for (let k = 0; k < 3; k++) this.tone(mtof(root + ch[k + 1 > 3 ? 3 : k] + (k === 0 ? 12 : 0)), 0.11, 'square', 0.045, 0, t, out);
      // Melodía
      const n = s.mel[bar][i];
      if (n != null) this.tone(mtof(root + 12 + n), beatLen * 0.45, d.lead, d.lead === 'sawtooth' ? 0.05 : 0.07, 0, t, out);
    }
  };
})(window.CB);
