# QUIRAT — Prueba de mostrador (definición de terminado v1)

El código de v1 está hecho y revisado. Lo único que falta no se testea con código: **mirarla
usarlo en el celular, en el mostrador, parada y apurada.** Esta es la lista para esa prueba.

Hacé cada paso **en el teléfono** (no en la compu) y anotá el resultado. La columna "Resultado"
es el registro: qué anduvo, qué la trabó, qué habría que ajustar.

> Los 6 puntos salen de la definición de terminado en [`00-scope.md`](00-scope.md). El punto 6
> es el único que no tiene respuesta en verde/rojo automática: se contesta observándola.

---

## Antes de empezar

- [ ] Abrir QUIRAT en el celular de la clienta (o uno equivalente), no en la compu.
- [ ] Si hay datos de ejemplo, decidir si prueba sobre el ejemplo o vacía y carga lo suyo.
- [ ] Estar al lado, callado, mirando **dónde duda** — eso es el dato, no lo que dice después.

---

## Los 6 puntos

| # | En el celular, hacé esto | Qué mirar | Resultado |
|---|---|---|---|
| 1 | **+ Producto** (barra de abajo) → **Escanear** el código de un paquete real | ¿La cámara abre? ¿Trae nombre/datos de Open Food Facts? ¿El teclado no le pelea el campo? | |
| 2 | Cargar un **granel** (ej. almendras) → **Movimiento → Compra** 25 kg → **Fraccionar** a paquetes de 500 g | En el detalle: ¿las **cuatro cantidades** (queda / fraccionado / se vende / se encarga) dan lo esperado? ¿El **resto** del fraccionamiento aparece explícito? | |
| 3 | **Movimiento → Ajuste**, motivo *merma*, −300 g | El stock baja, pero en el historial **la merma queda registrada** (no se borra). Sin motivo no deja registrar: correcto. | |
| 4 | **Movimiento → Pedido**, encargar 10 kg | Aparece la marca **"ya pedido"** en la card. Después, en el historial, **Cerrar** el pedido → la marca se apaga y el evento queda en la historia. | |
| 5 | Vender hasta dejar algún producto por debajo del 15% de su pico | Arriba, **sin filtrar ni buscar**, la banda **"Por acabarse"** lo muestra y es clickeable al detalle. | |
| 6 | Usar **todo lo de arriba parada, con una sola mano**, como en el mostrador | ¿Los botones y campos se tocan bien (44px)? ¿El modal-hoja se cierra fácil? ¿La barra de abajo le queda a mano? **¿Qué la incomoda?** | |

---

## Lo que NO es parte de esta prueba (y por qué)

- **Multiusuario / que lo use también el marido** → v2. Al principio la usa una sola persona.
- **Que funcione sin internet en varios dispositivos** → v2 (hoy todo vive en un navegador).
- **Facturar** → v3, si la pide. QUIRAT es el stock que Pedix no hace, no un POS.

## Después de la prueba

- [ ] Anotar en la tabla qué la trabó (esos son los primeros arreglos reales, con señal).
- [ ] Si algo del **modelo** falló (una cantidad que no cierra), es prioridad — es la tesis.
- [ ] Si algo del **frente** la incomodó, entra a la lista de fase 2 con caso de uso real detrás.
- [ ] Recién con esta prueba andando se piensa v2 (Firebase). Antes, sería construir sin señal.
