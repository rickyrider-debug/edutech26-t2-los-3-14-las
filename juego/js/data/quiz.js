// REPASO ACADÉMICO (v2.10): una pregunta al superar cada enfermedad, con retroalimentación (por qué es correcta).
// - Cada etapa tiene una pregunta escrita a mano (Q[id]: q = pregunta, a = respuestas [la PRIMERA es la correcta], why = explicación).
// - Además se generan preguntas con los datos del juego (causa de la enfermedad y función del órgano) para que,
//   al repetir un nivel, salga una pregunta distinta hasta dominarlas todas.
// - Al vencer al jefe de una isla: EXAMEN DE LA ISLA (3 preguntas: la del jefe + 2 de las enfermedades de esa isla).
// Las respuestas se barajan al mostrarse. Contenido educativo general: no sustituye la consulta médica.
(function (CB) {
  const Q = {
    // ---------- Isla 1: Tomás ----------
    i1l1: { q: '¿Por qué los antibióticos NO curan el resfriado común?', a: ['Porque lo causan virus, y los antibióticos solo actúan contra bacterias', 'Porque el resfriado lo causan hongos', 'Porque los antibióticos no llegan a la nariz'], why: 'El resfriado lo causan virus, sobre todo rinovirus. Los antibióticos solo sirven contra bacterias; usarlos sin necesidad ayuda a que aparezcan bacterias resistentes. Suele pasar solo en 7 a 10 días.' },
    i1l2: { q: '¿Qué convierten en ácido las bacterias de la placa dental?', a: ['El azúcar de los alimentos', 'El flúor de la pasta de dientes', 'El calcio de la leche'], why: 'Bacterias como Streptococcus mutans fermentan el azúcar y producen ácidos que desmineralizan el esmalte. Cepillarse, usar hilo dental y comer menos dulces previene la caries.' },
    i1l3: { q: '¿Qué ayuda más a no contagiar la conjuntivitis infecciosa?', a: ['Lavarse las manos y no compartir toallas', 'Frotarse los ojos con fuerza', 'Usar las gotas de otra persona'], why: 'Se contagia mucho por contacto: manos, toallas o almohadas. Lavarse las manos y no tocarse los ojos frena el contagio.' },
    i1l4: { q: '¿Qué ambiente favorece al hongo del pie de atleta?', a: ['Piel húmeda y cálida entre los dedos', 'Piel seca y fría', 'Uñas recién cortadas'], why: 'Los hongos dermatofitos crecen donde hay humedad y calor. Secar bien entre los dedos y cambiarse los calcetines ayuda a prevenirlo.' },
    i1l5: { q: 'En una gastroenteritis con diarrea y vómito, ¿qué es lo más importante?', a: ['Mantenerse hidratado (agua y sales)', 'Dejar de beber líquidos', 'Tomar antibióticos siempre'], why: 'Con la diarrea y el vómito se pierden agua y sales. Reponerlas (por ejemplo, con suero oral) evita la deshidratación, el mayor riesgo. La mayoría son virales: los antibióticos no sirven.' },
    i1l6: { q: 'La mayoría de los dolores de garganta (faringitis) los causan…', a: ['Virus', 'Hongos', 'Parásitos'], why: 'La mayoría son virales y mejoran solas. Algunas son bacterianas (por estreptococo) y esas sí necesitan revisión médica y antibiótico.' },
    i1l7: { q: '¿Qué parte del oído se infecta en la otitis media?', a: ['El oído medio, detrás del tímpano', 'La oreja (el pabellón)', 'El oído interno, el del equilibrio'], why: 'Es frecuente después de un resfriado porque el oído medio se conecta con la parte de atrás de la nariz por la trompa de Eustaquio.' },
    i1l8: { q: '¿Cómo se reconoce el impétigo?', a: ['Ampollas y costras color miel en la piel', 'Manchas blancas en la lengua', 'Dolor en las rodillas al caminar'], why: 'Es una infección superficial de la piel por estafilococo o estreptococo. Es contagiosa: conviene no rascarse y lavarse las manos.' },
    b1: { q: '¿Por qué al rinovirus le gusta tanto la nariz?', a: ['Porque ahí la temperatura es un poco más baja que en el resto del cuerpo', 'Porque la nariz no tiene ninguna defensa', 'Porque ahí no hay células'], why: 'El rinovirus, causa más común del resfriado, se multiplica mejor a la temperatura algo más fresca de la nariz. El moco y los cilios de la nariz intentan atraparlo y expulsarlo.' },
    // ---------- Isla 2: Valeria ----------
    i2l1: { q: '¿Por qué la vacuna contra la influenza se pone cada año?', a: ['Porque el virus cambia y la vacuna se actualiza', 'Porque la vacuna caduca a los dos días', 'Porque la gripe la causa una bacteria'], why: 'Los virus de la influenza cambian con frecuencia. Cada año la vacuna se ajusta a los virus que más circulan.' },
    i2l2: { q: '¿Qué virus causa la varicela?', a: ['El virus varicela-zóster', 'El virus de la influenza', 'El rinovirus'], why: 'Causa ronchas con ampollas que pican. Después queda «dormido» en los nervios y años más tarde puede causar herpes zóster. Hay vacuna.' },
    i2l3: { q: '¿Cómo se suele adquirir la salmonelosis?', a: ['Comiendo huevo o pollo mal cocidos', 'Por la picadura de un mosquito', 'Por respirar aire frío'], why: 'La Salmonella llega en alimentos contaminados. Cocinar bien, lavarse las manos y separar lo crudo de lo cocido la previene.' },
    i2l4: { q: '¿Cómo se transmite el dengue?', a: ['Por la picadura del mosquito Aedes', 'Por el agua de la llave', 'Por darse la mano'], why: 'El mosquito Aedes transmite el virus. Eliminar el agua estancada donde se crían los mosquitos es la mejor prevención.' },
    i2l5: { q: '¿Qué órgano inflama la hepatitis A?', a: ['El hígado', 'El páncreas', 'Los riñones'], why: '«Hepatitis» significa inflamación del hígado. La A se transmite por agua o alimentos contaminados, suele curarse sola y hay vacuna.' },
    i2l6: { q: '¿Qué causa la malaria?', a: ['Un parásito (Plasmodium) que transmite el mosquito Anopheles', 'Un virus que se contagia con la tos', 'Una bacteria del agua'], why: 'El Plasmodium entra con la picadura, pasa por el hígado y luego invade y rompe glóbulos rojos: por eso las fiebres van y vienen.' },
    i2l7: { q: '¿Qué bacteria causa con más frecuencia la infección urinaria?', a: ['Escherichia coli', 'Vibrio cholerae', 'Mycobacterium tuberculosis'], why: 'E. coli vive normalmente en el intestino; si sube por las vías urinarias causa ardor al orinar. Beber agua y no aguantar las ganas de orinar ayuda a prevenirla.' },
    i2l8: { q: '¿Cómo se previene la tosferina?', a: ['Con la vacuna', 'Con jarabe para la tos', 'Comiendo menos dulces'], why: 'La tosferina (Bordetella pertussis) causa accesos de tos muy fuertes, peligrosos en bebés. La vacuna del calendario infantil (y en el embarazo) la previene.' },
    i2l9: { q: '¿Cuál es el mayor peligro del cólera?', a: ['La deshidratación por la diarrea acuosa abundante', 'El dolor de oído', 'La picazón en la piel'], why: 'La toxina de Vibrio cholerae hace que el intestino pierda mucha agua y sales. Con rehidratación rápida casi todos se recuperan. El agua potable lo previene.' },
    i2l10: { q: '¿Qué pasa en los pulmones durante una neumonía?', a: ['Los alvéolos se llenan de líquido y cuesta respirar', 'Los pulmones se vuelven de piedra', 'Los pulmones crecen el doble'], why: 'Los alvéolos (sacos de aire) se llenan de líquido y células de defensa, y el oxígeno pasa con más dificultad a la sangre.' },
    i2l11: { q: '¿Qué es la celulitis infecciosa?', a: ['Una infección bacteriana de las capas profundas de la piel', 'Grasa acumulada bajo la piel', 'Una alergia al sol'], why: 'No es la «celulitis» estética. Es una infección por estreptococo o estafilococo que puede extenderse si no se trata a tiempo.' },
    i2l12: { q: '¿Cómo se transmite la tuberculosis?', a: ['Por el aire, con la tos de una persona enferma', 'Por la picadura de un mosquito', 'Por comer frutas'], why: 'Mycobacterium tuberculosis viaja en gotitas al toser. Crece lento y el cuerpo intenta encerrarla en granulomas. Su tratamiento dura varios meses.' },
    b2: { q: '¿Qué células de la sangre invade el parásito de la malaria?', a: ['Los glóbulos rojos', 'Las plaquetas', 'Los linfocitos'], why: 'Plasmodium se multiplica dentro de los glóbulos rojos hasta romperlos y libera merozoítos que invaden otros: por eso aparecen fiebres en ciclos y anemia.' },
    b3: { q: '¿Por qué el tratamiento de la tuberculosis dura meses?', a: ['Porque la bacteria crece muy lento y se esconde en granulomas', 'Porque en realidad es un virus', 'Porque el cuerpo no tiene ninguna defensa contra ella'], why: 'Mycobacterium tuberculosis tiene una pared cerosa muy resistente y puede sobrevivir años encerrada. Hay que tomar el tratamiento completo, aunque uno ya se sienta bien.' },
    // ---------- Isla 3: Don Ramiro ----------
    i3l1: { q: '¿Cómo se transmite la hepatitis B?', a: ['Por sangre y otros fluidos del cuerpo', 'Por la picadura de mosquitos', 'Por el aire al toser'], why: 'Puede volverse crónica y dañar el hígado. La vacuna, que se pone desde el nacimiento, protege muy bien.' },
    i3l2: { q: '¿Cómo entra al cuerpo la bacteria del tétanos?', a: ['Por heridas contaminadas con tierra o suciedad', 'Al respirar', 'Al tomar leche'], why: 'Clostridium tetani vive en la tierra. Su toxina bloquea señales nerviosas y causa espasmos. La vacuna (con refuerzos cada 10 años) lo previene.' },
    i3l3: { q: '¿Cuál es el tratamiento más importante del cólera grave?', a: ['Reponer rápido el agua y las sales perdidas', 'Dejar de beber agua', 'Una operación del intestino'], why: 'Con suero oral o, en casos graves, sueros por la vena, casi todos se recuperan. Lo vital es rehidratar.' },
    i3l4: { q: '¿Qué parte del corazón infecta la endocarditis?', a: ['El revestimiento interno y las válvulas', 'La piel del pecho', 'Las costillas'], why: 'El endocardio recubre el corazón por dentro. Bacterias que llegan por la sangre pueden pegarse a las válvulas y dañarlas.' },
    i3l5: { q: '¿Qué ayuda a evitar bacterias resistentes como el SARM?', a: ['Usar antibióticos solo cuando se necesitan', 'Tomar antibióticos para cada resfriado', 'Guardar antibióticos sobrantes para otra vez'], why: 'El SARM (Staphylococcus aureus resistente a meticilina) ya no responde a varios antibióticos comunes. Cada uso innecesario de antibióticos ayuda a seleccionar bacterias resistentes.' },
    i3l6: { q: '¿Qué tiene de especial hoy la hepatitis C?', a: ['Puede dañar el hígado años sin síntomas, pero ya tiene tratamiento curativo', 'Se cura con vitamina C', 'Solo da a los niños'], why: 'Se transmite por sangre. Como puede no dar síntomas por años, hacerse la prueba es importante: los antivirales actuales la curan en la gran mayoría.' },
    i3l7: { q: '¿Por qué se llama «fiebre amarilla»?', a: ['Porque al dañar el hígado puede poner la piel amarilla (ictericia)', 'Porque la sangre se vuelve amarilla', 'Porque solo da en otoño'], why: 'El virus, transmitido por mosquitos, puede dañar el hígado y causar ictericia. Hay una vacuna muy eficaz.' },
    i3l8: { q: '¿Qué hace tan peligrosa a la malaria por Plasmodium falciparum?', a: ['Los glóbulos rojos infectados se pegan a vasos pequeños y pueden obstruir órganos', 'Convierte los glóbulos rojos en glóbulos blancos', 'Solo causa picazón'], why: 'Puede afectar al cerebro (malaria cerebral) y a otros órganos. Es una emergencia que requiere tratamiento inmediato.' },
    i3l9: { q: '¿Qué significa que una tuberculosis sea «resistente»?', a: ['Que no responde a los medicamentos habituales', 'Que el paciente es muy fuerte', 'Que ya no se contagia'], why: 'Las bacterias resistentes sobreviven a los fármacos de primera línea y el tratamiento es más largo. Tomar el tratamiento completo, sin saltarse dosis, ayuda a evitar la resistencia.' },
    i3l10: { q: '¿Qué ocurre en la pancreatitis aguda?', a: ['Las enzimas digestivas se activan dentro del páncreas y lo inflaman', 'Un virus infecta los dientes', 'El páncreas deja de fabricar saliva'], why: 'No es una infección: a menudo se debe a cálculos biliares o al alcohol. Causa un dolor fuerte en la parte alta del abdomen.' },
    i3l11: { q: '¿Qué es la sepsis?', a: ['Una respuesta desregulada del cuerpo a una infección que daña sus propios órganos', 'Una infección leve de la piel', 'Una alergia a los alimentos'], why: 'Es una emergencia médica: reconocerla y tratarla pronto salva vidas.' },
    i3l12: { q: '¿Qué son las meninges?', a: ['Las membranas que cubren el cerebro y la médula espinal', 'Los músculos del cuello', 'Las células que fabrican la sangre'], why: 'La meningitis bacteriana es una emergencia: fiebre, dolor de cabeza fuerte y rigidez de nuca son señales de alarma. Existen vacunas.' },
    i3l13: { q: '¿Cómo llega el virus de la rabia al cerebro?', a: ['Viajando por los nervios desde la mordedura', 'Por los vasos linfáticos de la piel', 'A través del estómago'], why: 'Por eso tarda días o semanas en dar síntomas. Vacunarse a tiempo después de una mordedura sospechosa evita la enfermedad.' },
    i3l14: { q: '¿Cómo se transmite el ébola?', a: ['Por contacto con fluidos corporales de una persona enferma', 'Por el aire a kilómetros de distancia', 'Por la picadura de mosquitos'], why: 'Es una fiebre hemorrágica grave. El aislamiento, los guantes y el equipo de protección frenan los brotes; también existe una vacuna.' },
    i3l15: { q: '¿Qué hacen normalmente los riñones?', a: ['Filtran la sangre y eliminan desechos en la orina', 'Bombean la sangre', 'Digieren las grasas'], why: 'Cuando los riñones fallan se acumulan desechos y líquidos. La diabetes y la presión alta son sus causas más frecuentes.' },
    i3l16: { q: '¿La enfermedad de Crohn es una infección?', a: ['No: es una inflamación crónica en la que participa el propio sistema inmune', 'Sí, la causa un virus', 'Sí, la causa un parásito'], why: 'Es una enfermedad inflamatoria intestinal que puede afectar cualquier parte del tubo digestivo. No se contagia.' },
    b4: { q: '¿Qué hace que aparezcan «superbacterias» resistentes?', a: ['El uso innecesario o incompleto de antibióticos', 'Lavarse las manos con jabón', 'Vacunarse'], why: 'Las bacterias que sobreviven a un tratamiento transmiten su resistencia. Usar antibióticos solo cuando un médico los indica, y completar el tratamiento, las frena.' },
    b5: { q: 'Si alguien con una infección empeora rápido y parece tener sepsis, ¿qué hay que hacer?', a: ['Buscar atención médica urgente', 'Esperar una semana a ver si pasa', 'Darle un baño frío y dejarlo dormir'], why: 'La sepsis no es un microbio, sino una reacción descontrolada que daña los órganos. Cada hora cuenta para tratarla.' },
    b6: { q: '¿Qué hacer si te muerde un animal que podría tener rabia?', a: ['Lavar la herida con agua y jabón e ir al médico de inmediato', 'Esperar a ver si aparecen síntomas', 'Ponerse una curita y olvidarlo'], why: 'Cuando aparecen los síntomas la rabia casi siempre es mortal, pero la vacuna aplicada a tiempo después de la mordedura la previene.' },
    // ---------- Isla 4: Doña Elena ----------
    i4l1: { q: '¿Dónde comienza la leucemia?', a: ['En la médula ósea, donde se fabrica la sangre', 'En la piel', 'En el estómago'], why: 'La médula produce glóbulos blancos anormales que desplazan a las células sanas: puede haber anemia, infecciones y sangrados. No es contagiosa.' },
    i4l2: { q: 'El linfoma es un cáncer de…', a: ['Los linfocitos, y crece sobre todo en los ganglios', 'Los huesos del cráneo', 'Las neuronas'], why: 'Los linfocitos son glóbulos blancos del sistema inmune. El linfoma puede notarse como ganglios grandes que no duelen.' },
    i4l3: { q: '¿Qué ocurre en la anemia aplásica?', a: ['La médula ósea deja de producir suficientes células de la sangre', 'La sangre se llena de bacterias', 'Los glóbulos rojos se vuelven gigantes'], why: 'Faltan glóbulos rojos, blancos y plaquetas: cansancio, infecciones y sangrados. A menudo el propio sistema inmune ataca la médula.' },
    i4l4: { q: '¿Cuál es la mejor prevención del cáncer de pulmón?', a: ['No fumar', 'Respirar por la boca', 'Tomar mucho café'], why: 'El tabaco es su principal causa. Evitar también el humo de los demás reduce el riesgo.' },
    i4l5: { q: '¿Qué le pasa al pulmón en la fibrosis pulmonar?', a: ['Se llena de cicatrices, se endurece y el oxígeno pasa con dificultad', 'Se llena de agua dulce', 'Crece el doble de tamaño'], why: 'La cicatrización progresiva vuelve rígido el tejido pulmonar y aparece falta de aire.' },
    i4l6: { q: '¿Qué es una enfermedad autoinmune, como el lupus?', a: ['El sistema inmune ataca por error los tejidos del propio cuerpo', 'Una infección muy contagiosa', 'Un cáncer de la piel'], why: 'En el lupus pueden afectarse la piel, las articulaciones, los riñones y otros órganos. No se contagia.' },
    i4l7: { q: '¿Qué daña el sistema inmune en la esclerosis múltiple?', a: ['La mielina que recubre los nervios', 'Los dientes', 'Los glóbulos rojos'], why: 'La mielina es como el aislante de un cable: sin ella las señales viajan mal y aparecen problemas de visión, fuerza o equilibrio.' },
    i4l8: { q: '¿Qué ocurre en la esclerosis sistémica?', a: ['La piel y órganos internos se endurecen por exceso de colágeno', 'Los huesos se vuelven blandos', 'El cabello crece sin control'], why: 'Es una enfermedad autoinmune. Además de la piel, puede afectar pulmones, riñones y tubo digestivo.' },
    i4l9: { q: '¿Qué es una infección oportunista?', a: ['La de microbios que atacan cuando las defensas están muy debilitadas', 'Una infección que solo da en vacaciones', 'Una infección que protege al cuerpo'], why: 'Pneumocystis o Candida rara vez enferman a una persona sana, pero aprovechan las defensas bajas (VIH avanzado, quimioterapia, trasplantes).' },
    i4l10: { q: '¿Qué caracteriza al shock séptico?', a: ['La presión arterial cae y varios órganos fallan', 'Un susto muy fuerte', 'Una descarga eléctrica'], why: 'Es la forma más grave de la sepsis y requiere cuidados intensivos.' },
    i4l11: { q: '¿Qué proteínas se acumulan en el cerebro en el Alzheimer?', a: ['Beta-amiloide (placas) y tau (ovillos)', 'Insulina y glucosa', 'Hemoglobina y hierro'], why: 'Se pierden poco a poco la memoria, el lenguaje y la orientación. No es una infección ni una parte normal del envejecimiento.' },
    i4l12: { q: '¿Qué neuronas se pierden en el Parkinson?', a: ['Las que producen dopamina', 'Las que producen insulina', 'Las de la retina'], why: 'La falta de dopamina causa temblor, rigidez y lentitud. Hay medicamentos que reponen su efecto y mejoran los síntomas.' },
    i4l13: { q: 'En la ELA, ¿qué neuronas degeneran?', a: ['Las neuronas motoras, que dan órdenes a los músculos', 'Las neuronas del olfato', 'Las neuronas del oído'], why: 'Los músculos se debilitan porque dejan de recibir órdenes de los nervios.' },
    i4l14: { q: '¿Cómo se adquiere la enfermedad de Huntington?', a: ['Es genética: se hereda del padre o de la madre', 'Por la picadura de un mosquito', 'Por comer carne cruda'], why: 'Un cambio en un gen causa movimientos involuntarios y cambios en el pensamiento y el ánimo. No se contagia.' },
    i4l15: { q: '¿De qué células nace el glioblastoma?', a: ['De las células gliales, que sostienen y protegen a las neuronas', 'De los glóbulos rojos', 'De las células del hígado'], why: 'Es un tumor cerebral agresivo que crece infiltrando el tejido sano, por eso es difícil quitarlo por completo.' },
    i4l16: { q: '¿Para qué sirven las pruebas de detección del cáncer colorrectal?', a: ['Encuentran pólipos o tumores pequeños y permiten quitarlos a tiempo', 'Hacen crecer el intestino', 'Curan los resfriados'], why: 'Suele empezar como pólipos que tardan años en volverse malignos. Detectarlos pronto (por ejemplo, con una colonoscopía) salva vidas.' },
    i4l17: { q: '¿Por qué el cáncer de páncreas es difícil de tratar?', a: ['Suele detectarse tarde, cuando ya avanzó', 'Porque es contagioso', 'Porque el páncreas está en el pie'], why: 'Al principio casi no da síntomas. Fumar es uno de sus factores de riesgo que se pueden evitar.' },
    i4l18: { q: '¿Qué es la cirrosis?', a: ['Un hígado lleno de cicatrices que ya no cumple sus funciones', 'Una infección de la garganta', 'Un hígado más grande y más fuerte'], why: 'Aparece tras años de daño: alcohol, hepatitis B o C, o hígado graso. Prevenir esas causas protege el hígado.' },
    i4l19: { q: 'Si los riñones casi no filtran, ¿qué tratamiento puede reemplazar su función?', a: ['La diálisis o un trasplante de riñón', 'Un yeso en la espalda', 'Beber solo refrescos'], why: 'La diálisis limpia la sangre con una máquina (o a través del abdomen). Un trasplante da un riñón nuevo.' },
    i4l20: { q: '¿Qué ocurre en la insuficiencia cardíaca?', a: ['El corazón no logra bombear la sangre que el cuerpo necesita', 'El corazón se detiene de inmediato', 'El corazón solo late cuando dormimos'], why: 'No significa que el corazón se pare: bombea con menos fuerza, y aparecen cansancio, falta de aire e hinchazón de las piernas.' },
    b7: { q: '¿Qué es el cáncer?', a: ['Células del propio cuerpo que se dividen sin control', 'Una infección que se contagia con la tos', 'Un parásito que traen los mosquitos'], why: 'Las células tumorales ignoran las señales de «alto». El cáncer no es contagioso ni una infección.' },
    b8: { q: '¿Por qué el lupus puede dañar los riñones?', a: ['Porque el sistema inmune ataca por error los propios tejidos, también los riñones', 'Porque es un virus de los riñones', 'Por beber demasiada agua'], why: 'En la autoinmunidad el sistema inmune pierde la «tolerancia» y ataca tejidos sanos. Detectar a tiempo el daño renal permite tratarlo.' },
    b9: { q: 'Los «ovillos» del Alzheimer están formados por la proteína…', a: ['Tau', 'Hemoglobina', 'Insulina'], why: 'Las placas son de beta-amiloide y los ovillos de tau: proteínas mal plegadas que alteran a las neuronas. No son infecciones.' },
    b10: { q: '¿Qué es la metástasis?', a: ['Cuando células de un cáncer viajan y crecen en otros órganos', 'Cuando un tumor desaparece solo', 'Una vacuna contra el cáncer'], why: 'Las células tumorales viajan por la sangre o la linfa. Detectar el cáncer antes de que se extienda mejora mucho el pronóstico.' },
    // ---------- COVID-19: The Last Breath ----------
    c1: { q: '¿A qué receptor de nuestras células se une el SARS-CoV-2 para entrar?', a: ['ACE2', 'El receptor de la insulina', 'La hemoglobina'], why: 'La proteína Spike del virus encaja en el receptor ACE2 de células de la nariz, la garganta y los pulmones. El virus viaja en gotitas y aerosoles.' },
    c2: { q: '¿Cómo se defienden la tráquea y los bronquios de los microbios?', a: ['Con moco que los atrapa y cilios que los barren hacia fuera', 'Con dientes diminutos', 'Con ácido como el del estómago'], why: 'Los cilios son pelitos microscópicos que mueven el moco hacia la garganta para expulsarlo al toser o al tragar.' },
    c3: { q: 'Cuando el SARS-CoV-2 llega a los pulmones, puede causar…', a: ['Neumonía', 'Caries', 'Pie de atleta'], why: 'La neumonía es lo que más dificulta respirar en la COVID-19 grave.' },
    c4: { q: '¿Qué ocurre en los alvéolos?', a: ['El intercambio de oxígeno y dióxido de carbono con la sangre', 'La digestión de los alimentos', 'La producción de orina'], why: 'Cuando el virus los infecta, el líquido y la inflamación dificultan el paso del oxígeno a la sangre.' },
    c5: { q: '¿Qué usa el virus dentro de la célula para fabricar copias nuevas?', a: ['Su ARN, como instrucciones para la maquinaria de la célula', 'Las vitaminas del jugo de naranja', 'El calcio de los huesos'], why: 'Los virus no se reproducen solos: usan la maquinaria de nuestras células, guiados por su material genético (ARN en el SARS-CoV-2).' },
    c6: { q: 'En la COVID-19 grave, ¿qué puede dañar también al pulmón?', a: ['Una respuesta inflamatoria excesiva del propio cuerpo', 'El exceso de vitamina C', 'Dormir demasiado'], why: 'Interferones, citocinas y linfocitos combaten al virus, pero si la inflamación se descontrola también lesiona el tejido sano.' },
    c7: { q: '¿Cómo protegen las vacunas contra la COVID-19?', a: ['Enseñan al sistema inmune a reconocer la proteína Spike sin causar la enfermedad', 'Eliminan los virus del aire', 'Reemplazan a los pulmones'], why: 'Dejan linfocitos B y T de memoria listos para responder rápido si llega el virus de verdad.' },
    b11: { q: '¿Cómo se llama la proteína con la que el SARS-CoV-2 se une a nuestras células?', a: ['Spike (espícula)', 'Colágeno', 'Queratina'], why: 'La Spike forma la «corona» del coronavirus y se une al receptor ACE2. Las vacunas entrenan al sistema inmune para reconocerla.' },
    // ---------- Run and Save ----------
    rs1: { q: '¿Qué hacen las plaquetas cuando te raspas la rodilla?', a: ['Se agrupan en la herida y ayudan a formar el coágulo', 'Fabrican anticuerpos', 'Transportan el oxígeno'], why: 'Las plaquetas son fragmentos de células que se pegan en la herida y, con la fibrina, forman un tapón: se detiene el sangrado y se cierra la puerta a las bacterias.' },
    rs2: { q: '¿Qué hace el linfocito T regulador?', a: ['Evita que las defensas ataquen al propio cuerpo', 'Transporta el oxígeno', 'Fabrica la bilis'], why: 'Frena a las demás defensas cuando ya no hacen falta y ayuda a evitar la autoinmunidad.' },
    rs3: { q: '¿Qué son las células de Kupffer?', a: ['Macrófagos del hígado que filtran microbios de la sangre', 'Neuronas del cerebro', 'Células de la piel'], why: 'Atrapan bacterias y restos que llegan por la sangre desde el intestino, antes de que pasen al resto del cuerpo.' },
    rs4: { q: '¿Qué hace la microglía?', a: ['Limpia y defiende el cerebro: es su célula inmune', 'Produce la saliva', 'Mueve los músculos'], why: 'La microglía retira restos, células dañadas y agregados de proteína, como las placas de beta-amiloide.' },
    // ---------- Rutas de vuelo (las que no siguen la regla general de su tipo de vaso) ----------
    f2: { q: '¿A dónde lleva la sangre la vena porta?', a: ['Del intestino al hígado, que la revisa y limpia', 'Del corazón al cerebro', 'De los pulmones a los pies'], why: 'Es una vena especial: antes de volver al corazón, la sangre del intestino pasa por el hígado. Por eso los parásitos de la malaria también llegan primero al hígado.' }
  };

  // Pregunta general para cada tipo de vaso (rutas de vuelo); la explicación es el dato de esa ruta.
  const VESSEL = {
    artery: { q: 'Las arterias, como la que acabas de recorrer, ¿hacia dónde llevan la sangre?', a: ['Desde el corazón hacia el resto del cuerpo', 'Desde el cuerpo de vuelta al corazón', 'Desde la piel hacia los huesos'] },
    vein: { q: 'Las venas, como la que acabas de recorrer, ¿hacia dónde llevan la sangre?', a: ['De vuelta al corazón', 'Desde el corazón hacia los músculos', 'Desde los huesos hacia la piel'] },
    capillary: { q: '¿Qué ocurre en los capilares, como los que acabas de recorrer?', a: ['La sangre intercambia oxígeno, nutrientes y desechos con los tejidos', 'Se bombea la sangre, como en el corazón', 'Se fabrica la orina'] },
    lymph: { q: '¿Qué llevan los vasos linfáticos?', a: ['Linfa hacia los ganglios, donde los linfocitos buscan microbios', 'Sangre del corazón al cerebro', 'Aire hacia los pulmones'] }
  };

  const first = (s) => { s = s || ''; const i = s.search(/\.\s/); return i < 0 ? s : s.slice(0, i + 1); }; // primera oración (sin «lookbehind»: WebView antiguos)
  const shuffle = (arr, rnd) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor((rnd || Math.random)() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const levelsOf = () => CB.ISLANDS.flatMap((isl) => isl.levels);

  // Preguntas generadas con los datos del juego
  const gen = {
    // ¿Qué causa X? (solo enfermedades de las islas; los distractores son causas de enfermedades de otro tipo y de otro órgano)
    agent(def) {
      if (!def || def.kind !== 'level' || !def.agent || !/^i\d/.test(def.id)) return null;
      const near = { inflammatory: ['autoimmune'], autoimmune: ['inflammatory'], tumor: ['hematologic'], hematologic: ['tumor'] };
      const pool = levelsOf().filter((l) => l.cat !== def.cat && l.organ !== def.organ && !(near[def.cat] || []).includes(l.cat) && !/infecci/i.test(l.agent));
      const seen = new Set(), wrong = [];
      for (const l of shuffle(pool)) { const k = l.agent.split(/[ (:]/)[0]; if (seen.has(k) || l.agent === def.agent) continue; seen.add(k); wrong.push(l.agent); if (wrong.length === 2) break; }
      if (wrong.length < 2) return null;
      return { key: def.id + ':agent', q: '¿Qué causa o caracteriza a «' + def.name + '»?', a: [def.agent].concat(wrong), why: (CB.CATS[def.cat] ? CB.CATS[def.cat].name + '. ' : '') + def.info };
    },
    // ¿Qué hace el órgano donde ocurre? (distractores de otros sistemas del cuerpo)
    organ(def) {
      const oid = def && (def.mapOrgan || def.organ), o = oid && CB.ORGANS[oid];
      if (!o || oid === 'pie' || oid === 'sangre') return null;
      const others = shuffle(Object.keys(CB.ORGANS).filter((k) => k !== oid && k !== 'pie' && CB.ORGANS[k].sys.split(' ')[1] !== o.sys.split(' ')[1]));
      if (others.length < 2) return null;
      return { key: def.id + ':organ', q: '¿Qué función cumple este órgano o tejido: «' + o.name + '» (' + o.sys.toLowerCase() + ')?', a: [first(o.enc)].concat(others.slice(0, 2).map((k) => first(CB.ORGANS[k].enc))), why: o.name + ': ' + o.enc };
    }
  };

  const QZ = CB.QUIZ = {
    Q, VESSEL,
    data() { const d = CB.Save.data; if (!d.quiz || typeof d.quiz !== 'object') d.quiz = {}; return d.quiz; },
    enabled() { const A = CB.Accounts, u = A && A.current(); if (u && u.role === 'student' && u.cls) return true; return CB.Save.data.opts.quiz !== false; }, // en una clase son obligatorias
    // Todas las preguntas posibles de una etapa (la escrita a mano primero)
    pool(id) {
      const def = CB.stageById(id); if (!def) return [];
      const out = [];
      if (Q[id]) out.push(Object.assign({ key: id }, Q[id]));
      else if (def.kind === 'flight' && VESSEL[def.vessel]) out.push(Object.assign({ key: id }, VESSEL[def.vessel], { why: def.info }));
      const g1 = gen.agent(def); if (g1) out.push(g1);
      const g2 = gen.organ(def); if (g2) out.push(g2);
      return out;
    },
    // Elige la siguiente: primero las que aún no has acertado, en orden; si ya las dominas todas, una al azar
    pick(id, avoid) {
      const d = QZ.data(), p = QZ.pool(id).filter((x) => !(avoid || []).includes(x.key));
      if (!p.length) return null;
      return p.find((x) => d[x.key] !== 1) || p[Math.floor(Math.random() * p.length)];
    },
    // ¿Esta etapa lleva pregunta? (no en la Academia del tutorial ni en el Boss Rush)
    hasQuiz(id) { const isl = CB.islandOf(id); return !!isl && isl.id !== 0 && QZ.pool(id).length > 0; },
    // Examen de la isla tras vencer a su jefe: la pregunta del jefe + 2 de las enfermedades de la isla
    exam(bossId) {
      const isl = CB.islandOf(bossId); if (!isl) return [];
      const out = [], b = QZ.pick(bossId); if (b) out.push(b);
      const d = QZ.data(), lv = shuffle(isl.levels.map((l) => l.id).filter((id) => Q[id]));
      lv.sort((x, y) => (d[x] === 1) - (d[y] === 1)); // primero las que aún no aciertas
      for (const id of lv.slice(0, 2)) out.push(Object.assign({ key: id, from: CB.stageById(id).name }, Q[id]));
      return out;
    },
    // Prepara una pregunta para mostrarla: respuestas barajadas e índice de la correcta
    deal(item) { const opts = shuffle(item.a.map((s, i) => ({ s, ok: i === 0 }))); return Object.assign({}, item, { opts, right: opts.findIndex((o) => o.ok) }); },
    // Registra la respuesta. Devuelve los ATP ganados (1 la primera vez que la aciertas)
    answer(item, ok) {
      const d = QZ.data(), before = d[item.key];
      CB.Save.data.quizN = (CB.Save.data.quizN || 0) + 1; if (ok) CB.Save.data.quizOk = (CB.Save.data.quizOk || 0) + 1;
      let atp = 0;
      if (ok && before !== 1) { d[item.key] = 1; atp = 1; } else if (!ok && before == null) d[item.key] = 0;
      CB.Save.data.atp += atp; CB.Save.save(true);
      return atp;
    },
    // Progreso académico: preguntas dominadas / total de preguntas escritas para el juego
    progress() {
      const d = QZ.data(), keys = Object.keys(Q);
      return { ok: keys.filter((k) => d[k] === 1).length, total: keys.length, extra: Object.keys(d).filter((k) => k.includes(':') && d[k] === 1).length, answered: CB.Save.data.quizN || 0, right: CB.Save.data.quizOk || 0 };
    }
  };
})(window.CB);
