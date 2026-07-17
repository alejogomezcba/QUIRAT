// ponytail: PRENDIDO. localStorage y URLSearchParams son nativos — cero dependencias.
// Nada de zustand/redux-persist ni router para esto.
import { useEffect, useState } from 'react';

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
