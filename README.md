# QUIRAT

**Back-office de inventario para una dietética. El stock no es un campo — es un `fold` sobre movimientos.**

> **Marca ficticia · pieza de portfolio.** Ningún comercio con este nombre existe. Los datos de
> producto vienen de [Open Food Facts](https://world.openfoodfacts.org) (ODbL, colaborativos e
> incompletos); las fotos son CC-BY-SA. Sin backend: todo vive en `localStorage`.

---

## La tesis

Todo tutorial de inventario hace `producto.stock -= 2`. Funciona hasta que el dueño pregunta
*"¿por qué tengo 8,3 kg si compré 25?"* — y no hay respuesta, porque cada mutación destruyó la historia.

QUIRAT nunca guarda el stock. Lo **deriva**:

```ts
stock(producto, movimientos) => Cantidad   // función pura, ordenada por seq
```

Cada gramo tiene un porqué. Un click en cualquier producto → su historial completo: cada compra,
venta, ajuste (con motivo obligatorio), recuento y fraccionamiento, con fecha. El día que aparezca
un campo `stock` guardado, la pieza dejó de existir.

## Qué mirar en 90 segundos

| # | Momento | Dónde |
|---|---|---|
| 1 | 50 movimientos mezclados → stock exacto al gramo | tests del fold |
| 2 | Fraccionar 25 kg en paquetes de 500 g → deja **resto explícito**, no un redondeo mudo | modal Fraccionar |
| 3 | **Un ajuste exige motivo** (merma/humedad/…) — no hay `stock = 8.3` disfrazado | modal Movimiento |
| 4 | **Recuento = medición, no delta:** "hay 8300" pisa el acumulado. El fold ya no conmuta | modal Movimiento |
| 5 | **Historial completo** por producto — cada gramo con su porqué | botón *Historial* en la tarjeta |
| 6 | Un alérgeno **`sin-cargar`** se ve distinto de **`declarado-ausente`** | ficha de cada tarjeta |

### La honestidad epistémica

La app **nunca afirma ausencia** de un alérgeno. Un booleano en el lugar equivocado manda a alguien
al hospital. Distingue tres estados por la **fuente** de la declaración:

- `fabricante` — lo declara la ficha de OFF · `comercio` — lo cargó el dueño · `sin-cargar` — nadie lo dijo.

Nunca dice "sin gluten": dice *"la ficha no lo declara"* o *"nadie lo cargó"*. La misma regla gobierna
el inventario — si no puede interpretar los datos guardados, se niega a afirmar un stock.

## Correrlo

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 20 tests — el fold, el recuento que no conmuta, el mapper de OFF
npm run build
```

Al entrar carga un inventario de ejemplo (7 productos que ejercitan todos los estados). "Vaciar"
arranca en limpio.

## Stack y arquitectura

- **React 19 · Vite 8 · TypeScript · Tailwind v4 · Vitest.** Sin backend, sin dependencias de runtime más allá de React.
- **Feature-based.** El dominio es puro y testeado en aislamiento:
  - [`src/features/stock/`](src/features/stock/) — tipos (unión discriminada, `Cantidad` tipada, `seq` de orden total), el fold, aritmética con seguridad de unidad, propagación de incertidumbre de alérgenos.
  - [`src/features/alta/`](src/features/alta/) — cliente de OFF y el mapper de datos sucios (campos faltantes, idiomas mezclados, líquidos).
  - [`src/ui/`](src/ui/) — atoms, modal accesible, y los envases dibujados en SVG.
- **Escáner** nativo con `BarcodeDetector` (cero dependencias) + fallback manual.

## Documentos

- [`00-scope.md`](00-scope.md) — el scope cerrado y la definición de terminado.
- [`MARCA.md`](MARCA.md) — la identidad verbal y por qué el nombre (del árabe *qīrāṭ*, el quilate).
- [`ROADMAP.md`](ROADMAP.md) — las 7 fases, cada una con algo verificable.
- [`DESIGN-IS-2026-07-20/`](DESIGN-IS-2026-07-20/) — auditoría de diseño contra los 10 principios de
  Dieter Rams. Veredicto: **REFINE, 21/30**; el eje (honestidad, #6) en **3/3**.

## Atribución

Datos de producto de **Open Food Facts**, licencia **ODbL**; fotos **CC-BY-SA**. La atribución es
obligatoria, no cortesía — y es argumento: explica por qué la app es humilde con lo que afirma.
