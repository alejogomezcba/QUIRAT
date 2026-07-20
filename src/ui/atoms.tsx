// Atoms reutilizables, escritos con utilidades Tailwind sobre nuestros tokens.
// Component-driven: un solo lugar por primitiva. Nada de copiar clases.
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';

export const cn = (...xs: Array<string | false | null | undefined>) => xs.filter(Boolean).join(' ');

const BTN =
  'inline-flex items-center justify-center gap-1 rounded-lg border px-4 py-[9px] text-sm font-medium cursor-pointer transition-colors ' +
  'focus-visible:outline-none focus-visible:border-acento focus-visible:shadow-[0_0_0_3px_var(--color-acento-suave)] ' +
  'disabled:cursor-not-allowed disabled:bg-linea disabled:text-tinta-3 disabled:border-linea';

const BTN_VARIANT = {
  primary: 'bg-acento text-white border-acento hover:bg-[#0c6b80] hover:border-[#0c6b80]',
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
