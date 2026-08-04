# QUIRAT — Roadmap

Fases secuenciales. Cada una termina con algo verificable (`npm test && npm run build`
en verde). No saltear el orden: el modelo antes que el frente, el frente antes que el
backend.

**Estado:** fase 1 (dominio completo) y fase 2 (frente usable) **hechas y probadas** (28 tests
en verde). Lo único abierto de fase 2 es probarlo en un teléfono real con la clienta —no es
código. Fase 3 no arranca hasta que ella lo adopte.

---

## Fase 1 — Completar el dominio (v1)

Todo monousuario, todo localStorage. Nada de servidor todavía.

### 1.1 — Movimiento `pedido` ("cuánto se encarga")

La clienta quiere ver lo pedido al proveedor que aún no llegó.

- Nuevo tipo en la unión `Movimiento`: `{ tipo: 'pedido'; productoId; cantidad; ... }`.
- **NO afecta el stock** — está en camino, no en el local. El fold lo ignora para el
  cálculo de stock, pero se consulta aparte.
- El `switch` exhaustivo va a obligar a manejarlo en `deltaGranel`/`deltaEnvasado`
  (devolviendo 0 explícito, con comentario de por qué) — eso es correcto, no un parche.
- **Alerta:** un producto con un `pedido` abierto muestra "ya pedido" para no
  duplicar la compra.
- **Conciliación:** cuando llega, se registra la `compra`. Empezar con cierre
  MANUAL del pedido (más simple y más honesto que adivinar que una compra cierra un
  pedido).
- Tests: un pedido no mueve el stock; un producto con pedido abierto se detecta.

**Verificable:** ✅ **hecho** — se registra un pedido, el stock no cambia, aparece la
marca de "pedido". Cierre manual desde el historial.

### 1.2 — Campo descripción, alérgenos ocultos

- Agregar `descripcion?: string` a `Producto` (texto libre: para qué sirve la hierba,
  beneficios).
- Los alérgenos **no se borran** — se ocultan por configuración. La clienta no los
  usa; otras dietéticas sí. Es una feature que se vende, no que se elimina.
- Tests: el producto acepta y muestra descripción; sin alérgenos cargados no rompe.

**Verificable:** ✅ **hecho** — un producto tiene descripción visible y los alérgenos
no aparecen en la UI de la clienta (toggle "Alérgenos" en el header, default oculto).

### Fin de fase 1: el modelo está completo

Las cuatro cantidades que pidió la clienta —queda / fraccionado / se vende / se
encarga— existen todas en el dominio. Recién ahora se toca el frente.

---

## Fase 2 — Front usable (v1)

El grueso del trabajo, y tu terreno. Es la diferencia entre que la clienta lo abra o
vuelva al celular.

### 2.1 — Dirección visual

- Moderno, intuitivo, rápido. Se usa en el mostrador, a veces apurada.
- Usar `frontend-design` (skill) para fijar la dirección antes de codear, y evitar el
  look genérico.
- Sistema de tokens (variables CSS) desde el principio.

### 2.2 — Las cuatro vistas del producto

En la ficha de cada producto, juntas y claras: **cuánto queda, cuánto fraccionado,
cuánto se vende, cuánto se encarga.** Es lo que la clienta nombró textualmente.

### 2.3 — Alertas de stock bajo

Visibles sin buscarlas. Un lugar donde ella entra y ve, sin filtrar, qué está por
acabarse.

### 2.4 — Alta rápida desde el celular

- Sacar foto → cargar datos con el pulgar. El `Scanner.tsx` ya es la base.
- **Responsive de verdad:** el alta pensada para el pulgar en el mostrador; los
  reportes, más cómodos en pantalla grande. No es "que entre en el ancho".
- Probar en un teléfono real, no solo en el emulador.

**Verificable:** ✅ **código hecho** — las cuatro cantidades juntas en el detalle, la
banda "Por acabarse" arriba sin filtrar, campos táctiles de 44px, modal como hoja
inferior y acciones fijas al alcance del pulgar. Falta el único punto que no se testea
con código: mirarla dar de alta / cargar / fraccionar / registrar una merma en un
teléfono real, sin que le resulte incómodo.

---

## Fase 3 — v2, solo si la clienta lo adopta

No se construye hasta que ella lo esté usando y el multiusuario haga falta de verdad.

### 3.1 — Backend Firebase (Blaze)

- Reusar la experiencia de SIGEFA.
- `persistencia.ts` es el único punto que cambia: hoy lee/escribe localStorage,
  pasa a Firestore. El resto del código no debería enterarse.
- **Refactor async primero, todavía contra localStorage** — separar el cambio de
  "sincrónico → asincrónico" del cambio de backend, para no debuggear los dos juntos.

### 3.2 — Multiusuario + multi-local

- Cuentas. Ella y el marido sobre el mismo stock, con la verdad única en el servidor.
- **`localId` en cada dato** desde el diseño de esta fase. El producto es para varias
  dietéticas; ella es la primera. Preverlo cuesta un campo; agregarlo después, una
  migración con datos reales.
- Decisión a tomar: qué gana si dos cargan a la vez (propuesta: última escritura
  gana, con registro — el modelo event-sourced ayuda, porque son movimientos que se
  agregan, no un stock que se pisa).

### 3.3 — Cobro

- Empieza cuando empieza tu costo (Blaze). No antes.
- v1 fue gratis: "usalo un mes, si no te sirve no me debés nada".

---

## Fase 4 — Facturación ARCA (v3, opcional)

Solo si la clienta la pide y vos querés. Es un producto entero (es SIGEFA), no una
feature.

- Se **deriva** de las ventas ya registradas — mismo patrón que el stock se deriva de
  los movimientos. El modelo ya deja la puerta abierta.
- Reusa el web service de ARCA de SIGEFA.
- Se enchufa; no se mezcla con el núcleo de stock.

---

## La regla que ordena todo

**Modelo → frente → backend → facturación.** Cada flecha es una versión, y ninguna
empieza antes de que la anterior funcione. Es la misma lección del otro proyecto: lo
que se ve va después de lo que tiene que ser correcto.
