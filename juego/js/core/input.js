// Entrada: teclado y mando (personalizables), controles táctiles reubicables y detección de mandos.
(function (CB) {
  // Acciones que el jugador puede reasignar
  CB.ACTIONS = [
    { id: 'left', name: 'Izquierda' }, { id: 'right', name: 'Derecha' }, { id: 'up', name: 'Arriba / apuntar' }, { id: 'down', name: 'Abajo / agacharse' },
    { id: 'jump', name: 'Saltar / parry' }, { id: 'shoot', name: 'Disparar' }, { id: 'dash', name: 'Esquivar' }, { id: 'ex', name: 'Habilidad especial' },
    { id: 'autofire', name: 'Disparo continuo' }, { id: 'swap', name: 'Cambiar arma' }, { id: 'lock', name: 'Fijar posición' }, { id: 'pause', name: 'Pausa' }
  ];
  CB.DEFAULT_KB = {
    left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
    jump: ['KeyZ', 'Space'], shoot: ['KeyX', 'KeyJ'], dash: ['KeyC', 'ShiftLeft'], ex: ['KeyV', 'KeyK'],
    autofire: ['KeyR'], swap: ['KeyQ', 'Tab'], lock: ['KeyE', 'ControlLeft'], pause: ['Escape', 'KeyP']
  };
  // Distribución Xbox por defecto: A saltar, X disparar, B esquivar, Y habilidad, RT continuo, LB arma, Menu pausa
  CB.DEFAULT_PAD = { jump: [0], shoot: [2], dash: [1], ex: [3], autofire: [7], swap: [4], lock: [6], pause: [9] };
  CB.PAD_NAMES = {
    xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', '↑', '↓', '←', '→', 'Xbox'],
    ps: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3', '↑', '↓', '←', '→', 'PS']
  };
  CB.PAD_COLORS = { xbox: { 0: '#5cb85c', 1: '#d9534f', 2: '#3a7bd5', 3: '#f0c419' }, ps: { 0: '#7fa7e8', 1: '#e86b6b', 2: '#d77fd6', 3: '#5fc9a8' } };

  const keyName = (code) => {
    const m = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: 'Espacio', ShiftLeft: 'Shift', ShiftRight: 'Shift D', ControlLeft: 'Ctrl', ControlRight: 'Ctrl D', Escape: 'Esc', Enter: 'Enter', Tab: 'Tab', Backspace: '⌫', AltLeft: 'Alt' };
    if (m[code]) return m[code];
    if (code.startsWith('Key')) return code.slice(3);
    if (code.startsWith('Digit')) return code.slice(5);
    if (code.startsWith('Numpad')) return 'Num' + code.slice(6);
    return code;
  };
  CB.keyName = keyName;

  const I = CB.Input = {
    keys: {}, tapped: {}, state: {}, prev: {}, virt: {}, // tapped: teclas pulsadas desde el último fotograma (aunque ya se soltaran) virtPulse: {}, pad: {}, padRaw: [], lastDevice: 'kb',
    axis: { x: 0, y: 0, on: false }, padAxis: { x: 0, y: 0 }, // dirección analógica (joystick táctil / palanca del mando)
    padConnected: false, padType: 'xbox', padId: '', autofire: false, capture: null, toast: null, typed: '',
    kb() { return CB.Save.data.controls.kb; },
    pb() { return CB.Save.data.controls.pad; },
    init() {
      addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
        if (this.capture && this.capture.kind === 'kb') { e.preventDefault(); const cb = this.capture.cb; this.capture = null; cb(e.code); return; }
        this.keys[e.code] = true; this.tapped[e.code] = true; this.lastDevice = 'kb'; CB.Audio.unlock();
        // Código secreto escrito con el teclado
        if (e.key && e.key.length === 1) {
          this.typed = (this.typed + e.key.toLowerCase()).slice(-16);
          for (const code in CB.CHEATS) if (this.typed.endsWith(code)) { this.typed = ''; CB.redeemCode(code); }
        }
      });
      addEventListener('keyup', (e) => { this.keys[e.code] = false; });
      addEventListener('blur', () => { this.keys = {}; for (const k in this.virt) this.virt[k] = false; });
      addEventListener('gamepadconnected', (e) => this.onPad(e.gamepad, true));
      addEventListener('gamepaddisconnected', (e) => this.onPad(e.gamepad, false));
    },
    detectType(id) {
      id = (id || '').toLowerCase();
      if (/xbox|xinput|045e/.test(id)) return 'xbox';
      if (/playstation|dualshock|dualsense|054c|wireless controller/.test(id)) return 'ps';
      return 'xbox';
    },
    onPad(g, on) {
      if (on) { this.padConnected = true; this.padType = this.detectType(g.id); this.padId = g.id; this.lastDevice = 'pad'; this.showToast((this.padType === 'ps' ? 'Mando PlayStation' : 'Mando Xbox') + ' conectado'); CB.Audio.sfx('unlock'); }
      else { this.padConnected = false; if (this.lastDevice === 'pad') this.lastDevice = 'kb'; this.showToast('Mando desconectado'); CB.Audio.sfx('back'); }
    },
    showToast(s, icon, t) { this.toast = { s, t: t || 2.6, icon: icon || '🎮' }; },
    // Espera la próxima tecla o botón (para reasignar)
    captureNext(kind, cb) { this.capture = { kind, cb, t: 0 }; },
    update() {
      this.pollPad();
      const kb = this.kb(), pb = this.pb();
      // una pulsación muy rápida (bajar y soltar entre dos fotogramas) también cuenta durante un fotograma
      const real = this.keys, tap = this.tapped; this.keys = Object.assign({}, real); for (const k in tap) this.keys[k] = true;
      const all = CB.ACTIONS.map((a) => a.id).concat(['confirm', 'back']);
      for (const a of all) {
        let v = false;
        if (a === 'confirm') v = this.keys.Enter || this.keys.Space || (kb.jump || []).some((k) => this.keys[k]) || this.padRaw[0];
        else if (a === 'back') v = this.keys.Escape || this.keys.Backspace || this.padRaw[1];
        else v = (kb[a] || []).some((k) => this.keys[k]) || (pb[a] || []).some((b) => this.padRaw[b]) || !!this.pad[a];
        v = v || !!this.virt[a];
        this.prev[a] = this.state[a]; this.state[a] = !!v;
      }
      this.keys = real; this.tapped = {};
      for (const k in this.virtPulse) this.virt[k] = false;
      this.virtPulse = {};
      if (this.toast) { this.toast.t -= 1 / 60; if (this.toast.t <= 0) this.toast = null; }
    },
    pulse(a) { this.virt[a] = true; this.virtPulse[a] = true; },
    down(a) { return !!this.state[a]; },
    hit(a) { return !!this.state[a] && !this.prev[a]; },
    // Dirección analógica (-1..1): joystick táctil, palanca del mando o, si no, teclas/cruceta (8 direcciones)
    stick() {
      if (this.axis.on && (this.axis.x || this.axis.y)) return { x: this.axis.x, y: this.axis.y };
      const p = this.padAxis, m = Math.hypot(p.x, p.y);
      if (m > 0.25) return { x: p.x / Math.max(1, m), y: p.y / Math.max(1, m) };
      return { x: (this.down('right') ? 1 : 0) - (this.down('left') ? 1 : 0), y: (this.down('down') ? 1 : 0) - (this.down('up') ? 1 : 0) };
    },
    pollPad() {
      this.pad = {}; this.padRaw = []; this.padAxis = { x: 0, y: 0 };
      // dentro de un marco (iframe) que no permite el mando, getGamepads() lanza un error: sin esto el bucle se detenía
      let gps = []; try { gps = (navigator.getGamepads && navigator.getGamepads()) || []; } catch (e) { gps = []; }
      for (const g of gps) {
        if (!g || !g.connected) continue;
        if (!this.padConnected) this.onPad(g, true);
        const raw = this.padRaw;
        g.buttons.forEach((b, i) => { raw[i] = b.pressed || b.value > 0.5; });
        const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
        this.padAxis = { x: ax, y: ay };
        const p = this.pad;
        if (ax < -0.4 || raw[14]) p.left = 1;
        if (ax > 0.4 || raw[15]) p.right = 1;
        if (ay < -0.5 || raw[12]) p.up = 1;
        if (ay > 0.5 || raw[13]) p.down = 1;
        if (raw.some((x) => x) || Math.abs(ax) > 0.4 || Math.abs(ay) > 0.5) this.lastDevice = 'pad';
        // Captura de botón para reasignar
        if (this.capture && this.capture.kind === 'pad') {
          this.capture.t += 1 / 60;
          const idx = raw.findIndex((x) => x);
          if (idx >= 0 && idx < 12 && this.capture.t > 0.25) { const cb = this.capture.cb; this.capture = null; cb(idx); this.padRaw = []; }
        }
        break;
      }
    },
    // Nombre del control asignado a una acción según el dispositivo actual
    label(a) {
      if (this.lastDevice === 'pad' && this.padConnected) {
        const b = (this.pb()[a] || [])[0];
        if (a === 'left' || a === 'right' || a === 'up' || a === 'down') return 'Stick';
        return b == null ? '—' : CB.PAD_NAMES[this.padType][b];
      }
      if (this.lastDevice === 'touch') return { jump: 'SALTO', shoot: 'DISPARO', dash: 'ESQUIVE', ex: 'EX', swap: 'ARMA', lock: 'FIJAR', autofire: 'AUTO', pause: 'II' }[a] || '';
      const k = (this.kb()[a] || [])[0];
      return k ? keyName(k) : '—';
    }
  };

  // ---------- Códigos secretos ----------
  CB.CHEATS = {
    // "jajalol" funciona como interruptor:
    //  · 1.ª vez: desbloquea TODO (islas, niveles, rutas de vuelo, jefes, Boss Rush, COVID-19, skins, vida máxima, enciclopedia).
    //  · 2.ª vez: hace lo contrario: vuelve a bloquear lo que desbloqueó el código y deja la partida como estaba.
    //    Se conserva lo ganado jugando (niveles superados, notas, ATP y skins conseguidas de forma normal).
    jajalol() {
      const S = CB.Save, d = S.data;
      CB.Audio.unlock();
      if (d.cheatBackup) {
        const b = d.cheatBackup;
        d.opts.debugUnlock = b.debugUnlock;
        d.hpUp = b.hpUp;
        d.skins = b.skins.slice();
        d.seen = Object.assign({}, b.seen);
        for (const id of Object.keys(d.cleared)) d.seen['d:' + id] = 1;   // lo superado jugando sigue en la enciclopedia
        if (!d.skins.includes(d.skin)) d.skin = 'neutrofilo';
        delete d.cheatBackup; d.cheatUsed = false;
        CB.checkSkinUnlocks();                                              // recupera skins ganadas por progreso real
        S.save();
        I.autofire = false;
        CB.Audio.sfx('back'); CB.FX.flash('#5d6d7e', 0.35);
        I.showToast('Código secreto: todo vuelve a como estaba', '🔒', 3.5);
        CB.Engine.go(() => new CB.TitleScene(true));
        return;
      }
      // guarda cómo estaba todo para poder deshacerlo
      d.cheatBackup = { debugUnlock: !!d.opts.debugUnlock, hpUp: d.hpUp, skins: d.skins.slice(), seen: Object.assign({}, d.seen) };
      d.opts.debugUnlock = true;
      for (const sk of CB.SKINS) if (!S.hasSkin(sk.id)) d.skins.push(sk.id);
      d.hpUp = 2;
      for (const k of Object.keys(CB.ENEMY_TYPES).concat(Object.keys(CB.BOSSES), Object.keys(CB.FLIGHT_BOSSES || {}))) d.seen[k] = 1;
      for (const isl of CB.allIslands()) for (const id of isl.order) d.seen['d:' + id] = 1;
      d.cheatUsed = true;
      S.save();
      CB.Audio.sfx('unlock');
      CB.FX.flash('#ffd84a', 0.35);
      I.showToast('¡CÓDIGO SECRETO! TODO desbloqueado', '🔓', 3.5);
      const sc = CB.Engine && CB.Engine.scene;
      if (sc && sc.onCheat) sc.onCheat();
    }
  };

  // Canjear un código (desde el teclado o desde Configuración → «Introducir código», que funciona en el teléfono).
  // Si todavía no has elegido archivo de guardado, el código queda pendiente y se aplica al elegirlo.
  CB.redeemCode = function (text) {
    const code = String(text || '').toLowerCase().replace(/[^a-zñ0-9]/g, '');
    if (!code) return { ok: false, msg: 'Escribe un código.' };
    const fn = CB.CHEATS[code];
    if (!fn) { CB.Audio.sfx('deny'); return { ok: false, msg: 'Ese código no existe. ¡Revisa cómo lo escribiste!' }; }
    if (!CB.Save.slot) {
      I.pendingCheat = code; CB.Audio.sfx('select');
      I.showToast('Código guardado: se aplicará al elegir tu archivo', '🔑', 3.5);
      return { ok: true, pending: true, msg: 'Se aplicará en cuanto elijas un archivo de guardado.' };
    }
    const was = !!CB.Save.data.cheatUsed; fn();
    return { ok: true, msg: was ? 'Código desactivado: todo vuelve a como estaba.' : '¡Código activado!' };
  };

  // Ícono de botón (tecla, botón de mando o táctil) dibujado en canvas
  CB.drawPrompt = function (ctx, a, x, y, size) {
    const A = CB.Art; size = size || 16;
    const lab = I.label(a);
    if (I.lastDevice === 'pad' && I.padConnected) {
      const b = (I.pb()[a] || [])[0];
      const col = CB.PAD_COLORS[I.padType][b];
      if (col) {
        ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x, y, size * 0.85, 0, 6.28); ctx.fill();
        ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke();
        A.text(ctx, lab, x, y + 1, size, col, 'center', false);
        return size * 1.8;
      }
      ctx.fillStyle = '#222'; A.roundRect(ctx, x - size, y - size * 0.7, size * 2, size * 1.4, 6); ctx.fill();
      A.text(ctx, lab, x, y + 1, size * 0.8, '#fff', 'center', false);
      return size * 2.2;
    }
    ctx.font = A.font(size * 0.85);
    const w = Math.max(size * 1.6, ctx.measureText(lab).width + 12);
    ctx.fillStyle = A.CREAM; A.roundRect(ctx, x - w / 2, y - size * 0.75, w, size * 1.5, 5); ctx.fill();
    ctx.strokeStyle = A.INK; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(x - w / 2 + 2, y + size * 0.45, w - 4, 3);
    A.text(ctx, lab, x, y, size * 0.85, A.INK, 'center', false);
    return w + 6;
  };

  // ---------- Controles táctiles (reubicables) ----------
  CB.DEFAULT_TOUCH = {
    joy: { x: 13, y: 62 }, jump: { x: 90, y: 78 }, shoot: { x: 79, y: 84 }, dash: { x: 90, y: 58 }, ex: { x: 79, y: 64 },
    swap: { x: 68, y: 89 }, lock: { x: 68, y: 72 }, autofire: { x: 58, y: 89 }, pause: { x: 95, y: 7 }
  };
  const T = CB.Touch = {
    root: null, visible: false, editing: false, els: {},
    // Táctil: navegador táctil, la app de Android (pantallas interactivas como MAXHUB u OneScreen a veces se presentan
    // como «ratón»), o un primer toque real con el dedo
    isTouchDevice() { return ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || !!window.AndroidApp || !!this.seenTouch; },
    init() {
      const root = this.root = document.getElementById('touch');
      const btn = (a, label, cls) => `<button class="t-btn ${cls || ''}" data-a="${a}" data-k="${a}">${label}</button>`;
      root.innerHTML =
        `<div class="t-zone" data-k="zone"></div>` +
        `<div class="t-joy" data-k="joy"><div class="t-knob"></div></div>` +
        btn('jump', 'SALTO', 't-jump') + btn('shoot', 'DISPARO', 't-shoot') + btn('dash', 'ESQUIVE', 't-dash') + btn('ex', 'EX', 't-ex') +
        btn('swap', 'ARMA', 'small') + btn('lock', 'FIJAR', 'small') + btn('autofire', 'AUTO', 'small t-auto') +
        `<button class="t-pause" data-k="pause">II</button>` +
        `<div class="t-edit-bar"><span>Arrastra los controles</span><button class="t-size" data-s="-1">−</button><button class="t-size" data-s="1">+</button><button class="t-done">LISTO</button></div>`;
      root.querySelectorAll('[data-k]').forEach((el) => { this.els[el.dataset.k] = el; });
      this.applyLayout();
      root.querySelectorAll('.t-btn').forEach((b) => {
        const a = b.dataset.a;
        const on = (e) => { e.preventDefault(); if (this.editing) return this.dragStart(e, b); try { b.setPointerCapture(e.pointerId); } catch (err) {} if (a === 'autofire') I.pulse('autofire'); else I.virt[a] = true; b.classList.add('on'); CB.Audio.unlock(); I.lastDevice = 'touch'; };
        const off = (e) => { e.preventDefault(); if (a !== 'autofire') I.virt[a] = false; b.classList.remove('on'); };
        b.addEventListener('pointerdown', on);
        b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
      });
      const pause = this.els.pause;
      pause.addEventListener('pointerdown', (e) => { e.preventDefault(); if (this.editing) return this.dragStart(e, pause); I.pulse('pause'); });
      // Joystick LIBRE (por defecto): aparece donde pones el pulgar en la mitad izquierda, la palanca recorre todo
      // el círculo y, si arrastras más allá, la base sigue a tu dedo. Modo FIJO: se queda en su sitio (Configuración).
      const joy = this.els.joy, knob = joy.querySelector('.t-knob'), zone = this.els.zone;
      let pid = null, base = null, t0 = 0, start = null, moved = 0;
      const R = () => joy.offsetWidth / 2 * (CB.Save.data.controls.touchScale || 1);
      const place = (cx, cy) => { const rr = this.root.getBoundingClientRect(); joy.style.left = (cx - rr.left) + 'px'; joy.style.top = (cy - rr.top) + 'px'; };
      // El joystick libre sigue al dedo, pero SOLO dentro de la esquina izquierda de la pantalla de juego:
      // antes se iba con el pulgar hacia el centro y el dedo terminaba tapando al personaje.
      const clampBase = (b) => {
        const cv = CB.Engine && CB.Engine.canvas, g = cv ? cv.getBoundingClientRect() : this.root.getBoundingClientRect(), rad = R();
        const x0 = g.left + rad * 0.85, x1 = Math.max(x0, g.left + g.width * 0.27), y0 = g.top + g.height * 0.42, y1 = Math.max(y0, g.bottom - rad * 0.85);
        b.x = Math.min(x1, Math.max(x0, b.x)); b.y = Math.min(y1, Math.max(y0, b.y)); return b;
      };
      const setDir = (e) => {
        const rad = R();
        let dx = e.clientX - base.x, dy = e.clientY - base.y, l = Math.hypot(dx, dy);
        moved = Math.max(moved, Math.hypot(e.clientX - start.x, e.clientY - start.y));
        if (l > rad && this.free()) { // la base persigue al dedo: nunca se queda «atascada»
          base.x += dx / l * (l - rad); base.y += dy / l * (l - rad); clampBase(base); place(base.x, base.y); dx = e.clientX - base.x; dy = e.clientY - base.y; l = Math.hypot(dx, dy);
        }
        let nx = dx / rad, ny = dy / rad; const n = Math.hypot(nx, ny); if (n > 1) { nx /= n; ny /= n; }
        const sc = CB.Save.data.controls.touchScale || 1, k = joy.offsetWidth * 0.5 / sc;
        knob.style.transform = `translate(${nx * k * 0.62}px, ${ny * k * 0.62}px)`; // la palanca llega hasta el borde del aro
        const m = Math.hypot(nx, ny), dead = 0.18;
        I.axis.x = m < dead ? 0 : nx; I.axis.y = m < dead ? 0 : ny; I.axis.on = true;
        I.virt.left = nx < -0.3; I.virt.right = nx > 0.3; I.virt.up = ny < -0.45; I.virt.down = ny > 0.5;
      };
      const begin = (e, el) => {
        e.preventDefault(); if (this.editing) return el === joy ? this.dragStart(e, joy) : null;
        if (pid !== null) return;
        pid = e.pointerId; try { el.setPointerCapture(pid); } catch (err) {}
        t0 = performance.now(); start = { x: e.clientX, y: e.clientY }; moved = 0;
        const r = joy.getBoundingClientRect();
        if (this.free()) joy.classList.add('active'); // primero «activo» (sin animación) y luego se coloca bajo el dedo
        if (this.free() && el !== joy) { base = clampBase({ x: e.clientX, y: e.clientY }); place(base.x, base.y); } // aparece bajo el pulgar (dentro de su esquina)
        else { base = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; if (this.free()) place(base.x, base.y); } // tocaste el aro: su centro es la base
        setDir(e); CB.Audio.unlock(); I.lastDevice = 'touch';
      };
      const end = (e) => {
        if (pid === null || (e && e.pointerId !== undefined && e.pointerId !== pid)) return;
        // un toque corto sin arrastrar en el mundo 2.5D = «caminar hasta aquí» (como tocar la pantalla)
        if (e && e.type === 'pointerup' && moved < 12 && performance.now() - t0 < 300 && CB.Engine.scene && CB.Engine.scene.explore && CB.Engine.tapAt) CB.Engine.tapAt(e.clientX, e.clientY);
        pid = null; knob.style.transform = ''; I.axis.x = I.axis.y = 0; I.axis.on = false;
        I.virt.left = I.virt.right = I.virt.up = I.virt.down = false;
        joy.classList.remove('active'); this.applyLayout(); // vuelve a su sitio de reposo
      };
      for (const el of [joy, zone]) {
        el.addEventListener('pointerdown', (e) => begin(e, el));
        el.addEventListener('pointermove', (e) => { if (e.pointerId === pid && !this.editing) setDir(e); });
        el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
      }
      // Modo edición
      root.addEventListener('pointermove', (e) => this.dragMove(e));
      root.addEventListener('pointerup', () => { this.drag = null; });
      root.querySelector('.t-done').addEventListener('click', () => this.edit(false));
      root.querySelectorAll('.t-size').forEach((b) => b.addEventListener('click', () => {
        const o = CB.Save.data.controls; o.touchScale = CB.U.clamp((o.touchScale || 1) + Number(b.dataset.s) * 0.1, 0.7, 1.5); this.applyLayout(); CB.Save.save();
      }));
    },
    free() { return (CB.Save.data.opts.joy || 'free') === 'free'; },
    applyLayout() {
      const lay = CB.Save.data.controls.touch, sc = CB.Save.data.controls.touchScale || 1;
      if (this.root) this.root.classList.toggle('joy-free', this.free());
      for (const k in this.els) {
        if (k === 'zone') continue; // la zona del joystick libre tiene posición fija (mitad izquierda)
        const p = lay[k] || CB.DEFAULT_TOUCH[k], el = this.els[k];
        el.style.left = p.x + '%'; el.style.top = p.y + '%';
        el.style.transform = `translate(-50%,-50%) scale(${sc})`;
      }
      if (this.els.autofire) this.els.autofire.classList.toggle('active', !!I.autofire);
    },
    dragStart(e, el) { this.drag = { el, k: el.dataset.k }; try { el.setPointerCapture(e.pointerId); } catch (err) {} },
    dragMove(e) {
      if (!this.editing || !this.drag) return;
      const r = this.root.getBoundingClientRect();
      const x = CB.U.clamp((e.clientX - r.left) / r.width * 100, 4, 96), y = CB.U.clamp((e.clientY - r.top) / r.height * 100, 6, 94);
      CB.Save.data.controls.touch[this.drag.k] = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
      this.applyLayout();
    },
    edit(on) {
      this.editing = on;
      this.root.classList.toggle('editing', on);
      if (on) { this.root.classList.add('show'); }
      else { CB.Save.save(); this.show(CB.Engine.scene && CB.Engine.scene.touch); if (CB.Engine.scene && CB.Engine.scene.onTouchEditDone) CB.Engine.scene.onTouchEditDone(); }
    },
    show(want) {
      if (this.editing) return;
      const mode = CB.Save.data.opts.touch;
      const on = want && (mode === 'on' || (mode === 'auto' && this.isTouchDevice()));
      this.visible = on;
      if (this.root) { this.root.classList.toggle('show', on); this.root.classList.toggle('explore', !!(CB.Engine.scene && CB.Engine.scene.explore)); }
      if (!on) { for (const k of ['left', 'right', 'up', 'down', 'jump', 'shoot', 'dash', 'ex', 'swap', 'lock']) I.virt[k] = false; I.axis.x = I.axis.y = 0; I.axis.on = false; }
      this.applyLayout && this.root && this.applyLayout();
    }
  };
})(window.CB);
