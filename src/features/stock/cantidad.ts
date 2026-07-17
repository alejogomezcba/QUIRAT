// ponytail: APAGADO. Ver tipos.ts.
// Aritmética de Cantidad con seguridad de unidad. Las sobrecargas hacen que
// `sumar(g(5), un(3))` NO compile: gramos y unidades no se mezclan. El guard en
// runtime es la red por si algún dato entra mal tipado (ej: desde localStorage).

import { g, un, type Cantidad, type Gramos, type Unidades } from './tipos';

export function sumar(a: Gramos, b: Gramos): Gramos;
export function sumar(a: Unidades, b: Unidades): Unidades;
export function sumar(a: Cantidad, b: Cantidad): Cantidad {
  if (a.unidad !== b.unidad) {
    throw new Error(`no se suman ${a.unidad} con ${b.unidad}`);
  }
  return a.unidad === 'g' ? g(a.valor + b.valor) : un(a.valor + b.valor);
}

export function negar(c: Gramos): Gramos;
export function negar(c: Unidades): Unidades;
export function negar(c: Cantidad): Cantidad {
  return c.unidad === 'g' ? g(-c.valor) : un(-c.valor);
}

// Estrecha una Cantidad a la unidad esperada, o tira. Para leer .valor con seguridad.
export function comoGramos(c: Cantidad): Gramos {
  if (c.unidad !== 'g') throw new Error(`se esperaban gramos, vino ${c.unidad}`);
  return c;
}

export function comoUnidades(c: Cantidad): Unidades {
  if (c.unidad !== 'un') throw new Error(`se esperaban unidades, vino ${c.unidad}`);
  return c;
}
