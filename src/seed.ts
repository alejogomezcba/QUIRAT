// Inventario de ejemplo. Pieza de portfolio: el reclutador tiene que ver el instrumento
// LLENO en los primeros segundos, no una tabla vacía. Ejercita todos los estados:
// fabricante/comercio/sin-cargar, presente/ausente, stock limpio/con ajustes, granel/envasado.
import { centavos, g, un, type Movimiento, type Producto } from './features/stock/tipos';

export const PRODUCTOS_SEMILLA: Producto[] = [
  {
    tipo: 'granel', id: 'almendras', nombre: 'Almendras', precioPorKg: centavos(1_200_00),
    alergenos: { 'frutos-secos': { estado: 'declarado', presente: true, fuente: 'fabricante' } },
    aspecto: { contenedor: 'frasco', contenido: 'frutos-secos' },
  },
  {
    tipo: 'granel', id: 'harina-arroz', nombre: 'Harina de arroz', precioPorKg: centavos(890_00),
    // El dueño cargó a mano que no tiene gluten: confianza 'comercio', no 'fabricante'.
    alergenos: { gluten: { estado: 'declarado', presente: false, fuente: 'comercio' } },
    aspecto: { contenedor: 'bolsa', contenido: 'harina' },
  },
  {
    tipo: 'granel', id: 'yerba', nombre: 'Yerba mate', precioPorKg: centavos(1_450_00),
    alergenos: {}, // nadie cargó nada: sin-cargar. El caso normal.
    aspecto: { contenedor: 'frasco', contenido: 'hierbas' },
  },
  {
    tipo: 'granel', id: 'nueces', nombre: 'Nueces mariposa', precioPorKg: centavos(2_100_00),
    alergenos: { 'frutos-secos': { estado: 'declarado', presente: true, fuente: 'comercio' } },
    aspecto: { contenedor: 'frasco', contenido: 'frutos-secos' },
  },
  {
    tipo: 'envasado', id: 'principe', nombre: 'Galletas Príncipe x300g', ean: '7622210449283',
    pesoNeto: g(300), precioUnitario: centavos(650_00),
    alergenos: {
      gluten: { estado: 'declarado', presente: true, fuente: 'fabricante' },
      lacteos: { estado: 'declarado', presente: true, fuente: 'fabricante' },
      huevo: { estado: 'declarado', presente: true, fuente: 'fabricante' },
      soja: { estado: 'declarado', presente: true, fuente: 'fabricante' },
    },
    aspecto: { contenedor: 'caja', contenido: 'galletas' },
  },
  {
    tipo: 'envasado', id: 'turron', nombre: 'Turrón x50g', ean: '7790000000017',
    pesoNeto: g(50), precioUnitario: centavos(320_00),
    // La ficha del fabricante declara frutos secos y declara ausencia de gluten.
    alergenos: {
      'frutos-secos': { estado: 'declarado', presente: true, fuente: 'fabricante' },
      gluten: { estado: 'declarado', presente: false, fuente: 'fabricante' },
    },
    aspecto: { contenedor: 'caja', contenido: 'frutos-secos' },
  },
  {
    tipo: 'envasado', id: 'agua', nombre: 'Agua saborizada x500', ean: '7790000000024',
    pesoNeto: g(500), precioUnitario: centavos(480_00),
    alergenos: {}, // sin-cargar
    aspecto: { contenedor: 'botella', contenido: 'liquido' },
  },
];

// Movimientos en orden cronológico. seq 1..N — el store continúa desde el máximo.
export const MOVIMIENTOS_SEMILLA: Movimiento[] = [
  // Almendras: compra, ventas, y una merma → stock CON ajustes detrás.
  { seq: 1, tipo: 'compra', productoId: 'almendras', cantidad: g(25_000), costo: centavos(280_00_0), fecha: '2026-07-01T09:00:00.000Z' },
  { seq: 2, tipo: 'venta', productoId: 'almendras', cantidad: g(500), precio: centavos(600_0), fecha: '2026-07-03T11:20:00.000Z' },
  { seq: 3, tipo: 'venta', productoId: 'almendras', cantidad: g(350), precio: centavos(420_0), fecha: '2026-07-05T17:05:00.000Z' },
  { seq: 4, tipo: 'venta', productoId: 'almendras', cantidad: g(1_000), precio: centavos(1_200_0), fecha: '2026-07-08T10:40:00.000Z' },
  { seq: 5, tipo: 'ajuste', productoId: 'almendras', cantidad: g(-300), motivo: 'merma', fecha: '2026-07-12T19:30:00.000Z' },
  // Harina de arroz: solo compra → stock LIMPIO.
  { seq: 6, tipo: 'compra', productoId: 'harina-arroz', cantidad: g(15_000), costo: centavos(180_00_0), fecha: '2026-07-02T09:15:00.000Z' },
  // Yerba: compra y venta → limpio.
  { seq: 7, tipo: 'compra', productoId: 'yerba', cantidad: g(6_000), costo: centavos(160_00_0), fecha: '2026-07-02T09:20:00.000Z' },
  { seq: 8, tipo: 'venta', productoId: 'yerba', cantidad: g(1_800), precio: centavos(300_0), fecha: '2026-07-09T12:00:00.000Z' },
  // Nueces: compra + un recuento (la balanza no cerró) → stock CON medición detrás.
  { seq: 9, tipo: 'compra', productoId: 'nueces', cantidad: g(8_000), costo: centavos(150_00_0), fecha: '2026-07-04T09:00:00.000Z' },
  { seq: 10, tipo: 'recuento', productoId: 'nueces', contado: g(6_750), fecha: '2026-07-13T20:00:00.000Z' },
  // Envasados: compras → limpio.
  { seq: 11, tipo: 'compra', productoId: 'principe', cantidad: un(24), costo: centavos(9_600_00), fecha: '2026-07-02T09:30:00.000Z' },
  { seq: 12, tipo: 'compra', productoId: 'turron', cantidad: un(40), costo: centavos(8_000_00), fecha: '2026-07-06T09:00:00.000Z' },
  { seq: 13, tipo: 'venta', productoId: 'turron', cantidad: un(10), precio: centavos(3_200_0), fecha: '2026-07-10T16:00:00.000Z' },
  { seq: 14, tipo: 'compra', productoId: 'agua', cantidad: un(60), costo: centavos(2_400_00), fecha: '2026-07-02T09:35:00.000Z' },
];
