# Datos

- **Origen:** dataset ficticio oficial del hackathon (`dataset-ficticio-colegio.zip`), entregado por la mesa técnica: un colegio imaginario con 240 estudiantes de 8.º EGB a 3.º BGU (dos paralelos por curso), año lectivo 2025-2026, régimen Sierra, con corte de datos en enero de 2026.
- **Confirmación:** todos los datos son **100 % sintéticos**. Fueron generados por un programa con una semilla fija y no corresponden a ninguna persona real, aunque los nombres parezcan comunes. Licencia: dominio público (CC0). No se usan datos reales de estudiantes, familias ni docentes.
- **Datos de prueba propios:** los resultados de quiz que se envían en las pruebas usan códigos `EST-###` inventados.

## Archivos en `data/dataset/`

| Archivo | Filas | Una fila es | Columnas principales |
|---|---|---|---|
| `estudiantes.csv` | 240 | un estudiante | `codigo` (EST-###, clave), `nombre_ficticio`, `curso`, `paralelo` (A/B), `anio_nacimiento`, `genero`, `necesidad_educativa`, `beca_porcentaje`, `representante_codigo` (REP-###), `fecha_ingreso` |
| `asistencia.csv` | 18 480 | un estudiante en un día lectivo (sep–dic 2025) | `codigo_estudiante`, `fecha`, `estado` (presente, atraso, falta_justificada, falta_injustificada) |
| `notas.csv` | 10 080 | una nota parcial de una materia | `codigo_estudiante`, `anio_lectivo`, `quimestre` (1–2), `parcial` (1–3), `materia`, `nota` (0 a 10; 7 es la mínima para aprobar) |
| `pensiones.csv` | 2 400 | la pensión de un mes | `codigo_estudiante`, `mes`, `valor` (USD, beca aplicada sobre 185), `estado` (pagado, vencido, por_vencer), `fecha_pago` |
| `horarios.csv` | 420 | un bloque de clase de un curso y paralelo | `curso`, `paralelo`, `dia`, `hora_inicio`, `hora_fin`, `materia`, `docente_codigo` |
| `docentes.csv` | 14 | un docente | `codigo` (DOC-##), `nombre_ficticio`, `materia_principal` |
| `README.md` | — | diccionario de datos original del dataset | — |

Materias en `notas.csv`: Matemática, Lengua y Literatura, **Ciencias Naturales**, Estudios Sociales, Inglés, Educación Física y Educación Cultural y Artística.

## Cómo lo usamos

- `src/analisis/riesgo_ciencias.py` cruza `notas.csv` (Ciencias Naturales) con `asistencia.csv` y guarda el resultado en `data/resultados/riesgo_ciencias.csv`.
- Los resultados solo muestran códigos `EST-###`; no publicamos el `nombre_ficticio` en las salidas, para mantener la misma práctica de privacidad que usaríamos con datos reales.
