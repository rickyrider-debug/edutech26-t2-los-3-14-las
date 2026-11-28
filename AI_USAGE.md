# Uso de inteligencia artificial

| Herramienta | Para qué la usamos | Cómo verificamos |
|---|---|---|
| Claude (Anthropic), vía Claude Code | Leer la guía y la rúbrica; generar el workflow 01 de n8n, el módulo de quiz y la estructura y el borrador de la documentación | Probamos el webhook con casos de 100 % y 33 % y revisamos las respuestas; el equipo revisa y edita todo el contenido |
| Claude (Anthropic) | Programar el juego CELLBOUND (`juego/`): escenas, arte por código, cuentas, notas, Aula en vivo, APK y versión de PC, y sus pruebas automáticas | Pruebas automáticas en `juego/tests/` y revisión del equipo; no se probó todavía en dispositivos reales del aula |
| Claude (Anthropic), vía claude.ai | Integrar el examen de cada isla del juego con n8n (`juego/js/core/n8n.js`), optimizar el juego para Android de gama media (v2.12.3), revisar el repositorio, el pitch y la entrega frente a la guía y la rúbrica | Probamos de punta a punta el juego → n8n → correo con EST-127 al 33 % y revisamos que no hubiera claves ni correos personales en el repo |
| Perplexity | Buscar evidencia sobre distracción digital y aprendizaje basado en juegos | Solo citamos datos con fuente oficial verificable (PISA 2022 / OCDE) |
| ChatGPT (OpenAI) | Consultas de apoyo durante el evento | El equipo revisó las respuestas antes de usarlas |
| Gemini (Google) | Consultas de apoyo durante el evento | El equipo revisó las respuestas antes de usarlas |

### Quién usó cada herramienta
| Integrante | Herramientas |
|---|---|
| Ricardo Yela (@rickyrider-debug) | Claude, ChatGPT, Perplexity |
| Emilio Paredes (@Paredesc-ops) | Claude Code, Perplexity, Gemini |
| Esteban Benavides (@polllitopo) | Claude, ChatGPT, Perplexity |

**Criterio:** la IA se usó como asistente de desarrollo y de redacción. Las decisiones de producto (problema, usuario, alcance) y la validación con el docente son del equipo. Las preguntas del quiz deben ser revisadas por un docente de Ciencias antes de usarse con estudiantes.
