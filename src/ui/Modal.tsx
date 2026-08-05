// Modal simple y accesible: las operaciones de carga se hacen acá, enfocadas, no en un muro
// de formularios siempre visible. ESC y click afuera cierran; el fondo no scrollea. El foco queda
// atrapado adentro (Tab cicla), entra al abrir y vuelve a quien lo abrió al cerrar.
import { useEffect, useRef, type ReactNode } from 'react';
import { Button } from './atoms';

const FOCUSABLES = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function Modal({ titulo, onCerrar, children }: { titulo: string; onCerrar: () => void; children: ReactNode }) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previoFoco = document.activeElement as HTMLElement | null;
    const cont = dialogRef.current;
    // Foco inicial al diálogo (no a un campo ni al ✕): el lector anuncia el título; Tab entra al form.
    cont?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onCerrar(); return; }
      if (e.key !== 'Tab' || !cont) return;
      const f = Array.from(cont.querySelectorAll<HTMLElement>(FOCUSABLES)).filter((el) => el.offsetParent !== null);
      if (f.length === 0) { e.preventDefault(); cont.focus(); return; }
      const primero = f[0], ultimo = f[f.length - 1];
      // Trap: el foco no se escapa del diálogo con Tab/Shift+Tab.
      if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
    };
    document.addEventListener('keydown', onKey);
    const previoOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previoOverflow;
      previoFoco?.focus?.(); // retorno de foco a quien abrió el modal
    };
  }, [onCerrar]);

  return (
    <div
      // Mobile: hoja pegada abajo (pulgar). Desktop (sm+): tarjeta centrada arriba, como estaba.
      className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-[rgba(16,24,40,0.45)] sm:items-start sm:px-4 sm:pt-[6vh] sm:pb-4"
      onClick={onCerrar}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="flex max-h-[92vh] w-full max-w-[560px] flex-col rounded-t-2xl border border-linea bg-superficie shadow-[0_12px_32px_rgba(16,24,40,0.18)] focus:outline-none sm:max-h-none sm:rounded-[14px]"
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-linea-2 px-5 py-4">
          <h2 className="m-0 text-[15px]">{titulo}</h2>
          <Button variant="sec" className="!px-2.5 !py-1.5" onClick={onCerrar} aria-label="Cerrar">✕</Button>
        </div>
        {/* Cuerpo scrollea adentro: en la hoja mobile el header queda fijo y el ✕ siempre al alcance. */}
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}
