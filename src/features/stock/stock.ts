// ponytail: APAGADO. Ver tipos.ts. Este archivo es la tesis de la pieza.
//
//   stock(producto, movimientos) => Cantidad
//
// Función pura. El stock se DERIVA, nunca se guarda. El día que exista un campo
// `stock` en algún lado, la pieza dejó de existir.
//
// El fold ordena por fecha y ya NO conmuta: un recuento (medición absoluta) pisa el
// acumulado a su fecha; el resto (deltas) acumula. La realidad tampoco conmuta —
// vender 200 y después contar 8300 no es lo mismo que contar 8300 y después vender 200.
//
// ponytail: reconstrucción total en cada llamada. Barato en un mostrador (cientos de
// movimientos). A escala event-sourced (100k+), agregar un snapshot { hasta_movimiento_id,
// stock } como CACHÉ — no fuente de verdad: siempre reconstruible desde cero y comparable.
// Si el snapshot difiere de la reconstrucción, el bug está en el caché, no en la historia.
// El snapshot es un campo `stock` guardado — lo único que la tesis prohíbe — salvo por el
// hasta_movimiento_id y el camino de reconstrucción, que es toda la diferencia. Pensado, no hecho.

import { sumar, comoGramos, comoUnidades } from './cantidad';
import { g, un, type Cantidad, type Gramos, type Movimiento, type NuevoMovimiento, type Producto, type Unidades } from './tipos';

// Movimientos de DELTA: todos menos el recuento. El recuento es medición absoluta y lo maneja
// el fold, no las funciones delta — por eso lo excluimos del tipo, no lo mapeamos a 0.
type MovimientoDelta = Exclude<Movimiento, { tipo: 'recuento' }>;

// Copia ordenada por seq (orden total, sin empates). El orden vive en `seq`, no en la posición
// del array ni en `fecha` — así el fold da lo mismo aunque localStorage devuelva todo barajado.
function ordenar(movs: Movimiento[]): Movimiento[] {
  return [...movs].sort((a, b) => a.seq - b.seq);
}

// Delta en gramos que un movimiento aporta al stock de un granel.
function deltaGranel(id: string, m: MovimientoDelta): Gramos {
  switch (m.tipo) {
    case 'compra':
      return m.productoId === id ? comoGramos(m.cantidad) : g(0);
    case 'venta':
      return m.productoId === id ? g(-comoGramos(m.cantidad).valor) : g(0);
    case 'ajuste':
      // cantidad SIGNADA: merma/humedad/rotura/vencido restan (negativo).
      return m.productoId === id ? comoGramos(m.cantidad) : g(0);
    case 'fraccionamiento':
      // Sale del cajón TODO lo que se sacó (paquetes + resto). El resto no vuelve al granel:
      // es merma explícita del proceso (la cuchara, lo que se cae, el polvo).
      return m.desde.productoId === id ? g(-m.desde.cantidad.valor) : g(0);
    case 'pedido':
    case 'pedido-cerrado':
      // No afectan el stock: el pedido está en camino (no en el local), el cierre es sólo estado.
      return g(0);
    default: {
      // El compilador obliga a manejar cada variante nueva acá: 0 sería una respuesta
      // plausible y equivocada para un caso no previsto. Mismo argumento que Cantidad sobre number.
      const _exhaustivo: never = m;
      throw new Error(`movimiento no manejado: ${JSON.stringify(_exhaustivo)}`);
    }
  }
}

// Delta en unidades que un movimiento aporta al stock de un envasado.
function deltaEnvasado(id: string, m: MovimientoDelta): Unidades {
  switch (m.tipo) {
    case 'compra':
      return m.productoId === id ? comoUnidades(m.cantidad) : un(0);
    case 'venta':
      return m.productoId === id ? un(-comoUnidades(m.cantidad).valor) : un(0);
    case 'ajuste':
      return m.productoId === id ? comoUnidades(m.cantidad) : un(0);
    case 'fraccionamiento':
      return m.hacia.productoId === id ? m.hacia.cantidad : un(0);
    case 'pedido':
    case 'pedido-cerrado':
      // No afectan el stock: el pedido está en camino (no en el local), el cierre es sólo estado.
      return un(0);
    default: {
      const _exhaustivo: never = m;
      throw new Error(`movimiento no manejado: ${JSON.stringify(_exhaustivo)}`);
    }
  }
}

const cero = (p: Producto): Cantidad => (p.tipo === 'granel' ? g(0) : un(0));

// Un paso del fold: recuento pisa el acumulado; el resto acumula su delta. El acumulador
// mantiene siempre la unidad del producto (invariante de cero()+aplicar), de ahí los casts.
function aplicar(p: Producto, acc: Cantidad, m: Movimiento): Cantidad {
  if (p.tipo === 'granel') {
    const a = acc as Gramos;
    if (m.tipo === 'recuento') return m.productoId === p.id ? comoGramos(m.contado) : a;
    return sumar(a, deltaGranel(p.id, m));
  }
  const a = acc as Unidades;
  if (m.tipo === 'recuento') return m.productoId === p.id ? comoUnidades(m.contado) : a;
  return sumar(a, deltaEnvasado(p.id, m));
}

// El fold. El tipo de retorno sigue al del producto — nunca se confunden gramos con unidades.
export function stock(producto: Producto, movimientos: Movimiento[]): Cantidad {
  return ordenar(movimientos).reduce((acc, m) => aplicar(producto, acc, m), cero(producto));
}

// El valor máximo que alcanzó el stock en su historia: el "frasco lleno" de referencia para
// dibujar el nivel. Mismo fold, guardando el pico. Presentación, no dominio, pero reusa el paso.
export function picoStock(producto: Producto, movimientos: Movimiento[]): number {
  let max = 0;
  ordenar(movimientos).reduce((acc, m) => {
    const sig = aplicar(producto, acc, m);
    if (sig.valor > max) max = sig.valor;
    return sig;
  }, cero(producto));
  return max;
}

// Arma un fraccionamiento y hace explícito el resto que "no cierra". No redondea:
// dado lo que se sacó del granel y cuántos paquetes salieron, el resto es la diferencia.
// 25 kg sacados, 48 paquetes de 500 g => 24 kg empaquetados, 1 kg de resto. Visible, no mudo.
export function fraccionar(
  granelId: string,
  envasadoId: string,
  gramosSacados: Gramos,
  paquetes: number,
  pesoNeto: Gramos,
  fecha: string,
): Extract<NuevoMovimiento, { tipo: 'fraccionamiento' }> {
  const empaquetado = paquetes * pesoNeto.valor;
  const resto = gramosSacados.valor - empaquetado;
  if (resto < 0) {
    throw new Error(`imposible: ${paquetes} paquetes de ${pesoNeto.valor}g necesitan más de ${gramosSacados.valor}g`);
  }
  return {
    tipo: 'fraccionamiento',
    desde: { productoId: granelId, cantidad: gramosSacados },
    hacia: { productoId: envasadoId, cantidad: un(paquetes) },
    resto: g(resto),
    fecha,
  };
}

// ── Pedidos ("cuánto se encarga") — no tocan el stock, se derivan aparte ─────────────
// Un pedido está ABIERTO hasta que un `pedido-cerrado` lo referencia por su seq. Event-sourced:
// no se muta el pedido; el cierre es otro evento. Así el "ya pedido" se apaga sin borrar historia.
export function pedidosAbiertos(id: string, movimientos: Movimiento[]): Array<Extract<Movimiento, { tipo: 'pedido' }>> {
  const cerrados = new Set(
    movimientos.filter((m): m is Extract<Movimiento, { tipo: 'pedido-cerrado' }> => m.tipo === 'pedido-cerrado').map((m) => m.pedidoSeq),
  );
  return movimientos.filter(
    (m): m is Extract<Movimiento, { tipo: 'pedido' }> => m.tipo === 'pedido' && m.productoId === id && !cerrados.has(m.seq),
  );
}

// ¿Hay un pedido abierto? Para la alerta "ya pedido, no lo vuelvas a pedir".
export function tienePedidoAbierto(id: string, movimientos: Movimiento[]): boolean {
  return pedidosAbiertos(id, movimientos).length > 0;
}

// La 4ª cantidad: cuánto está encargado y sin llegar (suma de los pedidos abiertos).
export function cantidadPedida(producto: Producto, movimientos: Movimiento[]): Cantidad {
  const abiertos = pedidosAbiertos(producto.id, movimientos);
  if (producto.tipo === 'granel') {
    return abiertos.reduce<Gramos>((acc, p) => sumar(acc, comoGramos(p.cantidad)), g(0));
  }
  return abiertos.reduce<Unidades>((acc, p) => sumar(acc, comoUnidades(p.cantidad)), un(0));
}
