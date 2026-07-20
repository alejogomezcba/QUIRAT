# 02 — Scorecard (10 principios de Dieter Rams)

Puntúo #6 primero (regla del roadmap). Anclas de la skill; ante duda, el valor más bajo; puntúo el peor caso.

**6. Bueno = honesto — 3/3**
Evidencia: nunca afirma ausencia — "la ficha no lo declara" vs "nadie lo declaró" en ramas separadas (`App.tsx:695,710`); `sin-cargar` como dato deliberado (StatTile `:135`); 0 inflaciones, 0 dark patterns; el gate de esquema se niega a afirmar un stock que no puede derivar (`:153-157`); 1:1 con `MARCA.md:166-174`.
Justificación: cada claim/badge/label mapea 1:1 al comportamiento — es la tesis de la marca y está intacta. El eje load-bearing pasa con la nota máxima.

**1. Bueno = innovador — 2/3**
Evidencia: stock como fold derivado (nunca guardado) + confianza de alérgeno en 3 estados por densidad de tinta (nunca un booleano) — patrón poco visto, con restraint en los chips. Pero los envases SVG decorativos son un floreo sin restraint (`Frasco.tsx`).
Justificación: mejora clara y poco común del patrón de dominio; la decoración ilustrada le saca el 3 limpio.

**2. Bueno = útil — 3/3**
Evidencia: la tarea primaria (ver stock + confianza) es inmediata en la tarjeta; historial a 1 click (`:335`); "Movimiento" preselecciona el producto (`:334`); sin acciones señuelo.
Justificación: la tarea se completa en los menos pasos posibles, sin detours.

**3. Bueno = estético — 2/3**
Evidencia: sistema visible mayormente único, pero ~8 valores de espaciado off-grid, 10 tamaños tipográficos con cluster 12/12.5/13, y 5 variantes de pill hand-rolled (`:109,245,314,319,324`).
Justificación: más de 2 inconsistencias menores, pero ninguna violación jarrante; el sistema se lee como uno solo.

**4. Bueno = comprensible — 2/3**
Evidencia: controles primarios cristalinos; jerga en copy secundario — "el stock es su fold" (`:133`), "Ajuste (± delta...)" (`:560`); abreviaturas de alérgeno con `title` (`:328`).
Justificación: 1–2 puntos necesitan aclaración (fold/delta), no en los controles primarios.

**5. Bueno = discreto — 2/3**
Evidencia: chrome recede, acciones de tarjeta ocultas hasta hover/focus (`:333`); pero el envase ilustrado es el elemento más grande de la tarjeta y compite con el dato.
Justificación: chrome visible pero quieto; la ilustración prominente le impide el 3.

**7. Bueno = perdurable — 2/3**
Evidencia: núcleo durable (fuentes de sistema, cifras tabulares, paleta restringida, sin marcadores de moda); los envases ilustrados y el patrón "tarjetas con dibujitos" son un floreo más modable que la planilla del brief.
Justificación: 1 marcador potencialmente datado (la ilustración); el resto envejece bien.

**8. Bueno = minucioso — 2/3**
Evidencia: empty/loading/error/focus(inputs)/disabled presentes y considerados; **success sin feedback explícito** (`:199,540`); **sin focus-visible** en tabs (`:236`) y acciones de tarjeta (`:348`); **modal sin focus trap / foco inicial / retorno** (`Modal.tsx:7-13`); sin skip-link.
Justificación: la mayoría de los estados están cuidados, pero success falta y la gestión de foco (indicador + modal) está incompleta.

**9. Bueno = ecológico (recursos/atención) — 2/3**
Evidencia: 71.73 KB JS gzip, 0 animación idle, `prefers-reduced-motion` respetado, 0 notificaciones al cargar; pero **modo oscuro no soportado** (`html{color-scheme:light}`) y chunk único sin code-splitting (231 KB crudo).
Justificación: <500 KB con movimiento gateado, pero el 3 pide dark mode honrado y no lo está.

**10. Bueno = tan poco diseño como sea posible — 1/3**
Evidencia: envases ilustrados removibles (el `%` + número ya cargan el stock; el brief pedía "tabla, densa, casi de planilla"), 5 variantes de pill a consolidar, 2 toggles duplicados (`:236` vs `:388`), 16 `label+input` inline sin `Field`.
Justificación: 3+ elementos removibles/consolidables; el diseño agregó más que lo esencial, contra la dirección del brief.

---

## Total: **21 / 30**

| # | Principio | Score |
|---|---|---|
| 1 | innovador | 2 |
| 2 | útil | 3 |
| 3 | estético | 2 |
| 4 | comprensible | 2 |
| 5 | discreto | 2 |
| 6 | **honesto** | **3** |
| 7 | perdurable | 2 |
| 8 | minucioso | 2 |
| 9 | ecológico | 2 |
| 10 | poco diseño | 1 |
| | **TOTAL** | **21/30** |

**Regla del roadmap:** #6 primero. Dio **3** (≥ 2) → el resto importa. Ningún principio dio 0.
