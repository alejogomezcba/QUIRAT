# QUIRAT — Scope de producto

Sistema de stock para dietéticas y herboristerías. Web, adaptable a móvil.

> **Cambió de naturaleza.** Nació como pieza de portfolio (dietética ficticia). Ahora
> es **producto real**: hay una clienta concreta —una dietética cercana— que lo va a
> usar de prueba, y la intención es venderlo a varias. Este scope reemplaza el encuadre
> viejo de portfolio (reclutadores, marca ficticia): manda éste.

---

## La tesis (no cambia — y por eso el proyecto sirve)

**El stock no es un campo. Es un `fold` sobre movimientos.**

```ts
stock(producto, movimientos) => Cantidad
```

Ya está implementado y probado. Es lo que ningún POS genérico hace, y es exactamente
el dolor que la clienta describió sin saber nombrarlo: *"no sé lo que tengo"*.

El momento que lo demuestra, y que es literal de lo que ella dijo:

> Compraste 25 kg de almendras. Vendiste 47 veces, en gramos. El sistema dice 8,6 kg,
> la balanza dice 8,3. **¿Dónde están los 300 gramos?**
> Un click → el historial completo. La merma no se borra: se registra.

---

## Qué YA está hecho (no rehacer)

El dominio está resuelto. Auditoría contra lo que pidió la clienta:

| Ella pidió | Ya existe en el código |
|---|---|
| "cuánto queda" en la bolsa madre | fold sobre producto `granel` ✅ |
| "cuánto tiene fraccionado" | `fraccionamiento` → crea stock `envasado` propio ✅ |
| "cuánto se vende" | movimiento `venta` ✅ |
| Merma (se pudre, humedece, vence) | `MotivoAjuste: merma\|humedad\|rotura\|vencido` ✅ |
| "¿dónde están los 300g?" | `recuento` que registra + `resto` explícito ✅ |
| Alta con foto | `Scanner.tsx` + búsqueda por EAN ✅ (base) |

El modelo tiene decisiones que un ejercicio no suele tener y que acá valen oro:
tipos `Gramos`/`Unidades` que no se suman entre sí, dinero en centavos enteros,
`seq` monótono para orden total, el `resto` del fraccionamiento que no se redondea en
silencio. **Eso se conserva entero.**

---

## Qué FALTA para que sea producto (v1)

Tres huecos, en orden. Todo monousuario, todo localStorage todavía.

### 1. Movimiento `pedido` — "cuánto se encarga"

Ella quiere ver lo pedido al proveedor que aún no llegó. Es un tipo nuevo en la unión
`Movimiento`.

- **NO afecta el stock** (está "en camino", no en el local). Se muestra aparte.
- **SÍ dispara alerta**: "ya lo pediste, no lo vuelvas a pedir".
- Cuando llega, se convierte en `compra` (o se concilia contra ella).

Decisión de diseño pendiente: ¿el pedido se "cierra" solo al registrar la compra, o
es un paso manual? Empezar manual, es más simple y más honesto.

### 2. Descripción / beneficios, y alérgenos ocultos

La clienta **no usa alérgenos** (sí otras dietéticas, así que el sistema se conserva
pero queda oculto en su config). En su lugar pidió un campo de **descripción**: para
qué sirve una hierba, el té chino, beneficios. Texto libre, opcional, se muestra en
el detalle del producto.

⚠️ El sistema de alérgenos de tres estados es bueno y es diferencial — no se borra,
se esconde. Es una feature para vender a otras dietéticas más grandes.

### 3. El front — de ejercicio a producto usable

Es el grueso del trabajo y es la diferencia entre que ella lo abra o vuelva al
celular. Hoy es funcional pero de ejercicio (App.tsx de 718 líneas, atoms mínimos).

Requisitos que salieron de ella:
- **Moderno, intuitivo, rápido.** Se usa en el mostrador, a veces apurada.
- **Alta rápida desde el celular**: sacar foto, cargar datos con el pulgar. El resto
  (reportes, control) es más cómodo en la compu → responsive de verdad, no "entra en
  el ancho".
- **Las cuatro vistas del producto** que ella nombró, juntas y claras: cuánto queda,
  cuánto fraccionado, cuánto se vende, cuánto se encarga.
- **Alertas de stock bajo** visibles sin buscarlas.

⚠️ El front va DESPUÉS de los puntos 1 y 2. Un front hermoso sobre un modelo
incompleto es un producto que se ve bien y no sirve. Mismo orden que el juego: motor
antes que arte.

---

## Qué NO se hace en v1 (decidido, no olvidado)

| Qué | Cuándo | Por qué no ahora |
|---|---|---|
| **Multiusuario** (ella + marido) | v2 | Rompe la arquitectura: necesita servidor. Confirmado que al principio la usa una sola persona |
| **Backend / Firebase** | v2 | Sin multiusuario, localStorage alcanza. Cero costo de infra para la prueba |
| **Facturación ARCA** | v3, si la pide | Es un producto entero (es SIGEFA). Se deriva de las ventas que ya se registran — el modelo deja la puerta abierta sin construirla |
| **E-commerce / pedidos online / pagos** | nunca (acá) | Eso ya lo tiene con Pedix. QUIRAT es el stock que Pedix NO hace. No competir, complementar |
| **Envíos a domicilio** | nunca (acá) | Ídem |

---

## El plan de versiones y el cobro

**v1 — prueba, gratis, localStorage.** Stock + fraccionamiento + merma + pedido +
front nuevo. Cero costo de infra para vos, cero riesgo para ella. Sirve para una cosa:
ver si lo usa. Argumento de venta: *"usalo un mes, si no te sirve no me debés nada"*.

**v2 — si lo adopta: Firebase (Blaze) + multiusuario.** Acá aparece tu costo mensual,
y por eso acá aparece el cobro. Ya tenés la experiencia de SIGEFA con Blaze.
Referencia de mercado: ella paga ~20.000/mes a Pedix **más** otro sistema de registro
— hay lugar para un precio que le ahorre uno de los dos.

**v3 — facturación ARCA, opcional.** Reusa lo de SIGEFA. Se enchufa sobre las ventas.

**El cobro empieza cuando empieza tu costo** (v2). No antes.

---

## La decisión de arquitectura que se paga barata AHORA

**Multi-local desde el diseño de la v2.** El producto es para varias dietéticas, y
ella es la primera. Cuando entre Firebase, **cada dato cuelga de un `local`**
(`localId` en productos y movimientos).

No se construye en v1 (monousuario, un local implícito), pero se deja anotado como
invariante. Es el mismo aprendizaje que "personaje por `id`" en el juego: preverlo
cuesta un campo, agregarlo después cuesta una migración con datos reales adentro.

---

## Definición de terminado (v1)

1. La clienta puede dar de alta un producto sacándole una foto con el celular.
2. Puede cargar una compra de granel, fraccionarla, y ver las cuatro cantidades.
3. Puede registrar una merma con motivo, y el stock lo refleja sin borrar el hecho.
4. Puede registrar un pedido a proveedor y ver una alerta de "ya pedido".
5. Ve qué productos están por acabarse sin tener que buscarlos.
6. Lo usa en el mostrador desde el celular sin que le resulte incómodo.

El punto 6 es el único que no se puede testear con código. Se contesta mirándola
usarlo.
