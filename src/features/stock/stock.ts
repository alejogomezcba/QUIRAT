// ponytail: APAGADO. Ver tipos.ts. Este archivo es la tesis de la pieza.
//
//   stock(producto, movimientos) => Cantidad
//
// Función pura. El stock se DERIVA, nunca se guarda. El día que exista un campo
// `stock` en algún lado, la pieza dejó de existir.

import { sumar, comoGramos, comoUnidades } from './cantidad';
import { g, un, type Cantidad, type Gramos, type Movimiento, type Producto, type Unidades } from './tipos';

// Delta en gramos que un movimiento aporta al stock de un producto granel dado.
function deltaGranel(id: string, m: Movimiento): Gramos {
  switch (m.tipo) {
    case 'compra':
      return m.productoId === id ? comoGramos(m.cantidad) : g(0);
    case 'venta':
      return m.productoId === id ? g(-comoGramos(m.cantidad).valor) : g(0);
    case 'ajuste':
      // cantidad ya viene signada (merma negativa, recuento a lo contado).
      return m.productoId === id ? comoGramos(m.cantidad) : g(0);
    case 'fraccionamiento':
      // Sale del cajón TODO lo que se sacó (paquetes + resto). El resto no vuelve al granel:
      // es merma explícita del proceso (la cuchara, lo que se cae, el polvo).
      return m.desde.productoId === id ? g(-m.desde.cantidad.valor) : g(0);
  }
}

// Delta en unidades que un movimiento aporta al stock de un producto envasado dado.
function deltaEnvasado(id: string, m: Movimiento): Unidades {
  switch (m.tipo) {
    case 'compra':
      return m.productoId === id ? comoUnidades(m.cantidad) : un(0);
    case 'venta':
      return m.productoId === id ? un(-comoUnidades(m.cantidad).valor) : un(0);
    case 'ajuste':
      return m.productoId === id ? comoUnidades(m.cantidad) : un(0);
    case 'fraccionamiento':
      return m.hacia.productoId === id ? m.hacia.cantidad : un(0);
  }
}

// El fold. Granel acumula gramos, envasado acumula unidades. El tipo de retorno
// sigue al tipo del producto — nunca se confunden gramos con unidades.
export function stock(producto: Producto, movimientos: Movimiento[]): Cantidad {
  if (producto.tipo === 'granel') {
    return movimientos.reduce<Gramos>((acc, m) => sumar(acc, deltaGranel(producto.id, m)), g(0));
  }
  return movimientos.reduce<Unidades>((acc, m) => sumar(acc, deltaEnvasado(producto.id, m)), un(0));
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
): Extract<Movimiento, { tipo: 'fraccionamiento' }> {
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
