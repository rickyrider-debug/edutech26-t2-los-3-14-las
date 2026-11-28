// Ataques especiales (EX) de cada skin, inspirados en la función real de cada célula.
// Cada uno tiene versión a pie y versión en avioncito. Cuestan 1 carta de habilidad (100 de energía).
(function (CB) {
  const U = CB.U;
  const shot = (L, o) => { const s = Object.assign({ hits: new Set(), t: 0, pierce: false, dmgKind: 'net', ex: true }, o); L.pShots.push(s); return s; };
  const ang = (g) => Math.atan2(g.ay, g.ax);

  // Explosión de la bomba de gránulos
  const explode = (L, s) => {
    shot(L, { x: s.x, y: s.y, vx: 0, vy: 0, r: 100, dmg: 40, life: 0.35, kind: 'area', vis: 'boom', tick: 0, tickRate: 99 });
    CB.FX.explosion(s.x, s.y, 60, '#e8673a'); CB.Audio.sfx('boom'); CB.FX.shake(7, 0.2);
  };
  // El orbe del monocito "se diferencia" en varios proyectiles
  const split = (L, s) => {
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + s.t; shot(L, { x: s.x, y: s.y, vx: Math.cos(a) * 620, vy: Math.sin(a) * 620, r: 7, dmg: 8, life: 0.45, kind: 'granule' }); }
    CB.FX.puff(s.x, s.y, 18, '#c9b8e8'); CB.Audio.sfx('pop');
  };
  const antibody = (L, x, y, a, dmg, mark) => shot(L, { x, y, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, r: 9, dmg, life: 2.4, kind: 'homing', vis: 'antibody', mark, pierce: false });

  // Tapón de fibrina de la plaqueta: una malla pegajosa que atrapa disparos, frena y daña
  const fibrin = (L, s) => {
    shot(L, { x: s.x, y: s.y, vx: 0, vy: 0, r: 86, dmg: 5, life: 3.2, kind: 'area', vis: 'fibrin', tick: 0, tickRate: 0.25, slow: true, eat: true });
    CB.FX.puff(s.x, s.y, 24, '#f3dcbc'); CB.Audio.sfx('pop');
  };

  CB.EX_ATTACKS = {
    neutrofilo: {
      name: 'Red NET', plane: 'Bomba NET',
      desc: 'Lanza una red de ADN que atrapa, frena y daña a los enemigos.',
      fire(P, L, g) { shot(L, { x: g.x, y: g.y, vx: g.ax * 520, vy: g.ay * 520, r: 14, dmg: 16, life: 0.55, kind: 'net' }); }
    },
    macrofago: {
      name: 'Gran fagocitosis', plane: 'Fauce aérea',
      desc: 'Una enorme mordida delante de ti: devora enemigos y se traga los proyectiles.',
      fire(P, L, g) {
        const d = P.isPlane ? 90 : 62;
        shot(L, { x: g.x + g.ax * d, y: g.y + g.ay * d, vx: 0, vy: 0, r: 78, dmg: 42, life: 0.32, kind: 'area', vis: 'bite', a: ang(g), eat: true, tick: 0, tickRate: 99 });
        if (!P.isPlane) P.vx = P.dir * 380;
      }
    },
    linfoT: {
      name: 'Golpe citotóxico', plane: 'Torpedo citotóxico',
      desc: 'Un proyectil de granzimas que atraviesa a todos los enemigos en línea.',
      fire(P, L, g) { shot(L, { x: g.x, y: g.y, vx: g.ax * 1100, vy: g.ay * 1100, r: 15, dmg: 34, life: 0.8, kind: 'bolt', vis: P.isPlane ? 'torpedo' : 'bolt', pierce: true }); }
    },
    linfoB: {
      name: 'Lluvia de anticuerpos', plane: 'Enjambre de anticuerpos',
      desc: 'Siete anticuerpos que persiguen a los enemigos y los marcan (+35% de daño).',
      fire(P, L, g) { const a0 = ang(g); for (let i = 0; i < 7; i++) antibody(L, g.x, g.y, a0 + (i - 3) * 0.22, 9, 4); }
    },
    nk: {
      name: 'Perforina triple', plane: 'Ráfaga de perforina',
      desc: 'Tres lanzas de perforina muy rápidas que atraviesan todo.',
      fire(P, L) { for (let i = 0; i < 3; i++) P.queueEx(i * 0.1, () => { const g = P.gunPos(); shot(L, { x: g.x, y: g.y, vx: g.ax * 1300, vy: g.ay * 1300, r: 9, dmg: 13, life: 0.6, kind: 'bolt', vis: 'lance', pierce: true }); CB.Audio.sfx('shoot'); }); }
    },
    eosinofilo: {
      name: 'Bomba de gránulos', plane: 'Bomba de gránulos',
      desc: 'Una granada de gránulos tóxicos que estalla en un área grande. Ideal contra parásitos.',
      fire(P, L, g) { shot(L, { x: g.x, y: g.y, vx: g.ax * 430 + (P.isPlane ? 150 : 0), vy: g.ay * 430 - (P.isPlane ? 150 : 320), r: 11, dmg: 12, life: 1.6, kind: 'grenade', grav: 1500, onEnd: explode }); }
    },
    basofilo: {
      name: 'Nube de histamina', plane: 'Estela de histamina',
      desc: 'Deja una nube que daña poco a poco y frena a los enemigos durante 3 segundos.',
      fire(P, L, g) { shot(L, { x: g.x + g.ax * 110, y: g.y + g.ay * 60, vx: g.ax * (P.isPlane ? 70 : 40), vy: 0, r: 88, dmg: 4, life: 3, kind: 'area', vis: 'hcloud', tick: 0, tickRate: 0.2, slow: true }); }
    },
    monocito: {
      name: 'Orbe diferenciador', plane: 'Orbe divisor',
      desc: 'Un orbe lento que, al chocar, se diferencia en seis proyectiles.',
      fire(P, L, g) { shot(L, { x: g.x, y: g.y, vx: g.ax * 420, vy: g.ay * 420, r: 16, dmg: 22, life: 1.1, kind: 'orb', onEnd: split }); }
    },
    dendritica: {
      name: 'Presentación de antígeno', plane: 'Radar de antígenos',
      desc: 'Marca a todos los enemigos de la pantalla (+35% de daño) y dispara tentáculos en todas direcciones.',
      fire(P, L) {
        for (const e of L.enemies) if (!e.dead && e.active && e.x > L.camX - 40 && e.x < L.camX + CB.W + 40) { e.mark = 6; CB.FX.text('!', e.x, e.y - e.r - 10, '#ffd84a', 18); }
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; shot(L, { x: P.cx, y: P.cy, vx: Math.cos(a) * 800, vy: Math.sin(a) * 800, r: 8, dmg: 12, life: 0.5, kind: 'bolt', vis: 'tendril', pierce: true }); }
        CB.FX.add({ x: P.cx, y: P.cy, vx: 0, vy: 0, life: 0.5, size: 160, col: '#ffd84a', type: 'ring' });
      }
    },
    mastocito: {
      name: 'Desgranulación', plane: 'Estallido de gránulos',
      desc: 'Libera de golpe todos sus gránulos de histamina en un círculo completo.',
      fire(P, L) { for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; shot(L, { x: P.cx, y: P.cy, vx: Math.cos(a) * 700, vy: Math.sin(a) * 700, r: 9, dmg: 11, life: 0.55, kind: 'granule', vis: 'mast' }); } CB.FX.add({ x: P.cx, y: P.cy, vx: 0, vy: 0, life: 0.4, size: 90, col: '#e85a8a', type: 'ring' }); }
    },
    plasmatica: {
      name: 'Fábrica de anticuerpos', plane: 'Escuadrilla de anticuerpos',
      desc: 'Durante 3 segundos fabrica anticuerpos automáticamente que persiguen a los enemigos.',
      fire(P, L) { for (let i = 0; i < 14; i++) P.queueEx(i * 0.21, () => { const g = P.gunPos(); antibody(L, g.x, g.y, ang(g) + U.rand(-0.5, 0.5), 6, 3); }); }
    },
    plaqueta: {
      name: 'Tapón de fibrina', plane: 'Coágulo pegajoso',
      desc: 'Lanza un coágulo que se abre en una malla de fibrina: atrapa los disparos enemigos y frena y daña a quien la toca.',
      fire(P, L, g) { shot(L, { x: g.x, y: g.y, vx: g.ax * 480 + (P.isPlane ? 120 : 0), vy: g.ay * 480 - (P.isPlane ? 60 : 240), r: 12, dmg: 10, life: 1.4, kind: 'grenade', grav: P.isPlane ? 400 : 1300, onEnd: fibrin }); }
    },
    treg: {
      name: 'Señal de calma', plane: 'Onda tranquilizante',
      desc: 'Una onda de «¡calma!» que daña y deja dormidos 2 segundos a los enemigos cercanos (los jefes solo reciben el daño).',
      fire(P, L) { shot(L, { x: P.cx, y: P.cy, vx: 0, vy: 0, r: 170, dmg: 18, life: 0.55, kind: 'area', vis: 'calm', tick: 0, tickRate: 99, stun: 2.2, follow: P }); CB.FX.add({ x: P.cx, y: P.cy, vx: 0, vy: 0, life: 0.6, size: 190, col: '#9fd3e8', type: 'ring' }); CB.Audio.sfx('heal'); }
    },
    kupffer: {
      name: 'Filtro hepático', plane: 'Remolino filtrador',
      desc: 'Durante 2,5 segundos un remolino filtrante gira delante de ti: destruye los disparos enemigos y daña a quien se acerque.',
      fire(P, L) { shot(L, { x: P.cx + P.dir * 64, y: P.cy, vx: 0, vy: 0, r: 112, dmg: 6, life: 2.5, kind: 'area', vis: 'filter', tick: 0, tickRate: 0.25, eat: true, follow: P, fo: 64 }); }
    },
    microglia: {
      name: 'Poda sináptica', plane: 'Ramificación',
      desc: 'Cinco prolongaciones en abanico que atraviesan a los enemigos, como la microglía cuando poda conexiones.',
      fire(P, L, g) { const a0 = ang(g); for (let i = 0; i < 5; i++) { const a = a0 + (i - 2) * 0.2; shot(L, { x: g.x, y: g.y, vx: Math.cos(a) * 900, vy: Math.sin(a) * 900, r: 9, dmg: 13, life: 0.55, kind: 'bolt', vis: 'tendril', pierce: true }); } CB.FX.puff(g.x, g.y, 12, '#c4aedc'); }
    },
    tmemoria: {
      name: 'Bumerán de memoria', plane: 'Bumerán de memoria',
      desc: 'Un bumerán que va y vuelve: golpea dos veces a cada enemigo, porque la memoria siempre regresa.',
      fire(P, L, g) { shot(L, { x: g.x, y: g.y, vx: g.ax * 900, vy: g.ay * 900, r: 18, dmg: 22, life: 2.2, kind: 'boomerang', pierce: true, spin: 0 }); }
    }
  };
  CB.exFor = (skin) => CB.EX_ATTACKS[skin.id] || CB.EX_ATTACKS.neutrofilo;
})(window.CB);
