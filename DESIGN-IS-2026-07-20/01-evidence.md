# 01 — Evidencia consolidada

Recopilada por 5 subagentes (estructura, visual, copy/honestidad, peso/fricción, accesibilidad).
Solo hechos con citas; el scoring está en `02-scorecard.md`.

## Estructura
- **Interactivos:** 7 controles fijos (3 tabs `App.tsx:236` + 4 acciones `:250-253`), +2 por tarjeta
  (`+ Movimiento` `:334`, `Historial` `:335`). Modales bien acotados (condicionales por estado).
- **Anidamiento:** profundidad 4 en la tarjeta (`InventarioCards :307-338`). Razonable.
- **Patrones repetidos / duplicación:**
  - Chip de confianza rendido 3×; **1 duplicado inline** en `:699` que no reusa `BadgeConfianza` (`:99`).
  - **16 `label+input/select` inline** sin componente `Field` (`:454,473-475,507-508,551,557,565,569,619,625,630,631`).
  - **5 pills `rounded-full` hand-rolled** con estilos divergentes (`:109` demo, `:245` contador tab, `:314` pct, `:319` reponer, `:324` ajustado) — misma afordancia, ningún `Pill` base.
  - **2 implementaciones separadas del toggle segmentado** (tabs `:236` vs. tipo `:388`).
- **Imports/props sin usar:** 0 (consistente con noUnusedLocals).
- **Componentizado:** atoms (`Button`,`Card`,`cn`), `Modal`, envases SVG, y ~16 sub-componentes de App. Buena base.

## Visual (INFERRED del source)
- **Espaciado:** grilla base 4px, pero **~8 valores off-grid** en bracket (`1,3,7,9,11,13,18` px):
  `py-[7px] :350`, `gap-[9px] :316`, `px-[13px] :350`, `px-[18px] :117/310`, `py-[11px] :222`, etc.
- **Tipografía:** **10 tamaños distintos** (`10,11,12,12.5,13,14,15,21,22,28`), con cluster casi-duplicado **12/12.5/13** en 1px.
- **Colores:** 9 tokens `--color-*` + ~3 hex hardcodeados de UI (`#0a5f72 :63`, `#0c6b80 atoms:13`, `#fbfcfd`) + ~45 hex decorativos aislados en `Frasco.tsx` (paleta de ilustración).
- **Contraste más bajo:** **tinta-3 `#98a2b3` = 2.5–2.7:1 → FALLA AA** (texto real: nota de StatTile `:120`, gramos `.sec` `:323`, placeholders). tinta-2 `#667085` ≈ 4.7–5.0:1 (pasa, margen mínimo). Blanco sobre acento `#0e7c94` ≈ **4.0–4.5:1** (falla para el badge "reponer" 10px `:319`; marginal en el label de Button).
- **Estados:** empty ✓ (`:257-263`), loading ✓ (`:461`), error ✓ + retry (`:462-464`), focus ✓ inputs/Button (`index.css:44`, `atoms:9`), disabled ✓. **success = FALTA explícito** (implícito: cierra modal + resetea, `:199,540`).

## Copy & Honestidad — el eje (#6)
- **0 inflaciones**, **0 dark patterns** (app local sin backend, "reponer" por dato real, "Vaciar" reversible).
- **Honestidad de alérgenos VERIFICADA:** nunca dice "sin gluten" ni muestra lista vacía como "sin alérgenos".
  - Presente: **"declara que contiene"** (`:710`). Ausente: **"la ficha no lo declara"** (`:710`) — afirmación sobre la ficha.
  - Sin cargar: chip **"sin cargar"** + **"nadie lo declaró"** (`:699-700`), rama separada del render (`:695` vs `:704`).
  - `AlergenosVista` itera SIEMPRE los 6 (`:693`): ficha vacía = 6 filas "sin cargar", nunca un vacío.
  - `sin-cargar` como **información deliberada**: glifo propio, StatTile de primer nivel ("ficha sin cargar / nadie la declaró" `:135`) con realce de atención (acento, no rojo). El gate de esquema extiende la regla al inventario (`:153-157`).
  - Coherente 1:1 con `MARCA.md:166-174` ("Las tres frases que la marca nunca dice").
- **Jerga:** "el stock es su fold" (`:133`, jerga de programación), "Ajuste (± delta...)" / "delta" (`:560,576`). Primarios claros; jerga en copy secundario.
- **Mismatches label→comportamiento:** ninguno.

## Peso & Fricción
- **JS:** 231.68 KB crudo / **71.73 KB gzip** (chunk único, sin code-splitting). **CSS:** 21.98 / 5.29 KB.
- **Requests iniciales:** 3 (HTML+JS+CSS) + favicon. **Sin webfonts** (system stack), **sin imágenes** al arranque (envases = SVG inline).
- **TTI estimado:** ~300–400 ms desktop / ~1.3–1.8 s móvil Slow-4G (método: bytes gzip + parse + mount, SPA client-rendered).
- **Animaciones idle: 0** (todas hover/focus). **`prefers-reduced-motion` respetado** (`index.css:47`).
- **Modales/toasts en carga: 0.** Auto-seed puebla contenido, no notifica.
- **Modo oscuro: NO** (`html { color-scheme: light }`, sin `prefers-color-scheme: dark`).

## Accesibilidad
- **Contraste:** tinta-3 falla AA (texto real, no solo placeholder); blanco/acento ≈4.0:1 falla normal (badge reponer 10px, label Button).
- **Orden de foco:** lógico (DOM = visual). **Acciones ocultas en hover SÍ alcanzables por teclado** (`group-focus-within` `:333`). Bien.
- **100% controles nativos**, todos alcanzables por teclado.
- **Landmarks:** `<main>`, `<header>`, `<section>` (sin nombre accesible). Sin `role=tablist/tab`, sin `<nav>`, **sin skip-link**.
- **Modal: SIN focus trap, SIN foco inicial, SIN retorno de foco** (`Modal.tsx:7-13`) — la mayor brecha a11y (dialog `aria-modal` sin gestión de foco).
- **Sin `focus-visible`** en tabs (`:236`) ni en botones `Accion` de tarjeta (`:348`) — solo hover.
- SVG con `role="img"`+`aria-label` (frasco/botella incluyen %; caja/bolsa no, mitigado por el `%` de texto al lado).
- Estado/`%` por texto (no solo color), salvo el chip de alérgeno presente en la tarjeta que se apoya algo en color (mitigado en la lista completa `AlergenosVista`).

## Divergencia del brief
- El BRIEF-fase6 pedía **"tabla, no tarjetas, densa de planilla"**. Se implementó **grilla de tarjetas con envases ilustrados** — más decoración de la que la tarea exige (el `%` + número ya cargan el stock).
