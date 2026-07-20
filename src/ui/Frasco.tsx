// Envases en SVG (vector plano) — el medio correcto para el estilo ilustración. Formas nítidas,
// degradados limpios, y el contenido recortado por nivel de llenado (stock/pico). Ilustraciones
// ORIGINALES en ese estilo; no son copia de ninguna pieza con copyright.
import type { Contenedor, Contenido } from '../features/stock/tipos';

// [base, marca del grano] por contenido.
const PALETA: Record<Contenido, [string, string]> = {
  cereal: ['#e9d49a', '#fbf3d6'],
  'frutos-secos': ['#b07d4a', '#dcab72'],
  hierbas: ['#6f9152', '#a4c67b'],
  harina: ['#e9dcbd', '#f7f0de'],
  liquido: ['#7fb9cf', '#c3e5ef'],
  galletas: ['#c98d52', '#e2b075'],
};
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const svgProps = (label: string) => ({ viewBox: '0 0 80 112', width: 80, height: 112, className: 'block', role: 'img', 'aria-label': label } as const);

// Patrón de grano (marcas alargadas), estilo ilustración plana.
function Grano({ id, base, mark }: { id: string; base: string; mark: string }) {
  return (
    <pattern id={id} width="7" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(12)">
      <rect width="7" height="6" fill={base} />
      <ellipse cx="2" cy="2" rx="1.7" ry="0.6" fill={mark} opacity="0.85" />
      <ellipse cx="5.2" cy="4.3" rx="1.7" ry="0.6" fill={mark} opacity="0.55" />
    </pattern>
  );
}

// ── Frasco de vidrio con tapa de madera ─────────────────────────────────────────────
function FrascoSVG({ contenido, fraccion }: { contenido: Contenido; fraccion: number }) {
  const f = clamp(fraccion);
  const bot = 104, top = 39, level = +(bot - f * (bot - top)).toFixed(1);
  const [base, mark] = PALETA[contenido] ?? PALETA.cereal;
  const smooth = contenido === 'liquido' || contenido === 'harina';
  const u = contenido;
  const body = 'M14 48 Q14 36 26 36 L54 36 Q66 36 66 48 L66 96 Q66 104 58 104 L22 104 Q14 104 14 96 Z';
  return (
    <svg {...svgProps(`frasco de ${contenido}, ${Math.round(f * 100)}% del máximo`)}>
      <defs>
        <linearGradient id={`wd-${u}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#a9773f" /><stop offset="0.45" stopColor="#d9a860" /><stop offset="1" stopColor="#8c5c2c" />
        </linearGradient>
        <radialGradient id={`wt-${u}`} cx="0.42" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#eac387" /><stop offset="1" stopColor="#c99356" />
        </radialGradient>
        <clipPath id={`jar-${u}`}><path d={body} /></clipPath>
        {!smooth && <Grano id={`gr-${u}`} base={base} mark={mark} />}
      </defs>
      <ellipse cx="46" cy="107" rx="25" ry="4.5" fill="#96a2b0" opacity="0.32" />
      <path d={body} fill="#e9f4f2" stroke="#cdd9db" strokeWidth="1.4" />
      <g clipPath={`url(#jar-${u})`}>
        <rect x="14" y={level} width="52" height={bot - level} fill={smooth ? base : `url(#gr-${u})`} />
        <ellipse cx="40" cy={level} rx="26" ry="3.5" fill={base} />
        <path d="M57 45 q7 20 0 40 q-4 -20 0 -40 z" fill="#fff" opacity="0.5" />
        <rect x="18" y="47" width="3" height="42" rx="1.5" fill="#fff" opacity="0.28" />
      </g>
      <rect x="27" y="27" width="26" height="12" rx="2" fill="#e9f4f2" stroke="#cdd9db" strokeWidth="1.2" />
      <rect x="23" y="19" width="34" height="10" rx="3" fill={`url(#wd-${u})`} stroke="#8c5c2c" strokeWidth="1" />
      <ellipse cx="40" cy="19" rx="17" ry="4.4" fill={`url(#wt-${u})`} stroke="#a06a34" strokeWidth="1.1" />
      <ellipse cx="40" cy="19" rx="13.5" ry="2.9" fill="none" stroke="#8c5c2c" strokeWidth="0.8" opacity="0.4" />
      <ellipse cx="39" cy="19" rx="8" ry="1.6" fill="none" stroke="#8c5c2c" strokeWidth="0.8" opacity="0.4" />
    </svg>
  );
}

// ── Botella plástica con etiqueta ───────────────────────────────────────────────────
function BotellaSVG({ contenido, fraccion }: { contenido: Contenido; fraccion: number }) {
  const f = clamp(fraccion);
  const bot = 104, top = 34, level = +(bot - f * (bot - top)).toFixed(1);
  const [base] = PALETA[contenido] ?? PALETA.liquido;
  const u = contenido;
  const body = 'M36 15 L36 23 Q36 30 27 34 L27 98 Q27 104 34 104 L46 104 Q53 104 53 98 L53 34 Q44 30 44 23 L44 15 Z';
  return (
    <svg {...svgProps(`botella de ${contenido}, ${Math.round(f * 100)}% del máximo`)}>
      <defs>
        <clipPath id={`bt-${u}`}><path d={body} /></clipPath>
        <linearGradient id={`lq-${u}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#a9d8e6" /><stop offset="1" stopColor={base} />
        </linearGradient>
      </defs>
      <ellipse cx="43" cy="107" rx="18" ry="4" fill="#96a2b0" opacity="0.3" />
      <path d={body} fill="#eef6f8" stroke="#cdd9db" strokeWidth="1.3" />
      <g clipPath={`url(#bt-${u})`}>
        <rect x="27" y={level} width="26" height={bot - level} fill={`url(#lq-${u})`} />
        <ellipse cx="40" cy={level} rx="13" ry="2" fill="#c3e5ef" />
        <rect x="27" y="58" width="26" height="24" fill="#2f8fd0" />
        <rect x="27" y="58" width="26" height="6" fill="#3aa0d8" />
        <rect x="30" y="20" width="3.5" height="30" rx="1.5" fill="#fff" opacity="0.6" />
        <rect x="35" y="20" width="2" height="22" rx="1" fill="#fff" opacity="0.35" />
      </g>
      <rect x="34.5" y="8" width="11" height="9" rx="2" fill="#26418f" />
      <rect x="36" y="9.5" width="3" height="6" rx="1" fill="#fff" opacity="0.25" />
    </svg>
  );
}

// ── Caja de cereal (opaca, cara 3D) ─────────────────────────────────────────────────
function CajaSVG() {
  return (
    <svg {...svgProps('caja de cereal')}>
      <ellipse cx="42" cy="107" rx="26" ry="4.5" fill="#96a2b0" opacity="0.3" />
      <path d="M56 32 L64 25 L64 98 L56 105 Z" fill="#d9cba8" />
      <path d="M20 32 L28 25 L64 25 L56 32 Z" fill="#f1e8ce" />
      <path d="M20 32 L56 32 L56 105 L20 105 Z" fill="#e8ddc0" />
      <rect x="24" y="42" width="28" height="42" rx="3" fill="#f3ecd8" opacity="0.7" />
      <g opacity="0.75">
        <path d="M40 78 Q42 60 44 46" fill="none" stroke="#b9a06a" strokeWidth="1" />
        <ellipse cx="41" cy="54" rx="3" ry="1.4" fill="#cbb987" transform="rotate(-32 41 54)" />
        <ellipse cx="45" cy="58" rx="3" ry="1.4" fill="#cbb987" transform="rotate(32 45 58)" />
        <ellipse cx="40" cy="62" rx="3" ry="1.4" fill="#cbb987" transform="rotate(-32 40 62)" />
        <ellipse cx="44" cy="66" rx="3" ry="1.4" fill="#cbb987" transform="rotate(32 44 66)" />
      </g>
      <path d="M20 32 L56 32 L56 105 L20 105 Z" fill="none" stroke="#c9b487" strokeWidth="1.2" />
      <path d="M20 32 L28 25 L64 25 L56 32 M56 32 L56 105 M64 25 L64 98 L56 105" fill="none" stroke="#c9b487" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

// ── Saco de tela con tope plegado (opaco) ───────────────────────────────────────────
function BolsaSVG() {
  const body = 'M20 38 Q17 62 20 96 Q20 104 28 104 L52 104 Q60 104 60 96 Q63 62 60 38 Z';
  return (
    <svg {...svgProps('saco de tela')}>
      <ellipse cx="42" cy="107" rx="24" ry="4.5" fill="#96a2b0" opacity="0.3" />
      <path d={body} fill="#e6dcbb" stroke="#c9bd93" strokeWidth="1.3" />
      <ellipse cx="40" cy="72" rx="12" ry="24" fill="#f2ead0" opacity="0.5" />
      <path d="M28 44 Q26 70 29 98" fill="none" stroke="#d6ca9f" strokeWidth="1" opacity="0.6" />
      <path d="M52 44 Q54 70 51 98" fill="none" stroke="#cabb8e" strokeWidth="1" opacity="0.6" />
      <rect x="18" y="30" width="44" height="12" rx="4" fill="#dcd0a6" stroke="#c9bd93" strokeWidth="1.2" />
      <path d="M19 36 L61 36" stroke="#c3b688" strokeWidth="1" opacity="0.7" />
    </svg>
  );
}

export function NivelVisual({ contenedor, contenido, fraccion }: { contenedor: Contenedor; contenido: Contenido; fraccion: number }) {
  switch (contenedor) {
    case 'frasco': return <FrascoSVG contenido={contenido} fraccion={fraccion} />;
    case 'botella': return <BotellaSVG contenido={contenido} fraccion={fraccion} />;
    case 'caja': return <CajaSVG />;
    case 'bolsa': return <BolsaSVG />;
  }
}
