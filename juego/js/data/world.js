// Datos del mundo: categorías, órganos, las cuatro islas (personas), sus enfermedades y el mundo secreto COVID-19.
// Nota: la dificultad es solo una decisión de diseño del juego, NO una clasificación médica.
(function (CB) {
  // Tipos de amenaza. Cada uno tiene una mecánica de juego distinta.
  CB.CATS = {
    viral:       { name: 'Infección viral', short: 'VIRUS', col: '#c0392b', mech: 'Las células infectadas fabrican más virus hasta que las destruyes.',
                   enc: 'Los virus no son células: son material genético (ADN o ARN) dentro de una cubierta de proteínas. Solo pueden multiplicarse dentro de una célula. Los antibióticos NO funcionan contra ellos.' },
    bacterial:   { name: 'Infección bacteriana', short: 'BACTERIA', col: '#2e86c1', mech: 'Las bacterias se dividen y se multiplican si no las eliminas a tiempo.',
                   enc: 'Las bacterias son seres vivos de una sola célula, sin núcleo. La mayoría son inofensivas o útiles; algunas causan enfermedad. Se tratan con antibióticos, pero pueden volverse resistentes.' },
    fungal:      { name: 'Infección por hongos', short: 'HONGO', col: '#7d8c2a', mech: 'Las cápsulas sueltan nubes de esporas que dañan al tocarlas.',
                   enc: 'Los hongos tienen células con núcleo, como las nuestras. Algunos crecen en la piel húmeda; otros solo causan enfermedad grave cuando las defensas están muy bajas. Se tratan con antifúngicos.' },
    parasitic:   { name: 'Infección parasitaria', short: 'PARÁSITO', col: '#8e44ad', mech: 'Los parásitos se esconden dentro de glóbulos rojos y saltan por sorpresa.',
                   enc: 'Los parásitos viven a costa de otro organismo. Pueden ser de una sola célula (como Plasmodium, que causa la malaria) o gusanos. Muchos se transmiten por mosquitos, agua o alimentos.' },
    inflammatory:{ name: 'Inflamación grave (no es un microbio)', short: 'INFLAMACIÓN', col: '#e67e22', mech: 'Las señales inflamatorias (citocinas) llenan el ambiente de proyectiles.',
                   enc: 'La inflamación es la respuesta de defensa del cuerpo. Es útil, pero si es excesiva o no se detiene puede dañar los propios órganos, como en la sepsis o la pancreatitis.' },
    organ:       { name: 'Daño crónico de un órgano', short: 'ÓRGANO', col: '#7a5a48', mech: 'El tejido dañado acumula toxinas y obstáculos.',
                   enc: 'Algunas enfermedades no son infecciones: un órgano pierde poco a poco su función por cicatrización, desgaste u otras causas (presión alta, diabetes, alcohol...). Se tratan con medicamentos, diálisis, trasplantes y cuidados.' },
    tumor:       { name: 'Tumor maligno (cáncer)', short: 'CÁNCER', col: '#6c3483', mech: 'Son células propias que se dividen sin control: se parten en dos al golpearlas.',
                   enc: 'El cáncer NO es una infección ni se contagia: son células del propio cuerpo con cambios genéticos que se dividen sin control y pueden invadir otros tejidos (metástasis). Se trata con cirugía, quimioterapia, radioterapia, inmunoterapia y otros tratamientos.' },
    autoimmune:  { name: 'Enfermedad autoinmune', short: 'AUTOINMUNE', col: '#b7950b', mech: 'Células inmunes confundidas atacan al cuerpo: se vuelven agresivas al acercarte.',
                   enc: 'En una enfermedad autoinmune, el sistema inmune confunde partes sanas del cuerpo con amenazas y las ataca. No es contagiosa. Se trata con medicamentos que regulan o calman al sistema inmune.' },
    neuro:       { name: 'Enfermedad neurodegenerativa', short: 'DEGENERATIVA', col: '#5d6d7e', mech: 'Agregados de proteínas bloquean el camino y las neuronas se apagan.',
                   enc: 'Las enfermedades neurodegenerativas dañan poco a poco a las neuronas. No son infecciones. En varias se acumulan proteínas mal plegadas. Hoy se tratan los síntomas y se investigan tratamientos nuevos.' },
    hematologic: { name: 'Enfermedad de la sangre', short: 'SANGRE', col: '#a93226', mech: 'La médula ósea produce células sanguíneas alteradas.',
                   enc: 'Las enfermedades hematológicas afectan a la sangre o a la médula ósea, donde se fabrican glóbulos rojos, glóbulos blancos y plaquetas.' }
  };

  // Órganos / escenarios. pos = posición en la silueta del mapa (x relativo al centro, y de 0 a 1 en altura)
  CB.ORGANS = {
    nariz:     { name: 'Nariz', sys: 'Sistema respiratorio', pos: [0.0, 0.088], theme: 'mucosa', enc: 'Filtra, calienta y humedece el aire. Su moco y sus cilios atrapan polvo y microbios.' },
    boca:      { name: 'Boca y dientes', sys: 'Sistema digestivo', pos: [0.0, 0.118], theme: 'teeth', enc: 'Inicia la digestión. El esmalte dental es el tejido más duro del cuerpo, pero los ácidos de las bacterias pueden dañarlo.' },
    ojo:       { name: 'Ojo', sys: 'Sistema nervioso (sentidos)', pos: [-0.035, 0.07], theme: 'eye', enc: 'Capta la luz y la convierte en señales nerviosas. La conjuntiva es la membrana transparente que lo protege.' },
    oido:      { name: 'Oído', sys: 'Sistema nervioso (sentidos)', pos: [0.075, 0.08], theme: 'ear', enc: 'Capta el sonido y ayuda al equilibrio. El oído medio se conecta con la garganta por la trompa de Eustaquio.' },
    garganta:  { name: 'Garganta y tráquea', sys: 'Sistema respiratorio', pos: [0.0, 0.155], theme: 'mucosa', enc: 'Por la faringe pasan aire y alimento; la tráquea lleva el aire a los pulmones y está tapizada de cilios.' },
    ganglio:   { name: 'Ganglios linfáticos', sys: 'Sistema inmunitario', pos: [-0.06, 0.165], theme: 'lymph', enc: 'Pequeños "cuarteles" donde los linfocitos se encuentran con los antígenos y organizan la defensa.' },
    pulmon:    { name: 'Pulmones', sys: 'Sistema respiratorio', pos: [-0.075, 0.25], theme: 'lung', enc: 'Intercambian gases: el oxígeno entra a la sangre y el dióxido de carbono sale, a través de millones de alvéolos.' },
    corazon:   { name: 'Corazón', sys: 'Sistema circulatorio', pos: [0.045, 0.265], theme: 'heart', enc: 'Músculo que bombea la sangre por todo el cuerpo. Sus válvulas evitan que la sangre retroceda.' },
    nervio:    { name: 'Nervios y médula espinal', sys: 'Sistema nervioso', pos: [0.0, 0.33], theme: 'neuron', enc: 'Transportan señales eléctricas entre el cerebro y el cuerpo. La mielina las aísla y las hace más rápidas.' },
    estomago:  { name: 'Estómago', sys: 'Sistema digestivo', pos: [0.07, 0.355], theme: 'gut', enc: 'Mezcla los alimentos con ácido y enzimas. Su ácido también elimina muchos microbios.' },
    higado:    { name: 'Hígado', sys: 'Sistema digestivo', pos: [-0.07, 0.365], theme: 'liver', enc: 'Filtra toxinas, fabrica proteínas, guarda energía y produce bilis. Puede regenerarse en parte.' },
    pancreas:  { name: 'Páncreas', sys: 'Sistemas digestivo y endocrino', pos: [0.03, 0.39], theme: 'pancreas', enc: 'Produce enzimas digestivas y hormonas como la insulina, que regula el azúcar en la sangre.' },
    rinon:     { name: 'Riñones', sys: 'Sistema urinario', pos: [-0.055, 0.43], theme: 'kidney', enc: 'Filtran la sangre, eliminan desechos en la orina y regulan el agua y las sales del cuerpo.' },
    intestino: { name: 'Intestinos', sys: 'Sistema digestivo', pos: [0.0, 0.46], theme: 'gut', enc: 'Absorben nutrientes y agua. Albergan billones de bacterias útiles (la microbiota).' },
    vejiga:    { name: 'Vejiga y vías urinarias', sys: 'Sistema urinario', pos: [0.0, 0.535], theme: 'bladder', enc: 'Almacenan y expulsan la orina. El flujo de orina ayuda a arrastrar bacterias hacia fuera.' },
    sangre:    { name: 'Vasos sanguíneos', sys: 'Sistema circulatorio', pos: [-0.2, 0.38], theme: 'blood', enc: 'Arterias, venas y capilares llevan la sangre. La sangre transporta glóbulos rojos, glóbulos blancos y plaquetas.' },
    piel:      { name: 'Piel', sys: 'Sistema tegumentario', pos: [0.205, 0.41], theme: 'skin', enc: 'La primera barrera del cuerpo contra los microbios. También regula la temperatura.' },
    pie:       { name: 'Pies', sys: 'Sistema tegumentario', pos: [0.085, 0.965], theme: 'skin', enc: 'La piel entre los dedos puede quedar húmeda y cálida, un ambiente que favorece a algunos hongos.' },
    medula:    { name: 'Médula ósea', sys: 'Sistemas inmunitario y circulatorio', pos: [-0.07, 0.7], theme: 'marrow', enc: 'Tejido blando dentro de los huesos donde se fabrican todas las células de la sangre, incluidos los glóbulos blancos.' },
    cerebro:   { name: 'Cerebro', sys: 'Sistema nervioso', pos: [0.0, 0.035], theme: 'brain', enc: 'Centro de control del cuerpo: unos 86 000 millones de neuronas. Está protegido por el cráneo y las meninges.' },
    alveolo:   { name: 'Alvéolos', sys: 'Sistema respiratorio', pos: [0.08, 0.24], theme: 'alveoli', enc: 'Sacos de aire diminutos rodeados de capilares. Allí ocurre el intercambio de oxígeno y dióxido de carbono.' }
  };

  const L = (id, name, cat, organ, agent, info) => ({ id, kind: 'level', name, cat, organ, agent, info });
  // Rutas de vuelo (nivel de avioncito por un vaso sanguíneo). Son opcionales: no bloquean el avance.
  const VES = { artery: 'una arteria', vein: 'una vena', capillary: 'capilares', lymph: 'vasos linfáticos' };
  // Run and Save: niveles opcionales de correr y rescatar. Una ola de infección te persigue, liberas a las
  // células atrapadas en jaulas y al final rescatas a un personaje nuevo: solo se desbloquea completándolos.
  // Run and Save escalonados: cada rescate trae TODO lo del anterior y algo más (ver CB.RS_TIERS)
  CB.RS_TIERS = {
    1: { captives: 5,  locks: 0, balloons: 0, allies: 0, spores: false, surges: false, gate: false },
    2: { captives: 6,  locks: 2, balloons: 0, allies: 2, spores: false, surges: false, gate: false },
    3: { captives: 8,  locks: 3, balloons: 2, allies: 3, spores: true,  surges: false, gate: false },
    4: { captives: 10, locks: 4, balloons: 3, allies: 4, spores: true,  surges: true,  gate: true }
  };
  CB.RS_FEATS = [
    { tier: 1, icon: '🌊', name: 'Ola de infección', desc: 'Te persigue: ¡no te detengas!' },
    { tier: 1, icon: '🆘', name: 'Jaulas de fibrina', desc: 'Rómpelas para liberar células amigas.' },
    { tier: 1, icon: '⭐', name: 'Jaula dorada', desc: 'Flota en lo alto: +2 ATP extra.' },
    { tier: 2, icon: '🤝', name: 'Aliados', desc: 'Las células rescatadas te siguen y disparan.' },
    { tier: 2, icon: '🔑', name: 'Jaulas con candado', desc: 'Derrota al guardia de la llave para abrirlas.' },
    { tier: 3, icon: '🎈', name: 'Jaulas en globo', desc: 'Flotan en el aire: ¡apunta hacia arriba!' },
    { tier: 3, icon: '💦', name: 'Esporas de la ola', desc: 'La ola escupe proyectiles en arco.' },
    { tier: 4, icon: '⚡', name: 'Acelerones', desc: 'La ola embiste de golpe: ¡atento al aviso!' },
    { tier: 4, icon: '🚪', name: 'Puerta del Alcaide', desc: 'Derrótalo para abrir el paso.' }
  ];
  CB.rsCfg = (d) => CB.RS_TIERS[(d && d.tier) || 1] || CB.RS_TIERS[1];
  CB.rsNews = (d) => CB.RS_FEATS.filter((f) => f.tier === ((d && d.tier) || 1));
  const RS = (id, name, cat, organ, reward, jailer, info, tier) => ({ id, kind: 'save', name, cat, organ, reward, jailer, agent: 'Carcelero: ' + jailer, info, tier, captives: CB.RS_TIERS[tier].captives });
  const F = (id, name, vessel, cat, guardian, info, mapOrgan) => ({ id, kind: 'flight', name, vessel, cat, organ: 'sangre', mapOrgan, guardian, agent: 'Ruta de vuelo por ' + VES[vessel], info });

  CB.ISLANDS = [
    {
      id: 1, name: 'Isla Tomás', person: 'Tomás', age: 27, job: 'repartidor en bicicleta', col: '#e8b49a', diff: 'Inicial', diffN: 1,
      story: 'Tomás recorre la ciudad en bicicleta con lluvia, sol y mucha prisa. Su cuerpo enfrenta las infecciones más comunes del día a día. Ninguna es grave por sí sola, pero juntas ponen a prueba a sus defensas. ¡Es tu primer turno de guardia!',
      levels: [
        L('i1l1', 'Resfriado común', 'viral', 'nariz', 'Rinovirus y otros virus respiratorios', 'Infección leve de nariz y garganta. Suele pasar sola en 7 a 10 días; los antibióticos no sirven.'),
        L('i1l2', 'Caries dental', 'bacterial', 'boca', 'Streptococcus mutans y otras bacterias de la placa', 'Las bacterias de la placa convierten el azúcar en ácidos que desmineralizan el esmalte. Se previene con cepillado e hilo dental.'),
        L('i1l3', 'Conjuntivitis infecciosa', 'viral', 'ojo', 'Con frecuencia adenovirus (también puede ser bacteriana)', 'Inflamación de la membrana que cubre el ojo: enrojecimiento y lagañas. Es muy contagiosa; lavarse las manos ayuda.'),
        L('i1l4', 'Pie de atleta', 'fungal', 'pie', 'Hongos dermatofitos', 'Hongos que crecen en piel húmeda y cálida entre los dedos. Causa picazón y descamación.'),
        L('i1l5', 'Gastroenteritis leve', 'viral', 'intestino', 'Norovirus o rotavirus, entre otros', 'Inflamación de estómago e intestino con diarrea y vómito. Lo más importante es mantenerse hidratado.'),
        L('i1l6', 'Faringitis viral', 'viral', 'garganta', 'Virus respiratorios', 'Dolor e irritación de garganta. La mayoría son virales y mejoran solas.'),
        L('i1l7', 'Otitis media', 'bacterial', 'oido', 'Streptococcus pneumoniae, Haemophilus influenzae (a veces virus)', 'Infección del oído medio, frecuente después de un resfriado. Causa dolor de oído.'),
        L('i1l8', 'Impétigo (infección cutánea leve)', 'bacterial', 'piel', 'Staphylococcus aureus o Streptococcus pyogenes', 'Infección superficial de la piel con ampollas y costras color miel. Es contagiosa.')
      ],
      flights: [F('f1', 'Vuelo: arteria carótida', 'artery', 'viral', 'g1', 'Las arterias carótidas suben por ambos lados del cuello y llevan sangre rica en oxígeno desde el corazón hasta la cabeza y el cerebro. Puedes sentir su pulso bajo la mandíbula.', 'garganta'),
        F('f5', 'Vuelo: vena yugular', 'vein', 'viral', 'g5', 'Las venas yugulares bajan por el cuello y devuelven al corazón la sangre de la cabeza. Como otras venas, tienen válvulas que impiden que la sangre retroceda.', 'oido'),
        F('f6', 'Vuelo: linfáticos del cuello', 'lymph', 'bacterial', 'g6', 'Los vasos linfáticos llevan la linfa a los ganglios del cuello, donde los linfocitos revisan si hay microbios. Por eso los ganglios del cuello se inflaman con una faringitis.', 'ganglio')],
      saves: [RS('rs1', 'Run and Save: La herida de la rodilla', 'bacterial', 'piel', 'plaqueta', 'Estafilococo Rufián', 'Tomás se raspó la rodilla en la bici. Las bacterias entraron por la herida y encerraron a la Plaqueta que venía a taparla. Si la herida no se cierra, entrarán más. ¡Corre, rompe las jaulas y rescátala antes de que la infección te alcance!', 1)],
      bosses: ['b1'],
      order: ['i1l1', 'i1l2', 'i1l3', 'i1l4', 'f1', 'i1l5', 'i1l6', 'rs1', 'f5', 'i1l7', 'i1l8', 'f6', 'b1']
    },
    {
      id: 2, name: 'Isla Valeria', person: 'Valeria', age: 34, job: 'bióloga de campo y viajera', col: '#d9a77e', diff: 'Intermedia', diffN: 2,
      story: 'Valeria estudia ranas en selvas tropicales y viaja por ríos, mercados y aldeas. Mosquitos, agua y alimentos traen amenazas más serias que las de Tomás. Dos jefes esperan en lo profundo de su organismo.',
      levels: [
        L('i2l1', 'Influenza', 'viral', 'pulmon', 'Virus de la influenza A y B', 'La gripe: fiebre, tos y dolor muscular, más intensa que un resfriado. Existe una vacuna que se actualiza cada año.'),
        L('i2l2', 'Varicela', 'viral', 'piel', 'Virus varicela-zóster', 'Ronchas con ampollas que pican por todo el cuerpo. Es muy contagiosa y hay vacuna.'),
        L('i2l3', 'Salmonelosis', 'bacterial', 'intestino', 'Salmonella', 'Se adquiere por alimentos contaminados, como huevo o pollo mal cocidos. Causa diarrea, fiebre y cólicos.'),
        L('i2l4', 'Dengue', 'viral', 'sangre', 'Virus del dengue (lo transmiten mosquitos Aedes)', 'Fiebre alta, dolor de cabeza y de articulaciones. Las formas graves pueden causar sangrados.'),
        L('i2l5', 'Hepatitis A', 'viral', 'higado', 'Virus de la hepatitis A', 'Se transmite por agua o alimentos contaminados e inflama el hígado. Suele curarse sola y hay vacuna.'),
        L('i2l6', 'Malaria', 'parasitic', 'sangre', 'Parásito Plasmodium (lo transmiten mosquitos Anopheles)', 'El parásito pasa por el hígado y luego invade y rompe glóbulos rojos, causando fiebres en ciclos.'),
        L('i2l7', 'Infección urinaria', 'bacterial', 'vejiga', 'Con frecuencia Escherichia coli', 'Bacterias que suben por las vías urinarias. Causa ardor al orinar y ganas frecuentes.'),
        L('i2l8', 'Tosferina', 'bacterial', 'garganta', 'Bordetella pertussis', 'Accesos de tos muy intensos que terminan en un "silbido". Es prevenible con vacuna.'),
        L('i2l9', 'Cólera', 'bacterial', 'intestino', 'Vibrio cholerae', 'Su toxina provoca diarrea acuosa abundante y deshidratación rápida. Se transmite por agua contaminada.'),
        L('i2l10', 'Neumonía', 'bacterial', 'pulmon', 'Streptococcus pneumoniae y otros microbios', 'Infección que llena de líquido los alvéolos de los pulmones y dificulta respirar.'),
        L('i2l11', 'Celulitis complicada', 'bacterial', 'piel', 'Streptococcus y Staphylococcus', 'Infección bacteriana de las capas profundas de la piel que puede extenderse si no se trata.'),
        L('i2l12', 'Tuberculosis', 'bacterial', 'pulmon', 'Mycobacterium tuberculosis', 'Bacteria de crecimiento lento que se transmite por el aire. El cuerpo intenta encerrarla en "granulomas".')
      ],
      flights: [F('f2', 'Vuelo: vena porta', 'vein', 'parasitic', 'g2', 'La vena porta lleva la sangre del intestino al hígado, que la revisa y la limpia antes de que llegue al resto del cuerpo. Los parásitos de la malaria también viajan primero al hígado.', 'higado'),
        F('f7', 'Vuelo: capilares del pulmón', 'capillary', 'bacterial', 'g7', 'Los capilares rodean los alvéolos; son tan estrechos que los glóbulos rojos pasan casi en fila india. Allí la sangre recoge oxígeno y deja dióxido de carbono.', 'alveolo'),
        F('f8', 'Vuelo: arteria esplénica', 'artery', 'parasitic', 'g8', 'La arteria esplénica lleva sangre al bazo, que filtra la sangre y retira los glóbulos rojos viejos o infectados, como los que invade el parásito de la malaria.', 'estomago')],
      saves: [RS('rs2', 'Run and Save: Secuestro en el ganglio', 'parasitic', 'ganglio', 'treg', 'Leishmania Embaucadora', 'Unos parásitos se colaron en un ganglio linfático de Valeria y encerraron al Linfocito T regulador, el que evita que las defensas ataquen al propio cuerpo. ¡Sin él, todo se descontrola! Corre, libera a los presos y rescátalo.', 2)],
      bosses: ['b2', 'b3'],
      order: ['i2l1', 'i2l2', 'i2l3', 'i2l4', 'i2l5', 'i2l6', 'b2', 'f2', 'i2l7', 'i2l8', 'i2l9', 'rs2', 'f7', 'i2l10', 'i2l11', 'i2l12', 'f8', 'b3']
    },
    {
      id: 3, name: 'Isla Ramiro', person: 'Don Ramiro', age: 61, job: 'pescador de altamar', col: '#c99a72', diff: 'Avanzada', diffN: 3,
      story: 'Don Ramiro ha pasado su vida en el mar, en puertos lejanos y con pocas visitas al médico. Su organismo enfrenta infecciones graves y órganos agotados. Aquí los enemigos no perdonan y tres jefes vigilan su cuerpo.',
      levels: [
        L('i3l1', 'Hepatitis B', 'viral', 'higado', 'Virus de la hepatitis B', 'Se transmite por sangre y otros fluidos. Puede volverse crónica y dañar el hígado. Hay vacuna.'),
        L('i3l2', 'Tétanos', 'bacterial', 'nervio', 'Toxina de Clostridium tetani', 'La bacteria entra por heridas y su toxina bloquea señales nerviosas, causando espasmos musculares. Prevenible con vacuna.'),
        L('i3l3', 'Cólera grave', 'bacterial', 'intestino', 'Vibrio cholerae', 'Pérdida masiva de agua y sales. Con rehidratación rápida casi todos se recuperan.'),
        L('i3l4', 'Endocarditis infecciosa', 'bacterial', 'corazon', 'Staphylococcus aureus y estreptococos', 'Infección del revestimiento interno y las válvulas del corazón.'),
        L('i3l5', 'Infección resistente (SARM)', 'bacterial', 'piel', 'Staphylococcus aureus resistente a meticilina', 'Bacterias que ya no responden a varios antibióticos comunes. Usar antibióticos solo cuando se necesitan ayuda a evitarlas.'),
        L('i3l6', 'Hepatitis C', 'viral', 'higado', 'Virus de la hepatitis C', 'Se transmite por sangre y puede dañar el hígado durante años sin síntomas. Hoy tiene tratamiento curativo.'),
        L('i3l7', 'Fiebre amarilla', 'viral', 'higado', 'Virus de la fiebre amarilla (transmitido por mosquitos)', 'Puede dañar el hígado y causar ictericia (piel amarilla). Hay una vacuna muy eficaz.'),
        L('i3l8', 'Malaria grave', 'parasitic', 'sangre', 'Plasmodium falciparum', 'Los glóbulos rojos infectados se pegan a los vasos pequeños y pueden obstruir órganos como el cerebro.'),
        L('i3l9', 'Tuberculosis resistente', 'bacterial', 'pulmon', 'Mycobacterium tuberculosis multirresistente', 'No responde a los fármacos habituales y requiere tratamientos más largos.'),
        L('i3l10', 'Pancreatitis aguda', 'inflammatory', 'pancreas', 'No infecciosa: cálculos biliares, alcohol u otras causas', 'Las enzimas digestivas se activan dentro del páncreas e inflaman el órgano.'),
        L('i3l11', 'Sepsis', 'inflammatory', 'sangre', 'Desencadenada por una infección', 'Respuesta desregulada del cuerpo ante una infección que termina dañando sus propios órganos. Es una emergencia médica.'),
        L('i3l12', 'Meningitis bacteriana', 'bacterial', 'cerebro', 'Neisseria meningitidis, Streptococcus pneumoniae', 'Infección de las meninges, las membranas que cubren el cerebro. Es una emergencia; existen vacunas.'),
        L('i3l13', 'Rabia', 'viral', 'nervio', 'Virus de la rabia (Lyssavirus)', 'Viaja por los nervios hasta el cerebro. Se previene con vacuna, también después de una mordedura sospechosa.'),
        L('i3l14', 'Ébola', 'viral', 'sangre', 'Virus del Ébola (filovirus)', 'Fiebre hemorrágica grave que se transmite por contacto con fluidos corporales.'),
        L('i3l15', 'Enfermedad renal avanzada', 'organ', 'rinon', 'No infecciosa: diabetes, presión alta u otras causas', 'Los riñones pierden la capacidad de filtrar desechos y líquidos.'),
        L('i3l16', 'Enfermedad de Crohn grave', 'inflammatory', 'intestino', 'Inflamación crónica mediada por el sistema inmune', 'Enfermedad inflamatoria intestinal que puede afectar cualquier parte del tubo digestivo. No es una infección.')
      ],
      flights: [F('f3', 'Vuelo: arteria aorta', 'artery', 'hematologic', 'g3', 'La aorta es la arteria más grande del cuerpo: sale del ventrículo izquierdo del corazón y reparte la sangre oxigenada. Un coágulo (trombo) dentro de un vaso puede bloquear el paso de la sangre.', 'corazon'),
        F('f9', 'Vuelo: vena cava inferior', 'vein', 'inflammatory', 'g9', 'La vena cava inferior es la vena más grande del cuerpo: devuelve al corazón la sangre de piernas y abdomen. En la sepsis, la inflamación se reparte por todos los vasos.', 'rinon'),
        F('f10', 'Vuelo: arterias del cerebro', 'artery', 'bacterial', 'g10', 'Las arterias cerebrales forman un anillo en la base del cerebro (el polígono de Willis) que reparte la sangre aunque una rama se obstruya.', 'cerebro')],
      saves: [RS('rs3', 'Run and Save: El hígado sitiado', 'bacterial', 'higado', 'kupffer', 'Salmonela Contrabandista', 'Bacterias llegadas por la sangre del intestino rodearon el hígado de Don Ramiro y atraparon a la Célula de Kupffer, el filtro del hígado. ¡Corre por los lobulillos, abre las jaulas y libérala!', 3)],
      bosses: ['b4', 'b5', 'b6'],
      order: ['i3l1', 'i3l2', 'i3l3', 'i3l4', 'i3l5', 'b4', 'f3', 'i3l6', 'i3l7', 'i3l8', 'i3l9', 'i3l10', 'i3l11', 'rs3', 'b5', 'f9', 'i3l12', 'i3l13', 'i3l14', 'f10', 'i3l15', 'i3l16', 'b6']
    },
    {
      id: 4, name: 'Isla Elena', person: 'Doña Elena', age: 79, job: 'pianista jubilada y abuela de seis nietos', col: '#e6c2a8', diff: 'Extrema', diffN: 4,
      story: 'Doña Elena toca el piano todas las tardes. Con los años, su organismo enfrenta enfermedades que ya no vienen de afuera: células propias que se descontrolan, defensas confundidas y órganos que se desgastan. Es el desafío más duro de tu carrera.',
      levels: [
        L('i4l1', 'Leucemia', 'tumor', 'medula', 'Cáncer de las células que forman la sangre', 'La médula ósea produce glóbulos blancos anormales que desplazan a las células sanas.'),
        L('i4l2', 'Linfoma', 'tumor', 'ganglio', 'Cáncer de los linfocitos', 'Crece sobre todo en los ganglios y el tejido linfático.'),
        L('i4l3', 'Anemia aplásica', 'hematologic', 'medula', 'Falla de la médula ósea (a menudo mediada por el sistema inmune)', 'La médula deja de producir suficientes glóbulos rojos, glóbulos blancos y plaquetas.'),
        L('i4l4', 'Cáncer de pulmón', 'tumor', 'pulmon', 'Muy relacionado con el tabaco', 'Células del pulmón que crecen sin control. No fumar es la mejor prevención.'),
        L('i4l5', 'Fibrosis pulmonar avanzada', 'organ', 'pulmon', 'Cicatrización progresiva del pulmón', 'El tejido pulmonar se endurece y el oxígeno pasa con dificultad a la sangre.'),
        L('i4l6', 'Lupus sistémico grave', 'autoimmune', 'rinon', 'Autoinmune', 'El sistema inmune ataca piel, articulaciones, riñones y otros órganos.'),
        L('i4l7', 'Esclerosis múltiple avanzada', 'autoimmune', 'nervio', 'Autoinmune, desmielinizante', 'El sistema inmune daña la mielina que recubre los nervios y las señales viajan mal.'),
        L('i4l8', 'Esclerosis sistémica grave', 'autoimmune', 'piel', 'Autoinmune sistémica', 'Endurecimiento de la piel y de órganos internos por exceso de colágeno.'),
        L('i4l9', 'Infecciones oportunistas graves', 'fungal', 'pulmon', 'Pneumocystis jirovecii, Candida y otros', 'Microbios que normalmente no causan problemas, pero atacan cuando las defensas están muy debilitadas.'),
        L('i4l10', 'Shock séptico', 'inflammatory', 'sangre', 'Desencadenado por una infección', 'La forma más grave de la sepsis: la presión arterial cae y varios órganos fallan.'),
        L('i4l11', 'Alzheimer avanzado', 'neuro', 'cerebro', 'Placas de beta-amiloide y ovillos de proteína tau', 'Pérdida progresiva de memoria, lenguaje y orientación.'),
        L('i4l12', 'Parkinson avanzado', 'neuro', 'cerebro', 'Pérdida de neuronas que producen dopamina', 'Temblor, rigidez y lentitud de movimientos.'),
        L('i4l13', 'ELA', 'neuro', 'nervio', 'Degeneración de las neuronas motoras', 'Esclerosis lateral amiotrófica: los músculos dejan de recibir órdenes de los nervios.'),
        L('i4l14', 'Enfermedad de Huntington', 'neuro', 'cerebro', 'Enfermedad genética hereditaria', 'Causa movimientos involuntarios y cambios en el pensamiento y el ánimo.'),
        L('i4l15', 'Cáncer cerebral (glioblastoma)', 'tumor', 'cerebro', 'Tumor de las células gliales', 'Tumor cerebral agresivo que crece infiltrando el tejido sano.'),
        L('i4l16', 'Cáncer colorrectal', 'tumor', 'intestino', 'Suele empezar como pólipos', 'Las pruebas de detección permiten encontrarlo y quitarlo a tiempo.'),
        L('i4l17', 'Cáncer de páncreas', 'tumor', 'pancreas', 'Con frecuencia adenocarcinoma', 'Suele detectarse tarde y es de los más difíciles de tratar.'),
        L('i4l18', 'Cirrosis descompensada', 'organ', 'higado', 'Daño hepático crónico: alcohol, hepatitis, hígado graso', 'El hígado lleno de cicatrices ya no logra cumplir sus funciones.'),
        L('i4l19', 'Insuficiencia renal avanzada', 'organ', 'rinon', 'Daño renal crónico', 'Los riñones casi no filtran; se necesita diálisis o un trasplante.'),
        L('i4l20', 'Insuficiencia cardíaca avanzada', 'organ', 'corazon', 'Daño del músculo cardíaco', 'El corazón no logra bombear la sangre que el cuerpo necesita.')
      ],
      flights: [F('f4', 'Vuelo: arterias coronarias', 'artery', 'organ', 'g4', 'Las arterias coronarias rodean el corazón y le dan su propia sangre. En la aterosclerosis se acumulan placas de grasa en sus paredes que estrechan el paso; no es una infección.', 'corazon'),
        F('f11', 'Vuelo: sinusoides de la médula', 'capillary', 'tumor', 'g11', 'Los sinusoides son capilares anchos de la médula ósea por donde las células sanguíneas recién formadas salen a la circulación. En la leucemia salen blastos inmaduros.', 'medula'),
        F('f12', 'Vuelo: arteria pulmonar', 'artery', 'hematologic', 'g12', 'La arteria pulmonar lleva la sangre pobre en oxígeno del corazón a los pulmones. Si un coágulo viajero (émbolo) la tapa, se produce una embolia pulmonar, que es una emergencia.', 'pulmon')],
      saves: [RS('rs4', 'Run and Save: Rescate en el cerebro', 'neuro', 'cerebro', 'microglia', 'Placa Amiloide Gruñona', 'Placas de proteína mal plegada invaden el cerebro de Doña Elena y encerraron a la Microglía, la limpiadora del cerebro. ¡Corre entre las neuronas, libera a las células atrapadas y rescátala!', 4)],
      bosses: ['b7', 'b8', 'b9', 'b10'],
      order: ['i4l1', 'i4l2', 'i4l3', 'i4l4', 'i4l5', 'b7', 'i4l6', 'i4l7', 'i4l8', 'i4l9', 'i4l10', 'b8', 'f4', 'i4l11', 'i4l12', 'i4l13', 'i4l14', 'rs4', 'i4l15', 'b9', 'f11', 'i4l16', 'i4l17', 'f12', 'i4l18', 'i4l19', 'i4l20', 'b10']
    }
  ];

  // Mundo secreto: COVID-19: THE LAST BREATH (una sola vida, se reinicia desde el principio)
  CB.COVID = {
    id: 5, name: 'COVID-19: THE LAST BREATH', person: 'Paciente anónimo', col: '#b8c7d6', diff: 'Una sola vida',
    story: 'El SARS-CoV-2 es un virus: una cápsula de ARN rodeada de una envoltura con proteínas Spike. Entra por la nariz y la boca, usa el receptor ACE2 para invadir células y baja hacia los pulmones. Aquí solo tienes UNA VIDA: si caes, empiezas de nuevo desde las vías respiratorias. Tu progreso en las islas no se pierde.',
    levels: [
      L('c1', 'Vías respiratorias superiores', 'viral', 'nariz', 'SARS-CoV-2 (coronavirus)', 'El virus llega en gotitas y aerosoles y se une al receptor ACE2 de las células de nariz y garganta.'),
      L('c2', 'Tráquea y bronquios', 'viral', 'garganta', 'SARS-CoV-2', 'Los cilios y el moco intentan arrastrar al virus hacia fuera mientras desciende.'),
      L('c3', 'Pulmones', 'viral', 'pulmon', 'SARS-CoV-2', 'Cuando el virus llega a los pulmones puede causar neumonía.'),
      L('c4', 'Alvéolos', 'viral', 'alveolo', 'SARS-CoV-2', 'Infecta células de los alvéolos; el líquido y la inflamación dificultan el paso de oxígeno.'),
      L('c5', 'Infección y replicación', 'viral', 'alveolo', 'SARS-CoV-2: entrada por ACE2', 'Dentro de la célula, el ARN viral se usa para fabricar miles de copias nuevas del virus.'),
      L('c6', 'Respuesta inmunitaria', 'inflammatory', 'pulmon', 'Interferones, citocinas y linfocitos', 'El cuerpo contraataca. En casos graves, una respuesta inflamatoria excesiva también daña al pulmón.'),
      L('c7', 'Vacunación y memoria', 'viral', 'ganglio', 'Linfocitos B y T de memoria', 'Las vacunas enseñan al sistema inmune a reconocer la proteína Spike, sin causar la enfermedad, y dejan células de memoria listas para responder.')
    ],
    bosses: ['b11'],
    order: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'b11']
  };

  // ---------- Consultas ----------
  CB.allIslands = () => CB.ISLANDS.concat([CB.COVID]);
  // Todas las islas, incluida la Isla Médula del tutorial (id 0), si está cargada
  CB.everyIsland = () => (CB.TUTORIAL ? [CB.TUTORIAL] : []).concat(CB.allIslands());
  CB.islandById = (n) => CB.everyIsland().find((i) => i.id === n);
  CB.stageById = (id) => {
    if (id[0] === 'b') return CB.BOSSES[id] ? Object.assign({ kind: 'boss' }, CB.BOSSES[id]) : null;
    for (const isl of CB.everyIsland()) { const l = isl.levels.find((x) => x.id === id) || (isl.flights || []).find((x) => x.id === id) || (isl.saves || []).find((x) => x.id === id); if (l) return l; }
    return null;
  };
  CB.islandOf = (id) => CB.everyIsland().find((i) => i.order.includes(id));

  // Dificultad de 0 a 1 según isla y posición (solo del juego, no médica)
  CB.stageDifficulty = (id) => {
    const isl = CB.islandOf(id); if (!isl) return 0.3;
    const idx = isl.order.indexOf(id), n = isl.order.length;
    const ranges = { 0: [0.0, 0.03], 1: [0.0, 0.22], 2: [0.24, 0.48], 3: [0.5, 0.74], 4: [0.76, 0.98], 5: [0.85, 1.0] };
    const r = ranges[isl.id];
    return r[0] + (r[1] - r[0]) * (idx / Math.max(1, n - 1));
  };

  CB.islandUnlocked = (n) => {
    const S = CB.Save;
    if (S.data.opts.debugUnlock || n === 1 || n === 0) return true;
    if (n === 5) return CB.ISLANDS.every((i) => i.bosses.every((b) => S.isCleared(b)));
    const prev = CB.ISLANDS[n - 2];
    return S.isCleared(prev.order[prev.order.length - 1]);
  };
  CB.stageUnlocked = (id) => {
    const S = CB.Save, isl = CB.islandOf(id);
    if (!isl || !CB.islandUnlocked(isl.id)) return false;
    if (S.data.opts.debugUnlock) return true;
    const i = isl.order.indexOf(id);
    if (isl.id === 5) return i === 0; // COVID: siempre desde el inicio
    if (S.isCleared(id)) return true;
    // la etapa anterior obligatoria (las rutas de vuelo "f" y los Run and Save "rs" son opcionales y no bloquean)
    let j = i - 1; while (j >= 0 && (isl.order[j][0] === 'f' || isl.order[j].startsWith('rs'))) j--; // vuelos y Run and Save son opcionales
    return j < 0 || S.isCleared(isl.order[j]);
  };
  CB.islandProgress = (isl) => isl.order.filter((id) => CB.Save.isCleared(id)).length;
})(window.CB);
