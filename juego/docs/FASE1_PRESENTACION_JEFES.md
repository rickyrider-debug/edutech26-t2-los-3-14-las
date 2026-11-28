# Fase 1 · Presentación de jefes y arenas con profundidad (v2.12.1)

## Alcance

**Escena elegida:** la arena de jefe y su presentación. La usan los 11 jefes, el Boss Rush y el jefe del mundo COVID-19. Se eligió porque la cámara de las arenas está fija (`camX = 0`): el paralaje existente no se veía y el fondo quedaba plano detrás del jefe.

**Qué cambió:**
- **Arena:** sombra arriba y junto al suelo del telón de fondo, bambalinas de tejido a los lados y halo detrás del jefe en los órganos oscuros. Todo va detrás del plano de juego.
- **Presentación (2,4 s, igual que antes):**
  - franjas de cine;
  - acercamiento de cámara anclado al suelo, con paralaje por capas;
  - foco sobre el jefe;
  - tarjeta de película antigua con isla, órgano, categoría (color y texto), nombre, título y frase, colocada en el hueco que deja libre el jefe;
  - sello «¡A DESINFECTAR!»;
  - dos sonidos sintetizados: un golpe de orquesta y un sello.
- **Tarjeta de ventaja o desventaja:** ahora sale al empezar el combate, con sus 5,5 s completos.

**Qué no cambió:** colisiones, IA y tiempos de los jefes, balance, progresión, guardado, cuentas, Aula en vivo, controles y duración de la presentación.

## Archivos

| Archivo | Cambio |
|---|---|
| `js/art/stage.js` | nuevo: `CB.Stage` (plan de encuadre, planos de la arena, presentación y sonidos) |
| `js/game/level.js` | `draw()` dibuja por planos; `updateIntro()` lanza los sonidos; HUD de la presentación |
| `js/core/audio.js` | efectos `sting` y `stamp` |
| `index.html` y `sw.js` | cargan y guardan `stage.js` sin conexión (caché `cellbound-v2.12.1`) |
| `js/main.js` y `android/AndroidManifest.xml` | versión 2.12.1 (versionCode 36) |
| `docs/DIRECCION_VISUAL.md` | guía visual corta |

## Comprobaciones realizadas

Todas en Chrome sin interfaz, en la nube y sin tarjeta gráfica:

- `node tests/run-tests.js` → **267/267** antes del cambio y **267/267** después, sin errores de JavaScript.
- `node tests/fuzz.js chrome b bosses` → **33/33** combates de jefe con bots, distintas células y 0 errores de página. Con la parte `pharm`, que incluye el Boss Rush, → **40/40**.
- **Capturas** de 6 jefes (b1, b3, b5, b7, b9 y b11) en tres momentos: tarjeta, sello y combate. También con calidad baja, con estilo Sobrio y en un tamaño de teléfono (740×360). La tarjeta no tapa al jefe en ninguno.
- **Sintaxis:** `stage.js` es ES2017 tal cual y, tras esbuild `--target=chrome55`, `stage.js`, `level.js` y `audio.js` pasan acorn en ES2017, que es la misma comprobación de `android/build-apk.sh`.
- **Coste de dibujo** en ms por fotograma, a resolución 1,33×:

  | Jefe | Combate antes → ahora | Presentación antes → ahora |
  |---|---|---|
  | b1 | 31,2 → 32,1 | 30,4 → 34,8 |
  | b5 | 32,6 → 34,7 | 33,7 → 37,6 |
  | b11 | 41,4 → 40,7 | 39,8 → 41,4 |

  Las diferencias de alrededor de 1 ms están dentro del ruido de la medición. Una primera versión con viñeta de pantalla completa costaba unos 6 ms más y se descartó.

## Limitaciones

- **No se probó en dispositivos reales** (teléfono, MAXHUB, PC con Electron) ni con mando físico. Hay que revisar a mano en el APK:
  - la entrada de un jefe;
  - la pausa durante la presentación;
  - calidad baja;
  - el estilo Sobrio.
- **Los sonidos nuevos no se escucharon:** el navegador de pruebas no tiene audio. Su volumen es parecido al de `roar` y `ready`.
- **El APK de `descargas/` no se recompiló** (sigue en 2.12.0): hace falta el SDK de Android. Lo mismo con el ZIP de PC.
- **La presentación no se puede saltar**, igual que antes: dura lo mismo (2,4 s) y el jugador ya estaba quieto durante ella.

## Siguiente fase propuesta (Fase 2)

1. Llevar las bambalinas y las sombras a 2 o 3 niveles normales y comparar el coste. En esos niveles la cámara sí se mueve y el paralaje ya funciona.
2. Cachear los degradados que `CB.drawBackground` crea en cada fotograma (cielo, neblina y rayos). Es la mejora de rendimiento más clara que se vio en la auditoría.
3. Usar el mismo lenguaje en los cambios de fase y en el K.O. del jefe, atado a los eventos que ya existen (`setPose('phase')`, `onBossDefeated`).
