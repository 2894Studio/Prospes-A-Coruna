#!/usr/bin/env python3
"""Exporta data/companies.json a data/empresas_coruna_2894.csv con el scoring
calculado y los enlaces de busqueda de LinkedIn (nativos, gratuitos, sin scraping).

Uso:
    python3 scripts/export_csv.py
"""
import csv
import json
import re
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent

WEIGHTS = {"s": 30, "t": 20, "i": 25, "l": 15, "w": 10}  # debe reflejar el peso vivo del artifact

SECTOR_LABEL = {
    "tech": "Tecnologia/Software",
    "banca": "Banca/Finanzas",
    "alim": "Alimentacion",
    "cons": "Construccion",
    "auto": "Automocion",
    "otros": "Otros",
}


def score(c):
    total = sum(c[k] * WEIGHTS[k] for k in WEIGHTS)
    return round(total / sum(WEIGHTS.values()) * 20, 1)  # normalizado a 0-100 (5 criterios x 20)


def tier(points):
    return "A" if points >= 75 else "B" if points >= 62 else "C"


def role(who):
    return re.split(r"\s*[/,]\s*| y ", who)[0].strip()


def li_company(name):
    return "https://www.linkedin.com/search/results/companies/?keywords=" + quote(name)


def li_role(name, r):
    return "https://www.linkedin.com/search/results/people/?keywords=" + quote(f"{name} {r}")


def main():
    data = json.loads((ROOT / "data" / "companies.json").read_text(encoding="utf-8"))
    out_path = ROOT / "data" / "empresas_coruna_2894.csv"

    fieldnames = [
        "id", "empresa", "sector", "actividad", "municipio", "lat", "lng",
        "puntuacion", "nivel", "encaje", "tamano_accesible", "senal_ia",
        "acceso_local", "ruta_caliente", "relacion", "facturacion", "fuente",
        "senal", "a_quien", "angulo", "canal", "folleto_camara",
        "linkedin_buscar_empresa", "linkedin_buscar_rol",
    ]

    with out_path.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(fieldnames)
        for c in data:
            pts = score(c)
            r = role(c["who"])
            w.writerow([
                c["id"], c["n"], SECTOR_LABEL.get(c["sec"], c["sec"]), c["act"],
                c["loc"], c["lat"], c["lng"], pts, tier(pts), c["s"], c["t"],
                c["i"], c["l"], c["w"], c["rel"], c["fac"], c["src"], c["sig"],
                c["who"], c["hook"], c["via"], c["fol"],
                li_company(c["n"]), li_role(c["n"], r),
            ])

    print(f"OK: {len(data)} empresas -> {out_path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
