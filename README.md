# CELLBOUND Alerta · Detección temprana en Ciencias

**Hackathon EduTech Eight Academy by n8n 2026 · Track T2 · Infraestructura y mejora de sistemas educativos estudiantiles**

> Convertimos la práctica digital diaria del estudiante en **analítica de aprendizaje por tema**, con micro-evaluaciones, dificultad adaptativa y alertas automáticas en n8n, para que el docente sepa **quién no entendió qué tema antes del examen**.

### Por qué es T2 (infraestructura y sistemas estudiantiles)
El T2 pregunta: *¿qué sistema usa el estudiante a diario y cómo lo hacemos más útil, abierto y confiable?* Nuestra respuesta corresponde al reto de ejemplo **"Analítica de aprendizaje"**:
- **Más útil:** cada sesión de práctica genera datos por estudiante y por tema, y el sistema ajusta la dificultad en el momento.
- **Abierto:** los resultados viajan en JSON simple por un webhook. Cualquier front-end (el juego, una página web o una LMS) puede enviarlos, y los workflows de n8n son exportables y están en este repo.
- **Confiable:** si n8n falla, el estudiante sigue practicando con la dificultad por defecto. Solo se usan códigos `EST-###`, el acceso es solo para el docente y no hay rankings públicos.

## 1. Problema

En Ciencias Naturales los contenidos son abstractos (células, sistema inmune, genética, química). Las herramientas digitales que usa el estudiante para practicar **no le devuelven información al docente**, que se entera de que alguien no entendió un tema **varios días o hasta una semana después**, muchas veces recién en la evaluación. Además, los estudiantes con dudas no preguntan en clase por vergüenza (ver la entrevista en la sección 3).

Al mismo tiempo, la atención de los estudiantes se va a los juegos y a las pantallas. En PISA 2022 (OCDE), cerca de **3 de cada 10 estudiantes** dijeron distraerse con dispositivos digitales en la mayoría o en todas sus clases de matemáticas. En lugar de competir contra eso, convertimos ese tiempo de pantalla en práctica guiada que **produce datos útiles para el docente**.

## 2. Usuario

- **Usuario principal:** docente de Ciencias Naturales de básica superior y bachillerato (25 a 35 estudiantes por paralelo), que necesita saber a tiempo quién necesita refuerzo y en qué tema.
- **Usuario secundario:** el estudiante, que practica jugando y recibe una dificultad ajustada a su nivel.

## 3. Evidencia de campo

### Entrevista
- **Persona entrevistada:** docente de Ciencias Naturales de básica superior y bachillerato, con 25 a 35 estudiantes por paralelo (código `DOC-01`, sin nombre por privacidad)
- **Fecha y medio:** 27 de noviembre de 2026, WhatsApp

| Pregunta | Respuesta (resumen) |
|---|---|
| ¿Cómo detecta hoy que un estudiante no entendió un tema? | Con preguntas en clase, actividades individuales, tareas y pequeñas evaluaciones. |
| ¿Cuánto tarda y qué hace? | A veces en la misma clase, pero otras veces **varios días o hasta una semana**. Entonces vuelve a explicar, usa otros ejemplos y envía refuerzo. |
| ¿Qué temas cuestan más? | Los conceptos abstractos: genética, química, física y resolución de problemas. |
| ¿Los estudiantes preguntan? | **Muchos se quedan callados por vergüenza o miedo a equivocarse**; algunos siguen sin entender. |
| ¿Recuerda un caso detectado tarde? | Sí: estudiantes que parecían entender, pero fallaban en el trabajo individual por **vacíos de temas anteriores**. |
| ¿Usaría una alerta automática? ¿Por dónde? | Sí, porque permitiría actuar **antes de las evaluaciones**. Prefiere correo institucional o una plataforma educativa; WhatsApp solo si se cuida la privacidad. |
| ¿Qué debe traer la alerta? | Código del estudiante, tema, % de aciertos, errores frecuentes y una actividad de refuerzo recomendada. |
| ¿Cada cuánto? | **Un resumen diario**, más alertas inmediatas solo cuando la dificultad es importante. |
| ¿Usaría un juego de 10 a 15 min? | Sí, motiva. Le preocupa que **se vuelva una competencia por puntos y no aprendizaje**, y que todos puedan participar. |
| ¿Qué necesita para adoptarlo? | Internet, dispositivos, que sea sencillo y funcione en los equipos del colegio. Lo aprueban el rector, el vicerrector o la coordinación académica, y se informa a los representantes. |
| ¿Qué haría que lo abandone? | Fallas frecuentes, mucha configuración, no ver mejoras o que **genere más trabajo del que ahorra**. |
| Privacidad | Datos protegidos, acceso solo para docentes autorizados, sin resultados individuales públicos, autorización institucional y cumplimiento de la LOPDP. |

### Hallazgos
1. **El docente se entera tarde:** puede pasar hasta una semana, y los estudiantes con dudas no las dicen en clase.
2. **La alerta tiene valor** si llega antes de la evaluación, por tema y con una recomendación.
3. **No debe sumar trabajo:** es la principal razón por la que abandonaría la herramienta.
4. **Riesgo del juego:** que premie puntos y no aprendizaje.

### Decisiones de diseño que tomamos por la entrevista
- La alerta se envía por **correo institucional** (no WhatsApp, por privacidad), con código del estudiante, tema, % de aciertos y una actividad de refuerzo.
- **Dos niveles:** alerta inmediata si el desempeño es menor al 50 %, y resumen diario del curso.
- La dificultad adaptativa y el quiz están ligados al **tema del currículo**, no a ganar puntos: el quiz pesa más que el puntaje del juego.
- Solo códigos `EST-###`, acceso solo para el docente del curso y sin rankings públicos.

### Dato de contexto
- PISA 2022 (OCDE): cerca de 3 de cada 10 estudiantes se distraen con dispositivos digitales en la mayoría o en todas sus clases de matemáticas.

### Evidencia con datos (dataset sintético)
Cruzamos las notas de **Ciencias Naturales** con la asistencia (sep–dic 2025) de los 240 estudiantes del dataset ficticio oficial ([`src/analisis/riesgo_ciencias.py`](src/analisis/riesgo_ciencias.py), detalle en [`data/resultados/riesgo_ciencias.csv`](data/resultados/riesgo_ciencias.csv)):
- **75 de 240 estudiantes (31 %)** tienen promedio bajo (< 7) en Ciencias Naturales.
- **La asistencia y las notas van juntas** (correlación r = 0,31): quienes asisten menos del 90 % de los días promedian **7,06**, frente a **7,75** de quienes asisten más; y el 43 % de ellos tiene promedio bajo, contra el 26 % del resto.
- **32 estudiantes** combinan promedio bajo y asistencia menor al 90 %: son los que el sistema debería priorizar primero (por ejemplo `EST-127`, `EST-178` y `EST-153`, con promedios de 4,65 a 5,12).

Son datos 100 % sintéticos: muestran que el cruce funciona y qué señal entregaría, no describen a un colegio real.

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

### Demo rápida (un solo comando, Windows)
Con n8n instalado, `.env` completo, el workflow publicado y la credencial SMTP configurada:
```powershell
powershell -ExecutionPolicy Bypass -File scripts\iniciar-demo.ps1
```
El script arranca **n8n** (cargando `.env`) y el **servidor del juego** en `http://localhost:8090` (si no estaban corriendo ya) y abre en Edge tres pestañas: el **juego** como `EST-127`, las **ejecuciones de n8n** (`/home/executions`) y **Gmail**, para ver la alerta llegar en vivo.

### Instalación paso a paso

```bash
# 1. Instalar n8n
npm i -g n8n
# 2. Variables de entorno: copiar el ejemplo y completar los correos
cp .env.example .env          # en Windows: copy .env.example .env
# 3. Levantar n8n cargando .env
powershell -ExecutionPolicy Bypass -File scripts/iniciar-n8n.ps1
#    (Linux/Mac: set -a; . ./.env; set +a; n8n start)
# 4. Abrir http://localhost:5678, crear la cuenta de dueño
# 5. Importar n8n/01-resultados-quiz.json (menú ⋯ → Import from File) y publicarlo (Publish / Active)
# 6. Abrir src/prueba-quiz.html en el navegador → "Terminar isla → abrir quiz"
```

### Configurar el correo de alerta
1. En `.env`, define `ALERTA_DOCENTE_EMAIL` (quién recibe) y `ALERTA_REMITENTE_EMAIL` (quién envía). Deja `N8N_BLOCK_ENV_ACCESS_IN_NODE=false` para que el workflow pueda leerlas, y reinicia n8n.
2. En n8n, abre el nodo **"Enviar correo al docente"** → *Credential* → *Create new* → **SMTP**:
   - Gmail: host `smtp.gmail.com`, puerto `465`, SSL/TLS activado, usuario = tu correo, contraseña = una **contraseña de aplicación** (Cuenta de Google → Seguridad → Verificación en 2 pasos → Contraseñas de aplicaciones).
   - Correo institucional: pide el host y el puerto SMTP a sistemas.
3. Guarda y vuelve a publicar el workflow. **Las credenciales viven solo en n8n, nunca en el repo.**

**Qué hace la alerta:** si el estudiante saca menos del 50 %, el workflow lee [`data/resultados/riesgo_ciencias.csv`](data/resultados/riesgo_ciencias.csv) (desde la URL raw de este repo). Si el estudiante tiene `riesgo_alto = True`, el asunto lleva **[PRIORIDAD ALTA]** y el mensaje incluye su promedio de Ciencias y su % de asistencia. Siempre agrega una **actividad de refuerzo** según el tema.
**Si algo falla:** si no se puede leer el CSV, la alerta sale sin prioridad; si el correo falla, el workflow no se rompe (*On Error → Continue*) y el juego igual recibe su respuesta.

Prueba directa del webhook:
```bash
curl -X POST http://localhost:5678/webhook/cellbound-resultado \
  -H "Content-Type: application/json" \
  -d '{"estudiante":"EST-127","isla":2,"tema":"bacterias","quiz_correctas":1,"quiz_total":3,"muertes":9}'
# → {"ok":true,"estudiante":"EST-127","porcentaje":33,"en_riesgo":true,"siguiente_dificultad":"facil"}
# y al docente le llega: "[PRIORIDAD ALTA] Alerta CELLBOUND: EST-127 necesita refuerzo en bacterias"
```

La URL del webhook se configura en `CONFIG.webhook` de `src/cellbound-quiz.js` (ver `.env.example`).

### Jugar CELLBOUND (carpeta [`juego/`](juego/))

El juego completo está en [`juego/`](juego/): es HTML5/Canvas puro, sin instalar nada.

- **En el navegador:** descarga o clona el repo y abre `juego/index.html`, o sírvelo con `npx serve juego`. Para jugarlo en línea, activa **GitHub Pages** en tu copia (Settings → Pages → rama `main`, carpeta `/`); el juego queda en `https://<usuario>.github.io/<repo>/juego/`.
- **Android, MAXHUB y OneScreen:** instala [`juego/descargas/CELLBOUND-v2.12.0.apk`](juego/descargas/CELLBOUND-v2.12.0.apk) (Android 5.0 o superior; hay que permitir "orígenes desconocidos").
- **PC Windows:** el ZIP pesa más de 100 MB y GitHub no lo acepta en el repo; para generarlo: `cd juego/pc && bash build-pc.sh` (necesita Node.js e internet).
- **Docente:** el juego tiene inicio de sesión con correo (estudiante o profesor con PIN), puntaje y nota según la escala que elija el profesor, y el panel **Aula en vivo**, donde ve en la Wi-Fi del aula quién está conectado, en qué nivel, su puntaje y nota y su última conexión (APK y PC; la versión web no puede).
- **Pruebas:** `cd juego && node tests/run-tests.js` (necesita Chrome y `puppeteer-core`). Detalles técnicos en [`juego/README.md`](juego/README.md).
- Para firmar tu propio APK, `juego/android/build-apk.sh` crea una clave nueva; la clave del equipo **no** está en el repo.

### Probar el juego en línea (sin instalar nada)
- **https://rickyrider-debug.github.io/edutech26-t2-los-3-14-las/** (es el mismo enlace del QR del pitch). Funciona en celular, iPad y laptop.
- En línea el juego **no está conectado a n8n**, porque n8n corre en la laptop del equipo. Al terminar el examen muestra "Sin conexión con el aula: sigues en dificultad normal", y así se ve que el juego no se bloquea si n8n falla. El flujo completo (juego → n8n → correo) se corre en local, como se explica abajo.

### Jugar con el juego conectado a n8n
1. Enciende n8n y verifica que el workflow "CELLBOUND - 01" esté **Published**.
2. Abre `juego/index.html?est=EST-127` en el navegador. Si n8n no está en `localhost:5678`, agrega `&webhook=<URL del webhook>`. Si no pones `est`, el juego pide el código EST-### la primera vez.
3. Juega una isla hasta el jefe. Al ganarle aparece el **Examen de la isla** (3 preguntas).
4. Al terminar el examen, el juego ([`juego/js/core/n8n.js`](juego/js/core/n8n.js)) envía a n8n `{estudiante, isla, tema, quiz_correctas, quiz_total}`. n8n responde la **dificultad de la siguiente isla** (fácil, normal o difícil) y, si el desempeño es menor al 50 %, envía la **alerta al docente**, con **PRIORIDAD ALTA** si el estudiante está en riesgo según el dataset.
5. Si n8n no responde, el juego sigue en dificultad normal: el estudiante nunca queda bloqueado.

Privacidad: el juego solo envía el código EST-###, nunca el nombre ni el correo del estudiante.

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
| Producto (capitán) | Esteban Benavides | @polllitopo |
| Pitch | Esteban Benavides | @polllitopo |
| Datos e IA | Emilio Paredes | @Paredesc-ops |
| Construcción | Ricardo Yela | @rickyrider-debug |
| Automatización | Ricardo Yela | @rickyrider-debug |

Una persona puede tener más de un rol, pero cada rol necesita un dueño.

## 10. Trabajo previo y uso de IA

Ver [`PRIOR_WORK.md`](PRIOR_WORK.md) y [`AI_USAGE.md`](AI_USAGE.md).
