# 00 — Scope Lock

**Pieza #2 del portfolio · Back-office de dietética · Stock derivado**

> **Este scope está cerrado.** Es el tercer replanteo del proyecto. Cambió tres veces
> porque la pregunta portfolio-vs-producto estaba abierta; ya se cerró: **portfolio**.
> A partir de acá, todo cambio se discute contra este documento, no lo reemplaza.

---

## La tesis

**El stock no es un campo. Es un `fold` sobre movimientos.**

```ts
stock(producto, movimientos) => Cantidad
```

Función pura. El stock se **deriva**, nunca se guarda.

Todo tutorial de inventario hace `producto.stock -= 2`. Funciona hasta que el dueño
pregunta *"¿por qué tengo 8,3 kg si compré 25?"* — y no hay respuesta, porque cada
mutación destruyó la historia.

En una dietética esa pregunta se hace todas las semanas: el granel siempre pierde.
Humedad, la cuchara, lo que se cae, lo que se regala.

**Todo lo demás en esta pieza es andamiaje alrededor de esa función.**

## Usuario primario y tarea primaria

- **Usuario primario real:** reclutador / cliente potencial. ~90 segundos.
- **Tarea primaria (real):** decidir si Alejo **sabe modelar un dominio**. EQUO deja
  esa pregunta abierta: todos sus formularios son mocks.
- **Usuario ficticio (in-world):** el dueño de una dietética, atrás del mostrador.
- **Tarea (in-world):** saber cuánto le queda de verdad, y por qué.

## La pregunta que contesta

> ¿Este tipo sabe hacer algo más que páginas lindas?

Si el reclutador cierra la pestaña sin poder contestarla, la pieza falló por más
linda que esté.

## El momento de la demo

> Compraste una bolsa de 25 kg de almendras.
> Vendiste 47 veces, en gramos.
> El sistema dice 8,6 kg. La balanza dice 8,3 kg.
> **¿Dónde están los 300 gramos?**

Un click → el historial completo. Cada movimiento, con fecha y motivo. Y un ajuste
de merma que **no borra la diferencia: la registra**.

Ningún POS genérico contesta eso, porque todos guardan el stock como número.

---

## El dominio

### El split que ningún POS genérico hace

```ts
type Producto =
  | { tipo: 'granel';   id: string; nombre: string
      precioPorKg: Centavos }                                    // sin EAN, peso variable
  | { tipo: 'envasado'; id: string; nombre: string
      ean: string; pesoNeto: Gramos; precioUnitario: Centavos }  // con EAN, unidades
```

Unión discriminada. Dos flujos de alta, dos de stock, dos de venta. Un POS genérico
maneja unidades y se rompe con la venta por peso — por eso las dietéticas usan Excel.

### Los movimientos

```ts
type Movimiento =
  | { tipo: 'compra';          cantidad: Cantidad; costo: Centavos }
  | { tipo: 'venta';           cantidad: Cantidad; precio: Centavos }
  | { tipo: 'ajuste';          cantidad: Cantidad; motivo: MotivoAjuste }
  | { tipo: 'fraccionamiento'; desde: ...; hacia: ... }
```

**`fraccionamiento` es el más difícil y el más real:** comprás 25 kg de granel,
envasás 40 paquetes de 500 g con tu etiqueta. Sale stock de un producto granel,
entra stock de un producto envasado, y **casi nunca cierra exacto** — 25 kg no dan
50 paquetes, dan 48 y un resto.

`motivo` en el ajuste no es opcional. Merma, humedad, rotura, vencido, recuento.
Un ajuste sin motivo es un `producto.stock = 8.3` con más pasos.

### La incertidumbre — sobrevive de la versión anterior

Para un celíaco, estas tres cosas son distintas y la app las distingue:

| Estado | Qué significa |
|---|---|
| `declarado-por-fabricante` | Viene de la ficha de OFF |
| `declarado-por-comercio` | Lo cargó el dueño a mano |
| `sin-cargar` | Nadie dijo nada |

**Un booleano acá es el bug que manda a alguien al hospital.** La app nunca afirma
ausencia: dice quién lo declaró y con qué confianza.

Y nunca muestra **efectos**, solo **datos**. No existe la palabra "beneficios" en
esta app: OFF no tiene ese campo, y para mostrarlos habría que inventarlos.

---

## Alcance

### v1 — lo único que se construye

1. **`stock()` como fold puro** — el corazón, con tests
2. **Alta de producto**: granel manual / envasado escaneando (OFF autocompleta
   nombre, marca, alérgenos)
3. **Registrar movimientos**: compra, venta, ajuste con motivo, fraccionamiento
4. **Inventario por categoría** con stock derivado en vivo
5. **Historial por producto** — el momento de la demo

Persistencia: `localStorage`. Sin backend, mismo constraint que EQUO.

### Fuera de v1 — decidido, no olvidado

- **Carrito y proceso de compra.** Es lo que muestran todos. No demuestra nada que
  el fold no demuestre mejor.
- **Tienda para el cliente final.** Es la otra app: otro usuario, otras pantallas.
- **Hierbas.** Cobertura fina en OFF + territorio de afirmaciones medicinales.
- **Lotes y vencimientos, proveedores, precios de venta, reportes.** Cada uno es
  legítimo y cada uno es un mes.

## Anti-objetivos

Esta pieza NO lleva: hero, galería, blog, testimonios, logos, "nosotros", ni paleta
oscura premium. **Si se parece a EQUO, es la segunda foto del mismo truco.**

Dirección estética: **clara, densa, casi de planilla.** Es una herramienta de
mostrador, no una landing. Se ve bien porque es correcta, no porque sea linda.

## Los momentos de la verdad

1. **El fold** — ¿el stock sale bien después de 50 movimientos mezclados?
2. **Fraccionamiento que no cierra** — 25 kg → 48 paquetes y un resto. ¿Qué hace?
3. **Ajuste sin motivo** — ¿la app lo impide, o deja pasar el `stock = 8.3` disfrazado?
4. **Escanear** — ¿anda con algo del escritorio del reclutador?
5. **Alérgeno sin cargar** — ¿dice "no declara" o dice "nadie lo cargó"?

## Constraints

- Sin backend, sin auth, sin pasarela.
- **Declarar la demo en la superficie de usuario desde el día uno.** Lección de EQUO.
- **ODbL**: atribución a Open Food Facts obligatoria. Fotos CC-BY-SA.
- **Términos de OFF:** 1 llamada = 1 acción real del usuario. `User-Agent` propio.
- **Ponytail apagado en `src/features/stock`.**

## Riesgos

**Ponytail te borra la pieza.** Va a mirar el fold y decir que un campo `stock`
alcanza. En producción tendría razón. Esta pieza existe **para mostrar**: función
objetivo opuesta. Apagalo en `src/features/stock`, dejalo en el resto.

**Scope creep.** Ya pasó dos veces: aparecieron "beneficios", "hierbas", carrito y
tienda después del primer scope. Los 5 puntos de v1 son el techo.

**Repetir EQUO.** Si estás eligiendo tipografías antes de que el fold pase los
tests, frenaste en el lugar equivocado. El diseño es la fase 6 **por diseño**.

## Definición de terminado

1. 50 movimientos mezclados → el stock derivado da exacto.
2. El reclutador escanea algo y el producto se da de alta con datos reales.
3. Un fraccionamiento que no cierra deja un resto explícito, no un redondeo mudo.
4. Un ajuste exige motivo.
5. Click en un producto → historial completo. Cada gramo tiene un porqué.
6. Un alérgeno sin cargar se ve distinto de uno declarado ausente.

Los seis andan o no está lista. **Ninguno de los seis es visual.**
