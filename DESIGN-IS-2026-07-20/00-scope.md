# DESIGN-IS — Auditoría de diseño · QUIRAT

**Fecha:** 2026-07-20 · **Método:** 10 principios de Dieter Rams · **Roadmap:** fase 7.

## Qué se audita

La UI de QUIRAT — back-office de dietética, stock derivado. Superficie principal:

- **Inventario**: grilla de tarjetas de producto (`InventarioCards`), cada una con envase SVG,
  stock derivado, estado de confianza de alérgenos, chips, precio, acciones en hover.
- **Resumen** (readout de 4 lecturas), **tabs** por categoría (Todos/Granel/Envasado), barra de acciones.
- **Modales** de operación: agregar producto (envasado/granel), registrar movimiento
  (compra/venta/ajuste/recuento), fraccionar, historial.
- **Gate de esquema** (pantalla de datos incompatibles).

**Archivos:**
- `src/App.tsx` — toda la UI (tarjetas, chips, modales, formularios, resumen, tabs)
- `src/index.css` — Tailwind v4 `@theme` (tokens) + base de elementos
- `src/ui/atoms.tsx` — `Button`, `Card`, `cn`
- `src/ui/Frasco.tsx` — envases SVG (frasco, botella, caja, bolsa)
- `src/ui/Modal.tsx` — modal accesible
- `src/features/alta/*` — `buscar.ts`, `mapear.ts`, `Scanner.tsx` (OFF, alta)

**Instancia viva:** dev server en http://localhost:5173.

## Usuario y tarea primaria

- **Usuario primario real:** reclutador / cliente potencial (~90 s). Decide si Alejo sabe modelar un dominio.
- **Usuario ficticio (in-world):** dueño de una dietética, de mostrador.
- **Tarea primaria:** saber cuánto stock hay **de verdad** y **por qué**; distinguir los 3 niveles de
  confianza de un alérgeno (`fabricante` / `comercio` / `sin-cargar`) en 5 segundos.

## Constraints

- Marca: honestidad epistémica — **nunca afirmar ausencia** de un alérgeno. La app dice quién declaró
  y con qué confianza, o que nadie lo cargó.
- Stack: React 19 + Vite 8 + Tailwind v4 (CSS-first, tokens en `@theme`).
- Dirección estética del brief: clara, densa, de mostrador. (Nota: la implementación derivó a
  grilla de tarjetas + envases ilustrados, divergiendo del "tabla, no tarjetas" del brief.)
- **Prioridad del roadmap:** puntuar el **principio #6 (honesto) primero**. Si da < 2, no importa el resto.

## Referencias

- `00-scope.md` (scope del producto), `MARCA.md` (voz), `BRIEF-fase6.md` (dirección de diseño).
