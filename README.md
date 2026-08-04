# QUIRAT

**Sistema de stock para dietéticas y herboristerías. El stock no es un campo — es un `fold` sobre movimientos.**

> **Producto real.** Nació como pieza de portfolio (dietética ficticia) y cambió de naturaleza:
> hay una clienta concreta —una dietética— que lo va a usar de prueba, con la intención de venderlo
> a varias. El scope y el porqué de cada decisión están en [`00-scope.md`](00-scope.md).

---

## La tesis — y por qué el producto sirve

Todo POS genérico hace `producto.stock -= 2`. Funciona hasta que el dueño pregunta
*"¿por qué tengo 8,3 kg si compré 25?"* — y no hay respuesta, porque cada mutación destruyó la historia.
Es exactamente el dolor que la clienta describió sin saber nombrarlo: *"no sé lo que tengo"*.

QUIRAT nunca guarda el stock. Lo **deriva**:

```ts
stock(producto, movimientos) => Cantidad   // función pura, ordenada por seq
```

El momento que lo demuestra, literal de lo que ella dijo:

> Compraste 25 kg de almendras. Vendiste 47 veces, en gramos. El sistema dice 8,6 kg,
> la balanza dice 8,3. **¿Dónde están los 300 gramos?**
> Un click → el historial completo. La merma no se borra: se registra.

## Qué ya está hecho (el dominio)

Resuelto y probado — es lo que ningún POS genérico hace y lo que le da valor a la pieza:

- **`stock()` como fold puro**, ordenado por `seq` (orden total; no por fecha).
- **`Cantidad` tipada:** `Gramos` y `Unidades` no se suman entre sí — el compilador lo impide. Dinero en `Centavos` enteros.
- **Fraccionamiento** granel → envasado, con el **`resto` explícito** (no se redondea en silencio).
- **Ajuste con motivo obligatorio** (`merma | humedad | rotura | vencido`) — plata que se compró y se tiró, visible.
- **Recuento** = medición absoluta que **registra, no borra** ("hay 8300" pisa el acumulado a su `seq`).
- **Alérgenos en 3 estados por fuente** (`fabricante | comercio | sin-cargar`) — nunca un booleano, nunca "sin gluten".
- **Escáner** por EAN con `BarcodeDetector` nativo + fallback manual, y mapper de datos sucios de Open Food Facts.
- **Movimiento `pedido`** — la 4ª cantidad ("cuánto se encarga"). No afecta el stock (está en camino); dispara la marca "ya pedido"; se cierra manual desde el historial.
- **Campo `descripcion`** (para qué sirve una hierba, beneficios) + **alérgenos ocultables** por config (default oculto para la clienta; se venden a otras dietéticas).
- **Las cuatro cantidades juntas** en el detalle (queda / fraccionado / se vende / se encarga), **alerta de stock bajo** arriba sin filtrar, y **ergonomía mobile** (campos táctiles, modal como hoja, acciones fijas al pulgar).

## Qué falta para v1

**Nada de código.** Fase 1 (dominio) y fase 2 (frente) están hechas y probadas. El único paso que
queda es el que no se testea con código: **ponérselo en el celular a la clienta** y mirarla usarlo en
el mostrador. Fase 3 (Firebase / multiusuario) no arranca hasta que lo adopte — construirla antes
sería trabajo sin señal. Ver [`ROADMAP.md`](ROADMAP.md).

## Plan de versiones

- **v1 — prueba, gratis, `localStorage`.** Cero infra, cero riesgo para la clienta: *"usalo un mes, si no te sirve no me debés nada"*.
- **v2 — si lo adopta: Firebase + multiusuario + multi-local** (`localId` desde el diseño). El cobro empieza acá, cuando empieza el costo.
- **v3 — facturación ARCA, opcional.** Se **deriva** de las ventas ya registradas.

**Fuera de alcance:** e-commerce, pedidos online, pagos, envíos — eso ya lo cubre Pedix. QUIRAT es el stock que Pedix **no** hace: no compite, complementa.

## Correrlo

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 28 tests — el fold, el recuento que no conmuta, el pedido, las cuatro cantidades
npm run build    # tsc -b && vite build (tiene que pasar limpio)
```

## Stack y arquitectura

- **React 19 · Vite 8 · TypeScript · Tailwind v4 · Vitest.** Sin backend en v1. Liviano: solo React, sin dependencias de runtime extra.
- **Feature-based**, con el dominio puro y testeado en aislamiento:
  - [`src/features/stock/`](src/features/stock/) — el fold, tipos, aritmética con seguridad de unidad, alérgenos. `ponytail` **apagado** acá: la función objetivo es el modelado correcto.
  - [`src/features/alta/`](src/features/alta/) — cliente de OFF + mapper de datos sucios.
  - [`src/ui/`](src/ui/) — atoms, modal accesible, envases SVG.

## Documentos

- [`00-scope.md`](00-scope.md) — scope de producto, qué está hecho, qué falta, qué queda fuera y por qué.
- [`ROADMAP.md`](ROADMAP.md) — las fases (modelo → frente → backend → facturación).
- [`CLAUDE.md`](CLAUDE.md) — invariantes del dominio y cómo se trabaja acá.
- [`MARCA.md`](MARCA.md) — identidad verbal y el porqué del nombre (del árabe *qīrāṭ*, el quilate).
- [`DESIGN-IS-2026-07-20/`](DESIGN-IS-2026-07-20/) — auditoría de diseño (Dieter Rams). Veredicto: **REFINE, 21/30**; honestidad (#6) en **3/3**.

## Atribución

Datos de producto de **Open Food Facts**, licencia **ODbL**; fotos **CC-BY-SA**. Obligatoria, no cortesía.
