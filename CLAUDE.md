# QUIRAT

Back-office de dietética · stock derivado. Pieza de portfolio. **Marca ficticia** —
se declara en la superficie de usuario desde el día uno.

Docs de fondo: [00-scope.md](00-scope.md) (cerrado, manda), [MARCA.md](MARCA.md),
[ROADMAP.md](ROADMAP.md). Fases secuenciales; **el diseño es la fase 6**, va último.

## La tesis, en una línea

`stock(producto, movimientos) => Cantidad`. El stock se **deriva**, nunca se guarda.
El día que aparezca un campo `stock` en algún lado, la pieza dejó de existir.

## Las tres reglas no negociables

Copiadas textuales del scope. No se resumen: son lo que evita que la app afirme
ausencia. Un booleano en el lugar equivocado manda a alguien al hospital.

1. **"Sin gluten."** Solo: "la ficha de Open Food Facts no lo declara". Es una
   afirmación sobre la ficha, no sobre el producto.
2. **"Beneficios."** OFF no tiene ese campo. Mostrarlos sería inventarlos.
3. **Cualquier cosa en la que no distinga ausencia de dato de ausencia de alérgeno.**

Corolario: alérgenos con tres estados (`fabricante` | `comercio` | `sin-cargar`),
nunca un booleano. Una lista de alérgenos vacía se muestra como "nadie lo cargó",
nunca como "no tiene".

## Ponytail

Prendido siempre, **apagado en `src/features/stock`** (el fold). Ahí la función
objetivo es mostrar modelado de dominio: ponytail lo colapsaría a un campo `stock` y
borraría justo el código que importa.

## Constraints

- Sin backend, sin auth, sin pasarela. Persistencia: `localStorage` (fase 5) —
  se persisten los movimientos, **nunca** el stock.
- **ODbL**: atribución a Open Food Facts obligatoria. Fotos CC-BY-SA.
- OFF: 1 llamada = 1 acción real del usuario. `User-Agent` propio.

## Stack

Vite + React + TypeScript.
