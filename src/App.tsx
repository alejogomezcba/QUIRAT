import { createContext, useContext, useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { stock, fraccionar, picoStock, pedidosAbiertos, tienePedidoAbierto, cantidadPedida, totalVendido, fraccionadoActual } from './features/stock/stock';
import { estadoDe } from './features/stock/alergenos';
import { NivelVisual } from './ui/Frasco';
import { Modal } from './ui/Modal';
import { Button, Card, Field, Pill, cn } from './ui/atoms';
import {
  centavos, g, un, proximoSeq,
  type Alergeno, type Alergenos, type Aspecto, type Cantidad, type Contenedor, type Contenido, type EstadoAlergeno, type MotivoAjuste, type Movimiento, type NuevoMovimiento, type Producto,
} from './features/stock/tipos';
import { buscarEan, type Busqueda } from './features/alta/buscar';
import { Scanner } from './features/alta/Scanner';
import { usePersistedState, useCategoriaURL, estadoEsquema, marcarEsquema, resetearDatos } from './persistencia';
import { PRODUCTOS_SEMILLA, MOVIMIENTOS_SEMILLA } from './seed';

// Alérgenos: sistema completo pero OCULTABLE por config. La clienta no los usa; otras dietéticas sí
// (feature que se vende, no que se borra). Default oculto: la clienta no los ve sin tocar nada.
const AlergenosVisibles = createContext(false);

const MOTIVOS: MotivoAjuste[] = ['merma', 'humedad', 'rotura', 'vencido'];
const ALERGENOS: Alergeno[] = ['gluten', 'lacteos', 'frutos-secos', 'soja', 'huevo', 'sesamo'];
const CONTENEDORES: Contenedor[] = ['frasco', 'botella', 'caja', 'bolsa'];
const CONTENIDOS: Contenido[] = ['cereal', 'harina', 'liquido', 'galletas', 'hierbas', 'frutos-secos'];
const nombreContenido = (c: Contenido) => (c === 'frutos-secos' ? 'frutos secos' : c);

// Aspecto por defecto si el producto no lo trae (datos viejos, alta rápida).
function aspectoDe(p: Producto): Aspecto {
  return p.aspecto ?? (p.tipo === 'granel' ? { contenedor: 'frasco', contenido: 'cereal' } : { contenedor: 'caja', contenido: 'galletas' });
}

// Timestamp ISO completo: `fecha` es load-bearing (un recuento pisa según cuándo se midió).
const ahora = () => new Date().toISOString();
const fmtFecha = (iso: string) => iso.slice(0, 16).replace('T', ' ');
const pesos = (c: number) => `$${(c / 100).toFixed(2)}`;

function fmtCantidad(c: Cantidad): string {
  if (c.unidad === 'un') return `${c.valor} u`;
  // Precisión sobre elegancia: "8300 g (8,3 kg)". La marca no dice "casi ocho kilos y medio".
  const kg = (c.valor / 1000).toLocaleString('es-AR', { maximumFractionDigits: 3 });
  return `${c.valor} g (${kg} kg)`;
}

// Para las tarjetas: número principal grande + precisión exacta al costado. Sin paréntesis apretados.
function stockCorto(c: Cantidad): { principal: string; sec?: string } {
  if (c.unidad === 'un') return { principal: `${c.valor} u` };
  if (c.valor >= 1000) {
    const kg = (c.valor / 1000).toLocaleString('es-AR', { maximumFractionDigits: 2 });
    return { principal: `${kg} kg`, sec: `${c.valor.toLocaleString('es-AR')} g` };
  }
  return { principal: `${c.valor} g` };
}

// ── Presentación de los estados de confianza (el 80% de la fase 6) ──────────────────
type Confianza = 'fabricante' | 'comercio' | 'sin-cargar';
const ABREV: Record<Alergeno, string> = {
  gluten: 'glu', lacteos: 'lác', 'frutos-secos': 'sec', soja: 'soj', huevo: 'hue', sesamo: 'sés',
};

// Escala de confianza por densidad de tinta (la firma de la fase 6). Un solo acento.
const CHIP = 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap';
const CONF_CLS: Record<Confianza, string> = {
  fabricante: 'bg-tinta text-superficie',
  comercio: "border border-tinta-3 text-tinta before:text-[11px] before:text-tinta-2 before:content-['✎']",
  'sin-cargar': "bg-linea-2 text-tinta-2 before:font-bold before:content-['·']",
};
const CHIP_ALG =
  "inline-flex items-center gap-1 rounded-full bg-acento-suave px-2 py-[3px] text-[11px] font-semibold uppercase tracking-[0.02em] text-acento " +
  "before:h-[5px] before:w-[5px] before:rounded-full before:bg-acento before:content-['']";
const TD_NUM = 'text-right whitespace-nowrap font-mono tabular-nums';
// Anillo de foco por teclado. Los <button> hand-rolled (tabs, acciones, toggle) no lo tenían;
// el atom Button sí. Un solo lugar para el mismo anillo en todos.
const FOCO = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acento';

// Confianza de la ficha entera: la fuente de menor autoridad manda. Vacía = sin-cargar (normal).
function confianzaFicha(a: Alergenos): Confianza {
  const declarados = Object.values(a).filter((e): e is Extract<EstadoAlergeno, { estado: 'declarado' }> => e.estado === 'declarado');
  if (declarados.length === 0) return 'sin-cargar';
  return declarados.every((e) => e.fuente === 'fabricante') ? 'fabricante' : 'comercio';
}

// Alérgenos declarados PRESENTES: lo único con peso de seguridad, lo único que lleva el acento.
function presentes(a: Alergenos): Alergeno[] {
  return ALERGENOS.filter((al) => {
    const e = estadoDe(a, al);
    return e.estado === 'declarado' && e.presente;
  });
}

// ¿El stock derivado trae ajustes o recuentos detrás? Alguien tuvo que corregir. Válido, pero visible.
function tieneAjustes(id: string, movs: Movimiento[]): boolean {
  return movs.some((m) => (m.tipo === 'ajuste' || m.tipo === 'recuento') && m.productoId === id);
}

// Nivel de llenado del frasco: stock actual sobre el pico histórico (el frasco más lleno que estuvo).
function nivel(p: Producto, movs: Movimiento[]): { fraccion: number; pct: number } {
  const actual = stock(p, movs).valor;
  const pico = Math.max(picoStock(p, movs), actual);
  const fraccion = pico > 0 ? Math.max(0, Math.min(1, actual / pico)) : 0;
  return { fraccion, pct: Math.round(fraccion * 100) };
}

// Stock bajo: por debajo del 15% de su pico. Exige pico > 0 para no gritar por un producto recién
// creado que nunca tuvo nada — eso no es "por acabarse", es "todavía sin cargar".
function estaBajo(p: Producto, movs: Movimiento[]): boolean {
  return picoStock(p, movs) > 0 && nivel(p, movs).fraccion < 0.15;
}

const ETIQUETA_CONF: Record<Confianza, string> = {
  fabricante: 'fabricante', comercio: 'comercio', 'sin-cargar': 'sin cargar',
};

function BadgeConfianza({ confianza }: { confianza: Confianza }) {
  return <span className={cn(CHIP, CONF_CLS[confianza])}>{ETIQUETA_CONF[confianza]}</span>;
}

// Toggle de tema claro/oscuro. Persiste en localStorage; el script no-flash en index.html lee ese
// valor y fija data-theme antes de pintar, así no parpadea. Sin preferencia guardada, manda el SO.
function ToggleTema() {
  const [oscuro, setOscuro] = useState(() => {
    const t = document.documentElement.dataset.theme;
    if (t === 'dark') return true;
    if (t === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });
  useEffect(() => {
    document.documentElement.dataset.theme = oscuro ? 'dark' : 'light';
    try { localStorage.setItem('quirat.tema', oscuro ? 'dark' : 'light'); } catch { /* noop */ }
  }, [oscuro]);
  return (
    <button
      onClick={() => setOscuro((o) => !o)}
      aria-label={oscuro ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
      title="Tema claro / oscuro"
      className="cursor-pointer rounded-lg border border-linea bg-superficie px-2.5 py-1.5 text-sm text-tinta-2 transition-colors hover:bg-linea-2 hover:text-tinta focus-visible:border-acento focus-visible:shadow-[0_0_0_3px_var(--color-acento-suave)] focus-visible:outline-none"
    >
      {oscuro ? '☀' : '☾'}
    </button>
  );
}

// Feedback de éxito: confirma que la carga se registró (antes cerraba el modal y no decía nada).
// role="status" + aria-live: el lector de pantalla lo anuncia. Ese es el arreglo de a11y del audit,
// no sólo lo visual. Se ubica sobre la barra de acciones en mobile.
function Toast({ msg }: { msg: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[84px] left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-tinta px-4 py-2 text-sm font-medium text-superficie shadow-[0_8px_24px_rgba(0,0,0,0.25)] sm:bottom-6"
    >
      {msg}
    </div>
  );
}

// ── Masthead ─────────────────────────────────────────────────────────────────────
function Masthead({ demo = false }: { demo?: boolean }) {
  return (
    <header className="mb-1 flex flex-wrap items-baseline gap-3 border-b border-linea pb-3.5">
      <h1 className="m-0 text-[22px] font-bold leading-none tracking-[0.16em]"><b className="text-acento">Q</b>UIRAT</h1>
      <span className="text-[13px] text-tinta-2">inventario · stock derivado</span>
      <div className="ml-auto flex items-center gap-2">
        {demo && <Pill tone="accent" className="px-2.5 py-1">demo · datos de ejemplo</Pill>}
        <ToggleTema />
      </div>
    </header>
  );
}

// ── Resumen: readout del instrumento. La suma antes que el detalle. ─────────────────
function StatTile({ n, label, nota, alerta }: { n: number; label: string; nota?: string; alerta?: boolean }) {
  return (
    <Card className="flex flex-col gap-[3px] rounded-[10px] px-[18px] py-4">
      <span className={cn('font-mono text-[28px] font-semibold leading-none tracking-[-0.01em] tabular-nums', alerta && 'text-acento')}>{n}</span>
      <span className="text-xs text-tinta-2">{label}</span>
      {nota && <span className="text-[11px] text-tinta-2">{nota}</span>}
    </Card>
  );
}

function Resumen({ productos, movimientos }: { productos: Producto[]; movimientos: Movimiento[] }) {
  const granel = productos.filter((p) => p.tipo === 'granel').length;
  const envas = productos.length - granel;
  const sinCargar = productos.filter((p) => confianzaFicha(p.alergenos) === 'sin-cargar').length;
  const conAjustes = productos.filter((p) => tieneAjustes(p.id, movimientos)).length;
  return (
    <div className="mt-5 mb-7 grid grid-cols-4 gap-3 max-[760px]:grid-cols-2">
      <StatTile n={productos.length} label="productos" nota={`${granel} granel · ${envas} envasado`} />
      <StatTile n={movimientos.length} label="movimientos" nota="de acá se calcula el stock" />
      <StatTile n={conAjustes} label="con ajustes" nota="stock corregido" alerta={conAjustes > 0} />
      <StatTile n={sinCargar} label="ficha sin cargar" nota="nadie la declaró" alerta={sinCargar > 0} />
    </div>
  );
}

// ── Alerta de stock bajo: lo que está por acabarse, arriba y sin buscarlo ────────────
function AlertasStock({ productos, movimientos, onVer }: { productos: Producto[]; movimientos: Movimiento[]; onVer: (id: string) => void }) {
  const bajos = productos.filter((p) => estaBajo(p, movimientos));
  if (bajos.length === 0) return null;
  return (
    <div className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border border-acento/40 bg-acento-suave px-3.5 py-2.5 text-[13px]">
      <span className="font-semibold text-acento">Por acabarse ({bajos.length})</span>
      <span className="flex flex-wrap gap-1.5">
        {bajos.map((p) => (
          <button
            key={p.id}
            onClick={() => onVer(p.id)}
            className="cursor-pointer rounded-full border border-acento/40 bg-superficie px-2.5 py-0.5 text-tinta transition-colors hover:border-acento"
          >
            {p.nombre} · <span className="font-mono tabular-nums">{stockCorto(stock(p, movimientos)).principal}</span>
          </button>
        ))}
      </span>
    </div>
  );
}

// Gate de esquema: antes de leer nada, chequea que los datos guardados sean interpretables.
export default function App() {
  const [esq, setEsq] = useState(estadoEsquema);
  useEffect(() => {
    if (esq === 'vacio') marcarEsquema(); // instalación nueva: dejar la marca para la próxima carga
  }, [esq]);

  if (esq === 'incompatible') {
    return (
      <main>
        <Masthead />
        <section>
          <h2>No puedo interpretar los datos guardados</h2>
          <p className="mb-4 max-w-[60ch]">
            Hay datos de una versión anterior del esquema en este navegador. No los leo: prefiero
            no afirmar un stock a partir de movimientos cuya forma ya no entiendo. La app no dice lo
            que no puede verificar — ni de un alérgeno, ni de tu inventario.
          </p>
          <Button onClick={() => { resetearDatos(); setEsq('vacio'); }}>Borrar y empezar de cero</Button>
        </section>
      </main>
    );
  }
  return <Inventario_App />;
}

type Modalidad = null | 'producto' | 'movimiento' | 'fraccionar';
const ETIQUETA_CAT = { todos: 'Todos', granel: 'Granel', envasado: 'Envasado' } as const;

// Subir cuando cambia el inventario de ejemplo, para refrescar demos que quedaron intactos.
const SEED_VERSION = '3';
const SEED_IDS = new Set(PRODUCTOS_SEMILLA.map((p) => p.id));
function esDemoIntacto(prods: Producto[]): boolean {
  return prods.length === PRODUCTOS_SEMILLA.length && prods.every((p) => SEED_IDS.has(p.id));
}

function Inventario_App() {
  const [productos, setProductos] = usePersistedState<Producto[]>('quirat.productos', []);
  const [movimientos, setMovimientos] = usePersistedState<Movimiento[]>('quirat.movimientos', []);
  const [cat, setCat] = useCategoriaURL();
  const [verHistorial, setVerHistorial] = useState<string | null>(null);
  const [modal, setModal] = useState<Modalidad>(null);
  const [prodMov, setProdMov] = useState(''); // producto preseleccionado al abrir "movimiento"
  const [verAlergenos, setVerAlergenos] = usePersistedState<boolean>('quirat.verAlergenos', false);
  const [aviso, setAviso] = useState<string | null>(null);

  // El aviso de éxito se limpia solo a los 2,5s.
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 2500);
    return () => clearTimeout(t);
  }, [aviso]);

  // Carga del inventario de ejemplo: primera visita, o demo intacto de una versión anterior.
  // Si el dueño vació o tocó los productos, no se pisa nada.
  useEffect(() => {
    try {
      const seeded = localStorage.getItem('quirat.seeded');
      const seedv = localStorage.getItem('quirat.seedv');
      const sembrar = () => {
        setProductos(PRODUCTOS_SEMILLA); setMovimientos(MOVIMIENTOS_SEMILLA);
        localStorage.setItem('quirat.seeded', '1'); localStorage.setItem('quirat.seedv', SEED_VERSION);
      };
      if (productos.length === 0 && movimientos.length === 0 && !seeded) sembrar();
      else if (seedv !== SEED_VERSION && esDemoIntacto(productos)) sembrar();
    } catch { /* SSR / storage inaccesible */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const agregarProducto = (p: Producto) => { setProductos((ps) => [...ps, p]); setModal(null); setAviso('Producto agregado ✓'); };
  // Único lugar donde se estampa el seq: orden total garantizado, monótono, sin empates.
  const agregarMov = (m: NuevoMovimiento) => {
    setMovimientos((ms) => [...ms, { ...m, seq: proximoSeq(ms) } as Movimiento]);
    setModal(null);
    setAviso('Registrado ✓');
  };

  function cargarEjemplo() { setProductos(PRODUCTOS_SEMILLA); setMovimientos(MOVIMIENTOS_SEMILLA); }
  function vaciar() {
    setProductos([]); setMovimientos([]);
    try { localStorage.setItem('quirat.seeded', '1'); } catch { /* noop */ } // no re-sembrar
  }
  const abrirMovimiento = (id = '') => { setProdMov(id); setModal('movimiento'); };

  const granel = productos.filter((p) => p.tipo === 'granel');
  const envasado = productos.filter((p) => p.tipo === 'envasado');
  const filtrados = productos.filter((p) => cat === 'todos' || p.tipo === cat);
  const cuenta = (c: 'todos' | 'granel' | 'envasado') => (c === 'todos' ? productos.length : productos.filter((p) => p.tipo === c).length);
  const prodHist = productos.find((p) => p.id === verHistorial);

  return (
    <AlergenosVisibles.Provider value={verAlergenos}>
    <main>
      <Masthead demo />
      <p className="mt-3.5 rounded-lg border border-linea bg-superficie px-3.5 py-[11px] text-[12.5px] leading-[1.55] text-tinta-2">
        <strong className="font-semibold text-tinta">Marca ficticia.</strong> Ningún comercio con este nombre existe. Datos de producto de{' '}
        <a href="https://world.openfoodfacts.org">Open Food Facts</a> (ODbL, colaborativos e
        incompletos); fotos CC-BY-SA. Sin backend: todo vive en tu navegador. Se guardan los
        movimientos, <strong className="font-semibold text-tinta">nunca el stock</strong> — el stock se recalcula.
      </p>

      <Resumen productos={productos} movimientos={movimientos} />
      <AlertasStock productos={productos} movimientos={movimientos} onVer={setVerHistorial} />

      <section>
        <div className="mb-4 flex flex-wrap items-center gap-1.5">
          {(['todos', 'granel', 'envasado'] as const).map((c) => {
            const on = cat === c;
            return (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={cn(
                  'cursor-pointer rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors',
                  FOCO,
                  on ? 'border-linea bg-superficie text-tinta shadow-sombra' : 'border-transparent text-tinta-2 hover:bg-linea-2 hover:text-tinta',
                )}
              >
                {ETIQUETA_CAT[c]}{' '}
                <Pill tone={on ? 'accent' : 'neutral'} className="ml-1 min-w-[18px] justify-center px-1.5 tabular-nums">{cuenta(c)}</Pill>
              </button>
            );
          })}
          <span className="ml-auto flex flex-wrap gap-2 max-[760px]:ml-0 max-[760px]:w-full">
            <Button className="!px-3.5 !py-2" onClick={() => setModal('producto')}>+ Producto</Button>
            <Button variant="sec" className="!px-3.5 !py-2" onClick={() => abrirMovimiento()}>Movimiento</Button>
            <Button variant="sec" className="!px-3.5 !py-2" onClick={() => setModal('fraccionar')}>Fraccionar</Button>
            {productos.length > 0 && <Button variant="sec" className="!px-3.5 !py-2" onClick={vaciar}>Vaciar</Button>}
            <label className="flex cursor-pointer select-none items-center gap-1.5 self-center px-1 text-[12.5px] text-tinta-2" title="Otras dietéticas los usan; la clienta no. Se ocultan, no se borran.">
              <input type="checkbox" checked={verAlergenos} onChange={(e) => setVerAlergenos(e.target.checked)} />
              Alérgenos
            </label>
          </span>
        </div>

        {productos.length === 0 ? (
          <Card className="px-5 py-10 text-center text-tinta-2">
            <p className="mb-3">Todavía no hay productos.</p>
            <Button onClick={cargarEjemplo}>Cargar inventario de ejemplo</Button>
          </Card>
        ) : filtrados.length === 0 ? (
          <Card className="px-5 py-10 text-center text-tinta-2"><p>No hay productos {ETIQUETA_CAT[cat].toLowerCase()} todavía.</p></Card>
        ) : (
          <InventarioCards productos={filtrados} movimientos={movimientos} onHistorial={setVerHistorial} onMovimiento={abrirMovimiento} />
        )}
      </section>

      {modal === 'producto' && (
        <Modal titulo="Agregar producto" onCerrar={() => setModal(null)}>
          <AgregarProducto onAlta={agregarProducto} />
        </Modal>
      )}
      {modal === 'movimiento' && (
        <Modal titulo="Registrar movimiento" onCerrar={() => setModal(null)}>
          <RegistrarMovimiento productos={productos} movimientos={movimientos} productoIdInicial={prodMov} onMov={agregarMov} />
        </Modal>
      )}
      {modal === 'fraccionar' && (
        <Modal titulo="Fraccionar granel → envasado" onCerrar={() => setModal(null)}>
          <Fraccionar granel={granel} envasado={envasado} onMov={agregarMov} />
        </Modal>
      )}
      {prodHist && (
        <Modal titulo={`Historial — ${prodHist.nombre}`} onCerrar={() => setVerHistorial(null)}>
          <Historial
            producto={prodHist}
            productos={productos}
            movimientos={movimientos}
            onCerrarPedido={(pedidoSeq) => agregarMov({ tipo: 'pedido-cerrado', productoId: prodHist.id, pedidoSeq, fecha: ahora() })}
          />
        </Modal>
      )}

      {aviso && <Toast msg={aviso} />}

      {/* Mobile: las dos acciones de carga siempre al alcance del pulgar. En desktop van en el header.
          El pb del main (72px) reserva el hueco; respetamos el safe-area del home indicator del iPhone. */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-linea bg-superficie/95 px-3 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur sm:hidden">
        <Button className="flex-1" onClick={() => setModal('producto')}>+ Producto</Button>
        <Button variant="sec" className="flex-1" onClick={() => abrirMovimiento()}>Movimiento</Button>
      </div>
    </main>
    </AlergenosVisibles.Provider>
  );
}

// ── Tarjetas de producto con frasco ─────────────────────────────────────────────────
function InventarioCards({
  productos, movimientos, onHistorial, onMovimiento,
}: { productos: Producto[]; movimientos: Movimiento[]; onHistorial: (id: string) => void; onMovimiento: (id: string) => void }) {
  const verAlergenos = useContext(AlergenosVisibles);
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3.5 max-[520px]:grid-cols-1">
      {productos.map((p) => {
        const actual = stock(p, movimientos);
        const { fraccion, pct } = nivel(p, movimientos);
        const ajustado = tieneAjustes(p.id, movimientos);
        const pedido = tienePedidoAbierto(p.id, movimientos);
        const pres = presentes(p.alergenos);
        const reponer = estaBajo(p, movimientos);
        const s = stockCorto(actual);
        const a = aspectoDe(p);
        return (
          <article
            key={p.id}
            className="group grid grid-cols-[auto_1fr] gap-x-4 rounded-[14px] border border-linea bg-superficie px-[18px] py-4 shadow-sombra transition-[border-color,box-shadow] duration-150 hover:border-tinta-3 hover:shadow-[0_3px_8px_rgba(16,24,40,0.09)]"
          >
            <div className="flex flex-col items-center gap-2">
              <NivelVisual contenedor={a.contenedor} contenido={a.contenido} fraccion={fraccion} />
              <Pill className="font-mono font-semibold tabular-nums">{pct}%</Pill>
            </div>
            <div className="flex min-w-0 flex-col gap-[9px]">
              <div className="flex items-start gap-2">
                <h3 className="m-0 text-[15px] font-semibold leading-[1.3]">{p.nombre}</h3>
                <span className="ml-auto flex shrink-0 gap-1.5">
                  {pedido && <Pill tone="outline" className="px-2 py-[3px] text-[10px] font-bold uppercase tracking-[0.05em]" title="Ya hay un pedido a proveedor sin cerrar">ya pedido</Pill>}
                  {reponer && <Pill tone="solid" className="px-2 py-[3px] text-[10px] font-bold uppercase tracking-[0.05em]">reponer</Pill>}
                </span>
              </div>
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="font-mono text-[21px] font-bold leading-none tracking-[-0.02em] tabular-nums">{s.principal}</span>
                {s.sec && <span className="font-mono text-xs text-tinta-2">{s.sec}</span>}
                {ajustado && <Pill tone="accent" className="px-1.5 align-middle text-[10px]" title="Stock con ajustes o recuentos detrás">ajustado</Pill>}
              </div>
              {verAlergenos && (
                <div className="flex flex-wrap items-center gap-1">
                  <BadgeConfianza confianza={confianzaFicha(p.alergenos)} />
                  {pres.map((al) => <span key={al} className={CHIP_ALG} title={`declara ${al}`}>{ABREV[al]}</span>)}
                </div>
              )}
            </div>
            <div className="col-span-full mt-3.5 flex items-center gap-2.5 border-t border-linea-2 pt-3">
              <span className="mr-auto whitespace-nowrap font-mono text-[13px] text-tinta-2">{p.tipo === 'granel' ? `${pesos(p.precioPorKg)}/kg` : `${pesos(p.precioUnitario)}/u`}</span>
              <span className="flex gap-2 transition-[opacity,transform] duration-150 [@media(hover:hover)]:translate-y-[3px] [@media(hover:hover)]:opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100">
                <Accion mov onClick={() => onMovimiento(p.id)}>+ Movimiento</Accion>
                <Accion onClick={() => onHistorial(p.id)}>Historial</Accion>
              </span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

// Acción secundaria de tarjeta (contorno). mov = variante con acento (acción frecuente).
function Accion({ mov, className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { mov?: boolean }) {
  return (
    <button
      className={cn(
        'cursor-pointer whitespace-nowrap rounded-lg border bg-superficie px-[13px] py-[7px] text-[12.5px] font-medium transition-colors',
        FOCO,
        mov
          ? 'border-[color-mix(in_srgb,var(--color-acento)_35%,var(--color-linea))] text-acento hover:border-acento hover:bg-acento-suave'
          : 'border-linea text-tinta hover:border-tinta-3 hover:bg-linea-2',
        className,
      )}
      {...props}
    />
  );
}

// Selector de aspecto con vista previa en vivo: el dueño ve el frasco antes de crearlo.
function SelectorAspecto({ aspecto, onChange }: { aspecto: Aspecto; onChange: (a: Aspecto) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3.5 rounded-[10px] bg-linea-2 p-3">
      <div className="shrink-0 rounded-lg border border-linea bg-superficie p-1 leading-[0]">
        <NivelVisual contenedor={aspecto.contenedor} contenido={aspecto.contenido} fraccion={0.7} />
      </div>
      <Field label="Envase">
        <select value={aspecto.contenedor} onChange={(e) => onChange({ ...aspecto, contenedor: e.target.value as Contenedor })}>
          {CONTENEDORES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </Field>
      <Field label="Contenido">
        <select value={aspecto.contenido} onChange={(e) => onChange({ ...aspecto, contenido: e.target.value as Contenido })}>
          {CONTENIDOS.map((c) => <option key={c} value={c}>{nombreContenido(c)}</option>)}
        </select>
      </Field>
    </div>
  );
}

// Alta con toggle envasado/granel dentro del modal.
function AgregarProducto({ onAlta }: { onAlta: (p: Producto) => void }) {
  const [tipo, setTipo] = useState<'envasado' | 'granel'>('envasado');
  return (
    <div>
      <div className="mb-1 inline-flex gap-1 rounded-full bg-linea-2 p-[3px]">
        {(['envasado', 'granel'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTipo(t)}
            className={cn('cursor-pointer rounded-full border-0 px-3.5 py-[7px] text-[13px]', FOCO, tipo === t ? 'bg-superficie text-tinta shadow-sombra' : 'bg-transparent text-tinta-2')}
          >
            {t === 'envasado' ? 'Envasado · con EAN' : 'Granel · por peso'}
          </button>
        ))}
      </div>
      {tipo === 'envasado' ? <AltaEnvasado onAlta={onAlta} /> : <AltaGranel onAlta={onAlta} />}
    </div>
  );
}

const FILA = 'flex flex-wrap items-end gap-3';
const FORM = 'flex flex-col gap-3';
const ACCIONES = 'flex justify-end border-t border-linea-2 pt-1';

// ── Alta de envasado: buscar por EAN (fase 4 le pone cámara; acá se tipea) ──────────
function AltaEnvasado({ onAlta }: { onAlta: (p: Producto) => void }) {
  const [ean, setEan] = useState('');
  const [busqueda, setBusqueda] = useState<Busqueda | { estado: 'buscando' } | null>(null);
  const [nombre, setNombre] = useState('');
  const [pesoG, setPesoG] = useState('');
  const [precio, setPrecio] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [scan, setScan] = useState(false);
  const [aspecto, setAspecto] = useState<Aspecto>({ contenedor: 'caja', contenido: 'galletas' });
  const verAlergenos = useContext(AlergenosVisibles);

  async function buscar(codigo = ean) {
    const c = codigo.trim();
    if (!c) return;
    setEan(c);
    setBusqueda({ estado: 'buscando' });
    const r = await buscarEan(c);
    setBusqueda(r);
    if (r.estado === 'encontrado') {
      setNombre(r.borrador.nombre ?? '');
      setPesoG(r.borrador.pesoNeto ? String(r.borrador.pesoNeto.valor) : '');
    } else {
      setNombre('');
      setPesoG('');
    }
  }

  function alta() {
    const p: Producto = {
      tipo: 'envasado',
      id: crypto.randomUUID(),
      nombre: nombre.trim(),
      ean: ean.trim(),
      pesoNeto: g(Number(pesoG)),
      precioUnitario: centavos(Math.round(Number(precio) * 100)),
      alergenos: busqueda?.estado === 'encontrado' ? busqueda.borrador.alergenos : {},
      descripcion: descripcion.trim() || undefined,
      aspecto,
    };
    onAlta(p);
    setEan(''); setBusqueda(null); setNombre(''); setPesoG(''); setPrecio(''); setDescripcion('');
  }

  const puedeAlta = nombre.trim() && Number(pesoG) > 0 && Number(precio) > 0;
  const encontrado = busqueda?.estado === 'encontrado' || busqueda?.estado === 'desconocido';

  return (
    <div className={FORM}>
      <div className={FILA}>
        <Field label="EAN"><input placeholder="7790…" value={ean} onChange={(e) => setEan(e.target.value)} /></Field>
        <Button variant="sec" onClick={() => buscar()} disabled={!ean.trim()}>Buscar en OFF</Button>
        <Button variant="sec" onClick={() => setScan((s) => !s)}>{scan ? 'Cerrar escáner' : 'Escanear'}</Button>
      </div>

      {scan && <Scanner onDetect={(codigo) => { setScan(false); buscar(codigo); }} onCerrar={() => setScan(false)} />}

      {busqueda?.estado === 'buscando' && <p><small>Buscando en Open Food Facts…</small></p>}
      {busqueda?.estado === 'error' && (
        <p><small>Error de red: {busqueda.mensaje}. <button className="cursor-pointer rounded-md px-2 py-1.5 text-[13px] text-acento hover:bg-acento-suave" onClick={() => buscar()}>Reintentar</button></small></p>
      )}
      {busqueda?.estado === 'desconocido' && <p><small>OFF no conoce este EAN. Cargalo a mano abajo.</small></p>}

      {encontrado && (
        <div className="flex flex-col gap-3">
          {busqueda?.estado === 'encontrado' && busqueda.borrador.foto && (
            <img className="h-14 w-auto self-start rounded-md border border-linea" src={busqueda.borrador.foto} alt="" />
          )}
          <div className={FILA}>
            <Field label="Nombre"><input value={nombre} onChange={(e) => setNombre(e.target.value)} /></Field>
            <Field label="Peso neto (g)"><input value={pesoG} onChange={(e) => setPesoG(e.target.value)} /></Field>
            <Field label="Precio ($)"><input value={precio} onChange={(e) => setPrecio(e.target.value)} /></Field>
          </div>
          <Field label="Descripción" hint="· opcional (para qué sirve, notas)">
            <textarea value={descripcion} onChange={(e) => setDescripcion(e.target.value)} rows={2} className="resize-y" />
          </Field>
          {verAlergenos && busqueda?.estado === 'encontrado' && <AlergenosVista alergenos={busqueda.borrador.alergenos} />}
          <SelectorAspecto aspecto={aspecto} onChange={setAspecto} />
          <div className={ACCIONES}><Button onClick={alta} disabled={!puedeAlta}>Agregar producto</Button></div>
        </div>
      )}
    </div>
  );
}

// ── Alta de granel: manual, sin EAN ─────────────────────────────────────────────────
function AltaGranel({ onAlta }: { onAlta: (p: Producto) => void }) {
  const [nombre, setNombre] = useState('');
  const [precioKg, setPrecioKg] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [aspecto, setAspecto] = useState<Aspecto>({ contenedor: 'frasco', contenido: 'cereal' });

  function alta() {
    onAlta({
      tipo: 'granel',
      id: crypto.randomUUID(),
      nombre: nombre.trim(),
      precioPorKg: centavos(Math.round(Number(precioKg) * 100)),
      alergenos: {},
      descripcion: descripcion.trim() || undefined,
      aspecto,
    });
    setNombre(''); setPrecioKg(''); setDescripcion('');
  }

  return (
    <div className={FORM}>
      <div className={FILA}>
        <Field label="Nombre"><input value={nombre} onChange={(e) => setNombre(e.target.value)} /></Field>
        <Field label="Precio por kg ($)"><input value={precioKg} onChange={(e) => setPrecioKg(e.target.value)} /></Field>
      </div>
      <Field label="Descripción" hint="· opcional (para qué sirve, notas)">
        <textarea value={descripcion} onChange={(e) => setDescripcion(e.target.value)} rows={2} className="resize-y" />
      </Field>
      <SelectorAspecto aspecto={aspecto} onChange={setAspecto} />
      <div className={ACCIONES}><Button onClick={alta} disabled={!nombre.trim() || !(Number(precioKg) > 0)}>Agregar producto</Button></div>
    </div>
  );
}

// ── Registrar compra / venta / ajuste / recuento ────────────────────────────────────
function RegistrarMovimiento({
  productos, movimientos, productoIdInicial, onMov,
}: { productos: Producto[]; movimientos: Movimiento[]; productoIdInicial?: string; onMov: (m: NuevoMovimiento) => void }) {
  const [id, setId] = useState(productoIdInicial ?? '');
  const [tipo, setTipo] = useState<'compra' | 'venta' | 'ajuste' | 'recuento' | 'pedido'>('compra');
  const [cant, setCant] = useState('');
  const [motivo, setMotivo] = useState<MotivoAjuste | ''>('');

  const producto = productos.find((p) => p.id === id);
  const cantidadDe = (n: number): Cantidad => (producto?.tipo === 'granel' ? g(n) : un(n));

  // Para el recuento: lo que el sistema deriva AHORA vs lo que dice la balanza. La diferencia
  // sin explicar es el "¿dónde están los 300 gramos?". El recuento no borra esa brecha: la fija.
  const derivado = producto ? stock(producto, movimientos) : null;
  const diferencia = derivado && cant !== '' ? Number(cant) - derivado.valor : null;

  function registrar() {
    if (!producto) return;
    const cantidad = cantidadDe(Number(cant));
    if (tipo === 'compra') onMov({ tipo: 'compra', productoId: id, cantidad, costo: centavos(0), fecha: ahora() });
    else if (tipo === 'venta') onMov({ tipo: 'venta', productoId: id, cantidad, precio: centavos(0), fecha: ahora() });
    else if (tipo === 'ajuste') onMov({ tipo: 'ajuste', productoId: id, cantidad, motivo: motivo as MotivoAjuste, fecha: ahora() });
    else if (tipo === 'pedido') onMov({ tipo: 'pedido', productoId: id, cantidad, fecha: ahora() });
    else onMov({ tipo: 'recuento', productoId: id, contado: cantidad, fecha: ahora() });
    setCant(''); setMotivo('');
  }

  // Un ajuste EXIGE motivo: sin motivo no se puede registrar (regla del scope).
  const falta = !producto || cant === '' || (tipo === 'ajuste' && !motivo);
  const unidad = producto?.tipo === 'granel' ? 'g' : producto?.tipo === 'envasado' ? 'u' : '—';

  return (
    <div className={FORM}>
      <div className={FILA}>
        <Field label="Producto">
          <select value={id} onChange={(e) => setId(e.target.value)}>
            <option value="">— elegí producto —</option>
            {productos.map((p) => <option key={p.id} value={p.id}>{p.nombre} ({p.tipo})</option>)}
          </select>
        </Field>
        <Field label="Tipo de movimiento">
          <select value={tipo} onChange={(e) => setTipo(e.target.value as typeof tipo)}>
            <option value="compra">Compra (+)</option>
            <option value="venta">Venta (−)</option>
            <option value="ajuste">Ajuste (± cantidad, con motivo)</option>
            <option value="recuento">Recuento (la balanza dice…)</option>
            <option value="pedido">Pedido (encargo — no entra al stock)</option>
          </select>
        </Field>
        <Field label={tipo === 'recuento' ? `Contado — hay (${unidad})` : tipo === 'pedido' ? `A pedir (${unidad})` : `Cantidad (${unidad})`}>
          <input value={cant} onChange={(e) => setCant(e.target.value)} />
        </Field>
        {tipo === 'ajuste' && (
          <Field label="Motivo (obligatorio)">
            <select value={motivo} onChange={(e) => setMotivo(e.target.value as MotivoAjuste)}>
              <option value="">— elegí motivo —</option>
              {MOTIVOS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </Field>
        )}
      </div>
      {tipo === 'ajuste' && <Ayuda>El ajuste registra una pérdida conocida. No borra la diferencia: la deja con su motivo. Cantidad negativa (ej: −300).</Ayuda>}
      {tipo === 'recuento' && derivado && (
        <Ayuda incierto={!!diferencia}>
          El sistema deriva <strong className="font-semibold text-tinta">{fmtCantidad(derivado)}</strong>.{' '}
          {diferencia === null ? 'Ingresá lo que marca la balanza.'
            : diferencia === 0 ? 'La balanza coincide: cierra.'
            : `La balanza marca ${diferencia > 0 ? '+' : ''}${diferencia} ${unidad} sin explicar. El recuento fija el hecho; la diferencia queda registrada, no borrada.`}
        </Ayuda>
      )}
      <div className={ACCIONES}><Button onClick={registrar} disabled={falta}>Registrar</Button></div>
    </div>
  );
}

function Ayuda({ incierto, children }: { incierto?: boolean; children: ReactNode }) {
  return <p className={cn('rounded-lg px-3 py-2.5 text-[12.5px] leading-[1.5]', incierto ? 'bg-acento-suave text-tinta' : 'bg-linea-2 text-tinta-2')}>{children}</p>;
}

// ── Fraccionar: sale granel, entran paquetes envasados, resto explícito ──────────────
function Fraccionar({
  granel, envasado, onMov,
}: { granel: Producto[]; envasado: Producto[]; onMov: (m: NuevoMovimiento) => void }) {
  const [gid, setGid] = useState('');
  const [eid, setEid] = useState('');
  const [gramos, setGramos] = useState('');
  const [paquetes, setPaquetes] = useState('');

  const env = envasado.find((p) => p.id === eid);
  const peso = env?.tipo === 'envasado' ? env.pesoNeto : g(0);
  const resto = Number(gramos) - Number(paquetes) * peso.valor;

  function hacer() {
    if (!gid || !env || env.tipo !== 'envasado') return;
    onMov(fraccionar(gid, eid, g(Number(gramos)), Number(paquetes), env.pesoNeto, ahora()));
    setGramos(''); setPaquetes('');
  }

  const valido = gid && env && Number(gramos) > 0 && Number(paquetes) > 0 && resto >= 0;

  return (
    <div className={FORM}>
      <div className={FILA}>
        <Field label="Granel de origen">
          <select value={gid} onChange={(e) => setGid(e.target.value)}>
            <option value="">— elegí granel —</option>
            {granel.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </Field>
        <Field label="Envasado destino">
          <select value={eid} onChange={(e) => setEid(e.target.value)}>
            <option value="">— elegí envasado —</option>
            {envasado.map((p) => <option key={p.id} value={p.id}>{p.nombre} ({p.tipo === 'envasado' ? p.pesoNeto.valor : 0} g)</option>)}
          </select>
        </Field>
        <Field label="Gramos sacados"><input value={gramos} onChange={(e) => setGramos(e.target.value)} /></Field>
        <Field label="Paquetes"><input value={paquetes} onChange={(e) => setPaquetes(e.target.value)} /></Field>
      </div>
      {env && Number(gramos) > 0 && Number(paquetes) > 0 && (
        <Ayuda incierto={resto !== 0}>
          Resto: <strong className="font-semibold text-tinta">{resto} g</strong> {resto < 0 ? '— imposible: no alcanza' : resto > 0 ? '— no cierra, se registra como merma explícita' : '— cierra exacto'}
        </Ayuda>
      )}
      <div className={ACCIONES}><Button onClick={hacer} disabled={!valido}>Fraccionar</Button></div>
    </div>
  );
}

// ── Las cuatro cantidades que la clienta nombró, juntas y claras ─────────────────────
// queda / fraccionado / se vende / se encarga. "Fraccionado" es concepto de granel (un envasado
// ES el fraccionado) → en envasado va "—". Todas derivadas: ninguna se guarda.
function CantCelda({ label, valor, fuerte, alerta }: { label: string; valor: string; fuerte?: boolean; alerta?: boolean }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-linea-2 bg-superficie px-3 py-2">
      <span className="text-[10px] font-semibold uppercase tracking-[0.04em] text-tinta-2">{label}</span>
      <span className={cn('font-mono text-[15px] leading-none tabular-nums', fuerte ? 'font-bold' : 'font-medium text-tinta-2', alerta && '!text-acento')}>{valor}</span>
    </div>
  );
}

function CuatroCantidades({ producto, productos, movimientos }: { producto: Producto; productos: Producto[]; movimientos: Movimiento[] }) {
  const corta = (c: Cantidad) => (c.valor === 0 ? '—' : stockCorto(c).principal);
  const fraccionado = producto.tipo === 'granel' ? fraccionadoActual(producto.id, productos, movimientos) : null;
  return (
    <div className="mb-3 grid grid-cols-4 gap-2 max-[420px]:grid-cols-2">
      <CantCelda label="Queda" valor={stockCorto(stock(producto, movimientos)).principal} fuerte alerta={estaBajo(producto, movimientos)} />
      <CantCelda label="Fraccionado" valor={fraccionado ? corta(fraccionado) : '—'} />
      <CantCelda label="Se vende" valor={corta(totalVendido(producto, movimientos))} />
      <CantCelda label="Se encarga" valor={corta(cantidadPedida(producto, movimientos))} />
    </div>
  );
}

// ── Historial de un producto: cada gramo con su porqué ──────────────────────────────
function Historial({ producto, productos, movimientos, onCerrarPedido }: { producto: Producto; productos: Producto[]; movimientos: Movimiento[]; onCerrarPedido: (pedidoSeq: number) => void }) {
  const suyos = movimientos.filter((m) =>
    m.tipo === 'fraccionamiento' ? m.desde.productoId === producto.id || m.hacia.productoId === producto.id : m.productoId === producto.id,
  );
  const abiertos = pedidosAbiertos(producto.id, movimientos);
  const verAlergenos = useContext(AlergenosVisibles);

  return (
    <div>
      {producto.descripcion && <p className="mb-3 rounded-lg bg-linea-2/50 px-3 py-2 text-[13px] leading-[1.55] text-tinta-2">{producto.descripcion}</p>}
      <CuatroCantidades producto={producto} productos={productos} movimientos={movimientos} />
      {abiertos.length > 0 && (
        <div className="mb-3 rounded-lg border border-linea bg-linea-2/40 p-3">
          <p className="mb-2 text-[13px] font-semibold">Pedidos abiertos <small className="font-normal text-tinta-2">· en camino, no cuentan al stock</small></p>
          <ul className="m-0 grid list-none gap-1.5 p-0">
            {abiertos.map((ped) => (
              <li key={ped.seq} className="flex items-center gap-2 text-[13px]">
                <span className="font-mono tabular-nums">{fmtCantidad(ped.cantidad)}</span>
                <span className="text-tinta-2">· {fmtFecha(ped.fecha)}</span>
                <Accion className="ml-auto" onClick={() => onCerrarPedido(ped.seq)}>Cerrar (llegó / se canceló)</Accion>
              </li>
            ))}
          </ul>
        </div>
      )}
      {suyos.length === 0 ? <p><small>Sin movimientos.</small></p> : (
        <div className="overflow-x-auto">
          <table>
            <thead><tr><th>Fecha</th><th>Movimiento</th><th className="text-right">Detalle</th></tr></thead>
            <tbody>
              {suyos.map((m) => <tr key={m.seq}>{filaMov(m, producto.id)}</tr>)}
            </tbody>
          </table>
        </div>
      )}
      {verAlergenos && <AlergenosVista alergenos={producto.alergenos} />}
    </div>
  );
}

function filaMov(m: Movimiento, id: string) {
  switch (m.tipo) {
    case 'compra': return <><td>{fmtFecha(m.fecha)}</td><td>compra</td><td className={TD_NUM}>+{fmtCantidad(m.cantidad)}</td></>;
    case 'venta': return <><td>{fmtFecha(m.fecha)}</td><td>venta</td><td className={TD_NUM}>−{fmtCantidad(m.cantidad)}</td></>;
    case 'ajuste': return <><td>{fmtFecha(m.fecha)}</td><td>ajuste ({m.motivo})</td><td className={TD_NUM}>{fmtCantidad(m.cantidad)}</td></>;
    case 'recuento': return <><td>{fmtFecha(m.fecha)}</td><td>recuento (medición)</td><td className={TD_NUM}>= {fmtCantidad(m.contado)} ±</td></>;
    case 'pedido': return <><td>{fmtFecha(m.fecha)}</td><td>pedido (encargo)</td><td className={TD_NUM}>{fmtCantidad(m.cantidad)} · en camino</td></>;
    case 'pedido-cerrado': return <><td>{fmtFecha(m.fecha)}</td><td>pedido cerrado</td><td className={TD_NUM}>—</td></>;
    case 'fraccionamiento': {
      const salida = m.desde.productoId === id;
      return (
        <>
          <td>{fmtFecha(m.fecha)}</td>
          <td>fraccionamiento</td>
          <td className={TD_NUM}>{salida ? `−${m.desde.cantidad.valor} g · resto ${m.resto.valor} g` : `+${m.hacia.cantidad.valor} u`}</td>
        </>
      );
    }
    default: {
      // Mismo criterio que el fold: un tipo nuevo de Movimiento obliga a manejarlo acá también.
      // Sin esto, una variante nueva renderiza una fila vacía en silencio en vez de romper al compilar.
      const _exhaustivo: never = m;
      return _exhaustivo;
    }
  }
}

// ── Alérgenos, la escala completa: "no declara" (con su confianza) ≠ "sin cargar" ────
// Nunca dice "sin gluten". Dice quién lo declaró y con qué confianza — o que nadie lo cargó.
function AlergenosVista({ alergenos }: { alergenos: Alergenos }) {
  return (
    <div>
      <h2>Alérgenos <small className="font-normal">· fuente: ficha OFF / comercio</small></h2>
      <ul className="m-0 mt-2.5 grid list-none gap-2 p-0">
        {ALERGENOS.map((a) => {
          const e = estadoDe(alergenos, a);
          if (e.estado === 'sin-cargar') {
            return (
              <li key={a} className="flex items-center gap-3 text-[13px]">
                <span className="w-[108px] capitalize text-tinta-2">{a}</span>
                <span className={cn(CHIP, CONF_CLS['sin-cargar'])}>sin cargar</span>
                <span className="text-tinta-2">nadie lo declaró</span>
              </li>
            );
          }
          const conf: Confianza = e.fuente;
          return (
            <li key={a} className="flex items-center gap-3 text-[13px]">
              <span className="w-[108px] capitalize text-tinta-2">{a}</span>
              <BadgeConfianza confianza={conf} />
              <span className={e.presente ? 'font-semibold text-acento' : 'text-tinta'}>
                {e.presente ? 'declara que contiene' : 'la ficha no lo declara'}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
