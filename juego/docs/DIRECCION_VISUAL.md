# Dirección visual de CELLBOUND (guía corta)

Guía para que cada mejora visual se vea igual y no rompa la lectura del combate. Se aplicó por primera vez en la **v2.12.1** (arenas y presentación de jefes, `js/art/stage.js`).

## Principios

1. **El plano de juego manda.** Protagonista, jefe, enemigos, proyectiles, plataformas y peligros van siempre a todo color y con tinta plena. Las luces, sombras y bambalinas nuevas se dibujan **detrás** de ese plano. Encima de él solo pueden ir el HUD, el techo que ya existía y el filtro de película, que es opcional.
2. **Más claridad, no más efectos.** Cada efecto debe mejorar la jerarquía (qué mirar primero) o la profundidad. Si no lo hace, se quita.
3. **Identidad propia.** Dibujo animado de los años 30 con trazo de goma, humor en las células y nunca en las personas enfermas. No se copian personajes, logos ni escenarios de otros juegos.

## Paleta

| Uso | Color |
|---|---|
| Tinta (contornos) | `#1a1008` |
| Papel y crema (paneles) | `#f6ead0`, `#fff6e0` |
| Títulos dorados / esquinas art déco | `#ffd84a` / `#d9a441` |
| Alerta, sello, peligro | `#c8322b` (siempre con texto o forma, nunca solo el color) |
| Placa de cine (tarjeta del jefe) | `#22160c` con marco crema `#efdcb4` |
| Escenario de cada órgano | `CB.THEMES` en `js/game/levelgen.js` (cielo, lejano, medio, suelo, borde) |

En las arenas, el telón de fondo se oscurece arriba y junto al suelo con el color del suelo de cada órgano mezclado con tinta (hasta un 42 %), nunca con negro puro.

## Planos y paralaje

| Plano | Factor | Qué contiene |
|---|---|---|
| Fondo | 0,35 | cielo, decorado lejano y medio, rayos de luz, sombra en lo alto del telón y halo del jefe (órganos oscuros) |
| Intermedio | 0,7 | sombra de contacto con el suelo y bambalinas de tejido (solo en arenas de jefe) |
| Juego | 1 | todo lo que colisiona o hace daño |
| Techo | 1,25 | siluetas que cuelgan (`CB.drawForeground`) |
| HUD | 0 | vida, cartas, barra del jefe y textos |

En las arenas la cámara está fija. El paralaje solo se ve en el acercamiento de la presentación, que se ancla al suelo para que el suelo no se mueva.

## Línea, texto y movimiento

- **Línea:** el plano de juego usa tinta plena de 3 a 4 px y el fondo y las bambalinas tinta al 60 % de 3 px, para que no parezcan paredes.
- **Tipografía:** Rye para nombres y títulos, Lilita One para el resto. Tamaños mínimos sobre el lienzo de 960×540: 15 px para texto de lectura y 13 px solo para datos secundarios (en un teléfono de 740 px de ancho, 13 px se ve como unos 10 px).
- **Movimiento:** el fondo se mueve lento (vaivén de 5 px como máximo y unos 9 s por ciclo). La cámara solo se acerca en presentaciones (hasta +6,5 %). El temblor llega como máximo a 4 px durante 0,15 s. No hay destellos ni parpadeos rápidos nuevos.
- **Accesibilidad:** con «Menos movimiento» (estilo Sobrio) no hay vaivén, acercamiento ni temblor, y la tarjeta, el sello y las franjas aparecen con un fundido. La opción «Temblor de cámara» se sigue respetando.

## Tiempos

- **Iris entre pantallas** (ya existía): 0,42 s para cerrar, 0,12 s de espera y 0,42 s para abrir.
- **Presentación de jefe:** dura 2,4 s, igual que antes.
  - Las franjas de cine entran en 0,32 s y salen entre 2,02 y 2,38 s.
  - La tarjeta aparece entre 0,16 y 0,50 s.
  - El foco sobre el jefe se abre entre 0,85 y 1,45 s.
  - El sello cae entre 1,40 y 1,56 s, y suena al golpear.

## Rendimiento y calidad

- **No crear cada fotograma** lienzos, patrones ni gradientes grandes. En `stage.js` el halo (un lienzo de 128×128) y los degradados de sombra se crean una sola vez por arena.
- **Evitar capas de pantalla completa** con transparencia: sin tarjeta gráfica cuestan varios milisegundos. Una viñeta de pantalla completa costaba unos 6 ms por fotograma y se sustituyó por franjas y bambalinas, que dejan el coste en 2 ms o menos.
- **Sin filtros CSS ni `ctx.filter`** en efectos nuevos: los WebView antiguos (Chrome 55) no los tienen.
- **Calidad baja o equipo lento** (`CB.Art.hiQ()` falso): se quitan halo, sombras, bambalinas, acercamiento y foco. La escena sigue completa y legible: quedan las franjas, la tarjeta y el sello.

## Límites reales

Canvas 2D sin WebGL, un solo lienzo de 960×540 con resolución adaptable de 1× a 3×, APK con WebView desde Chrome 55 y nada de recursos descargados. «3D» significa aquí volumen dibujado y planos 2,5D, no mallas.
