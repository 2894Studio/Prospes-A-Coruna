#!/usr/bin/env python3
"""Regenera web/index.html inyectando data/companies.json en web/template.html.

Uso:
    python3 scripts/build_site.py

Ejecutar siempre que companies.json cambie, antes de publicar el artifact
o hacer commit.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
data = json.loads((ROOT / "data" / "companies.json").read_text(encoding="utf-8"))
template = (ROOT / "web" / "template.html").read_text(encoding="utf-8")

out = template.replace("/*DATA*/", json.dumps(data, ensure_ascii=False))
(ROOT / "web" / "index.html").write_text(out, encoding="utf-8")

print(f"OK: {len(data)} empresas -> web/index.html")
