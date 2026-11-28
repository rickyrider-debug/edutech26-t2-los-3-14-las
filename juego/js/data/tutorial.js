// ISLA MÉDULA: la isla inicial del tutorial.
// En la médula ósea nacen todas las células de la sangre, incluidos los neutrófilos: aquí el protagonista
// aprende a moverse, disparar, esquivar, hacer parry, usar el EX y el Súper y pilotar el avioncito,
// en clases cortas guiadas por carteles (al estilo del tutorial de Cuphead), antes de salir al archipiélago.
// Las clases se definen solo con datos: cada una es una lista de "estaciones" de js/game/tutorial.js.
(function (CB) {
  // Tipo de "etapa" propio del tutorial (la enciclopedia lo omite: no es una enfermedad)
  CB.CATS.tutorial = { name: 'Clase de entrenamiento', short: 'CLASE', col: '#2e5e8a', mech: 'Sigue los carteles: cada barrera se abre cuando completas el ejercicio. En la Academia no puedes perder.', enc: '' };

  const LESSON = (id, n, name, organ, mapOrgan, teacher, info, stations) =>
    ({ id, kind: 'lesson', tutorial: true, n, name, cat: 'tutorial', organ, mapOrgan, agent: 'Instructor: ' + teacher, info, stations });

  CB.TUTORIAL = {
    id: 0, name: 'Isla Médula', person: 'Academia de la Médula Ósea', col: '#f3dcbc', diff: 'Tutorial', diffN: 0, bodyH: 2300,
    tutorial: true,
    story: 'Todas las células de la sangre nacen en la médula ósea, dentro de los huesos. Cada día salen de aquí miles de millones de neutrófilos nuevos hacia la sangre. Antes de tu primer turno de guardia, la Academia te enseñará todo lo que necesitas: moverte, disparar, esquivar, el parry, tus ataques especiales y el avioncito. ¡En la Academia no puedes perder!',
    levels: [
      LESSON('tu1', 1, 'Clase 1: Moverse y saltar', 'medula', 'pie', 'Sargento Basilio',
        'Caminar, saltar alto o bajito, agacharte para esquivar disparos y bajar de las plataformas.',
        ['walk', 'jump', 'bigjump', 'duck', 'drop']),
      LESSON('tu2', 2, 'Clase 2: Puntería', 'medula', 'medula', 'Profesora Eosina',
        'Disparar, apuntar hacia arriba y en diagonal, fijar la posición, cambiar de arma y el disparo continuo.',
        ['shoot', 'aimup', 'lockaim', 'swap', 'autofire']),
      LESSON('tu3', 3, 'Clase 3: El esquive (Dash)', 'medula', 'vejiga', 'Sargento Basilio',
        'El esquive en el suelo y en el aire, y su gran secreto: mientras esquivas eres invulnerable.',
        ['dash', 'airdash', 'curtain']),
      LESSON('tu4', 4, 'Clase 4: El parry', 'ganglio', 'intestino', 'Mónica la Monocito',
        'Todo lo ROSA se puede «parar» con un segundo SALTO en el aire: te impulsa y llena tus cartas.',
        ['parry', 'parryup', 'parrychain', 'parryshot']),
      LESSON('tu5', 5, 'Clase 5: EX y Súper', 'ganglio', 'higado', 'Mónica la Monocito',
        'Las cartas de habilidad: llenarlas, gastar una en tu ataque EX y las cinco en tu SÚPER.',
        ['meter', 'ex', 'super', 'passive'])
    ],
    flights: [
      { id: 'tuf', kind: 'flight', tutorial: true, n: 6, name: 'Clase 6: Escuela de vuelo', vessel: 'artery', cat: 'tutorial', guardian: null, mapOrgan: 'corazon',
        agent: 'Instructor: Rojelio, glóbulo rojo', info: 'Pilotar el avioncito por una arteria: moverte, disparar, encogerte, el parry en el aire y el EX del avión.' }
    ],
    bosses: [],
    order: ['tu1', 'tu2', 'tu3', 'tu4', 'tu5', 'tuf', 'tux']
  };
  // Examen final: un nivel real (generado) de una infección de práctica, fácil
  CB.TUTORIAL.levels.push({ id: 'tux', kind: 'level', exam: true, n: 7, name: 'Examen final: Simulacro de infección', cat: 'bacterial', organ: 'medula', mapOrgan: 'cerebro',
    agent: 'Bacterias de entrenamiento (no causan enfermedad)', info: 'Un nivel completo como los de verdad, con todo lo aprendido. Aquí sí cuenta tu vida: ¡demuestra lo que sabes y gradúate!' });

  // ¿El jugador ya terminó la Academia?
  CB.tutorialDone = () => CB.Save.isCleared('tux');
  // Isla a la que lleva «Jugar»: la Academia si es una partida nueva
  CB.playIsland = () => {
    const S = CB.Save.data;
    const fresh = !CB.tutorialDone() && CB.Save.clearedCount() === 0 && !Object.keys(S.cleared).some((k) => /^b\d/.test(k));
    if (fresh) return 0;
    if (S.lastIsland === 0) return CB.tutorialDone() ? 1 : 0; // graduado: a las islas
    return S.lastIsland != null && CB.islandUnlocked(S.lastIsland) ? S.lastIsland : 1;
  };
})(window.CB);
