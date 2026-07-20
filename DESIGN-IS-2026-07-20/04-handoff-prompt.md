# 04 — Handoff a /make-plan

Copiá y pegá el siguiente prompt en una sesión nueva para armar el plan de refinamiento.

````
/make-plan Refinar la UI de QUIRAT (back-office de dietética, stock derivado) según una auditoría Dieter Rams (total 21/30).

Veredicto (citado de la auditoría):
> REFINE. Total 21/30, ningún principio en 0. Los tres load-bearing (#2 útil = 3, #4 comprensible = 2, #6 honesto = 3) están sanos: los huesos son buenos, hay que iterar — no rehacer. Lo que baja la nota es consistencia de sistema, minuciosidad (foco + success) y exceso de diseño respecto del brief.

Mantener (ya fuerte, NO tocar en este pase):
- Principio #6 (honesto) = 3 — Evidencia: "la ficha no lo declara" vs "nadie lo declaró" en ramas separadas (App.tsx:695,710); sin-cargar como dato deliberado (StatTile App.tsx:135); gate de esquema que se niega a afirmar stock que no puede derivar (App.tsx:153-157). Regresión: grep que NO aparezca "sin gluten"/"sin "+alérgeno ni lista vacía como "sin alérgenos"; que AlergenosVista siga iterando los 6 alérgenos.
- Principio #2 (útil) = 3 — Evidencia: stock+confianza inmediatos en la tarjeta, historial a 1 click (App.tsx:335), "Movimiento" preselecciona producto (App.tsx:334). Regresión: la tarea primaria sigue completándose sin pasos nuevos.

Arreglar en orden de prioridad:
1. #8 minucioso / a11y — Gestión de foco. El modal aria-modal no atrapa foco, no enfoca al abrir ni devuelve el foco al cerrar (Modal.tsx:7-13); tabs (App.tsx:236) y acciones de tarjeta (App.tsx:348) sin focus-visible; falta feedback de éxito en alta/movimiento (App.tsx:199,540). Agregar focus trap + foco inicial + retorno, focus-visible en tabs/acciones, y una confirmación de éxito (toast o inline). Evidencia: Modal.tsx:7-13, App.tsx:236,348,199,540.
2. #3 estético / #9 — Contraste WCAG AA. tinta-3 #98a2b3 = 2.5:1 falla en texto real (nota StatTile App.tsx:120, gramos .sec App.tsx:323); blanco sobre acento #0e7c94 ≈ 4.0:1 falla para el badge "reponer" 10px (App.tsx:319). Oscurecer tinta-3 para texto (o subir a un token que pase 4.5:1); ajustar acento o el badge. Evidencia: index.css @theme, App.tsx:120,319,323.
3. #3 / #10 — Consistencia de sistema. Unificar las 5 pills rounded-full hand-rolled en un Pill/Badge (App.tsx:109,245,314,319,324); consolidar los 2 toggles segmentados (App.tsx:236 vs 388); extraer un Field para los 16 label+input/select inline (App.tsx:454,473-475,507-508,551,557,565,569,619,625,630,631); snap de ~8 espaciados off-grid a la escala 4px y colapsar el triple tipográfico 12/12.5/13; reusar BadgeConfianza en App.tsx:699. Evidencia: App.tsx citado.
4. #4 comprensible — De-jergar copy secundario. "el stock es su fold" → llano (App.tsx:133); sacar "delta" de "Ajuste (± delta...)" (App.tsx:560,576). Evidencia: App.tsx:133,560,576.
5. #10 / #5 — Decisión de los envases ilustrados. Divergen del brief ("tabla, densa, casi de planilla") y leen como decoración (el % + número ya cargan el stock). Decidir a conciencia: bancarlos como firma justificada bajando decoración en otro lado, o volver a una tabla más densa. Evidencia: BRIEF-fase6.md; envases en Frasco.tsx; App.tsx InventarioCards.

Fuera de alcance de este pase: la lógica de dominio (fold, seq, esquema, tipos) — está verificada por tests y no es de diseño; NO reescribir el modelo. Modo oscuro es opcional, no bloqueante.

Entregables del plan:
- Por arreglo: archivos objetivo, cambio exacto, paso de verificación.
- Cambios de token/spec consolidados en un solo lugar (index.css @theme + atoms).
- Checklist de regresión para cada item de "Mantener".

Anti-patrones a evitar (REFINE):
- Agregar abstracciones nuevas donde alcanza un cambio directo.
- Reestilar zonas que ya puntúan 3 (honestidad, utilidad).
- Escalar a rediseño estructural (si la estructura debe cambiar, es REDESIGN, no REFINE).
- Que un arreglo mute principios fuera de la lista de prioridad (ej. romper la honestidad al tocar chips).
````
