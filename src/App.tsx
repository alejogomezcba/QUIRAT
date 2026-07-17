// ponytail: PRENDIDO. Fase 3: que ande, feo. Sin router, sin store, sin persistencia
// (eso es fase 5), sin cámara (fase 4). Estado en memoria con useState. Casi sin estilos.
// El diseño es la fase 6 y no antes: si acá elegís colores, volvé a la fase 1.
import { useState } from 'react';
import { stock, fraccionar } from './features/stock/stock';
import { estadoDe } from './features/stock/alergenos';
import {
  centavos, g, un,
  type Alergeno, type Alergenos, type Cantidad, type MotivoAjuste, type Movimiento, type Producto,
} from './features/stock/tipos';
import { buscarEan, type Busqueda } from './features/alta/buscar';
import { Scanner } from './features/alta/Scanner';
import { usePersistedState, useCategoriaURL } from './persistencia';

const MOTIVOS: MotivoAjuste[] = ['merma', 'humedad', 'rotura', 'vencido', 'recuento'];
const ALERGENOS: Alergeno[] = ['gluten', 'lacteos', 'frutos-secos', 'soja', 'huevo', 'sesamo'];

const hoy = () => new Date().toISOString().slice(0, 10);
const pesos = (c: number) => `$${(c / 100).toFixed(2)}`;

function fmtCantidad(c: Cantidad): string {
  if (c.unidad === 'un') return `${c.valor} u`;
  // Precisión sobre elegancia: "8300 g (8,3 kg)". La marca no dice "casi ocho kilos y medio".
  const kg = (c.valor / 1000).toLocaleString('es-AR', { maximumFractionDigits: 3 });
  return `${c.valor} g (${kg} kg)`;
}

export default function App() {
  const [productos, setProductos] = usePersistedState<Producto[]>('quirat.productos', []);
  const [movimientos, setMovimientos] = usePersistedState<Movimiento[]>('quirat.movimientos', []);
  const [cat, setCat] = useCategoriaURL();
  const [verHistorial, setVerHistorial] = useState<string | null>(null);

  const agregarProducto = (p: Producto) => setProductos((ps) => [...ps, p]);
  const agregarMov = (m: Movimiento) => setMovimientos((ms) => [...ms, m]);

  const granel = productos.filter((p) => p.tipo === 'granel');
  const envasado = productos.filter((p) => p.tipo === 'envasado');

  return (
    <main>
      <h1>QUIRAT</h1>
      <p className="demo">
        <strong>Demo.</strong> QUIRAT es una marca ficticia; ningún comercio con este nombre existe.
        Los datos de producto vienen de <a href="https://world.openfoodfacts.org">Open Food Facts</a>{' '}
        (ODbL, colaborativos e incompletos). Fotos CC-BY-SA. Sin backend: todo se guarda en tu
        navegador (localStorage) y sigue ahí al refrescar. Se persisten los movimientos, nunca el
        stock: el stock se recalcula.
      </p>

      <AltaEnvasado onAlta={agregarProducto} />
      <AltaGranel onAlta={agregarProducto} />

      <section>
        <h2>Inventario</h2>
        <label>Categoría: </label>
        {(['todos', 'granel', 'envasado'] as const).map((c) => (
          <label key={c}>
            <input type="radio" name="cat" checked={cat === c} onChange={() => setCat(c)} /> {c}
          </label>
        ))}
      </section>

      {cat !== 'envasado' && (
        <Inventario grupo="Granel (por peso)" productos={granel} movimientos={movimientos} onVer={setVerHistorial} />
      )}
      {cat !== 'granel' && (
        <Inventario grupo="Envasado (por unidad)" productos={envasado} movimientos={movimientos} onVer={setVerHistorial} />
      )}

      <RegistrarMovimiento productos={productos} onMov={agregarMov} />
      <Fraccionar granel={granel} envasado={envasado} onMov={agregarMov} />

      {verHistorial && (
        <Historial
          producto={productos.find((p) => p.id === verHistorial)!}
          movimientos={movimientos}
          onCerrar={() => setVerHistorial(null)}
        />
      )}
    </main>
  );
}

// ── Alta de envasado: buscar por EAN (fase 4 le pone cámara; acá se tipea) ──────────
function AltaEnvasado({ onAlta }: { onAlta: (p: Producto) => void }) {
  const [ean, setEan] = useState('');
  const [busqueda, setBusqueda] = useState<Busqueda | { estado: 'buscando' } | null>(null);
  const [nombre, setNombre] = useState('');
  const [pesoG, setPesoG] = useState('');
  const [precio, setPrecio] = useState('');
  const [scan, setScan] = useState(false);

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
    };
    onAlta(p);
    setEan(''); setBusqueda(null); setNombre(''); setPesoG(''); setPrecio('');
  }

  const puedeAlta = nombre.trim() && Number(pesoG) > 0 && Number(precio) > 0;
  const encontrado = busqueda?.estado === 'encontrado' || busqueda?.estado === 'desconocido';

  return (
    <section>
      <h2>Alta de envasado</h2>
      <input placeholder="EAN" value={ean} onChange={(e) => setEan(e.target.value)} />
      <button onClick={() => buscar()} disabled={!ean.trim()}>Buscar en OFF</button>
      <button onClick={() => setScan((s) => !s)}>{scan ? 'Cerrar escáner' : 'Escanear'}</button>

      {scan && (
        <Scanner
          onDetect={(codigo) => { setScan(false); buscar(codigo); }}
          onCerrar={() => setScan(false)}
        />
      )}

      {busqueda?.estado === 'buscando' && <p>Buscando…</p>}
      {busqueda?.estado === 'error' && (
        <p>Error de red: {busqueda.mensaje}. <button onClick={() => buscar()}>Reintentar</button></p>
      )}
      {busqueda?.estado === 'desconocido' && <p>OFF no conoce este EAN. Cargalo a mano.</p>}
      {busqueda?.estado === 'encontrado' && busqueda.borrador.foto && (
        <img src={busqueda.borrador.foto} alt="" height={60} />
      )}

      {encontrado && (
        <div>
          <div>
            <label>Nombre <input value={nombre} onChange={(e) => setNombre(e.target.value)} /></label>
            <label>Peso neto (g) <input value={pesoG} onChange={(e) => setPesoG(e.target.value)} /></label>
            <label>Precio ($) <input value={precio} onChange={(e) => setPrecio(e.target.value)} /></label>
            <button onClick={alta} disabled={!puedeAlta}>Dar de alta</button>
          </div>
          {busqueda.estado === 'encontrado' && <AlergenosVista alergenos={busqueda.borrador.alergenos} />}
        </div>
      )}
    </section>
  );
}

// ── Alta de granel: manual, sin EAN ─────────────────────────────────────────────────
function AltaGranel({ onAlta }: { onAlta: (p: Producto) => void }) {
  const [nombre, setNombre] = useState('');
  const [precioKg, setPrecioKg] = useState('');

  function alta() {
    onAlta({
      tipo: 'granel',
      id: crypto.randomUUID(),
      nombre: nombre.trim(),
      precioPorKg: centavos(Math.round(Number(precioKg) * 100)),
      alergenos: {},
    });
    setNombre(''); setPrecioKg('');
  }

  return (
    <section>
      <h2>Alta de granel</h2>
      <label>Nombre <input value={nombre} onChange={(e) => setNombre(e.target.value)} /></label>
      <label>Precio por kg ($) <input value={precioKg} onChange={(e) => setPrecioKg(e.target.value)} /></label>
      <button onClick={alta} disabled={!nombre.trim() || !(Number(precioKg) > 0)}>Dar de alta</button>
    </section>
  );
}

// ── Inventario con stock DERIVADO en vivo (recalculado en cada render) ───────────────
function Inventario({
  grupo, productos, movimientos, onVer,
}: { grupo: string; productos: Producto[]; movimientos: Movimiento[]; onVer: (id: string) => void }) {
  return (
    <section>
      <h2>{grupo}</h2>
      {productos.length === 0 ? (
        <p>Sin productos.</p>
      ) : (
        <table>
          <thead><tr><th>Producto</th><th>Stock (derivado)</th><th>Precio</th><th /></tr></thead>
          <tbody>
            {productos.map((p) => (
              <tr key={p.id}>
                <td>{p.nombre}</td>
                <td>{fmtCantidad(stock(p, movimientos))}</td>
                <td>{p.tipo === 'granel' ? `${pesos(p.precioPorKg)}/kg` : `${pesos(p.precioUnitario)}/u`}</td>
                <td><button onClick={() => onVer(p.id)}>Historial</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

// ── Registrar compra / venta / ajuste ───────────────────────────────────────────────
function RegistrarMovimiento({ productos, onMov }: { productos: Producto[]; onMov: (m: Movimiento) => void }) {
  const [id, setId] = useState('');
  const [tipo, setTipo] = useState<'compra' | 'venta' | 'ajuste'>('compra');
  const [cant, setCant] = useState('');
  const [motivo, setMotivo] = useState<MotivoAjuste | ''>('');

  const producto = productos.find((p) => p.id === id);

  function registrar() {
    if (!producto) return;
    const n = Number(cant);
    const cantidad: Cantidad = producto.tipo === 'granel' ? g(n) : un(n);
    if (tipo === 'compra') onMov({ tipo: 'compra', productoId: id, cantidad, costo: centavos(0), fecha: hoy() });
    else if (tipo === 'venta') onMov({ tipo: 'venta', productoId: id, cantidad, precio: centavos(0), fecha: hoy() });
    else onMov({ tipo: 'ajuste', productoId: id, cantidad, motivo: motivo as MotivoAjuste, fecha: hoy() });
    setCant(''); setMotivo('');
  }

  // Un ajuste EXIGE motivo: sin motivo no se puede registrar (regla del scope).
  const falta = !producto || !cant || (tipo === 'ajuste' && !motivo);

  return (
    <section>
      <h2>Registrar movimiento</h2>
      <select value={id} onChange={(e) => setId(e.target.value)}>
        <option value="">— elegí producto —</option>
        {productos.map((p) => <option key={p.id} value={p.id}>{p.nombre} ({p.tipo})</option>)}
      </select>
      <select value={tipo} onChange={(e) => setTipo(e.target.value as typeof tipo)}>
        <option value="compra">Compra (+)</option>
        <option value="venta">Venta (−)</option>
        <option value="ajuste">Ajuste (± con motivo)</option>
      </select>
      <label>
        Cantidad ({producto?.tipo === 'granel' ? 'g' : producto?.tipo === 'envasado' ? 'u' : '—'})
        <input value={cant} onChange={(e) => setCant(e.target.value)} />
      </label>
      {tipo === 'ajuste' && (
        <select value={motivo} onChange={(e) => setMotivo(e.target.value as MotivoAjuste)}>
          <option value="">— motivo (obligatorio) —</option>
          {MOTIVOS.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
      )}
      <button onClick={registrar} disabled={falta}>Registrar</button>
      {tipo === 'ajuste' && <p><small>El ajuste no borra la diferencia: la registra con motivo. Merma negativa (ej: −300).</small></p>}
    </section>
  );
}

// ── Fraccionar: sale granel, entran paquetes envasados, resto explícito ──────────────
function Fraccionar({
  granel, envasado, onMov,
}: { granel: Producto[]; envasado: Producto[]; onMov: (m: Movimiento) => void }) {
  const [gid, setGid] = useState('');
  const [eid, setEid] = useState('');
  const [gramos, setGramos] = useState('');
  const [paquetes, setPaquetes] = useState('');

  const env = envasado.find((p) => p.id === eid);
  const peso = env?.tipo === 'envasado' ? env.pesoNeto : g(0);
  const resto = Number(gramos) - Number(paquetes) * peso.valor;

  function hacer() {
    if (!gid || !env || env.tipo !== 'envasado') return;
    onMov(fraccionar(gid, eid, g(Number(gramos)), Number(paquetes), env.pesoNeto, hoy()));
    setGramos(''); setPaquetes('');
  }

  const valido = gid && env && Number(gramos) > 0 && Number(paquetes) > 0 && resto >= 0;

  return (
    <section>
      <h2>Fraccionar granel → envasado</h2>
      <select value={gid} onChange={(e) => setGid(e.target.value)}>
        <option value="">— granel de origen —</option>
        {granel.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
      </select>
      <select value={eid} onChange={(e) => setEid(e.target.value)}>
        <option value="">— envasado destino —</option>
        {envasado.map((p) => <option key={p.id} value={p.id}>{p.nombre} ({p.tipo === 'envasado' ? p.pesoNeto.valor : 0} g)</option>)}
      </select>
      <label>Gramos sacados <input value={gramos} onChange={(e) => setGramos(e.target.value)} /></label>
      <label>Paquetes <input value={paquetes} onChange={(e) => setPaquetes(e.target.value)} /></label>
      {env && Number(gramos) > 0 && Number(paquetes) > 0 && (
        <p className={resto === 0 ? undefined : 'incierto'}>
          Resto: {resto} g {resto < 0 ? '(imposible: no alcanza)' : resto > 0 ? '(no cierra — se registra como merma explícita)' : '(cierra exacto)'}
        </p>
      )}
      <button onClick={hacer} disabled={!valido}>Fraccionar</button>
    </section>
  );
}

// ── Historial de un producto: cada gramo con su porqué ──────────────────────────────
function Historial({
  producto, movimientos, onCerrar,
}: { producto: Producto; movimientos: Movimiento[]; onCerrar: () => void }) {
  const suyos = movimientos.filter((m) =>
    m.tipo === 'fraccionamiento' ? m.desde.productoId === producto.id || m.hacia.productoId === producto.id : m.productoId === producto.id,
  );

  return (
    <section>
      <h2>Historial — {producto.nombre} <button onClick={onCerrar}>cerrar</button></h2>
      <p>Stock derivado ahora: <strong>{fmtCantidad(stock(producto, movimientos))}</strong></p>
      {suyos.length === 0 ? <p>Sin movimientos.</p> : (
        <table>
          <thead><tr><th>Fecha</th><th>Movimiento</th><th>Detalle</th></tr></thead>
          <tbody>
            {suyos.map((m, i) => <tr key={i}>{filaMov(m, producto.id)}</tr>)}
          </tbody>
        </table>
      )}
      <AlergenosVista alergenos={producto.alergenos} />
    </section>
  );
}

function filaMov(m: Movimiento, id: string) {
  switch (m.tipo) {
    case 'compra': return <><td>{m.fecha}</td><td>compra</td><td>+{fmtCantidad(m.cantidad)}</td></>;
    case 'venta': return <><td>{m.fecha}</td><td>venta</td><td>−{fmtCantidad(m.cantidad)}</td></>;
    case 'ajuste': return <><td>{m.fecha}</td><td>ajuste ({m.motivo})</td><td>{fmtCantidad(m.cantidad)}</td></>;
    case 'fraccionamiento': {
      const salida = m.desde.productoId === id;
      return (
        <>
          <td>{m.fecha}</td>
          <td>fraccionamiento</td>
          <td>{salida ? `−${m.desde.cantidad.valor} g (resto merma ${m.resto.valor} g)` : `+${m.hacia.cantidad.valor} u`}</td>
        </>
      );
    }
  }
}

// ── Alérgenos: sin-cargar se muestra distinto de declarado. Nunca "sin". ─────────────
function AlergenosVista({ alergenos }: { alergenos: Alergenos }) {
  return (
    <div>
      <strong>Alérgenos</strong> <small>(datos OFF / comercio)</small>
      <ul>
        {ALERGENOS.map((a) => {
          const e = estadoDe(alergenos, a);
          if (e.estado === 'sin-cargar') return <li key={a} className="incierto">{a}: sin cargar — nadie lo declaró</li>;
          return <li key={a}>{a}: {e.presente ? 'PRESENTE' : 'la ficha no lo declara'} ({e.fuente})</li>;
        })}
      </ul>
    </div>
  );
}
