# CELLBOUND — Visión del juego y base para crecer

## 1. Qué es CELLBOUND

Un Run & Gun de dibujos animados de los años 30 en el que eres una célula del sistema inmune defendiendo el cuerpo de personas reales. Cada isla es una persona, cada lugar de la isla es una enfermedad y cada nivel enseña, sin interrumpir la acción, qué le pasa al cuerpo y cómo se defiende.

**La frase que guía cada decisión:** *«Aprende cómo te defiende tu cuerpo jugando como una de sus células.»*

## 2. Pilares

| Pilar | Qué significa | Cómo se nota en el juego |
|---|---|---|
| **Acción exigente y justa** | Controles precisos, ataques legibles, morir enseña | Parry rosa, esquive con invulnerabilidad, patrones por fases, notas de A+ a D |
| **Biología correcta** | Nada de inventos médicos: simplificar sin falsear | Categorías de enfermedad (virus, bacteria, autoinmune, tumor…), fichas de anatomía, enciclopedia |
| **El cuerpo es el mundo** | El mapa no es un menú: es un lugar | Islas-persona en 2.5D recorribles, biomas por órgano, vuelos por venas y arterias |
| **Encanto rubber hose** | Todo tiene cara, guantes y zapatos | Arte procedural con contornos gruesos, música swing, filtro de película antigua |
| **Juega donde sea** | Teclado, mando o táctil; PC, tablet o teléfono | Controles reasignables, Gamepad API, joystick táctil, APK y PWA sin conexión |

## 3. Bucle de juego

```
Archipiélago ──▶ Mundo 2.5D de la isla ──▶ Lugar (nivel / jefe / vuelo) ──▶ Resultados
     ▲                 │   ▲   (caminar, hablar,                     │
     │                 │   │    cristales, objetivo)                 │
     └──── muelle ─────┘   └──────────── vuelves frente al lugar ◀───┘
```

Una partida nueva empieza en la **Isla Médula** (tutorial): clases cortas que enseñan cada control con un cartel, un ejercicio y una barrera que se abre al conseguirlo, como el tutorial de Cuphead. El examen final es ya un nivel real.

- **Corto plazo (1–3 min):** superar un nivel o un jefe.
- **Medio plazo (una sesión):** limpiar una isla, encontrar sus cristales, abrir su Coliseo del Boss Rush.
- **Largo plazo:** las 4 islas, las 12 skins con sus EX, el mundo secreto COVID-19 y la enciclopedia completa.

## 4. Arquitectura

```
js/core      Motor: bucle, escenas, entrada, guardado, audio, partículas
js/art       Primitivas de dibujo rubber hose (sin imágenes)
js/data      DATOS: skins, mundo (islas/etapas/órganos), anatomía   ◀── aquí se amplía el juego
js/game      Reglas de juego: jugador, enemigos, jefes, EX, generador de niveles, vuelo
js/scenes    Pantallas: título, archipiélago, mundo 2.5D, menús, resultados
```

Principios:

1. **Data-driven.** Los niveles, mundos 2.5D, mapas y fichas se generan a partir de los datos de `js/data`. Una etapa nueva no necesita dibujar mapas.
2. **Escenas independientes.** Cada pantalla es una clase con `enter / update / draw / onPointer`, y se cambia con `CB.Engine.go(() => new Escena())`.
3. **Determinismo por semilla.** Cada nivel y cada isla se generan con una semilla tomada de su id: siempre se ven iguales, y los cambios no rompen partidas guardadas.
4. **Guardado tolerante.** `Save.merge` rellena los campos nuevos, así que las versiones nuevas leen partidas viejas (y los códigos exportados).
5. **Pruebas.** `tests/run-tests.js` juega partidas reales en Chrome. Ninguna función nueva entra sin su prueba.

## 5. Cómo ampliar el juego

### Añadir una enfermedad (nivel)
En `js/data/world.js`, dentro de la isla:
```js
L('i2l13', 'Nombre', 'viral', 'pulmon', 'Agente causal', 'Explicación breve y correcta.')
```
y añade su id al `order` de la isla. El generador crea el nivel con el escenario del órgano y enemigos de la categoría, y el mundo 2.5D le levanta una casita en el órgano correspondiente, con su camino.

### Añadir una ruta de avioncito
`F('f13', 'Nombre', 'artery' | 'vein' | 'capillary' | 'lymph', categoría, 'g13', 'info', órganoDelMapa)` + un jefe en `CB.FLIGHT_BOSSES.g13`. Aparece como hangar en la isla.

### Añadir un jefe
Un objeto en `CB.BOSSES` con `phases`, `ai` (generador con `yield segundos`) y las ayudas de `CB.BossKit` (fan, ring, rain, homing, beam…). Después se pone su id en `bosses` y en `order` de la isla.

### Añadir una isla (persona)
Un objeto nuevo en `CB.ISLANDS` (`person, age, story, col, levels, flights, bosses, order`). Se crean solos su mundo 2.5D (el tamaño del cuerpo crece con el número de etapas), los habitantes, los cristales, el minimapa y la red de caminos.

### Añadir un ejercicio al tutorial
Una entrada en `STATIONS` de `js/game/tutorial.js` (ancho, cartel con `{jump}`, `{dash}`… que se cambian solos por el botón del dispositivo, `build` del terreno y `check` de la condición) y su nombre en la lista `stations` de una clase en `js/data/tutorial.js`. La barrera, el cartel, la lista de ejercicios y el «¡MUY BIEN!» aparecen solos.

### La enciclopedia se completa sola
Cada entrada nueva (enfermedad, enemigo, jefe, célula u órgano) aparece en la enciclopedia con su vitrina 2.5D y su ficha técnica sin trabajo extra: la vitrina usa el mismo dibujo del juego y la ficha lee los datos. Para una célula nueva, añade sus datos reales en `CB.CELL_FACTS` (js/scenes/encyclopedia.js), su disparo en `CB.SHOTS` y sus ventajas/debilidades en `CB.MATCHUPS` (js/data/attacks.js). Un artículo nuevo de la Farmacia se añade en `CB.PHARMACY` (js/data/pharmacy.js) con su efecto en el juego y una frase de para qué sirve el medicamento de verdad (sin dosis ni consejos de uso).

### Añadir un Run and Save
En la isla, dentro de `saves`: `RS('rs5', 'Run and Save: …', categoría, órgano, idDelPersonaje, 'Nombre del carcelero', 'historia')`, y su id en `order` (es opcional, no bloquea). Crea la skin con `unlock: { type: 'save', id: 'rs5' }` y su EX en `CB.EX_ATTACKS`. La ola, las jaulas, la torre del mapa y el rescate final salen solos.

### Añadir una skin
Una entrada en `CB.SKINS` (colores, sombrero, desbloqueo, `planeCol`) y su ataque EX en `CB.EX_ATTACKS`.

## 6. Hoja de ruta

| Fase | Contenido | Estado |
|---|---|---|
| 1.x | Run & Gun, 4 islas, 11 jefes, COVID-19, 12 skins y EX, vuelos, enciclopedia, Android | ✅ |
| **2.0** | **Islas como mundos 2.5D recorribles**, habitantes, cristales, objetivo y minimapa, documento de visión | ✅ |
| **2.1** | **Isla Médula: tutorial jugable** (5 clases con carteles y barreras, escuela de vuelo, examen final) | ✅ |
| **2.2** | **Enciclopedia con vitrina 2.5D animada y fichas técnicas** por apartado | ✅ |
| **2.3** | **Estilo caricaturesco configurable** (escenario que baila, caras, onomatopeyas, entorno que reacciona) y modo Sobrio | ✅ |
| **2.4** | **Pantalla de derrota estilo Cuphead**: retador con frase de reto, línea de avance con hitos, récord, estadísticas y consejo personalizado | ✅ |
| **2.5** | **Run and Save**: 4 niveles opcionales de correr y rescatar (ola de infección, jaulas, carcelero) y 4 personajes que solo se consiguen rescatándolos | ✅ |
| **2.5.1** | **Run and Save escalonados**: cada rescate trae todo lo del anterior y algo más (jaula dorada, aliados, candados, globos, esporas, acelerones, Puerta del Alcaide) | ✅ |
| **2.6** | **Ataques propios por personaje** (16 disparos distintos) y **ventajas/debilidades** según la enfermedad (+35 % / −25 %) | ✅ |
| **2.7** | **Farmacia**: tienda con 6 armas, 5 medallones y 3 súpers con nombres de medicamentos (y para qué sirven de verdad); edificio en cada isla | ✅ |
| **2.7.1** | **Impulso del parry**: el parry lanza más alto que un salto y más lejos si mantienes la dirección | ✅ |
| **2.7.2** | **Versión para PC** (Windows, .exe con Electron) además de la web y el APK | ✅ |
| **2.7.3** | **Joystick táctil libre** (sigue al pulgar, analógico) con opción Libre/Fijo | ✅ |
| **2.8** | **3 archivos de guardado** con guardado automático (como Cuphead) | ✅ |
| **2.9** | **Jefes y enemigos rediseñados** estilo Cuphead: volumen, contorno, caras, brazos, accesorios y animaciones por ataque y fase | ✅ |
| **2.9.1** | Los proyectiles atraviesan las plataformas flotantes | ✅ |
| **2.9.2** | Códigos canjeables desde Configuración (teléfono, tableta y PC) | ✅ |
| **2.9.3** | En pausa se ocultan los controles táctiles y vuelven al continuar | ✅ |
| **2.9.4** | Revisión general con bots: 6 arreglos (controles en móvil, pausa al girar/Alt+Tab, sonido en iOS, guardados dañados, memoria) | ✅ |
| **2.10.0** | Repaso académico: pregunta con retroalimentación tras cada enfermedad y examen de la isla tras cada jefe | ✅ |
| **2.11.0** | Profesor / estudiante con correo, puntaje que sube y baja, nota con la escala del profesor, códigos de clase y de nota | ✅ |
| **2.11.1** | Arreglo visual: tras un golpe el personaje parpadea semitransparente y nunca desaparece | ✅ |
| **2.11.2** | Táctil: el joystick no se va con el pulgar, cámara más centrada y botones semitransparentes | ✅ |
| **2.11.3** | Auditoría QA: correos, Excel seguro, salir de clase, borrar cuenta, diálogos en teléfono, puntaje negativo visible | ✅ |
| **2.11.4** | APK compatible con pantallas interactivas MAXHUB y OneScreen (WebView antiguos, 4K, táctil como ratón) | ✅ |
| **2.11.5** | Renderizado: calidad adaptable que sube y baja, más nitidez (hasta 3×), tinta de jefes ~35 % más barata | ✅ |
| **2.12.0** | Aula en vivo: el profesor ve en la Wi-Fi del aula quién está conectado, en qué nivel, puntaje y nota en vivo y última conexión | ✅ |
| **2.12.1** | Presentación cinematográfica de jefes (franjas, cámara, foco, tarjeta de película y sello) y arenas con planos de profundidad; guía de dirección visual | ✅ |
| **2.12.2** | Retratos de estudiante y profesor con la cara despejada (pose de reposo, birrete en la cabeza, mochila a la espalda); misma pose en portada, repaso y victoria; el mando bloqueado en un iframe ya no detiene el juego | ✅ |
| 2.12 | Misiones secundarias de los habitantes (escoltar glóbulos rojos, encontrar anticuerpos) | Próximo |
| 2.13 | Ciclo día/noche y estado de salud de la persona (fiebre, inflamación) que cambia la isla | Idea |
| 3.0 | Cooperativo local para dos jugadores (neutrófilo + macrófago) | Idea |
| 3.x | Islas nuevas: infancia (vacunas), embarazo, deportista, adulto mayor | Idea |

## 7. Reglas que no se rompen

- No enseñar información médica falsa; ante la duda, simplificar.
- Las enfermedades graves se tratan con respeto: el humor está en las células, nunca en las personas enfermas.
- Cada versión conserva lo anterior y pasa las pruebas antes de publicarse.
