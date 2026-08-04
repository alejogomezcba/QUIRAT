# QUIRAT

Sistema de stock para dietéticas y herboristerías. React + TypeScript + Vite.
**Producto real:** hay una clienta (una dietética) que lo va a usar de prueba, y la
intención es venderlo a varias. No es un ejercicio.

## Comandos

```bash
npm run dev
npm test          # vitest
npm run build     # tsc -b && vite build — tiene que pasar limpio
npm run lint      # oxlint
```

`npm test` y `npm run build` pasan antes de dar cualquier cosa por terminada.

---

## La tesis — romper esto es romper el producto

**El stock no es un campo. Es un `fold` sobre movimientos.**

```ts
stock(producto, movimientos) => Cantidad
```

El stock se **deriva**, nunca se guarda. El día que exista un campo `stock` guardado
en algún lado, el producto perdió lo único que lo diferencia de un POS genérico.

Vive en `src/features/stock/`. Ahí el `ponytail` está APAGADO a propósito: la función
objetivo es el modelado correcto, no el menor código. No "simplificar" ese módulo
colapsando tipos o guardando el stock.

### Invariantes del dominio (ya implementados — respetarlos, no reinventarlos)

- **`Cantidad` nunca es un `number` pelado.** `Gramos` y `Unidades` son tipos
  distintos que no se suman entre sí. El compilador lo impide y así tiene que quedar.
- **Dinero en `Centavos` enteros.** Nunca floats para plata.
- **`seq` es el orden total**, no la fecha. Dos movimientos pueden compartir fecha; el
  fold ordena por `seq`. No ordenar por `fecha`.
- **El `recuento` registra, no borra.** Es una medición absoluta que pisa el
  acumulado a su `seq`; guarda lo contado, nunca la diferencia. Es la respuesta a
  "¿dónde están los 300 gramos?".
- **El `resto` del fraccionamiento es explícito.** Lo que se sacó del granel y no
  entró en paquetes se registra como merma del proceso, no se redondea en silencio.
- **La merma tiene motivo** (`merma|humedad|rotura|vencido`). No es un ajuste anónimo:
  es plata que se compró y se tiró, y el dueño tiene que poder verla.
- **El `switch` sobre `Movimiento` es exhaustivo** (`never` en el default). Un tipo
  nuevo de movimiento obliga a manejarlo en cada lugar; `0` no es una respuesta válida
  para un caso no previsto.

---

## Cómo se trabaja acá

**El dominio ya está resuelto. No rehacerlo.** El trabajo pendiente es agregar lo que
falta y hacer usable el frente — no reescribir `stock.ts`.

**Un tipo nuevo de movimiento se agrega en la unión, no como caso especial.** Si algo
es un evento que le pasa al inventario, es un `Movimiento` con su variante, y el fold
lo maneja. No se resuelve con un flag suelto ni un campo en `Producto`.

**El front va después del modelo.** Un frente lindo sobre un modelo incompleto es un
producto que se ve bien y no sirve. Completar el dominio primero.

**Honestidad con los datos que no se pueden leer.** `persistencia.ts` ya lo hace: si
el esquema no coincide, no inventa un stock — declara incompatible. Mantener ese
criterio en todo lo que toque datos.

---

## Estado y qué sigue

Ver `ROADMAP.md` para las fases. Resumen:

- **v1:** completa y probada (28 tests). Dominio (incluye `pedido` y las cuatro cantidades),
  campo descripción, alérgenos ocultables, frente usable con ergonomía mobile. Falta lo único
  que no se testea con código: probarlo en el celular con la clienta.
- **v2 (si la clienta lo adopta):** Firebase + multiusuario.
- **v3 (opcional):** facturación ARCA.

Ver `00-scope.md` para el porqué de cada decisión y lo que está
explícitamente fuera de alcance.

---

## Fuera de alcance (decidido, no reabrir sin leer el scope)

| Qué | Cuándo |
|---|---|
| Multiusuario / backend / Firebase | v2 |
| Facturación ARCA | v3, si la pide |
| E-commerce, pedidos online, pagos, envíos | Nunca acá — eso ya lo tiene con Pedix |

QUIRAT es el stock que Pedix NO hace. No competir con Pedix: complementarlo.

## Convenciones

- Español rioplatense en comentarios y copy. Inglés en el código.
- Sin dependencias nuevas sin justificar. Hoy el proyecto es solo React — mantenerlo
  liviano.
- `ponytail` PRENDIDO en todo el código MENOS `src/features/stock/` (ahí, apagado).
