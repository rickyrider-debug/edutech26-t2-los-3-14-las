// ATAQUES PERSONALIZADOS Y VENTAJAS (v2.6)
// 1) Cada personaje tiene su propio DISPARO PRINCIPAL (el arma 1), inspirado en lo que hace esa célula de verdad.
//    El arma 2 (Ráfaga enzimática) sigue siendo común a todos. El EX propio sigue en specials.js.
// 2) Cada personaje es FUERTE contra unos tipos de enfermedad (+35 % de daño y cartas más rápidas)
//    y DÉBIL contra otros (−25 % de daño y cartas más lentas). Se decide por la categoría del nivel o del jefe.
(function (CB) {
  // look: forma del proyectil · col: color · flags de efecto (ver level.js damageTargets / updatePShots)
  CB.SHOTS = {
    neutrofilo: { name: 'Gránulos', desc: 'Disparo recto, rápido y de largo alcance. El clásico.', look: 'oval', col: '#fff6c8', rate: 0.11, dmg: 4, speed: 950 },
    macrofago:  { name: 'Bocado', desc: 'Lento pero enorme: cada bocado pega muy fuerte.', look: 'bite', col: '#ecc79b', rate: 0.2, dmg: 7.6, speed: 720, r: 12 },
    linfoT:     { name: 'Señal doble', desc: 'Dispara dos señales paralelas a la vez.', look: 'twin', col: '#9fc6ff', rate: 0.13, dmg: 2.5, speed: 980, twin: true },
    linfoB:     { name: 'Anticuerpos en Y', desc: 'Proyectiles en forma de Y que marcan al enemigo.', look: 'Y', col: '#ffd84a', rate: 0.12, dmg: 3.8, speed: 900 },
    nk:         { name: 'Granzimas', desc: 'Agujas finas y veloces que atraviesan a los enemigos.', look: 'needle', col: '#ff9ec7', rate: 0.12, dmg: 3.3, speed: 1150, pierce: true },
    eosinofilo: { name: 'Gránulos ácidos', desc: 'Dejan al enemigo QUEMÁNDOSE con ácido unos segundos.', look: 'drop', col: '#9be36a', rate: 0.12, dmg: 2.9, speed: 900, burn: 0.9 },
    basofilo:   { name: 'Histamina', desc: 'Estalla al impactar y salpica a los enemigos cercanos.', look: 'bubble', col: '#a98be0', rate: 0.14, dmg: 3.6, speed: 820, splash: 60 },
    monocito:   { name: 'Pseudópodo', desc: 'Cada tercer disparo es un pseudópodo gigante.', look: 'oval', col: '#d9c7f0', rate: 0.12, dmg: 3.6, speed: 920, bigEvery: 3 },
    dendritica: { name: 'Sonda', desc: 'Sus dendritas buscan solas al enemigo más cercano.', look: 'strand', col: '#e0c47c', rate: 0.13, dmg: 3.3, speed: 760, seek: true },
    mastocito:  { name: 'Burbujas', desc: 'Burbujas de histamina que avanzan haciendo ondas.', look: 'bubble', col: '#ff9ec7', rate: 0.12, dmg: 4, speed: 760, wave: 26 },
    plasmatica: { name: 'Lluvia de anticuerpos', desc: 'La cadencia más rápida del juego: miles por segundo.', look: 'Y', col: '#9fd36a', rate: 0.075, dmg: 2.4, speed: 980, r: 5 },
    tmemoria:   { name: 'Eco', desc: 'Cada disparo «recuerda» y lanza un eco un instante después.', look: 'ring', col: '#9fd3ff', rate: 0.13, dmg: 3, speed: 950, echo: 0.5 },
    plaqueta:   { name: 'Fibrina pegajosa', desc: 'Frena a los enemigos que toca.', look: 'strand', col: '#f3b475', rate: 0.12, dmg: 3.5, speed: 880, slow: 1.4 },
    treg:       { name: 'Calma', desc: 'Cada 5.º disparo duerme un momento al enemigo.', look: 'ring', col: '#9fd3e8', rate: 0.12, dmg: 3.4, speed: 900, stunEvery: 5 },
    kupffer:    { name: 'Filtrado', desc: 'Sus disparos se comen los proyectiles enemigos.', look: 'bite', col: '#c27a4a', rate: 0.14, dmg: 3.9, speed: 860, r: 9, eat: true },
    microglia:  { name: 'Ramificación', desc: 'Al impactar se divide en dos ramitas.', look: 'strand', col: '#c4aedc', rate: 0.13, dmg: 3.4, speed: 900, split: true }
  };
  CB.shotFor = (sk) => CB.SHOTS[(sk && sk.id) || 'neutrofilo'] || CB.SHOTS.neutrofilo;

  // Nombres cortos para las fichas de ventaja
  CB.CAT_SHORT = { viral: 'Virus', bacterial: 'Bacterias', fungal: 'Hongos', parasitic: 'Parásitos', inflammatory: 'Inflamación', organ: 'Daño de órgano', tumor: 'Tumores', autoimmune: 'Autoinmunes', neuro: 'Neurodegenerativas', hematologic: 'Sangre', covid: 'COVID-19' };

  // Ventajas y debilidades (con su porqué biológico)
  CB.MATCHUPS = {
    neutrofilo: { strong: ['bacterial', 'fungal'], weak: ['viral', 'tumor'], why: 'Es el experto en comerse bacterias y hongos, pero los virus se esconden dentro de las células, donde no los alcanza.' },
    macrofago:  { strong: ['bacterial', 'organ'], weak: ['parasitic'], why: 'Engulle bacterias y limpia restos de tejido dañado, pero los gusanos parásitos son demasiado grandes para tragárselos.' },
    linfoT:     { strong: ['viral', 'tumor'], weak: ['parasitic'], why: 'Reconoce y elimina células infectadas por virus y células tumorales; contra gusanos grandes sirve de poco.' },
    linfoB:     { strong: ['viral', 'bacterial'], weak: ['autoimmune'], why: 'Sus anticuerpos neutralizan virus y bacterias, pero en las autoinmunes son justo los anticuerpos los que se equivocan.' },
    nk:         { strong: ['viral', 'tumor'], weak: ['bacterial'], why: 'Asesina natural de células infectadas y tumorales; no está hecha para perseguir bacterias sueltas.' },
    eosinofilo: { strong: ['parasitic'], weak: ['bacterial'], why: 'Especialista contra gusanos parásitos con sus gránulos tóxicos; contra bacterias es poco eficaz.' },
    basofilo:   { strong: ['parasitic'], weak: ['inflammatory'], why: 'Ayuda a expulsar parásitos, pero su histamina empeora la inflamación.' },
    monocito:   { strong: ['bacterial', 'fungal'], weak: ['tumor'], why: 'Se convierte en macrófago para comer microbios; los tumores lo «reprograman» para que los ayude.' },
    dendritica: { strong: ['viral'], weak: ['organ'], why: 'Captura virus y avisa a los linfocitos, pero no sirve para limpiar un órgano dañado.' },
    mastocito:  { strong: ['parasitic'], weak: ['inflammatory'], why: 'Da la alarma contra parásitos, pero sus gránulos llenos de histamina avivan la inflamación.' },
    plasmatica: { strong: ['viral', 'bacterial'], weak: ['autoimmune'], why: 'Fábrica de anticuerpos contra microbios; en las autoinmunes fabrica anticuerpos contra el propio cuerpo.' },
    tmemoria:   { strong: ['viral'], weak: ['fungal'], why: 'Recuerda a los virus que ya vio (por eso funcionan las vacunas); los hongos los combaten mejor otras células.' },
    plaqueta:   { strong: ['hematologic'], weak: ['viral'], why: 'Experta en la sangre y en tapar heridas; contra los virus casi no actúa.' },
    treg:       { strong: ['autoimmune', 'inflammatory'], weak: ['tumor'], why: 'Calma a las defensas descontroladas, pero los tumores la usan para frenar a quienes los atacan.' },
    kupffer:    { strong: ['bacterial', 'organ'], weak: ['neuro'], why: 'Filtra bacterias y restos en el hígado; no puede entrar al cerebro (lo protege una barrera).' },
    microglia:  { strong: ['neuro'], weak: ['parasitic'], why: 'Es la limpiadora del cerebro: retira placas y restos de neuronas; fuera de él rinde menos.' }
  };
  CB.MU_STRONG = 1.35; CB.MU_WEAK = 0.75;
  // ¿Cómo le va a esta célula contra esta categoría? (COVID-19 cuenta también como virus)
  CB.matchup = (sk, cat) => {
    const m = CB.MATCHUPS[(sk && sk.id) || 'neutrofilo'] || { strong: [], weak: [] };
    const is = (list) => !!cat && (list.includes(cat) || (cat === 'covid' && list.includes('viral')));
    if (is(m.strong)) return { kind: 'strong', k: CB.MU_STRONG, meterK: 1.2, label: 'VENTAJA', col: '#7fe0a0' };
    if (is(m.weak)) return { kind: 'weak', k: CB.MU_WEAK, meterK: 0.85, label: 'DESVENTAJA', col: '#ff8a7a' };
    return { kind: 'neutral', k: 1, meterK: 1, label: 'NEUTRAL', col: '#fff6e0' };
  };
  // Las células que van mejor contra una categoría (para los consejos)
  CB.bestAgainst = (cat) => CB.SKINS.filter((sk) => CB.matchup(sk, cat).kind === 'strong');
  CB.catShort = (cat) => CB.CAT_SHORT[cat] || cat;
})(window.CB);
