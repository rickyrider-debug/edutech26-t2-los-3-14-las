# Trabajo previo (no escrito durante el evento)

## Juego CELLBOUND: The Microscopic Battle
- **Qué es:** un juego 2D de acción y plataformas en HTML5/Canvas, desarrollado por integrantes del equipo **antes** del hackathon. El jugador es un neutrófilo (glóbulo blanco) que combate patógenos. Tiene 4 islas, un mundo COVID-19 y una enciclopedia.
- **Cómo se usa aquí:** solo como **entorno** donde se integra el sistema construido en el evento. El juego no es el entregable del hackathon.
- **Estado:** el código del juego se incluye en este repo, en la carpeta [`juego/`](juego/) (versión 2.12.2), junto con el APK para Android en `juego/descargas/` (ese APK es todavía la versión 2.12.0). El 28 de noviembre, durante el evento, se añadieron con Claude la 2.12.1 (presentación de jefes y arenas con profundidad) y la 2.12.2 (retratos del inicio con la cara despejada). El historial de versiones está en [`juego/docs/VISION.md`](juego/docs/VISION.md).
- [PENDIENTE: el equipo debe indicar qué versiones del juego se hicieron antes del evento y cuáles durante el 27 y 28 de noviembre.]

## Construido durante el evento (27 y 28 de noviembre de 2026)
- Módulo de micro-evaluación y banco de preguntas (`src/cellbound-quiz.js`, `src/prueba-quiz.html`).
- Workflows de n8n (`n8n/`): recepción de resultados, dificultad adaptativa y alerta al docente.
- Integración con el dataset sintético, y documentación.

## Herramientas de terceros
- [n8n](https://n8n.io), bajo su licencia correspondiente.
