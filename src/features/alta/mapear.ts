// ponytail: PRENDIDO acá (no es el fold). Menor código que funcione, defensivo.
//
// El trabajo real de la fase 2. OFF es colaborativo e incompleto (CV 23%, como las
// semillas del algarrobo): campos faltantes, idiomas mezclados, líquidos, sin foto.
// El mapper no finge que los datos están limpios: extrae lo que hay y deja explícito
// lo que falta. Lo que no puede afirmar, no lo afirma.

import { g, type Alergeno, type Alergenos, type Gramos } from '../stock/tipos';
import type { OffProduct } from '../../off';

// Lo que OFF puede darnos de un envasado. Campos opcionales = OFF no los trae → alta manual.
// El precio NUNCA sale de OFF: lo pone el comercio. No está acá a propósito.
export type BorradorEnvasado = {
  ean: string;
  nombre?: string; // undefined = OFF no lo trae
  pesoNeto?: Gramos; // undefined = OFF no lo trae, o unidad no soportada (ej: ml)
  alergenos: Alergenos; // {} = nada declarado ⇒ todo sin-cargar. NUNCA "sin".
  foto?: string; // para atribución CC-BY-SA en la UI (fase 3)
};

// OFF etiqueta alérgenos con prefijo "en:". Solo los 6 que le importan a una dietética.
// El resto (crustáceos, pescado, maní) cae fuera del mapa ⇒ sin-cargar, no se pierde en un false.
const ALERGENOS_OFF: Record<string, Alergeno> = {
  'en:gluten': 'gluten',
  'en:milk': 'lacteos',
  'en:nuts': 'frutos-secos',
  'en:tree-nuts': 'frutos-secos',
  'en:soybeans': 'soja',
  'en:eggs': 'huevo',
  'en:sesame-seeds': 'sesamo',
};

// Primer valor no vacío entre varias claves. Resuelve "idiomas mezclados": es_AR primero, luego lo que haya.
function texto(p: OffProduct, ...claves: string[]): string | undefined {
  for (const k of claves) {
    const v = p[k];
    if (typeof v === 'string' && v.trim() !== '') return v.trim();
  }
  return undefined;
}

function pesoNeto(p: OffProduct): Gramos | undefined {
  const n = Number(p.product_quantity);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  const unidad = typeof p.product_quantity_unit === 'string' ? p.product_quantity_unit.toLowerCase() : 'g';
  // ponytail: solo g/kg. ml/l/cl y "6 x 90 g" caen a alta manual. Ampliar si aparece en datos reales.
  if (unidad === 'kg') return g(n * 1000);
  if (unidad === 'g') return g(n);
  return undefined;
}

function alergenos(p: OffProduct): Alergenos {
  const tags = p.allergens_tags;
  // Campo ausente O lista vacía = nadie lo cargó = todo sin-cargar. Jamás "no tiene alérgenos".
  if (!Array.isArray(tags)) return {};
  const out: Alergenos = {};
  for (const t of tags) {
    const a = typeof t === 'string' ? ALERGENOS_OFF[t] : undefined;
    if (a) out[a] = { estado: 'declarado', presente: true, fuente: 'fabricante' };
  }
  // Un alérgeno NO listado queda fuera del mapa ⇒ sin-cargar. Nunca inferimos ausencia.
  return out;
}

export function mapearOff(ean: string, p: OffProduct): BorradorEnvasado {
  return {
    ean,
    nombre: texto(p, 'product_name_es', 'product_name', 'generic_name_es', 'generic_name'),
    pesoNeto: pesoNeto(p),
    alergenos: alergenos(p),
    foto: texto(p, 'image_front_url', 'image_url'),
  };
}
