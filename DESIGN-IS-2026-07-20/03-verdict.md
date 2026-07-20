# 03 — Veredicto

## REFINE

**Total 21/30. Ningún principio en 0. Los tres load-bearing (#2 útil = 3, #4 comprensible = 2, #6 honesto = 3) están sanos: los huesos son buenos, hay que iterar — no rehacer.**

El corazón de la pieza —la honestidad epistémica, que es su tesis— puntúa 3/3, y la tarea primaria se
resuelve en los menos pasos posibles (útil 3/3). Lo que baja la nota es consistencia de sistema,
minuciosidad (foco + success) y exceso de diseño respecto del brief — todo refinable sobre la base actual.

No es REDESIGN: no hay principio load-bearing en 0 y el total supera 20. No es NEW: existe un diseño con
decisiones reales que preservar. Sunk cost no entra en la cuenta; la evidencia sostiene REFINE por sí sola.

## Los 5 movimientos de mayor palanca

1. **#8 minucioso / a11y — Gestión de foco.** El modal `aria-modal` no atrapa foco, no enfoca al abrir, ni
   devuelve el foco al cerrar (`Modal.tsx:7-13`); tabs (`App.tsx:236`) y acciones de tarjeta (`:348`) no tienen
   `focus-visible`; falta feedback de éxito en alta/movimiento (`:199,540`). Mayor brecha.
2. **#3 estético / #9 — Contraste.** tinta-3 `#98a2b3` falla AA (2.5:1) en texto real (nota de StatTile `:120`,
   gramos `.sec` `:323`); blanco sobre acento `#0e7c94` ≈ 4.0:1 falla para el badge "reponer" 10px (`:319`).
   Oscurecer tinta-3 para uso en texto; ajustar acento/tamaño del badge.
3. **#3 / #10 — Consistencia de sistema.** Unificar las 5 pills hand-rolled (`:109,245,314,319,324`) en un
   `Pill`/`Badge`; consolidar los 2 toggles (`:236` vs `:388`); extraer un `Field` para los 16 `label+input`
   (`:454,473-475,507-508,551,557,...`); snap de los ~8 espaciados off-grid a la escala 4px y colapsar el triple 12/12.5/13.
   Y reusar `BadgeConfianza` en `:699` en vez del duplicado inline.
4. **#4 comprensible — De-jergar.** "el stock es su fold" → llano (`:133`); sacar "delta" de "Ajuste (± delta...)" (`:560,576`).
5. **#10 / #5 — La decisión de los envases.** Divergen del brief ("tabla, densa, casi de planilla") y leen como
   decoración (el `%` + número ya cargan el stock). Decidir a conciencia: o se los banca como firma justificada
   (y se baja decoración en otro lado), o se vuelve a una tabla más densa. Es el "less, but better".
