# Prospección 2894_ — A Coruña

## Objetivo
Lista interactiva (mapa + ficha + scoring) de empresas de A Coruña como
potenciales clientes de **2894_ Studio** (www.2894.studio): consultoría de
integración de IA en procesos, automatizaciones y herramientas de gestión
propias para equipos de diseño/producto enterprise.

Prioridad de sector: **1) Tecnología/software**, 2) grandes empresas de
Automoción / Banca / Alimentación / Construcción con alta facturación.

Meta actual: **al menos 100 empresas** en el radar (49 a fecha de creación
de este repo — ver `data/companies.json`).

## Estructura
- `data/companies.json` — dataset fuente, una fila por empresa. Campos:
  `sec` (tech/banca/alim/cons/auto/otros), `s/t/i/l/w` = puntuaciones 0-5
  (Encaje sectorial / Tamaño accesible / Señal de IA / Acceso local / Ruta
  caliente), `rel` (Cliente/Partner/Cliente actual), `fol` (boolean, salió
  en el folleto "Talento Joven" de la Cámara de Comercio).
- `data/empresas_coruna_2894.csv` — export con scoring calculado y enlaces
  de LinkedIn. Se regenera con `scripts/export_csv.py`.
- `web/template.html` — plantilla maestra (mapa SVG hecho a mano, lógica de
  scoring, panel de detalle, pestañas de playbook). Tiene un placeholder
  `/*DATA*/` donde se inyecta el JSON.
- `web/index.html` — salida generada, NO editar a mano. Regenerar con
  `scripts/build_site.py` tras cualquier cambio en `data/companies.json` o
  en `web/template.html`.
- `scripts/` — `build_site.py` (plantilla + datos → index.html),
  `export_csv.py` (datos → CSV con scoring + enlaces LinkedIn).
- `outputs/` — entregables generados ad-hoc (vacío por ahora).

## Reglas de datos — MUY IMPORTANTE
- **Nunca inventar ni fabricar empresas, cifras de facturación o contactos.**
  Cada registro lleva `src` con la fuente. Si un dato no se puede verificar,
  no se añade (hubo un caso descartado explícitamente: una entrada de ENCE
  sin presencia local confirmada — nunca se incluyó).
- Inditex está en el dataset con `rel: "Cliente"` pero marcado como de
  **acceso muy difícil** (`t: 2, l: 2, w: 2`) — NO es cliente actual, y no
  se debe invertir prospección activa salvo contacto personal. Esto fue una
  corrección explícita del usuario; no revertir.
- El criterio "Tamaño" se llama **"Tamaño accesible"**: puntúa alto empresas
  de ~100M–2.000M€ (alcanzables para un estudio pequeño), y penaliza tanto
  pymes muy pequeñas como gigantes con proveedores homologados (Inditex=2).
- Umbrales de nivel: A ≥ 75 · B 62–74 · C < 62 (ver `tier()` en template.html
  y en `scripts/export_csv.py` — deben mantenerse sincronizados).

## Contacto / LinkedIn
No se automatiza ni se hace scraping de LinkedIn (viola sus condiciones de
uso). En su lugar, cada empresa lleva dos enlaces de **búsqueda nativa**
(gratis, requiere la sesión propia del usuario):
- Buscar la empresa: `linkedin.com/search/results/companies/?keywords=...`
- Buscar el cargo relevante: `linkedin.com/search/results/people/?keywords=...`

## Marca 2894_
Cualquier pieza visual para este proyecto (el HTML, futuros PDFs/decks)
debe seguir la skill `anthropic-skills:2894-brand-style`: solo DM Sans,
paleta cloud-white/sky-blue/deep-cobalt/soft-gray/ink-black, un único
acento cobalt por layout, sin stock photography, sin logos de terceros.

## Conectores
- **Airtable**: conectado para gestión de outreach (tablas Empresas /
  Contactos-Outreach). Pendiente migrar el dataset.
- **Apollo.io**: el usuario lo tiene conectado en su cuenta de claude.ai
  pero NO estaba disponible en la sesión de prospección original. Si
  aparece disponible en este proyecto de Claude Code, usarlo para
  enriquecer contactos/emails antes de seguir con búsqueda manual.

## Próximos pasos pendientes
1. Seguir ampliando hacia 100 empresas: padrón de la Cámara de Comercio,
   directorio del Clúster TIC Galicia, informe ARDÁN Galicia,
   INFONIF/eleconomista (rankings sectoriales).
2. Migrar `data/companies.json` a Airtable (tabla Empresas) y crear tabla
   de seguimiento de outreach (estado, fecha de contacto, resultado).
3. Revisar el caso Peral Project (startup de 2-10 personas, puntuó Nivel A
   por encaje sectorial — encaja mejor como partner/caso de co-creación que
   como cliente de pago).

## Otros proyectos en este repo
- `holiday-capsule/` — felicitación navideña 3D de 2894_ (cápsula que se abre y
  despliega un papel). Dos implementaciones para comparar (vanilla Three.js y
  React Three Fiber) sobre módulos compartidos en `holiday-capsule/shared/`.
  El texto se edita en `shared/greeting.js`. Ver `holiday-capsule/README.md`.
