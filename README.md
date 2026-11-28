# CELLBOUND Alerta · Detección temprana en Ciencias

**Hackathon EduTech Eight Academy by n8n 2026 · Track T1 · Problemáticas de la educación**

> Detectamos **qué estudiante no entendió qué tema de Ciencias antes del examen**, con micro-evaluaciones dentro de un juego que a los estudiantes ya les gusta jugar, y avisamos al docente de forma automática con n8n.

## 1. Problema

En Ciencias Naturales (cuerpo humano, células, sistema inmune) los contenidos son abstractos y se aprenden de memoria. Hoy el docente se entera de que un estudiante no entendió un tema **recién cuando reprueba el examen**. Para entonces ya no hay tiempo de reforzar, y el estudiante se desmotiva.

Al mismo tiempo, la atención de los estudiantes se va a los juegos y a las pantallas. En PISA 2022 (OCDE), cerca de **3 de cada 10 estudiantes** dijeron distraerse con dispositivos digitales en la mayoría o en todas sus clases de matemáticas. En lugar de competir contra el juego, lo usamos como un instrumento de evaluación formativa: sesiones cortas, guiadas por el docente y con objetivos del currículo.

## 2. Usuario

- **Usuario principal:** docente de Ciencias Naturales de 8.º a 10.º de EGB, que necesita saber a tiempo quién necesita refuerzo y en qué tema.
- **Usuario secundario:** el estudiante, que practica jugando y recibe una dificultad ajustada a su nivel.

## 3. Evidencia de campo

### Entrevista
- **Persona entrevistada:** docente de Ciencias Naturales de [8.º/9.º/10.º] EGB (código `DOC-01`, sin nombre por privacidad)
- **Fecha y medio:** 27 de noviembre de 2026, [WhatsApp / llamada / presencial]

| Pregunta | Respuesta (resumen) |
|---|---|
| ¿Cómo sabe hoy qué estudiante no entendió un tema antes del examen? | [respuesta] |
| ¿Cuánto tarda en detectarlo y qué hace cuando lo detecta? | [respuesta] |
| Si recibiera una alerta automática por estudiante y tema, ¿la usaría? ¿Por qué medio? | [respuesta] |

**Hallazgos**
- [hallazgo 1]
- [hallazgo 2]
- **Decisión de diseño:** la alerta se envía por [medio que eligió el docente] porque [razón].

### Dato de contexto
- PISA 2022 (OCDE): cerca de 3 de cada 10 estudiantes se distraen con dispositivos digitales en la mayoría o en todas sus clases de matemáticas.

## 4. Solución

1. El estudiante juega una isla en una sesión corta (10 a 15 minutos), dentro de la clase.
2. Al terminar la isla responde una **micro-evaluación** de 3 preguntas sobre el tema (neutrófilos, bacterias, virus y vacunas, sangre, COVID-19).
3. El resultado llega a un **workflow de n8n**, que:
   - calcula el desempeño;
   - le responde al juego con la **dificultad del siguiente nivel** (fácil, normal o difícil): adaptación inmediata;
   - si el desempeño es menor al 50 %, genera una **alerta al docente** con el estudiante, el tema y una recomendación.
4. *(En construcción)* Un segundo workflow cruza los resultados con las **notas y la asistencia del dataset sintético** para priorizar a los estudiantes en riesgo.

### Lo que NO resolvemos
No reemplazamos al docente ni al examen, y no diagnosticamos causas emocionales o familiares. Solo damos una señal temprana y accionable por tema.

## 5. Arquitectura

![Arquitectura](docs/arquitectura.png)

```mermaid
flowchart LR
  E[Estudiante juega una isla] --> Q[Micro-evaluación<br/>src/cellbound-quiz.js]
  Q -- POST JSON --> W[n8n Webhook<br/>/cellbound-resultado]
  W --> C[Calcular desempeño]
  C --> R[Responder al juego:<br/>siguiente dificultad]
  C --> I{¿< 50 %?}
  I -- sí --> A[Alerta al docente<br/>estudiante + tema]
  D[(Dataset sintético<br/>notas y asistencia)] -.-> X[Workflow 02: priorizar riesgo]
  C -.-> X
```

**Qué verifica la automatización, sus límites y qué pasa si falla:**
- Verifica el porcentaje de aciertos por tema y por estudiante. Con 3 preguntas el resultado es una **señal**, no un diagnóstico: el docente decide qué hacer.
- Si n8n no responde, el juego continúa en dificultad "normal" (la lógica de respaldo está en `enviar()` de `src/cellbound-quiz.js`), así el estudiante nunca queda bloqueado.

## 6. Cómo correrlo

**Requisitos:** Node.js 20 o superior, y un navegador.

```bash
# 1. Levantar n8n local
npx n8n            # o: npm i -g n8n && n8n start
# 2. Abrir http://localhost:5678, crear la cuenta de dueño
# 3. Importar n8n/01-resultados-quiz.json (menú ⋯ → Import from File) y publicarlo (Publish / Active)
# 4. Abrir src/prueba-quiz.html en el navegador → "Terminar isla → abrir quiz"
```

Prueba directa del webhook:
```bash
curl -X POST http://localhost:5678/webhook/cellbound-resultado \
  -H "Content-Type: application/json" \
  -d '{"estudiante":"EST-045","isla":2,"tema":"bacterias","quiz_correctas":1,"quiz_total":3,"muertes":9}'
# → {"ok":true,"estudiante":"EST-045","porcentaje":33,"en_riesgo":true,"siguiente_dificultad":"facil"}
```

La URL del webhook se configura en `CONFIG.webhook` de `src/cellbound-quiz.js` (ver `.env.example`).

## 7. Datos y privacidad

- Solo usamos el **dataset sintético** del hackathon (ver [`data/README.md`](data/README.md)). Los estudiantes se identifican con códigos `EST-###`.
- **En una implementación real con menores de edad:** solo códigos de estudiante, sin nombres en el juego; los datos se guardan en la institución (n8n autoalojado); el acceso es solo para el docente del curso; se conservan durante el período lectivo; y se pide consentimiento del representante legal.

## 8. Viabilidad

- **Quién lo usa:** el docente de Ciencias, en clase, desde los dispositivos del laboratorio o de los estudiantes.
- **Costo:** n8n autoalojado (gratuito) en un servidor de la institución, y el juego web (gratuito).
- **Siguiente paso:** un piloto de 2 semanas con un paralelo de 8.º EGB, para comparar las alertas con los resultados del examen.

## 9. Equipo

| Rol | Integrante | Usuario de GitHub |
|---|---|---|
| Producto | [nombre] | @[usuario] |
| Construcción | [nombre] | @[usuario] |
| Automatización | [nombre] | @[usuario] |
| Datos e IA | [nombre] | @[usuario] |
| Pitch | [nombre] | @[usuario] |

Una persona puede tener más de un rol, pero cada rol necesita un dueño.

## 10. Trabajo previo y uso de IA

Ver [`PRIOR_WORK.md`](PRIOR_WORK.md) y [`AI_USAGE.md`](AI_USAGE.md).
