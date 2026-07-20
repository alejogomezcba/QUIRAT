// Modal simple y accesible: las operaciones de carga se hacen acá, enfocadas, no en un muro
// de formularios siempre visible. ESC y click afuera cierran; el fondo no scrollea.
import { useEffect, type ReactNode } from 'react';
import { Button } from './atoms';

export function Modal({ titulo, onCerrar, children }: { titulo: string; onCerrar: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCerrar(); };
    document.addEventListener('keydown', onKey);
    const previo = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = previo; };
  }, [onCerrar]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[rgba(16,24,40,0.45)] px-4 pt-[6vh] pb-4"
      onClick={onCerrar}
    >
      <div
        className="w-full max-w-[560px] rounded-[14px] border border-linea bg-superficie shadow-[0_12px_32px_rgba(16,24,40,0.18)]"
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-linea-2 px-5 py-4">
          <h2 className="m-0 text-[15px]">{titulo}</h2>
          <Button variant="sec" className="!px-2.5 !py-1.5" onClick={onCerrar} aria-label="Cerrar">✕</Button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
