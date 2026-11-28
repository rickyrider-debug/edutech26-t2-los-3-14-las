# CELLBOUND: THE MICROSCOPIC BATTLE

Videojuego 2D de acción, plataformas y Run & Gun (inspirado en la jugabilidad de Cuphead) dentro del cuerpo humano, con estilo de dibujos animados de los años 30 (rubber hose). HTML5 + CSS + JavaScript + Canvas, sin dependencias.

## Estructura

```
index.html               Página del juego (carga los scripts en orden)
manifest.webmanifest     Datos de aplicación instalable (PWA)
sw.js                    Service worker: instalación y juego sin conexión (cuando se aloja en https/localhost)
icon.svg                 Icono
css/style.css            Lienzo, controles táctiles, diálogos y aviso de orientación
js/core/engine.js        Bucle, escalado, escenas, transición de iris, calidad automática
js/core/input.js         Teclado y mando personalizables, Gamepad API, controles táctiles reubicables
js/core/save.js          Guardado (localStorage), exportar/importar partida
js/core/audio.js         Efectos y música swing sintetizados (Web Audio)
js/core/fx.js            Partículas, explosiones, temblor y filtro de película antigua
js/art/art.js            Dibujo rubber hose: tubos, guantes, zapatos, ojos de pastel, caras
js/data/skins.js         Neutrófilo + 11 skins (4 con habilidad biológica) y su dibujo
js/data/world.js         Categorías, órganos, 4 islas (56 enfermedades + 12 rutas de vuelo), mundo COVID-19 (7 etapas)
js/data/anatomy.js       Anatomía: órganos ampliados, 11 sistemas y estructuras
js/data/quiz.js          Repaso académico: 79 preguntas con explicación + preguntas generadas (CB.QUIZ)
js/data/tutorial.js      Isla Médula (tutorial): 5 clases a pie, escuela de vuelo y examen final
js/game/enemies.js       32 tipos de enemigo con comportamientos por categoría
js/game/player.js        Jugador: correr, saltar, disparar, esquivar, parry, EX, súper, daño, muerte, victoria
js/game/specials.js      12 ataques especiales (EX), uno por skin, con versión a pie y en avioncito
js/game/bosses.js        11 jefes con IA por fases (generadores) y mecánicas únicas
js/game/levelgen.js      Generador de niveles por enfermedad y escenarios por órgano
js/game/level.js         Escena de juego: física, colisiones, HUD, pausa, inyección inicial, Boss Rush, regla de una vida
js/game/flight.js        Niveles de avioncito: 12 rutas por arterias, venas, capilares y linfáticos, 12 jefes aéreos
js/game/toon.js          Estilo caricaturesco: escenario que baila al ritmo, caras en el entorno, onomatopeyas, estirar y aplastar…
js/game/runsave.js       Niveles Run and Save: ola de infección, jaulas, rescate final y novedades escalonadas por rescate (CB.RS_TIERS)
js/art/ink.js            Post-proceso de tinta y volumen para jefes y enemigos
js/art/villains.js       Kit de villanos: cuerpos con volumen, caras estilo Cuphead, curitas, grietas, vapor, brazos y piernas
js/art/enemyart.js       Detalles y gestos propios de cada tipo de enemigo
js/game/bossart.js       Rediseño del dibujo de los 11 jefes (no cambia su comportamiento)
js/art/stage.js          Arenas de jefe con planos de profundidad y presentación cinematográfica del jefe (solo dibujo y sonido)
js/scenes/files.js       Pantalla «Elige tu archivo» (3 archivos de guardado, como Cuphead)
js/scenes/quiz.js        Pantalla de pregunta de repaso y examen de la isla
js/scenes/accounts.js    ¿Quién va a jugar? (correo), Panel del profesor y Mi nota
js/core/compat.js        Compatibilidad con WebView antiguos (polyfills y toques → Pointer Events)
js/core/accounts.js      Cuentas por correo, PIN del profesor, puntaje, nota, códigos de clase y de nota (CB.Accounts)
js/data/pharmacy.js      Artículos de la Farmacia (CB.PHARMACY): armas, medallones y súpers con nombres de medicamentos
js/scenes/pharmacy.js    Escena de la Farmacia (Doña Cápsula, estantes, comprar y equipar)
js/data/attacks.js       Disparo propio de cada personaje (CB.SHOTS) y ventajas/debilidades contra cada enfermedad (CB.MATCHUPS)
js/game/tutorial.js      Clases del tutorial: ejercicios con carteles y barreras (estilo Cuphead), clase de vuelo
js/scenes/overworld.js   Mundo 2.5D de cada isla: se recorre caminando (lugares, habitantes, cristales, minimapa)
js/scenes/showcase.js    Vitrina 2.5D de la enciclopedia: teatrito con pedestal giratorio y personajes recortables con grosor
js/scenes/*.js           Menús: título, archipiélago y mapa de etapas, skins, enciclopedia, configuración/controles, resultados
docs/VISION.md           Visión del juego, arquitectura y cómo ampliarlo (islas, niveles, jefes)
docs/DIRECCION_VISUAL.md Guía de dirección visual: paleta, planos y paralaje, línea, movimiento, tiempos y rendimiento
tests/run-tests.js       267 pruebas automáticas en Chrome sin interfaz
tests/fuzz.js            barrido con bots de todos los niveles, jefes, vuelos y la Farmacia
tests/monkey.js          botones y toques al azar en todas las pantallas
```

## Cómo se juega (2.1)

0. **Isla Médula (tutorial)**: en una partida nueva, «Jugar» te lleva a la Academia de la Médula Ósea, donde nacen los neutrófilos. Hay 5 clases cortas (moverse y saltar, puntería, esquive, parry, EX y Súper), la escuela de vuelo y un examen final. Cada clase es un recorrido con carteles: una barrera de fibrina se abre cuando haces el ejercicio, y los carteles muestran siempre los botones de tu dispositivo (teclado, mando o pantalla táctil). En la Academia no se pierde la vida. Al graduarte ganas 15 ATP. Puedes volver a repasar desde el archipiélago.
1. **Archipiélago**: eliges la isla (la persona) que vas a defender.
2. **Mundo 2.5D de la isla**: bajas del barco y caminas libremente por el cuerpo. Cada casita es una enfermedad, cada torre un jefe y cada hangar una ruta de avioncito. El cartel amarillo indica tu objetivo y la flecha te lleva hasta él. Habla con los habitantes y busca los 5 cristales de ATP.
3. **Nivel**: Run & Gun, jefe o vuelo. Al terminar vuelves a la isla, frente al lugar que acabas de jugar.

**Enciclopedia (2.2)**: cada entrada tiene una vitrina 2.5D (un teatrito con telón, foco y pedestal giratorio) donde el personaje gira como un recortable de cartón con grosor y cambia de pose (las células tienen 12: correr, disparar, saltar, parry, EX, avioncito…), y una FICHA técnica propia de cada apartado (datos reales de las células, estadísticas de enemigos y jefes, datos de cada enfermedad y órgano) además de la página INFO. Arrastra para girar, toca para cambiar de pose; SALTO cambia entre ficha e info.

**Estilo caricaturesco (2.3)**: Configuración → «Estilo caricaturesco y entorno». Estilos «¡Caricatura total!», «Clásico» (por defecto) y «Sobrio» (menos movimiento), o elige cada efecto: el escenario baila al ritmo de la música, caras con ojos que te siguen, estirar y aplastar exagerado, onomatopeyas (¡PUM!, ¡ZAS!), entorno que reacciona al pasar y líneas de velocidad. Con vista previa en vivo.

**Pantalla de derrota (2.4)**: al perder aparece el retador que te venció (el jefe, el guardián de la ruta o el foco de la enfermedad) en un retrato ovalado, con una frase retándote a la revancha; tu avance en una línea con hitos (fases del jefe, guardián, etapas del Boss Rush o de COVID-19), tu récord de avance en ese nivel, estadísticas del intento y un consejo que se adapta a cómo jugaste.

**Run and Save (2.5)**: un nivel opcional en cada isla (torre-prisión con bandera SOS en el mapa). Una ola de infección te persigue desde la izquierda: si te detienes, te alcanza. Por el camino rompes 5 jaulas de fibrina para liberar células (+1 ATP cada una) y al final derrotas al carcelero para rescatar a un personaje nuevo. Esos 4 personajes (Plaqueta, Linfocito T regulador, Célula de Kupffer y Microglía) SOLO se desbloquean completando su Run and Save; cada uno tiene su EX a pie y en avión.

**Run and Save escalonados (2.5.1)**: cada rescate tiene todo lo del anterior y algo más. Rescate 1: ola, 5 jaulas y una jaula dorada en lo alto (+2 ATP). Rescate 2: 6 jaulas, aliados (las células rescatadas te siguen y disparan) y jaulas con candado (derrota al guardia que lleva la llave). Rescate 3: 8 jaulas, jaulas en globo y la ola escupe esporas en arco. Rescate 4: 10 jaulas, acelerones de la ola y la Puerta del Alcaide a mitad del nivel. Al empezar, una tarjeta muestra las novedades.

**Ataques propios y ventajas (2.6)**: el arma 1 de cada personaje es su disparo propio (Bocado del Macrófago, Señal doble del Linfocito T, Granzimas de la NK que atraviesan, Gránulos ácidos del Eosinófilo que queman, Histamina del Basófilo que salpica, Sonda de la dendrítica que busca sola, Eco del T de memoria, Filtrado de la Kupffer que se come balas, Ramificación de la Microglía…). Además cada célula es FUERTE contra unas enfermedades (+35 % de daño y cartas más rápidas) y DÉBIL contra otras (−25 %), con su motivo biológico. Al empezar un nivel aparece «¡VENTAJA!» o «DESVENTAJA» y, si estás en desventaja, qué célula tuya iría mejor. Todo se ve en «Personajes y skins» (pestaña COMBATE) y en la enciclopedia.

**Farmacia (2.7)**: la tienda del juego, al estilo del Emporio de Porkrind de Cuphead. La atiende Doña Cápsula y se entra desde el menú principal, desde el menú del mundo o por el edificio con la cruz verde de cada isla. Con ATP se compra:
- **Armas** (para la ranura del arma 2): Amoxicilina (antibiótico: cápsulas en arco que estallan; ×1,5 contra bacterias y ×0,5 contra virus), Aciclovir (antiviral: gotas que persiguen), Fluconazol (antifúngico: rayo que atraviesa), Albendazol (antiparasitario: bumerán) e Ibuprofeno (antiinflamatorio: mantén disparo para cargar una píldora gigante). Cada una hace ×1,5 contra su tipo de microbio.
- **Medallones** (uno equipado): Vitamina C (+1 vida, −10 % daño), Zinc (cartas +25 % más rápido), Sulfato ferroso (esquive más seguro), Omega-3 (parry más fácil) y Suero oral (te salva de un golpe mortal una vez por nivel).
- **Súpers** (uno equipado): Estallido respiratorio (de serie), Epinefrina (invencible 4 s y más rápido) e Interferón (rayo gigante que apunta solo).
Cada artículo explica en una frase para qué sirve el medicamento de verdad. Es un juego: en la vida real, los medicamentos solo los indica un médico.

**Impulso del parry (2.7.1)**: cada parry lanza al personaje hacia arriba más alto que un salto (≈ 210 px contra ≈ 155 px), aunque ya hayas soltado SALTO, con una estela rosa. Si mantienes una dirección, durante el vuelo avanzas un 45 % más rápido: así llegas a plataformas altas y cruzas fosos más anchos encadenando parrys.

**Versión para PC (2.7.2)**: `cd pc && bash build-pc.sh` genera `pc/build/CELLBOUND-PC-Windows-vX.zip` (Windows 10/11, 64 bits). Dentro va `CELLBOUND.exe` (Electron 33, el mismo juego de la web y del APK, sin internet), con su icono y un `LEEME.txt` con los controles. F11 o Alt+Enter = pantalla completa; «Salir» del menú cierra el juego; la partida se guarda en `%APPDATA%\CELLBOUND`.

**Joystick táctil libre (2.7.3)**: el joystick aparece donde pongas el pulgar en la mitad izquierda de la pantalla, la palanca recorre todo el aro y, si arrastras más allá, la base sigue a tu dedo; al soltar vuelve a su sitio. Lee la dirección de forma analógica: en el mundo 2.5D caminas en cualquier ángulo y más despacio si empujas poco (un toque corto sigue siendo «caminar hasta aquí»). Si tocas sobre el aro, su centro es la base. En Configuración → «Joystick táctil» puedes elegir Libre o Fijo.

**Archivos de guardado (2.8)**: como en Cuphead, tras «Pulsa cualquier botón» aparece **ELIGE TU ARCHIVO** con 3 archivos. Cada uno muestra tu célula, la isla, el % completado, ATP, personajes, jefes, tiempo jugado y la fecha del último guardado. Un archivo vacío empieza una partida nueva; uno con progreso te lleva al menú (que tiene «Cambiar archivo»). La papelera borra un archivo, con confirmación. El progreso se **guarda solo**: al terminar cada nivel, al comprar, al moverte por el mundo, cada 30 s de juego y al cerrar o cambiar de app; un icono «Guardando…» lo avisa. Opciones y controles son comunes a los 3 archivos. La partida de versiones anteriores pasa sola al Archivo 1. Además, las pulsaciones de tecla muy rápidas ya no se pierden.

**Jefes y enemigos rediseñados (2.9)**: estilo «jefes de Cuphead».
- *Tinta y volumen* (`js/art/ink.js`): cada jefe y enemigo se dibuja aparte y recibe sombra propia en los bordes, brillo de borde y un contorno exterior grueso; el golpe da un destello blanco. Con calidad baja (o si el equipo va lento) se desactiva solo.
- *Kit de villanos* (`js/art/villains.js`): cuerpos con degradado y brillo, ojos grandes con párpados según el humor, cejas gruesas, bocas con dientes, lengua y colmillos, parpadeo y sudor. El protagonista no cambia.
- *Los 11 jefes rediseñados* (`js/game/bossart.js`): más grandes (~1,3×), con brazos de manguera y guantes, accesorios y gestos por ataque (estornudo del Capitán Catarro, tos de Lord Tisis, batuta del Conde Séptico, galope de Lyssa, mapa al revés de Lupina, agujas de La Gran Maraña, llave Spike de Corona Rex…). Animación general: rebote de goma, anticipación antes de cada ataque, estirón al atacar, temblor al recibir golpes, risa «¡JA, JA, JA!» en la presentación, transformación en cada fase y daño visible (curita y sudor → grietas, vapor y vena de enfado).
- *Enemigos* (`js/art/enemyart.js`): ~1,5× más grandes (zona de golpe +18 %), botan al andar, se inflan antes de disparar y tienen detalles propios: brazos con guantes, cañón que retrocede, megáfono de la citocina, gorrito y chupete del blasto, costuras de la cicatriz, gotas del lodo…

**Disparos y plataformas flotantes (2.9.1)**: todos los proyectiles (tuyos, de tus aliados, de los EX y de los enemigos) atraviesan las plataformas flotantes; el suelo, los muros, los bloques y las puertas los siguen frenando.

**Códigos en cualquier dispositivo (2.9.2)**: además de escribirlos con el teclado en cualquier pantalla, ahora se canjean en Configuración → «Introducir código» (en teléfono y tableta sale el teclado de pantalla). Da igual escribirlos en mayúsculas o con espacios. Si se escribe un código antes de elegir archivo de guardado, queda pendiente y se aplica al elegirlo (antes se perdía).

**Pausa sin controles táctiles (2.9.3)**: al pausar (con el botón de la pantalla, el teclado o el mando) los controles táctiles desaparecen y se sueltan los que estuvieras pulsando, para no tocarlos sin querer sobre el menú de pausa; al continuar vuelven a aparecer. Igual con el menú del mundo 2.5D.

**Revisión general (2.9.4)**: se jugó todo el juego con bots (los 64 niveles, 13 vuelos, Run and Save, los 11 jefes con todas las skins, todas las combinaciones de armas, medallones y súpers de la Farmacia) y se pulsaron botones al azar en todas las pantallas. Arreglos: (1) en móvil/tableta, tocar una casilla de teclado en *Configuración de controles* dejaba el juego esperando una tecla para siempre; ahora tocar la pantalla cancela y además se cancela sola a los 8 s; (2) al girar el móvil a vertical el juego seguía corriendo detrás del aviso «Gira tu dispositivo»: ahora se pausa, igual que al cambiar de ventana en PC (Alt+Tab); (3) en iPhone/iPad el sonido podía quedarse mudo tras una llamada o al volver de otra app; (4) archivos de guardado dañados o raros ya no rompen el juego; (5) los lienzos auxiliares del dibujo «tinta» ocupan unas 4 veces menos memoria; (6) el aviso de máximo de vida muestra la vida real (con la Vitamina C son 6).

**Repaso académico (2.10.0)**: al superar cada enfermedad sale una pregunta sobre ella en una pizarra, con 3 respuestas y **retroalimentación** (cuál era la correcta y por qué). Acertar por primera vez da +1 ATP; fallar no quita nada y la pregunta vuelve a salir. Al repetir un nivel ya dominado aparece otra pregunta (sobre la causa de la enfermedad o la función del órgano). Tras vencer al jefe de cada isla hay un **Examen de la isla** de 3 preguntas (3/3 da +3 ATP la primera vez). También en las rutas de vuelo, los Run and Save y entre las etapas de COVID-19; nunca en el Boss Rush ni en la Academia. 79 preguntas escritas a mano (`js/data/quiz.js`) + preguntas generadas con los datos del juego. La Enciclopedia muestra tu progreso («📚 Repaso: X/79») y la pregunta dominada de cada enfermedad con su respuesta. Se puede desactivar en Configuración → «Preguntas de repaso».

**Profesor, estudiante, puntaje y notas (2.11.0)**: al empezar se elige **ESTUDIANTE** o **PROFESOR** y se entra solo con el correo electrónico (el profesor protege su panel con un PIN de 4 números que crea la primera vez y pone cada vez que abre el juego; el estudiante queda con la sesión abierta). Cada correo tiene sus propios 3 archivos de guardado (la primera cuenta del dispositivo hereda las partidas que ya existían). **Puntaje**: cada pregunta que aún no dominas suma al acertarla y resta cada vez que la fallas; las ya dominadas son práctica. **Nota**: el profesor elige la escala (0–10, 0–20, 0–100 o letras A–F), los puntos por acierto y por error, el puntaje que da la nota máxima y la nota para aprobar, y lo comparte con un **código de clase** (CBCLASE1…). El estudiante, en *Mi nota*, se une a la clase y envía su **código de nota** (CBNOTA1…) por WhatsApp o correo; el profesor lo pega en su panel y ve la lista (promedio, aprobados), quita estudiantes y exporta a Excel/CSV. Todo funciona sin internet y se guarda en el dispositivo: no hay servidor, así que cada dispositivo tiene sus propias cuentas. Los códigos llevan una suma de control que detecta cambios, pero no es una firma inviolable.

**Golpes sin parpadeo invisible (2.11.1)**: tras recibir un golpe, el personaje (y el avioncito) ya no desaparece por completo 20 veces por segundo, que en equipos lentos lo hacía «borrarse» o parecer que saltaba por la pantalla: ahora parpadea semitransparente, como en Cuphead, y siempre se ve. Además, el tambaleo, el destello rojo de la pantalla y la sacudida del golpe son más suaves.

**El pulgar ya no tapa al personaje (2.11.2)**: en teléfonos, el joystick libre seguía al dedo sin límite y, al empujar a la derecha, el pulgar terminaba encima del personaje. Ahora el joystick sigue al dedo solo dentro de la esquina inferior izquierda (hasta el 27 % del ancho), la cámara pone al personaje más al centro cuando hay controles táctiles (≈ 45 % en vez de ≈ 34 %) y los botones son semitransparentes para ver a los enemigos que pasan por detrás.

**Auditoría QA (2.11.3)**: correos validados de forma estricta (se aceptan ñ y tildes; se rechazan comillas, «=», espacios y caracteres invisibles); al exportar a Excel ninguna celda puede tomarse como fórmula; el estudiante puede **salir de su clase** y **borrar su cuenta** del dispositivo (escribiendo BORRAR); los diálogos se desplazan cuando no caben (teclado del teléfono abierto) y ya no esconden el botón «Entrar»; el puntaje puede ser negativo para que el «−5» siempre se vea (la nota nunca baja de 0); textos más grandes en Mi nota, Panel del profesor y Repaso para leerlos en teléfonos; la zona táctil del joystick coincide con su esquina.

**APK para pantallas interactivas MAXHUB y OneScreen (2.11.4)**: estas pizarras de aula suelen traer Android 7–10 con el WebView sin actualizar (Chrome 55–80). Ahora: (1) al construir el APK, todo el JavaScript se traduce a una versión que entiende Chrome 55 y se comprueba automáticamente (`android/build-apk.sh`, con esbuild y acorn); (2) `js/core/compat.js` añade lo que falte (flat, flatMap, Object.values, padStart…) y convierte toques y ratón en Pointer Events si el WebView no los tiene; (3) se quitaron del código las expresiones regulares que un WebView viejo no entiende (correos con tildes y ñ siguen funcionando); (4) el CSS tiene alternativas para `inset`, `min()` y `gap`; (5) dentro del APK los controles táctiles se muestran siempre, aunque la pantalla se presente como ratón, y en pantallas muy grandes (4K) crecen con la pantalla; (6) el APK declara como opcionales la pantalla táctil, el «faketouch», la orientación y el modo TV, y trae un banner para los lanzadores tipo Android TV. Requisito mínimo: Android 5.0 para instalar; Android 7 o un WebView Chrome 55+ para jugar.

**Renderizado mejorado (2.11.5)**: (1) **calidad adaptable en las dos direcciones**: la resolución interna baja un 15 % cada vez que el equipo va lento (hasta la mitad, y solo después apaga la tinta y los detalles) y vuelve a subir cuando va sobrado; antes, un tirón al cargar la bajaba para siempre; (2) **más nitidez**: hasta 3× en pantallas grandes y 4K (antes 2×), y los enemigos y jefes se dibujan a la resolución de la pantalla (antes 1,15× y 1,35×, se veían borrosos en pantallas nítidas); (3) **tinta de los jefes ~35 % más barata**: su caja era casi de pantalla completa; ahora se mide dónde está la figura (cada 2 fotogramas, siguiéndola si se mueve y con un margen que aprende) y las copias y fusiones se hacen solo ahí, sin cortarla; además el sombreado suave se reutiliza entre fotogramas (jefes cada 2, enemigos cada 3). En el navegador de pruebas (sin tarjeta gráfica) un fotograma de jefe bajó de ~70 ms a ~47 ms.

**Aula en vivo (2.12.0)**: el profesor ve qué estudiantes de su clase están **conectados ahora**, **dónde están jugando** (isla y enfermedad, jefe, mapa, farmacia, respondiendo una pregunta, en pausa), su **puntaje y nota en vivo** y su **última conexión**. Funciona en la **misma red Wi-Fi del aula**, sin internet ni servidores: la app del profesor (APK o PC) abre un pequeño servidor en el puerto 47123 y responde a búsquedas en el 47124 (UDP); la app de cada estudiante de esa clase lo encuentra sola y envía un «latido» cada 5 s (o al instante al cambiar de pantalla o responder). Verde = último latido hace menos de 15 s. Si la red bloquea la búsqueda automática, el estudiante escribe la dirección que muestra el profesor en **Mi nota → Conectar al aula**. Solo se aceptan latidos de la clase del profesor (código interno de clase) y de correos válidos. La versión web no puede abrir conexiones de red locales; muestra un aviso. Archivos: `js/core/classroom.js` (CB.Aula), `android/src/com/cellbound/game/LanServer.java`, `pc/lan.js`, `pc/preload.js`; prueba de dos dispositivos: `tests/aula.js`.

**Presentación de jefes y arenas con profundidad (2.12.1)**: mejora solo visual y de sonido, sin cambios en colisiones, IA, tiempos de combate, balance ni guardado (`js/art/stage.js`, guía en `docs/DIRECCION_VISUAL.md`). (1) **Arena por planos**: sombra arriba y abajo del telón de fondo, bambalinas de tejido a los lados y, en los órganos oscuros (corazón, sangre, nervios, hígado y riñón), un halo detrás del jefe; todo va detrás del plano de juego, así que personajes, balas y peligros resaltan sin que nada los tape. (2) **Presentación del jefe** con la misma duración de siempre (2,4 s): franjas de cine, acercamiento de cámara anclado al suelo con paralaje por capas, foco sobre el jefe, una tarjeta de película antigua (isla y órgano, categoría con color y texto, nombre, título y frase) colocada en el hueco libre para no tapar al jefe, y el sello «¡A DESINFECTAR!» con dos sonidos sintetizados (golpe de orquesta y sello). La tarjeta de ventaja o desventaja espera a que empiece el combate, con su tiempo completo. (3) **Calidad y accesibilidad**: con calidad baja o en un equipo lento quedan solo las franjas, la tarjeta y el sello; con «Menos movimiento» (estilo Sobrio) no hay acercamiento, vaivén ni temblor, y todo aparece con fundido. En el navegador de pruebas, que no tiene tarjeta gráfica, dibujar una arena en combate cuesta hasta unos 2 ms más por fotograma, y durante los 2,4 s de la presentación hasta unos 4,5 ms más.

**Retratos con la cara despejada (2.12.2)**: en «¿Quién va a jugar?» el estudiante y el profesor ya no apuntan hacia arriba (el guante les tapaba la cara): quedan en reposo y, al elegir la tarjeta, hacen un gesto hacia fuera por debajo de la cara. El profesor lleva el birrete puesto en la cabeza (antes era una pegatina encima de la cara) y la mochila del estudiante va a la espalda. El mismo arreglo de pose en la portada, el repaso académico y la pantalla de victoria. Además, el juego ya no se detiene si el navegador bloquea el mando dentro de un marco (iframe): `getGamepads()` va protegido.

**Android de gama media (2.12.3)**: nueva calidad **«Gama media (30 FPS)»** en Configuración → Calidad gráfica. En Android (la app o el navegador del celular, también las pizarras MAXHUB/OneScreen) el juego **empieza solo en Gama media** la primera vez, si el jugador nunca eligió otra calidad (los Android con 8 GB de RAM o más se quedan en Automática). Qué hace: (1) **resolución interna como mucho 1,25×** (1200×675), y baja sola hasta 1× si aun así va lento; (2) **sin sombras, brillos, tinta, halo, neblina ni luces de escenario** (los mismos detalles que apaga la calidad Baja); (3) **la mitad de las partículas decorativas** (puntos, chispas, humo, estrellas; como mucho 160 a la vez), pero los destellos de golpe, anillos de explosión y onomatopeyas salen siempre; (4) **30 FPS**: se dibuja 1 de cada 2 refrescos de la pantalla, pero la lógica sigue avanzando en pasos de 1/60 s, así que saltos, balas y choques funcionan exactamente igual que a 60 FPS. En un teléfono simulado (915×412 a 2,6×) cada fotograma cuesta de 2,7 a 7 veces menos que en Automática (nivel 24 → 9 ms, jefe 61 → 13 ms) y, al dibujar la mitad de veces, el trabajo por segundo baja hasta unas 9 veces. También se arregló la calidad Automática: el tiempo entre fotogramas llegaba recortado a 1/30 s y los equipos de menos de 30 fps nunca bajaban la calidad. No se tocó la conexión con n8n (`js/core/n8n.js`) ni el examen de `js/scenes/quiz.js`. Archivos: `js/core/engine.js`, `js/art/art.js`, `js/core/fx.js`, `js/scenes/settings.js`, `js/main.js`; pruebas en `tests/run-tests.js` (que ahora responden solas la ventana del código EST-### y no esperan a n8n).

En el mundo: moverse con flechas/WASD, stick o joystick táctil (o tocar/hacer clic en el suelo); SALTO para entrar o hablar; ESQUIVE para correr; Pausa para el menú (mapa de etapas, archipiélago, skins, enciclopedia, configuración).

## Controles por defecto

| Acción | Teclado | Mando Xbox |
|---|---|---|
| Moverse / apuntar | Flechas o WASD | Stick izquierdo / cruceta |
| Saltar / parry | Z o Espacio | A |
| Disparar | X o J | X |
| Esquivar | C o Shift | B |
| Habilidad especial (EX / súper) | V o K | Y |
| Disparo continuo | R | RT |
| Cambiar arma | Q o Tab | LB |
| Fijar posición | E o Ctrl | LT |
| Pausa | Esc o P | Menu |

Todo se puede cambiar en Configuración → CONFIGURACIÓN DE CONTROLES.

## Pruebas

```
npm i puppeteer-core
node tests/run-tests.js /ruta/a/chrome
node tests/fuzz.js /ruta/a/chrome          # barrido largo con bots (unos 20 min)
node tests/monkey.js /ruta/a/chrome 25 1 scenes   # toques y botones al azar en cada pantalla
```

## Instalar como aplicación

Sube la carpeta a cualquier hosting con https (por ejemplo GitHub Pages) y ábrela en el navegador: Chrome/Edge ofrecen «Instalar», y en iPad Safari permite «Añadir a pantalla de inicio». El service worker guarda los archivos para jugar sin conexión.

## App para Android (APK)

`android/` contiene el envoltorio nativo (WebView a pantalla completa, horizontal, sin barras del sistema) que carga estos mismos archivos desde `assets/www`, con las fuentes incluidas para jugar sin conexión.

```
sudo apt install aapt apksigner zipalign android-sdk-platform-23 dalvik-exchange openjdk-17-jdk
bash android/build-apk.sh      # → android/build/CELLBOUND.apk
```

- Android 5.0 o superior (minSdk 21, targetSdk 34), firma v1 + v2 + v3.
- Botón Atrás = pausa / volver. «Salir» cierra la app.
- Las actualizaciones deben firmarse con la misma llave (`android/cellbound-release.keystore`) para instalarse encima sin perder la partida.

## Versión para PC (Windows)

`pc/` contiene la app de escritorio (Electron 33) que abre estos mismos archivos en su propia ventana, sin internet.

```
cd pc && bash build-pc.sh      # → pc/build/CELLBOUND-PC-Windows-vX.zip  (necesita Node.js; descarga Electron la primera vez)
```

- Windows 10/11 de 64 bits. Se descomprime y se abre `CELLBOUND.exe`; no hace falta instalar nada.
- Teclado y mando; F11 o Alt+Enter = pantalla completa; «Salir» cierra el juego.
- La partida se guarda en `%APPDATA%\CELLBOUND` y se conserva al actualizar.
- `LEEME.txt` (dentro del ZIP) explica los controles y el aviso de SmartScreen («Más información → Ejecutar de todas formas»), que sale porque el .exe no tiene firma comercial.
