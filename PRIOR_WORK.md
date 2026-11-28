# Trabajo previo (no escrito durante el evento)

## Juego CELLBOUND: The Microscopic Battle
- **Qué es:** un juego 2D de acción y plataformas en HTML5/Canvas, desarrollado por integrantes del equipo **antes** del hackathon. El jugador es un neutrófilo (glóbulo blanco) que combate patógenos. Tiene 4 islas, un mundo COVID-19 y una enciclopedia.
- **Cómo se usa aquí:** solo como **entorno** donde se integra el sistema construido en el evento. El juego no es el entregable del hackathon.
- **Estado:** el código del juego se incluye en este repo, en la carpeta [`juego/`](juego/) (versión 2.12.3), junto con el APK para Android en `juego/descargas/` (ese APK es todavía la versión 2.12.0). El 28 de noviembre, durante el evento, se añadieron con Claude la 2.12.1 (presentación de jefes y arenas con profundidad) y la 2.12.2 (retratos del inicio con la cara despejada). El historial de versiones está en [`juego/docs/VISION.md`](juego/docs/VISION.md).
- **Antes del evento:** hasta la versión 2.12.0 (la del APK en `juego/descargas/`).
- **Durante el evento (28 nov):** las versiones 2.12.1 y 2.12.2 (descritas arriba), la conexión con n8n (2.13) y la 2.12.3, que optimiza el juego para Android de gama media (modo «Gama media (30 FPS)» con resolución adaptativa).

## Construido durante el evento (27 y 28 de noviembre de 2026)
- Módulo de micro-evaluación y banco de preguntas (`src/cellbound-quiz.js`, `src/prueba-quiz.html`).
- Workflows de n8n (`n8n/`): recepción de resultados, dificultad adaptativa y alerta al docente.
- Integración con el dataset sintético, y documentación.
- Conexión del examen de cada isla del juego con n8n (`juego/js/core/n8n.js`): envío del resultado (solo el código EST-###), dificultad adaptativa de la siguiente isla y alerta al docente.
- Optimización del juego para Android de gama media (v2.12.3: `juego/js/core/engine.js`, `juego/js/main.js`, `juego/js/scenes/settings.js`).

## Herramientas de terceros
- [n8n](https://n8n.io), bajo su licencia correspondiente.
