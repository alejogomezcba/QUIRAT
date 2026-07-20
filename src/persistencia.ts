// ponytail: PRENDIDO. localStorage y URLSearchParams son nativos — cero dependencias.
// Nada de zustand/redux-persist ni router para esto.
import { useEffect, useState } from 'react';

// Versión del esquema de datos guardados. Subir cada vez que cambia la FORMA de Producto/Movimiento.
// v2: movimientos con `seq`, recuento como variante propia (ya no motivo de ajuste).
export const SCHEMA = 2;

export type EstadoEsquema = 'ok' | 'vacio' | 'incompatible';

// Misma honestidad que con los alérgenos: si no puedo interpretar los datos, no los interpreto.
// "No puedo leer estos movimientos" le gana a un stock inventado a partir de una forma que no entiendo.
export function estadoEsquema(): EstadoEsquema {
  try {
    const v = localStorage.getItem('quirat.schema');
    if (v !== null) return Number(v) === SCHEMA ? 'ok' : 'incompatible';
    // Sin marca: instalación nueva O datos anteriores al versionado. Si hay datos sin marca,
    // son de una forma que no puedo garantizar → incompatible, no los leo.
    const hayDatos = localStorage.getItem('quirat.productos') ?? localStorage.getItem('quirat.movimientos');
    return hayDatos ? 'incompatible' : 'vacio';
  } catch {
    return 'vacio'; // SSR / storage inaccesible: arrancar limpio
  }
}

export function marcarEsquema() {
  try {
    localStorage.setItem('quirat.schema', String(SCHEMA));
  } catch {
    /* noop */
  }
}

export function resetearDatos() {
  try {
    localStorage.removeItem('quirat.productos');
    localStorage.removeItem('quirat.movimientos');
    marcarEsquema();
  } catch {
    /* noop */
  }
}

// useState que se guarda solo en localStorage. Se persisten DATOS (productos, movimientos),
// nunca el stock: el stock se deriva al render. Guardar el stock sería tirar la tesis a la basura.
export function usePersistedState<T>(clave: string, inicial: T) {
  const [valor, setValor] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(clave);
      return raw ? (JSON.parse(raw) as T) : inicial;
    } catch {
      // SSR o localStorage roto: arranca en blanco. Todo es JSON plano (fecha es string, no Date).
      return inicial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(clave, JSON.stringify(valor));
    } catch {
      /* cuota llena o SSR: no rompas la UI por no poder guardar */
    }
  }, [clave, valor]);
  // ponytail: sin versión de schema ni migración. Si cambia la forma de los tipos, limpiar
  // localStorage a mano. Agregar { version, validar() } el día que esto vaya a producción.
  return [valor, setValor] as const;
}

// Filtro de categoría en la URL: un link compartido reabre el mismo estado.
export type Categoria = 'todos' | 'granel' | 'envasado';

export function useCategoriaURL() {
  const [cat, setCatState] = useState<Categoria>(() => leerCat());
  const setCat = (c: Categoria) => {
    setCatState(c);
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (c === 'todos') params.delete('cat');
    else params.set('cat', c);
    const qs = params.toString();
    // replaceState: comparte el estado sin ensuciar el historial de "atrás".
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
  };
  return [cat, setCat] as const;
}

function leerCat(): Categoria {
  if (typeof window === 'undefined') return 'todos';
  const c = new URLSearchParams(window.location.search).get('cat');
  return c === 'granel' || c === 'envasado' ? c : 'todos';
}
