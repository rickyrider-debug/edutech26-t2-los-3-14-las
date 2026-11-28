// Información de anatomía: órganos (ampliados), sistemas del cuerpo y estructuras.
// Textos breves y generales con fines educativos; las cifras son aproximadas para un adulto.
(function (CB) {
  // Datos ampliados de cada órgano del mapa (clave = id de CB.ORGANS)
  CB.ANATOMY_ORGANS = {
    nariz: {
      where: 'En el centro de la cara. Las fosas nasales se conectan por detrás con la faringe y están rodeadas por los senos paranasales.',
      fn: ['Filtra el aire con vellos y moco.', 'Calienta y humedece el aire antes de que llegue a los pulmones.', 'Contiene los receptores del olfato en la parte alta de la cavidad nasal.'],
      defense: 'El moco contiene anticuerpos IgA y enzimas como la lisozima; los cilios lo arrastran hacia la garganta para tragarlo.',
      fact: 'Los humanos tenemos unos 400 tipos de receptores del olfato, que combinados permiten distinguir una enorme variedad de olores.'
    },
    boca: {
      where: 'Es la entrada del tubo digestivo. Contiene dientes, lengua, encías y la desembocadura de las glándulas salivales.',
      fn: ['Mastica y tritura los alimentos.', 'La saliva empieza a digerir el almidón gracias a la enzima amilasa.', 'Permite el habla y el sentido del gusto.'],
      defense: 'La saliva arrastra microbios y contiene lisozima y anticuerpos. Las amígdalas vigilan la entrada de la garganta.',
      fact: 'Un adulto tiene 32 dientes permanentes (contando las muelas del juicio); un niño tiene 20 dientes de leche. El esmalte es el tejido más duro del cuerpo.'
    },
    ojo: {
      where: 'Dentro de la órbita del cráneo. El globo ocular mide unos 2,4 cm de diámetro.',
      fn: ['La córnea y el cristalino enfocan la luz sobre la retina.', 'En la retina, los conos detectan colores y los bastones funcionan con poca luz.', 'El nervio óptico lleva la información al cerebro.'],
      defense: 'Las lágrimas lavan el ojo y contienen lisozima; los párpados y las pestañas lo protegen; la conjuntiva cubre su superficie.',
      fact: 'Cada ojo tiene un "punto ciego" donde sale el nervio óptico, pero el cerebro rellena ese hueco y no lo notamos.'
    },
    oido: {
      where: 'Tiene tres partes: oído externo (oreja y conducto), medio (tímpano y huesecillos) e interno (cóclea y órganos del equilibrio), dentro del hueso temporal.',
      fn: ['El tímpano y tres huesecillos (martillo, yunque y estribo) transmiten las vibraciones del sonido.', 'La cóclea convierte las vibraciones en señales nerviosas.', 'Los canales semicirculares y el vestíbulo controlan el equilibrio.'],
      defense: 'La cera (cerumen) atrapa polvo y tiene sustancias antimicrobianas. La trompa de Eustaquio iguala la presión con la garganta.',
      fact: 'El estribo es el hueso más pequeño del cuerpo humano: mide unos 3 milímetros.'
    },
    garganta: {
      where: 'Incluye la faringe (compartida por aire y alimento), la laringe con las cuerdas vocales y la tráquea, que baja hasta los bronquios.',
      fn: ['La epiglotis cierra la vía aérea al tragar para que la comida vaya al esófago.', 'Las cuerdas vocales vibran para producir la voz.', 'La tráquea, de unos 10 a 12 cm, lleva el aire a los pulmones.'],
      defense: 'La "escalera mucociliar" sube el moco con partículas hacia la garganta; la tos expulsa lo que molesta.',
      fact: 'La tráquea tiene entre 16 y 20 anillos de cartílago en forma de "C" que la mantienen siempre abierta.'
    },
    ganglio: {
      where: 'Hay cientos repartidos por el cuerpo, con grupos importantes en cuello, axilas, ingles, tórax y abdomen.',
      fn: ['Filtran la linfa, el líquido que circula por los vasos linfáticos.', 'Son el punto de encuentro entre linfocitos y antígenos.', 'Allí se activan los linfocitos B y T.'],
      defense: 'Contienen linfocitos B (en folículos), linfocitos T, macrófagos y células dendríticas.',
      fact: 'Cuando un ganglio se inflama durante una infección, suele significar que el sistema inmune está trabajando en él.'
    },
    pulmon: {
      where: 'En el tórax, a ambos lados del corazón, protegidos por las costillas y apoyados sobre el diafragma.',
      fn: ['Llevan oxígeno a la sangre y eliminan dióxido de carbono.', 'Ayudan a regular el pH de la sangre.', 'Producen el aire que hace vibrar las cuerdas vocales.'],
      defense: 'Los macrófagos alveolares limpian los alvéolos; el moco y los cilios atrapan partículas en los bronquios.',
      fact: 'El pulmón derecho tiene 3 lóbulos y el izquierdo solo 2, porque deja espacio al corazón.'
    },
    alveolo: {
      where: 'Al final de los bronquiolos, como racimos de uvas microscópicos. Cada pulmón tiene cientos de millones.',
      fn: ['Su pared es tan fina que el oxígeno pasa directamente a los capilares.', 'Los neumocitos tipo II producen surfactante, que evita que los alvéolos se colapsen.'],
      defense: 'Macrófagos alveolares patrullan su interior.',
      fact: 'Si se extendieran todos los alvéolos, cubrirían una superficie de unos 70 metros cuadrados, parecida a la de una cancha pequeña.'
    },
    corazon: {
      where: 'En el centro del tórax, un poco inclinado a la izquierda, entre los pulmones. Tiene el tamaño aproximado de un puño.',
      fn: ['Bombea sangre por dos circuitos: hacia los pulmones y hacia el resto del cuerpo.', 'Tiene 4 cavidades (2 aurículas y 2 ventrículos) y 4 válvulas.', 'Su propio marcapasos natural, el nódulo sinusal, genera cada latido.'],
      defense: 'Su revestimiento interno (endocardio) es liso para evitar que se peguen microbios y coágulos.',
      fact: 'En reposo late entre 60 y 100 veces por minuto: alrededor de 100 000 latidos al día.'
    },
    nervio: {
      where: 'La médula espinal recorre el interior de la columna vertebral (unos 45 cm en un adulto); de ella salen 31 pares de nervios espinales.',
      fn: ['Conducen señales eléctricas entre el cerebro y el cuerpo.', 'Algunos reflejos se resuelven directamente en la médula, sin esperar al cerebro.', 'La mielina aísla los nervios y acelera las señales.'],
      defense: 'Están protegidos por huesos, membranas y una barrera que limita el paso de sustancias desde la sangre.',
      fact: 'En los nervios con mielina, las señales pueden viajar a más de 100 metros por segundo.'
    },
    estomago: {
      where: 'En la parte superior izquierda del abdomen, entre el esófago y el intestino delgado. Tiene forma de "J".',
      fn: ['Mezcla y tritura los alimentos.', 'Produce ácido clorhídrico y la enzima pepsina, que digiere proteínas.', 'Libera el alimento poco a poco al intestino.'],
      defense: 'Su ácido (pH entre 1,5 y 3,5) destruye muchos microbios; una capa de moco protege su propia pared.',
      fact: 'Vacío es pequeño, pero puede estirarse para contener más de un litro de comida.'
    },
    higado: {
      where: 'En la parte superior derecha del abdomen, bajo el diafragma. Es el órgano interno más grande: pesa alrededor de 1,5 kg.',
      fn: ['Procesa nutrientes y almacena energía en forma de glucógeno.', 'Neutraliza toxinas y medicamentos.', 'Produce bilis y proteínas como la albúmina y factores de coagulación.'],
      defense: 'Las células de Kupffer, macrófagos propios del hígado, limpian la sangre que llega del intestino.',
      fact: 'Es capaz de regenerarse: puede volver a crecer incluso después de perder una parte importante de su tejido.'
    },
    pancreas: {
      where: 'Detrás del estómago, alargado (unos 15 cm), con la "cabeza" pegada al duodeno.',
      fn: ['Produce enzimas digestivas (amilasa, lipasa, tripsina) y bicarbonato.', 'Sus islotes de Langerhans fabrican hormonas: insulina y glucagón.', 'Ayuda a mantener estable el azúcar en la sangre.'],
      defense: 'Sus enzimas se fabrican "apagadas" y se activan en el intestino para no dañar al propio páncreas.',
      fact: 'Es una glándula doble: digestiva (exocrina) y hormonal (endocrina) al mismo tiempo.'
    },
    rinon: {
      where: 'Son dos, con forma de frijol, en la parte alta y trasera del abdomen, protegidos por las últimas costillas. Miden unos 11 a 12 cm.',
      fn: ['Filtran la sangre y forman la orina.', 'Regulan agua, sales y presión arterial.', 'Producen hormonas como la eritropoyetina, que estimula la fabricación de glóbulos rojos.'],
      defense: 'El flujo constante de orina arrastra microbios hacia fuera.',
      fact: 'Cada riñón tiene alrededor de un millón de nefronas, los filtros microscópicos que limpian la sangre.'
    },
    intestino: {
      where: 'El intestino delgado (unos 6 a 7 m) sigue al estómago; el grueso (alrededor de 1,5 m) termina en el recto.',
      fn: ['El delgado absorbe la mayor parte de los nutrientes.', 'El grueso absorbe agua y sales y forma las heces.', 'Alberga la microbiota, billones de bacterias útiles.'],
      defense: 'Las placas de Peyer y otros tejidos linfáticos vigilan lo que comemos: el intestino reúne una gran parte de las células inmunes del cuerpo.',
      fact: 'Gracias a sus pliegues, vellosidades y microvellosidades, la superficie de absorción del intestino delgado es enorme.'
    },
    vejiga: {
      where: 'En la pelvis. Los uréteres traen la orina desde los riñones y la uretra la lleva al exterior.',
      fn: ['Almacena la orina.', 'Su músculo (detrusor) se contrae para vaciarla.'],
      defense: 'Orinar con regularidad arrastra las bacterias que intentan subir por la uretra.',
      fact: 'Una vejiga adulta suele contener entre 400 y 600 ml antes de que sintamos mucha urgencia.'
    },
    sangre: {
      where: 'Las arterias salen del corazón, los capilares llegan a cada tejido y las venas regresan al corazón.',
      fn: ['Las arterias tienen paredes gruesas y elásticas para soportar la presión.', 'Las venas tienen válvulas que impiden que la sangre retroceda.', 'En los capilares, de pared muy fina, se intercambian oxígeno y nutrientes.'],
      defense: 'La sangre transporta glóbulos blancos, anticuerpos y plaquetas a cualquier lugar del cuerpo.',
      fact: 'Un adulto tiene unos 5 litros de sangre, y sus vasos sanguíneos unidos medirían decenas de miles de kilómetros.'
    },
    piel: {
      where: 'Recubre todo el cuerpo. Tiene tres capas: epidermis, dermis e hipodermis.',
      fn: ['Es la primera barrera contra microbios y daños.', 'Regula la temperatura con el sudor y los vasos sanguíneos.', 'Contiene receptores del tacto, el dolor y la temperatura.', 'Con la luz del sol ayuda a fabricar vitamina D.'],
      defense: 'Su capa externa de células muertas, el sudor ácido y las células de Langerhans (dendríticas) vigilan la superficie.',
      fact: 'Es el órgano más grande: en un adulto mide unos 2 metros cuadrados. La epidermis se renueva aproximadamente cada mes.'
    },
    pie: {
      where: 'Al final de cada pierna; soporta el peso de todo el cuerpo al caminar.',
      fn: ['Equilibrio y amortiguación al caminar y correr.', 'Su arco funciona como un resorte.'],
      defense: 'La piel gruesa de la planta protege, pero la humedad entre los dedos favorece a los hongos.',
      fact: 'Cada pie tiene 26 huesos: entre los dos suman cerca de la cuarta parte de todos los huesos del cuerpo.'
    },
    medula: {
      where: 'Dentro de los huesos. En los adultos, la médula roja activa está sobre todo en la pelvis, el esternón, las costillas y las vértebras.',
      fn: ['Fabrica glóbulos rojos, glóbulos blancos y plaquetas a partir de células madre.', 'Allí maduran los linfocitos B.'],
      defense: 'Es la "fábrica" de todo el sistema inmune: de ella salen neutrófilos, monocitos y linfocitos.',
      fact: 'Produce cientos de miles de millones de células sanguíneas nuevas cada día.'
    },
    cerebro: {
      where: 'Dentro del cráneo, envuelto por las meninges y flotando en líquido cefalorraquídeo. Pesa unos 1,3 a 1,4 kg.',
      fn: ['La corteza procesa pensamiento, lenguaje, memoria y sentidos.', 'El cerebelo coordina el movimiento y el equilibrio.', 'El tronco encefálico controla la respiración y el ritmo del corazón.'],
      defense: 'La barrera hematoencefálica filtra lo que llega desde la sangre; la microglía es su propio sistema inmune.',
      fact: 'Representa cerca del 2% del peso del cuerpo, pero consume alrededor del 20% de su energía.'
    }
  };

  // Sistemas del cuerpo humano
  CB.ANATOMY_SYSTEMS = [
    { name: 'Sistema inmunitario', organs: ['ganglio', 'medula'], parts: 'Piel y mucosas (barreras), glóbulos blancos, anticuerpos, médula ósea, timo, bazo, ganglios y amígdalas.', text: 'Defiende al cuerpo de microbios y células dañadas. Tiene una respuesta innata, rápida y general (neutrófilos, macrófagos, NK) y una adaptativa, más lenta pero específica y con memoria (linfocitos B y T).' },
    { name: 'Sistema respiratorio', organs: ['nariz', 'garganta', 'pulmon', 'alveolo'], parts: 'Nariz, faringe, laringe, tráquea, bronquios, bronquiolos, alvéolos y diafragma.', text: 'Toma oxígeno del aire y elimina dióxido de carbono. En reposo, un adulto respira unas 12 a 20 veces por minuto.' },
    { name: 'Sistema circulatorio', organs: ['corazon', 'sangre'], parts: 'Corazón, arterias, venas, capilares y sangre.', text: 'Transporta oxígeno, nutrientes, hormonas y células de defensa a todo el cuerpo, y retira los desechos.' },
    { name: 'Sistema linfático', organs: ['ganglio'], parts: 'Vasos linfáticos, linfa, ganglios, bazo, timo y amígdalas.', text: 'Devuelve a la sangre el líquido que sale de los tejidos y lo filtra en los ganglios. Es una "autopista" de las células inmunes.' },
    { name: 'Sistema digestivo', organs: ['boca', 'estomago', 'intestino', 'higado', 'pancreas'], parts: 'Boca, esófago, estómago, intestinos, hígado, vesícula biliar y páncreas.', text: 'Descompone los alimentos en nutrientes que el cuerpo puede absorber y elimina lo que no se aprovecha.' },
    { name: 'Sistema nervioso', organs: ['cerebro', 'nervio', 'ojo', 'oido'], parts: 'Cerebro, cerebelo, tronco encefálico, médula espinal, nervios y órganos de los sentidos.', text: 'Recibe información, la procesa y envía órdenes al cuerpo mediante señales eléctricas y químicas.' },
    { name: 'Sistema urinario', organs: ['rinon', 'vejiga'], parts: 'Riñones, uréteres, vejiga y uretra.', text: 'Filtra la sangre, elimina desechos en la orina y mantiene el equilibrio de agua y sales.' },
    { name: 'Sistema tegumentario', organs: ['piel', 'pie'], parts: 'Piel, pelo, uñas y glándulas del sudor y sebáceas.', text: 'Protege el cuerpo, regula la temperatura y permite sentir el tacto, el calor y el dolor.' },
    { name: 'Sistema endocrino', organs: ['pancreas'], parts: 'Hipófisis, tiroides, glándulas suprarrenales, páncreas, ovarios o testículos, entre otras.', text: 'Fabrica hormonas: mensajeros químicos que viajan por la sangre y regulan el crecimiento, el azúcar en sangre, el estrés y mucho más.' },
    { name: 'Sistema musculoesquelético', organs: ['pie', 'medula'], parts: 'Unos 206 huesos en el adulto, más de 600 músculos, tendones, ligamentos y articulaciones.', text: 'Sostiene y protege el cuerpo y permite el movimiento. Los huesos también guardan calcio y albergan la médula ósea.' },
    { name: 'Sistema reproductor', organs: [], parts: 'Órganos reproductores femeninos y masculinos.', text: 'Permite la reproducción y produce hormonas sexuales que intervienen en el desarrollo durante la pubertad.' }
  ];

  // Estructuras y tejidos destacados (org = órgano que las desbloquea; null = disponibles desde el inicio)
  CB.ANATOMY_PARTS = [
    { name: 'Sangre', org: null, text: 'Está formada por plasma (alrededor del 55%), un líquido con agua, sales y proteínas, y por células (alrededor del 45%): glóbulos rojos, glóbulos blancos y plaquetas.' },
    { name: 'Esqueleto', org: null, text: 'Un adulto tiene unos 206 huesos; un recién nacido tiene más, porque varios se fusionan al crecer. El fémur es el hueso más largo del cuerpo.' },
    { name: 'Músculos', org: null, text: 'Hay tres tipos: esquelético (movimiento voluntario), liso (paredes de órganos como el intestino) y cardíaco (solo en el corazón, trabaja sin descanso).' },
    { name: 'Moco y cilios', org: 'nariz', text: 'Las vías respiratorias están tapizadas de células con cilios, pelitos microscópicos que se mueven en ondas y empujan el moco con polvo y microbios hacia la garganta.' },
    { name: 'Amígdalas', org: 'garganta', text: 'Tejido linfático a ambos lados del fondo de la garganta. Vigilan lo que entra por la boca y la nariz.' },
    { name: 'Timo', org: 'ganglio', text: 'Órgano detrás del esternón donde maduran los linfocitos T y aprenden a no atacar al propio cuerpo. Es más grande en la infancia y se reduce después de la pubertad.' },
    { name: 'Bazo', org: 'sangre', text: 'Está en la parte superior izquierda del abdomen. Filtra la sangre, retira glóbulos rojos viejos y guarda glóbulos blancos y plaquetas.' },
    { name: 'Linfa', org: 'ganglio', text: 'Líquido transparente que sale de los tejidos, viaja por los vasos linfáticos, se filtra en los ganglios y regresa a la sangre.' },
    { name: 'Diafragma', org: 'pulmon', text: 'Músculo en forma de cúpula bajo los pulmones. Al contraerse baja y hace entrar el aire: es el principal músculo de la respiración. El hipo es una contracción involuntaria del diafragma.' },
    { name: 'Surfactante', org: 'alveolo', text: 'Mezcla de grasas y proteínas que producen los neumocitos tipo II. Reduce la tensión en los alvéolos para que no se cierren al exhalar.' },
    { name: 'Válvulas cardíacas', org: 'corazon', text: 'El corazón tiene 4: tricúspide, pulmonar, mitral y aórtica. El sonido "pum-pum" del latido es el cierre de estas válvulas.' },
    { name: 'Neurona', org: 'nervio', text: 'Célula que transmite señales. Tiene dendritas (reciben), un cuerpo celular y un axón (envía). Se comunica con otras en las sinapsis mediante neurotransmisores.' },
    { name: 'Mielina', org: 'nervio', text: 'Capa de grasa que envuelve muchos axones. La fabrican los oligodendrocitos en el cerebro y la médula, y las células de Schwann en los nervios periféricos.' },
    { name: 'Meninges', org: 'cerebro', text: 'Tres membranas protegen el cerebro y la médula: duramadre (externa y resistente), aracnoides y piamadre. Entre ellas circula el líquido cefalorraquídeo.' },
    { name: 'Barrera hematoencefálica', org: 'cerebro', text: 'Las células de los capilares del cerebro están muy unidas y dejan pasar solo ciertas sustancias. Protege a las neuronas, pero también dificulta que lleguen algunos medicamentos.' },
    { name: 'Vellosidades intestinales', org: 'intestino', text: 'Millones de pequeños "dedos" en la pared del intestino delgado, cubiertos a su vez de microvellosidades, que multiplican la superficie para absorber nutrientes.' },
    { name: 'Microbiota', org: 'intestino', text: 'Billones de bacterias y otros microbios viven en el intestino. Ayudan a digerir la fibra, producen algunas vitaminas y entrenan al sistema inmune.' },
    { name: 'Nefrona', org: 'rinon', text: 'Unidad de filtrado del riñón. El glomérulo filtra la sangre y los túbulos recuperan agua, sales y nutrientes; lo que queda forma la orina.' },
    { name: 'Hepatocito', org: 'higado', text: 'Es la célula principal del hígado. Se organiza en lobulillos de forma hexagonal y realiza la mayoría de sus funciones químicas.' },
    { name: 'Islotes de Langerhans', org: 'pancreas', text: 'Pequeños grupos de células del páncreas: las células beta producen insulina (baja el azúcar en sangre) y las alfa, glucagón (lo sube).' },
    { name: 'Epidermis y dermis', org: 'piel', text: 'La epidermis es la capa externa que se renueva constantemente. La dermis, debajo, tiene vasos sanguíneos, nervios, folículos del pelo y glándulas del sudor.' },
    { name: 'Células madre de la sangre', org: 'medula', text: 'Las células madre hematopoyéticas de la médula ósea pueden convertirse en cualquier célula de la sangre: glóbulos rojos, blancos o plaquetas.' },
    { name: 'Arterias y venas', org: 'sangre', text: 'Las arterias llevan la sangre desde el corazón; sus paredes son gruesas y elásticas, por eso sentimos el pulso. Las venas la devuelven al corazón con menos presión y tienen válvulas para que no retroceda.' },
    { name: 'Arteria carótida', stage: 'f1', text: 'Hay dos, una a cada lado del cuello. Llevan sangre oxigenada a la cabeza y al cerebro; es fácil sentir su pulso bajo la mandíbula.' },
    { name: 'Vena porta', stage: 'f2', text: 'Recoge la sangre del estómago, el intestino y el bazo y la lleva al hígado, que procesa los nutrientes y neutraliza toxinas antes de que pasen al resto del cuerpo.' },
    { name: 'Aorta', stage: 'f3', text: 'Es la arteria más grande del cuerpo, de unos 2,5 cm de diámetro en un adulto. Sale del ventrículo izquierdo, forma un arco y baja por el tórax y el abdomen.' },
    { name: 'Arterias coronarias', stage: 'f4', text: 'Nacen en la base de la aorta y rodean el corazón como una corona (de ahí su nombre) para alimentar al músculo cardíaco. Si se obstruyen, puede producirse un infarto.' },
    { name: 'Venas yugulares', stage: 'f5', text: 'Bajan por el cuello y devuelven al corazón la sangre del cerebro, la cara y el cuello. La yugular externa a veces se ve bajo la piel.' },
    { name: 'Vasos linfáticos', stage: 'f6', text: 'Red de tubos finos, paralela a los vasos sanguíneos, que recoge el líquido sobrante de los tejidos (la linfa) y lo lleva a los ganglios y luego de vuelta a la sangre.' },
    { name: 'Capilares', stage: 'f7', text: 'Los vasos más finos del cuerpo: su pared tiene una sola capa de células. Son tan estrechos que los glóbulos rojos pasan de uno en uno y hasta se deforman para entrar.' },
    { name: 'Arteria esplénica', stage: 'f8', text: 'Lleva sangre al bazo. Es una de las ramas del tronco celíaco, que también alimenta al estómago y al hígado.' },
    { name: 'Vena cava inferior', stage: 'f9', text: 'Es la vena más grande del cuerpo. Sube junto a la columna y devuelve a la aurícula derecha del corazón la sangre de la mitad inferior del cuerpo.' },
    { name: 'Polígono de Willis', stage: 'f10', text: 'Anillo de arterias en la base del cerebro que conecta las carótidas y las vertebrales. Si una arteria se estrecha, otras pueden suplir parte de su flujo.' },
    { name: 'Sinusoides', stage: 'f11', text: 'Capilares anchos y con poros que hay en la médula ósea, el hígado y el bazo. Dejan pasar células enteras, como las células sanguíneas nuevas.' },
    { name: 'Arteria pulmonar', stage: 'f12', text: 'Es la única arteria del adulto que lleva sangre pobre en oxígeno: va del ventrículo derecho a los pulmones para oxigenarla.' },
    { name: 'Retina', org: 'ojo', text: 'Capa del fondo del ojo con millones de fotorreceptores. Los conos ven colores con buena luz; los bastones ven en penumbra, pero en blanco y negro.' },
    { name: 'Cóclea', org: 'oido', text: 'Tubo en espiral del oído interno lleno de líquido. Sus células ciliadas convierten las vibraciones del sonido en señales nerviosas.' }
  ];

  // Dato breve de anatomía para pausa, derrota y mapa
  CB.anatomyFact = (organId) => { const a = CB.ANATOMY_ORGANS[organId]; return a ? a.fact : ''; };
})(window.CB);
