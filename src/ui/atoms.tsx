// Atoms reutilizables, escritos con utilidades Tailwind sobre nuestros tokens.
// Component-driven: un solo lugar por primitiva. Nada de copiar clases.
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';

export const cn = (...xs: Array<string | false | null | undefined>) => xs.filter(Boolean).join(' ');

const BTN =
  'inline-flex items-center justify-center gap-1 rounded-lg border px-4 py-[9px] text-sm font-medium cursor-pointer transition-colors ' +
  'focus-visible:outline-none focus-visible:border-acento focus-visible:shadow-[0_0_0_3px_var(--color-acento-suave)] ' +
  'disabled:cursor-not-allowed disabled:bg-linea disabled:text-tinta-3 disabled:border-linea';

const BTN_VARIANT = {
  primary: 'bg-acento-btn text-white border-acento-btn hover:opacity-90',
  sec: 'bg-transparent text-tinta-2 border-linea hover:bg-linea-2 hover:text-tinta',
} as const;

export function Button({
  variant = 'primary', className, ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BTN_VARIANT }) {
  return <button className={cn(BTN, BTN_VARIANT[variant], className)} {...props} />;
}

export function Card({ className, children, ...rest }: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div className={cn('rounded-xl border border-linea bg-superficie shadow-sombra', className)} {...rest}>
      {children}
    </div>
  );
}

// Pill: una sola primitiva para las etiquetas redondeadas (%, contador, "reponer", "ya pedido",
// "ajustado"). Antes eran 5 variantes hand-rolled con paddings y colores distintos. El tono unifica
// el color; el tamaño/peso puntual se pasa por className.
const PILL_TONE = {
  neutral: 'bg-linea-2 text-tinta-2',
  accent: 'bg-acento-suave text-acento',
  solid: 'bg-acento-btn text-white',
  outline: 'border border-tinta-3 bg-superficie text-tinta-2',
} as const;

export function Pill({
  tone = 'neutral', className, children, ...rest
}: HTMLAttributes<HTMLSpanElement> & { tone?: keyof typeof PILL_TONE }) {
  return (
    <span className={cn('inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium', PILL_TONE[tone], className)} {...rest}>
      {children}
    </span>
  );
}

// Field: label + control apilados, con hint opcional. Centraliza el patrón que estaba repetido en
// ~16 formularios (el margen, el hint en `small`). El control (input/select/textarea) va como hijo.
export function Field({
  label, hint, className, children,
}: { label: ReactNode; hint?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <label className={cn('!m-0', className)}>
      <span>{label}{hint && <small className="ml-1 font-normal"> {hint}</small>}</span>
      {children}
    </label>
  );
}
