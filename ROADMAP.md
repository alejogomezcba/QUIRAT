# ROADMAP — Back-office de dietética · Stock derivado

Para trabajar en VS Code con Claude Code. Fases secuenciales: cada una termina con
algo verificable.

**La regla que ordena todo: el diseño es la fase 6.** Va último a propósito. Es tu
fortaleza y tu tentación — si arrancás por ahí, en tres días tenés algo hermoso que
no calcula nada, y la pieza no demuestra lo que vino a demostrar.

---

## Los 4 plugins

| Plugin | Qué hace | Cuándo |
|---|---|---|
| **claude-mem** | Captura lo que pasa en cada sesión, lo comprime e inyecta el contexto relevante en la siguiente. Guarda todo local en SQLite | **Siempre.** Este proyecto son varios días |
| **ponytail** | Modo "senior vago": YAGNI, stdlib primero, sin abstracciones no pedidas. Marca cada atajo con un comentario `ponytail:` que nombra su ruta de mejora | **Siempre, MENOS fase 1** |
| **feature-dev** | Planificación por fases y orquestación. *(No pude verificar sus detalles — ajustá esta fila con lo que sepas)* | Fase 0 y en cada cambio de fase |
| **frontend-design** | Marco de diseño antes de codear: propósito, audiencia, dirección estética concreta. Evita el look genérico de IA | **Solo fase 6** |

### Por qué ponytail se apaga en la fase 1

Ponytail optimiza **el menor código que funcione**. Va a mirar la propagación de
incertidumbre del mix y decir, con razón, que un `boolean` alcanza.

En producción tendría razón. Pero esta pieza existe **para mostrar modelado de
dominio**: su función objetivo es la opuesta. Ponytail borraría exactamente el
código que te consigue el trabajo.

No lo desinstales. Apagalo en `src/features/stock` y dejalo prendido en el resto —
donde sí querés el menor código posible.

### Nota sobre claude-mem

Guarda todo local. Para desarrollo solo en tu máquina está bien; en una VM
compartida hay reparos de seguridad reportados. No es tu caso.

---

## Fase 0 — Setup

**Sale con:** proyecto que levanta, plugins configurados, cliente de OFF que trae
un producto por código de barras.

```bash
npm create vite@latest dietetica -- --template react-ts
cd dietetica && npm install && code .
```

En Claude Code:
```
/plugin        # confirmar ponytail, claude-mem, feature-dev instalados
               # frontend-design instalado pero NO lo invoques hasta la fase 6
```

- `CLAUDE.md` en la raíz. **Copiá las tres reglas no negociables del scope
  textuales.** No las resumas: son lo que evita que la app afirme ausencia.
- Cliente OFF mínimo: un `fetch` a
  `https://world.openfoodfacts.org/api/v2/product/{barcode}.json` con `User-Agent`
  propio.
- Probalo con un código de barras real de tu alacena.

**No escribas UI todavía.**

---

## Fase 1 — El fold · **PONYTAIL APAGADO**

**El corazón. Sin una sola línea de UI.**

**Sale con:** tests verdes que prueban que el stock derivado da exacto.

- `type Producto` como unión discriminada: `granel` | `envasado`
- `type Movimiento`: `compra` | `venta` | `ajuste` | `fraccionamiento`
- `type Cantidad`: gramos o unidades. **Nunca un `number` pelado** — un gramo y una
  unidad no se suman, y el compilador lo tiene que impedir
- **`stock(producto, movimientos) => Cantidad`** — fold puro. El corazón
- `MotivoAjuste`: merma | humedad | rotura | vencido | recuento. **Obligatorio**
- Alérgenos con tres estados: `fabricante` | `comercio` | `sin-cargar`
- Precio y costo en centavos, entero

**Tests primero.** Los tres que importan:

1. 50 movimientos mezclados → el stock da exacto
2. Fraccionamiento que no cierra: 25 kg → 48 paquetes de 500 g + resto explícito
3. Mix de alérgenos donde uno es `sin-cargar` → el resultado es incierto, no "sin"

Si ponytail está prendido acá, te colapsa el fold en un campo `stock` y perdés la
pieza. Es literalmente el código que te consigue el trabajo.

## Fase 2 — Datos sucios · ponytail prendido

**Sale con:** escaneás un EAN y el producto se da de alta con datos reales.

- Cliente OFF: `GET /api/v2/product/{ean}.json` con `User-Agent` propio
- Mapeo OFF → tus tipos. **Acá vive la suciedad:** campos faltantes, idiomas
  mezclados, productos sin foto, `allergens_tags` ausente
- **Loading / error / vacío / éxito / retry**
- EAN que OFF no conoce → alta manual, no un error
- Atribución ODbL visible

**El trabajo real de esta fase es el mapper.** Una ficha sin `allergens_tags` no es
un error: es el caso normal. Sale como `sin-cargar`, nunca como lista vacía.

## Fase 3 — UI mínima y fea · ponytail prendido, **frontend-design apagado**

**Sale con:** todo funciona, nada es lindo.

HTML sin estilos, o casi.

**Esta fase se siente mal a propósito.** Vas a querer abrir frontend-design. No.
Primero que ande.

---

## Fase 4 — Escáner · ponytail prendido

**Sale con:** escaneás algo de tu alacena y se da de alta.

- `BarcodeDetector` + `getUserMedia`
- Fallback: input manual de código. Firefox y iOS no lo soportan igual
- Permiso denegado → decilo, no rompas

---

## Fase 5 — Persistencia · ponytail prendido

**Sale con:** refrescás y el inventario sigue ahí.

- `localStorage` para productos y movimientos
- **Se persisten los movimientos, nunca el stock.** El stock se recalcula al
  cargar. Si guardás el stock, tiraste la tesis a la basura
- Filtros de categoría **en la URL** — un link compartido reabre el mismo estado

---

## Fase 6 — Diseño · **AHORA SÍ frontend-design**

**Sale con:** se ve como algo que alguien usaría.

Ahora abrís frontend-design. Pedile dirección estética explícita: **clara, densa,
casi de planilla.** Es una herramienta de mostrador, no una landing. Lo contrario de
EQUO. Si te sale oscuro premium, es la segunda foto del mismo truco.

Dos cosas tienen que **verse** distintas, no solo decir cosas distintas:
- Un alérgeno `sin-cargar` vs uno `declarado-ausente`
- Un stock derivado limpio vs uno con ajustes de merma detrás

---

## Fase 7 — Auditoría

**Tu propio proceso.** `DESIGN-IS-<fecha>/` con scope, evidence, scorecard, verdict.

Puntuá el principio #6 primero. Si da menos de 2, no importa el resto.

---

## Chequeo entre fases

Antes de pasar a la siguiente:

- [ ] ¿Salió lo que la fase decía que salía?
- [ ] ¿Los tests pasan?
- [ ] ¿Agregué algo que no está en los 7 puntos del scope? → **borralo**
- [ ] ¿Ponytail está donde corresponde para la fase que viene?

**Si en la fase 3 estás eligiendo colores, volvé a la fase 1.**

Y el chequeo que resume todo: **¿el stock sigue siendo derivado?** El día que
aparezca un campo `stock` en algún lado, la pieza dejó de existir.
