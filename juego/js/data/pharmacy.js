// FARMACIA (v2.7): la tienda del juego, al estilo del Emporio de Porkrind en Cuphead.
// Con ATP se compran ARMAS (para la ranura del arma 2), MEDALLONES (uno equipado) y SÚPERS (uno equipado).
// Cada artículo lleva el nombre de un medicamento real y explica, en una frase, para qué sirve de verdad.
// Es un juego: los medicamentos de verdad solo los indica un médico; aquí no hay dosis ni consejos de uso.
(function (CB) {
  const P = CB.PHARMACY = {
    weapons: [
      { id: 'enzimas', name: 'Ráfaga enzimática', type: 'De serie', price: 0, col: '#f5b041', look: 'box',
        effect: 'Tres proyectiles en abanico: mucho daño de cerca. Viene con todas las células.', real: 'Las enzimas de los gránulos de los glóbulos blancos digieren a los microbios.' },
      { id: 'amoxicilina', name: 'Amoxicilina', type: 'Antibiótico', price: 40, col: '#e8574a', col2: '#ffd84a', look: 'box', strong: ['bacterial'], useless: ['viral', 'covid'],
        effect: 'Cápsulas que caen en arco y estallan al impactar. +50 % contra BACTERIAS… y la mitad de daño contra virus.', real: 'Antibiótico que ayuda a combatir algunas infecciones por bacterias. NO sirve contra los virus, como el resfriado o la gripe.' },
      { id: 'aciclovir', name: 'Aciclovir', type: 'Antiviral', price: 45, col: '#4a7bd0', col2: '#cfe3f2', look: 'box', strong: ['viral'],
        effect: 'Gotas que persiguen solas al enemigo más cercano. +50 % contra VIRUS.', real: 'Antiviral que frena a algunos virus, como el del herpes. Cada antiviral sirve solo para ciertos virus.' },
      { id: 'fluconazol', name: 'Fluconazol', type: 'Antifúngico', price: 45, col: '#7d9a3a', col2: '#e8f0c8', look: 'box', strong: ['fungal'],
        effect: 'Rayo fino y rapidísimo que atraviesa a los enemigos. +50 % contra HONGOS.', real: 'Combate algunas infecciones causadas por hongos, como ciertas de la piel o de las mucosas.' },
      { id: 'albendazol', name: 'Albendazol', type: 'Antiparasitario', price: 50, col: '#9b59b6', col2: '#f2d4e4', look: 'box', strong: ['parasitic'],
        effect: 'Bumerán que va y vuelve a ti: puede golpear dos veces. +50 % contra PARÁSITOS.', real: 'Se usa contra algunos gusanos parásitos del intestino.' },
      { id: 'ibuprofeno', name: 'Ibuprofeno', type: 'Antiinflamatorio', price: 55, col: '#ff9e40', col2: '#fff6e0', look: 'box', strong: ['inflammatory'], charge: true,
        effect: 'MANTÉN disparo para cargar y suelta: una píldora gigante que atraviesa todo. +50 % contra INFLAMACIÓN.', real: 'Baja la inflamación, el dolor y la fiebre. No elimina microbios: alivia síntomas.' }
    ],
    charms: [
      { id: 'vitc', name: 'Vitamina C', type: 'Vitamina', price: 35, col: '#ff9e40', look: 'medal', effect: '+1 de vida máxima, pero haces un 10 % menos de daño.', real: 'Vitamina que el cuerpo necesita para la piel, los vasos sanguíneos y las defensas. Está en frutas y verduras.' },
      { id: 'zinc', name: 'Zinc', type: 'Mineral', price: 35, col: '#9fb3c8', look: 'medal', effect: 'Las cartas de habilidad se llenan un 25 % más rápido.', real: 'Mineral que ayuda al sistema inmune a trabajar y a que las heridas cicatricen.' },
      { id: 'hierro', name: 'Sulfato ferroso', type: 'Suplemento de hierro', price: 40, col: '#a93226', look: 'medal', effect: 'El esquive te deja invulnerable más tiempo y se recarga antes.', real: 'Aporta hierro, con el que el cuerpo fabrica la hemoglobina que lleva el oxígeno en los glóbulos rojos.' },
      { id: 'omega', name: 'Omega-3', type: 'Suplemento', price: 30, col: '#ffd84a', look: 'medal', effect: 'Parry más fácil: la zona para hacer parry es el doble de grande.', real: 'Grasas saludables que hay en el pescado y en algunas semillas, como la chía y la linaza.' },
      { id: 'suero', name: 'Suero oral', type: 'Sales de rehidratación', price: 50, col: '#7fe0a0', look: 'medal', effect: 'Una vez por nivel, el golpe que te iba a derrotar te deja con 1 de vida.', real: 'Repone el agua y las sales que se pierden con la diarrea o los vómitos, para evitar la deshidratación.' }
    ],
    supers: [
      { id: 'respiratorio', name: 'Estallido respiratorio', type: 'De serie', price: 0, col: '#ffd84a', look: 'vial', effect: 'Una onda que limpia la pantalla de balas y daña a todos los enemigos. Viene con todas las células.', real: 'Los neutrófilos liberan de golpe sustancias muy reactivas (como el agua oxigenada) para destruir microbios.' },
      { id: 'epinefrina', name: 'Epinefrina', type: 'Adrenalina', price: 70, col: '#e8574a', look: 'vial', effect: 'Te vuelves INVENCIBLE 4 segundos y corres más rápido.', real: 'Medicamento de emergencia para reacciones alérgicas graves (anafilaxia). Lo usan los profesionales de salud o quien tiene indicación médica.' },
      { id: 'interferon', name: 'Interferón', type: 'Proteína antiviral', price: 80, col: '#9fd3ff', look: 'vial', effect: 'Un rayo gigante que apunta solo al enemigo más cercano y arrasa todo a su paso.', real: 'Proteína que el propio cuerpo fabrica para dar la alarma ante los virus; también existe como medicamento.' }
    ]
  };
  P.all = () => P.weapons.concat(P.charms, P.supers);
  P.byId = (id) => P.all().find((i) => i.id === id);
  P.kindOf = (id) => P.weapons.some((i) => i.id === id) ? 'weapon' : P.charms.some((i) => i.id === id) ? 'charm' : 'super';
  P.owns = (id) => { const it = P.byId(id); return !!it && (it.price === 0 || CB.Save.data.pharm.owned.includes(id)); };
  P.w2 = () => P.byId(CB.Save.data.pharm.w2) || P.weapons[0];
  P.charm = () => CB.Save.data.pharm.charm ? P.byId(CB.Save.data.pharm.charm) : null;
  P.charmId = () => CB.Save.data.pharm.charm || null;
  P.sup = () => P.byId(CB.Save.data.pharm.sup) || P.supers[0];
  P.buy = (id) => {
    const it = P.byId(id), S = CB.Save; if (!it || P.owns(id)) return 'owned';
    if (S.data.atp < it.price) return 'poor';
    S.data.atp -= it.price; S.data.pharm.owned.push(id); P.equip(id); S.save(); return 'ok';
  };
  P.equip = (id) => {
    const ph = CB.Save.data.pharm, k = P.kindOf(id); if (!P.owns(id)) return false;
    if (k === 'weapon') ph.w2 = id; else if (k === 'super') ph.sup = id; else ph.charm = ph.charm === id ? null : id; // tocar el medallón puesto lo quita
    CB.Save.save(); return true;
  };
  P.equipped = (id) => { const ph = CB.Save.data.pharm; return ph.w2 === id || ph.sup === id || ph.charm === id; };
  // Multiplicador del arma de farmacia contra la enfermedad del nivel
  P.medK = (w, cat) => {
    if (!w || !cat) return 1;
    if (w.strong && w.strong.includes(cat)) return 1.5;
    if (w.useless && w.useless.includes(cat)) return 0.5;
    return 1;
  };
})(window.CB);
