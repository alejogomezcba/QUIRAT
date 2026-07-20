# Brief fase 6 — QUIRAT

Pegar esto en Claude Code con `frontend-design` activo.
Contexto completo: `MARCA.md` y `00-scope.md`.

---

## Qué es

Back-office de inventario para una dietética. **Herramienta de mostrador**, no
landing. La usa el dueño, parado, ocho horas por día, para saber cuánto tiene de
verdad y por qué.

## Antibrief — leer primero

**NO** quiero: hero, gradientes, dorado, hojitas, hojas de olivo, texturas kraft,
paleta oscura premium, nada "orgánico", nada "wellness", nada de estilo de vida.

El proyecto anterior de este portfolio es una marca de catering premium, oscura y
editorial. **Si esto se le parece en algo, falló.** La pieza existe justamente para
demostrar lo contrario.

## Dirección

**Clara, densa, casi de planilla.** Se ve bien porque es correcta, no porque sea
linda. La referencia mental es un instrumento de medición, no una marca.

Un solo color de acento. Todo lo demás es información.

---

## EL PROBLEMA DIFÍCIL — esto es el 80% del brief

### Tres estados de confianza, visualmente distintos

| Estado | Significa |
|---|---|
| `fabricante` | La ficha de Open Food Facts lo declara |
| `comercio` | Lo cargó el dueño a mano |
| `sin-cargar` | Nadie dijo nada |

**`sin-cargar` NO es un error.** Es el caso **normal** del dataset — Open Food Facts
es colaborativa e incompleta por diseño.

Por lo tanto NO puede verse como:

- ❌ un error (rojo, ícono de alerta, triángulo)
- ❌ una advertencia (amarillo, "atención")
- ❌ un vacío (celda en blanco, guion, "—", "N/A")
- ❌ un estado de carga (skeleton, spinner)

**Tiene que leerse como una afirmación deliberada:** *"esta ficha no tiene alérgenos
cargados"*. Es información, no ausencia de información.

Y `fabricante` vs `comercio` son **dos niveles de confianza distintos**. Para alguien
con celiaquía, "el fabricante no lo declara" y "el dueño dijo que no tiene" no son lo
mismo, y la interfaz tiene que dejarlo ver sin que haya que leer una leyenda.

### Dos estados de stock, visualmente distintos

- Un stock derivado **limpio** (solo compras y ventas)
- Un stock derivado **con ajustes de merma detrás** (alguien tuvo que corregir)

Los dos son válidos. El segundo no es un problema. Pero no pueden verse igual: el
dueño tiene que saber de un vistazo cuáles productos vienen cerrando y cuáles no.

---

## Restricciones duras

- **Densidad.** El dueño mira 200 productos. **Tabla, no tarjetas.** Nada de grids
  de cards con mucho aire.
- **Números tabulares**, alineados a la derecha. `8,3 kg` tiene que poder compararse
  visualmente contra `12,5 kg` en la columna. Esto no es negociable: es una app de
  medir.
- **Granel y envasado** tienen que distinguirse en la tabla sin leer la etiqueta.
  Son dos tipos de producto con dos aritméticas distintas.
- **Móvil.** Se usa parado, con una mano, atrás del mostrador. No es un dashboard de
  escritorio.
- **Un ajuste exige motivo.** El formulario tiene que hacer que saltearlo sea difícil,
  no imposible-pero-molesto.

## Voz — literal, de `MARCA.md`

| ✅ Así | ❌ Nunca |
|---|---|
| "La ficha no declara gluten" | "Sin gluten" / "Apto celíacos" |
| "Esta ficha no tiene alérgenos cargados" | *(lista vacía)* |
| "Faltan 300 g. Registrá el motivo" | *(ajustar en silencio)* |
| "Fibra: 12 g/100g (ficha OFF)" | "Mejora la digestión" |

Atribución a Open Food Facts visible. Es ODbL: obligatoria, no cortesía.

Declaración de marca ficticia visible en la superficie de usuario.

---

## Qué NO decide este brief

**El logo.** Es un logotipo tipográfico y se hace aparte, en Figma. No lo generes.

## El entregable

Los estados de incertidumbre resueltos. Si al terminar puedo sacar **una captura de
la tabla de inventario** y que alguien entienda en 5 segundos la diferencia entre
"no tiene gluten", "el dueño dice que no tiene gluten" y "nadie lo cargó" —
la fase 6 terminó.

Todo lo demás es secundario.
