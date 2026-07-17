// Cliente mínimo de Open Food Facts (fase 0).
// Solo trae la ficha cruda por código de barras. El mapeo OFF -> tipos del dominio
// es fase 2; acá no se interpreta nada, solo se busca.
//
// Constraint del scope: 1 llamada = 1 acción real del usuario, y User-Agent propio.
// ODbL: los datos son de Open Food Facts, atribución obligatoria en la UI (fase 2).

const BASE = 'https://world.openfoodfacts.org/api/v2';
const USER_AGENT = 'QUIRAT/0.0 (portfolio; sigefa.sas@gmail.com)';

// Ficha cruda de OFF. Se tipa laxo a propósito: la suciedad se maneja en el mapper (fase 2).
export type OffProduct = Record<string, unknown>;

/** Busca un producto por EAN. Devuelve la ficha cruda, o null si OFF no lo conoce. */
export async function fetchProduct(barcode: string): Promise<OffProduct | null> {
  const res = await fetch(`${BASE}/product/${encodeURIComponent(barcode)}.json`, {
    headers: { 'User-Agent': USER_AGENT },
  });
  // OFF devuelve 404 (status 0) para un EAN que no conoce. Eso NO es un error de red:
  // es el caso "alta manual" del scope. Solo el resto de los !ok es un fallo real.
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`OFF respondió ${res.status}`);
  const data = (await res.json()) as { status?: number; product?: OffProduct };
  return data.status === 1 && data.product ? data.product : null;
}
