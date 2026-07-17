// ponytail: PRENDIDO. Pegamento fino entre el cliente OFF y el mapper.
// El estado "buscando" (loading) es de la UI, no vive acá: es el tiempo antes de que
// la promesa resuelva. Estos son los estados con los que la promesa TERMINA.

import { fetchProduct } from '../../off';
import { mapearOff, type BorradorEnvasado } from './mapear';

export type Busqueda =
  | { estado: 'encontrado'; borrador: BorradorEnvasado }
  | { estado: 'desconocido'; ean: string } // OFF no lo conoce → alta manual, NO es un error
  | { estado: 'error'; ean: string; mensaje: string }; // red/servidor → la UI ofrece reintentar

export async function buscarEan(ean: string): Promise<Busqueda> {
  try {
    const p = await fetchProduct(ean);
    if (!p) return { estado: 'desconocido', ean };
    return { estado: 'encontrado', borrador: mapearOff(ean, p) };
  } catch (e) {
    return { estado: 'error', ean, mensaje: e instanceof Error ? e.message : 'error de red' };
  }
}
