// ponytail: APAGADO. Ver tipos.ts.
// La incertidumbre se propaga. Ese es el corazón epistémico de la marca.

import { SIN_CARGAR, type Alergeno, type Alergenos, type EstadoAlergeno } from './tipos';

// Lee el estado de un alérgeno. Ausente del mapa = sin-cargar. NUNCA "declarado ausente".
export function estadoDe(alergenos: Alergenos, a: Alergeno): EstadoAlergeno {
  return alergenos[a] ?? SIN_CARGAR;
}

// Combina la info de un mismo alérgeno desde dos fuentes (ej: al fraccionar, el envasado
// hereda del granel cruzado con lo que cargó el comercio).
//
// La regla que un booleano no puede expresar: si ALGUNA fuente es sin-cargar, el resultado
// es sin-cargar. La incertidumbre gana. Jamás se colapsa a "declarado ausente" — eso sería
// afirmar que no hay alérgeno cuando en verdad nadie lo cargó.
export function combinar(a: EstadoAlergeno, b: EstadoAlergeno): EstadoAlergeno {
  if (a.estado === 'sin-cargar' || b.estado === 'sin-cargar') return SIN_CARGAR;
  // Ambos declarados: si cualquiera dice presente, está presente.
  const presente = a.presente || b.presente;
  // Fuente combinada: la de menor autoridad manda, para no sobre-afirmar la confianza.
  const fuente = a.fuente === 'comercio' || b.fuente === 'comercio' ? 'comercio' : 'fabricante';
  return { estado: 'declarado', presente, fuente };
}
