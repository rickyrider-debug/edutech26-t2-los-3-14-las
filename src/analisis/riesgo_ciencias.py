"""Análisis de riesgo en Ciencias Naturales con notas y asistencia.

Usa solo el dataset sintético oficial del hackathon (data/dataset/).
No necesita librerías externas: solo Python 3.10 o superior.

Uso (desde la raíz del repo):
    python src/analisis/riesgo_ciencias.py

Qué calcula:
  1. Cuántos estudiantes tienen promedio bajo (< 7, la nota mínima para aprobar)
     en Ciencias Naturales.
  2. La relación entre asistencia y notas (correlación de Pearson y promedio
     por tramo de asistencia).
  3. La lista de estudiantes en mayor riesgo: promedio bajo + asistencia baja.

Guarda el detalle por estudiante en data/resultados/riesgo_ciencias.csv
(solo códigos EST-###, sin nombres).
"""

from __future__ import annotations

import csv
import statistics
from collections import defaultdict
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
DATASET = RAIZ / "data" / "dataset"
SALIDA = RAIZ / "data" / "resultados" / "riesgo_ciencias.csv"

MATERIA = "Ciencias Naturales"
NOTA_MINIMA = 7.0          # nota mínima para aprobar (diccionario de datos)
ASISTENCIA_BAJA = 90.0     # % de días asistidos por debajo del cual hay alerta
ESTADOS_ASISTIDOS = {"presente", "atraso"}  # el atraso cuenta como asistió


def leer_csv(nombre: str) -> list[dict[str, str]]:
    with open(DATASET / nombre, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def elegir_materia(materias: set[str]) -> str:
    """Devuelve Ciencias Naturales o, si no existe, la materia más parecida."""
    if MATERIA in materias:
        return MATERIA
    for m in sorted(materias):
        if "cienc" in m.lower() or "biolog" in m.lower():
            return m
    raise SystemExit(f"No se encontró {MATERIA} ni una materia parecida: {sorted(materias)}")


def main() -> None:
    estudiantes = {e["codigo"]: e for e in leer_csv("estudiantes.csv")}
    notas = leer_csv("notas.csv")
    asistencia = leer_csv("asistencia.csv")

    materia = elegir_materia({n["materia"] for n in notas})

    # --- Notas de la materia, en orden de quimestre y parcial ---
    notas_est: dict[str, list[tuple[int, int, float]]] = defaultdict(list)
    for n in notas:
        if n["materia"] == materia:
            notas_est[n["codigo_estudiante"]].append(
                (int(n["quimestre"]), int(n["parcial"]), float(n["nota"]))
            )

    # --- Asistencia por estudiante ---
    dias: dict[str, int] = defaultdict(int)
    asistidos: dict[str, int] = defaultdict(int)
    injustificadas: dict[str, int] = defaultdict(int)
    for a in asistencia:
        c = a["codigo_estudiante"]
        dias[c] += 1
        if a["estado"] in ESTADOS_ASISTIDOS:
            asistidos[c] += 1
        elif a["estado"] == "falta_injustificada":
            injustificadas[c] += 1

    filas = []
    for codigo, lista in notas_est.items():
        if not dias.get(codigo):
            continue
        lista.sort()
        valores = [v for _, _, v in lista]
        promedio = statistics.mean(valores)
        pct_asist = 100 * asistidos[codigo] / dias[codigo]
        # Tendencia: último parcial menos el primero (negativo = va bajando)
        tendencia = valores[-1] - valores[0]
        nota_baja = promedio < NOTA_MINIMA
        asist_baja = pct_asist < ASISTENCIA_BAJA
        # Puntaje de riesgo: cuánto falta para el 7 + cuánto falta para el 90 %
        # (escalado a la misma magnitud: 1 punto de nota ≈ 10 puntos de asistencia)
        puntaje = max(0.0, NOTA_MINIMA - promedio) + max(0.0, ASISTENCIA_BAJA - pct_asist) / 10
        est = estudiantes.get(codigo, {})
        filas.append({
            "codigo_estudiante": codigo,
            "curso": est.get("curso", ""),
            "paralelo": est.get("paralelo", ""),
            "promedio_ciencias": round(promedio, 2),
            "nota_minima_parcial": round(min(valores), 2),
            "tendencia_parciales": round(tendencia, 2),
            "asistencia_pct": round(pct_asist, 1),
            "faltas_injustificadas": injustificadas[codigo],
            "promedio_bajo": nota_baja,
            "asistencia_baja": asist_baja,
            "riesgo_alto": nota_baja and asist_baja,
            "puntaje_riesgo": round(puntaje, 2),
        })

    filas.sort(key=lambda f: (-f["riesgo_alto"], -f["puntaje_riesgo"], f["codigo_estudiante"]))

    total = len(filas)
    bajos = [f for f in filas if f["promedio_bajo"]]
    asist_bajas = [f for f in filas if f["asistencia_baja"]]
    riesgo = [f for f in filas if f["riesgo_alto"]]

    x = [f["asistencia_pct"] for f in filas]
    y = [f["promedio_ciencias"] for f in filas]
    r = statistics.correlation(x, y)

    def prom(grupo):
        return statistics.mean(f["promedio_ciencias"] for f in grupo) if grupo else float("nan")

    con_asist_alta = [f for f in filas if not f["asistencia_baja"]]
    pct_bajo_asist_baja = 100 * sum(f["promedio_bajo"] for f in asist_bajas) / len(asist_bajas) if asist_bajas else 0
    pct_bajo_asist_alta = 100 * sum(f["promedio_bajo"] for f in con_asist_alta) / len(con_asist_alta) if con_asist_alta else 0

    # --- Resumen ---
    print(f"Análisis de riesgo · {materia} · dataset sintético del hackathon")
    print("=" * 64)
    print(f"Estudiantes analizados: {total}")
    print(f"Promedio general de {materia}: {statistics.mean(y):.2f}")
    print(f"Con promedio bajo (< {NOTA_MINIMA:g}): {len(bajos)} ({100 * len(bajos) / total:.1f} %)")
    print(f"Con asistencia baja (< {ASISTENCIA_BAJA:g} %): {len(asist_bajas)} ({100 * len(asist_bajas) / total:.1f} %)")
    print()
    print("Relación asistencia ↔ notas")
    print(f"  Correlación de Pearson: r = {r:.2f}")
    print(f"  Promedio con asistencia < {ASISTENCIA_BAJA:g} %: {prom(asist_bajas):.2f}"
          f"  ({pct_bajo_asist_baja:.0f} % de ellos con promedio bajo)")
    print(f"  Promedio con asistencia ≥ {ASISTENCIA_BAJA:g} %: {prom(con_asist_alta):.2f}"
          f"  ({pct_bajo_asist_alta:.0f} % de ellos con promedio bajo)")
    print()
    print(f"Riesgo alto (promedio < {NOTA_MINIMA:g} y asistencia < {ASISTENCIA_BAJA:g} %): {len(riesgo)} estudiantes")
    print(f"  {'Código':<9}{'Curso':<10}{'Par.':<5}{'Prom.':>6}{'Asist.':>8}{'F. inj.':>8}{'Tend.':>7}")
    for f in riesgo[:15]:
        print(f"  {f['codigo_estudiante']:<9}{f['curso']:<10}{f['paralelo']:<5}"
              f"{f['promedio_ciencias']:>6.2f}{f['asistencia_pct']:>7.1f}%"
              f"{f['faltas_injustificadas']:>8}{f['tendencia_parciales']:>+7.2f}")
    if len(riesgo) > 15:
        print(f"  … y {len(riesgo) - 15} más en el CSV.")

    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    with open(SALIDA, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(filas[0].keys()))
        w.writeheader()
        w.writerows(filas)
    print()
    print(f"Detalle de {total} estudiantes guardado en {SALIDA.relative_to(RAIZ)}")


if __name__ == "__main__":
    main()
