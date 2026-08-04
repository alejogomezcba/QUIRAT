import { describe, expect, it } from 'vitest';
import { stock, fraccionar, pedidosAbiertos, tienePedidoAbierto, cantidadPedida, totalVendido, fraccionadoActual } from './stock';
import { combinar, estadoDe } from './alergenos';
import { centavos, g, un, type Movimiento, type NuevoMovimiento, type Producto, type EstadoAlergeno } from './tipos';

const almendrasGranel: Producto = {
  tipo: 'granel',
  id: 'almendras',
  nombre: 'Almendras a granel',
  precioPorKg: centavos(1_200_00),
  alergenos: { 'frutos-secos': { estado: 'declarado', presente: true, fuente: 'fabricante' } },
};

const almendras500: Producto = {
  tipo: 'envasado',
  id: 'almendras-500',
  nombre: 'Almendras x500g',
  ean: '0000000000001',
  pesoNeto: g(500),
  precioUnitario: centavos(650_00),
  alergenos: {},
};

// Estampa seq por posición: el array se escribe en el orden previsto y seq lo sigue.
const conSeq = (ms: NuevoMovimiento[]): Movimiento[] => ms.map((m, i) => ({ ...m, seq: i + 1 }) as Movimiento);

describe('Pedido — encargo al proveedor: NO toca el stock, se consulta aparte', () => {
  it('un pedido no mueve el stock (está en camino, no en el local)', () => {
    const movs = conSeq([
      { tipo: 'compra', productoId: 'almendras', cantidad: g(10_000), costo: centavos(0), fecha: 'a' },
      { tipo: 'pedido', productoId: 'almendras', cantidad: g(25_000), fecha: 'b' },
    ]);
    expect(stock(almendrasGranel, movs)).toEqual(g(10_000)); // el pedido no suma
  });

  it('un producto con pedido abierto se detecta y suma "cuánto se encarga"', () => {
    const movs = conSeq([
      { tipo: 'pedido', productoId: 'almendras', cantidad: g(25_000), fecha: 'a' },
      { tipo: 'pedido', productoId: 'almendras', cantidad: g(5_000), fecha: 'b' },
    ]);
    expect(tienePedidoAbierto('almendras', movs)).toBe(true);
    expect(pedidosAbiertos('almendras', movs)).toHaveLength(2);
    expect(cantidadPedida(almendrasGranel, movs)).toEqual(g(30_000));
  });

  it('cerrar un pedido lo saca de abiertos, sin borrar la historia', () => {
    const movs = conSeq([
      { tipo: 'pedido', productoId: 'almendras', cantidad: g(25_000), fecha: 'a' }, // seq 1
      { tipo: 'pedido-cerrado', productoId: 'almendras', pedidoSeq: 1, fecha: 'b' }, // cierra el seq 1
    ]);
    expect(tienePedidoAbierto('almendras', movs)).toBe(false);
    expect(cantidadPedida(almendrasGranel, movs)).toEqual(g(0));
    expect(movs).toHaveLength(2); // los dos eventos siguen en la historia (event-sourced)
  });

  it('un pedido de OTRO producto no cuenta como pedido propio', () => {
    const movs = conSeq([{ tipo: 'pedido', productoId: 'otro', cantidad: g(5_000), fecha: 'a' }]);
    expect(tienePedidoAbierto('almendras', movs)).toBe(false);
  });
});

describe('Las cuatro cantidades — se vende y fraccionado (fase 2.2)', () => {
  it('totalVendido suma las ventas y NO es el stock (el stock ya bajó por vender)', () => {
    const movs = conSeq([
      { tipo: 'compra', productoId: 'almendras', cantidad: g(10_000), costo: centavos(0), fecha: 'a' },
      { tipo: 'venta', productoId: 'almendras', cantidad: g(2_000), precio: centavos(0), fecha: 'b' },
      { tipo: 'venta', productoId: 'almendras', cantidad: g(500), precio: centavos(0), fecha: 'c' },
    ]);
    expect(totalVendido(almendrasGranel, movs)).toEqual(g(2_500));
    expect(stock(almendrasGranel, movs)).toEqual(g(7_500)); // rotación ≠ stock
  });

  it('fraccionadoActual = stock ACTUAL de los paquetes hijos (lo vendido ya no cuenta)', () => {
    const movs = conSeq([
      { tipo: 'compra', productoId: 'almendras', cantidad: g(10_000), costo: centavos(0), fecha: 'a' },
      fraccionar('almendras', 'almendras-500', g(2_000), 4, g(500), 'b'), // 4 paquetes armados
      { tipo: 'venta', productoId: 'almendras-500', cantidad: un(1), precio: centavos(0), fecha: 'c' }, // se vende 1
    ]);
    expect(fraccionadoActual('almendras', [almendrasGranel, almendras500], movs)).toEqual(un(3)); // 4 − 1
  });
});

describe('Descripción y alérgenos ocultables (fase 1.2)', () => {
  it('un producto acepta descripción opcional y la descripción no toca el stock', () => {
    const teVerde: Producto = {
      tipo: 'granel', id: 'te', nombre: 'Té verde', precioPorKg: centavos(0),
      alergenos: {}, descripcion: 'Digestivo, antioxidante.',
    };
    expect(teVerde.descripcion).toBe('Digestivo, antioxidante.');
    expect(stock(teVerde, [])).toEqual(g(0)); // el fold la ignora: es nota de mostrador, no dominio
  });

  it('sin alérgenos cargados cada alérgeno es sin-cargar (no rompe, no afirma ausencia)', () => {
    const sinCargar: Producto = { tipo: 'granel', id: 'x', nombre: 'X', precioPorKg: centavos(0), alergenos: {} };
    expect(estadoDe(sinCargar.alergenos, 'gluten')).toEqual({ estado: 'sin-cargar' });
  });
});

describe('Momento de la verdad #1 — el fold da exacto tras muchos movimientos', () => {
  it('50 movimientos mezclados de granel → stock exacto, al gramo', () => {
    // Compra 25 kg, después 47 ventas en gramos + 2 ajustes de merma. Total esperado calculado a mano.
    const movs: NuevoMovimiento[] = [
      { tipo: 'compra', productoId: 'almendras', cantidad: g(25_000), costo: centavos(300_00_0), fecha: '2026-07-01' },
    ];
    // 47 ventas de 350 g cada una = 16 450 g
    for (let i = 0; i < 47; i++) {
      movs.push({ tipo: 'venta', productoId: 'almendras', cantidad: g(350), precio: centavos(420_0), fecha: '2026-07-02' });
    }
    // 2 ajustes de merma: -200 y -100 (la balanza no cierra)
    movs.push({ tipo: 'ajuste', productoId: 'almendras', cantidad: g(-200), motivo: 'merma', fecha: '2026-07-10' });
    movs.push({ tipo: 'ajuste', productoId: 'almendras', cantidad: g(-100), motivo: 'humedad', fecha: '2026-07-11' });

    // 25000 - 47*350 - 200 - 100 = 25000 - 16450 - 300 = 8250 g
    expect(movs).toHaveLength(50);
    expect(stock(almendrasGranel, conSeq(movs))).toEqual(g(8250));
  });

  it('el mismo movimiento no afecta a un producto distinto', () => {
    const movs = conSeq([
      { tipo: 'compra', productoId: 'almendras', cantidad: g(1000), costo: centavos(0), fecha: '2026-07-01' },
    ]);
    expect(stock(almendras500, movs)).toEqual(un(0));
  });
});

describe('Recuento — medición absoluta: pisa, ordena por SEQ (no por fecha ni por posición), y NO conmuta', () => {
  // Los helpers toman seq explícito: acá el orden es el objeto de prueba, no un accidente.
  const compra = (seq: number, fecha: string): Movimiento => ({ tipo: 'compra', productoId: 'almendras', cantidad: g(25_000), costo: centavos(0), seq, fecha });
  const venta = (seq: number, fecha: string): Movimiento => ({ tipo: 'venta', productoId: 'almendras', cantidad: g(200), precio: centavos(0), seq, fecha });
  const recuento = (seq: number, fecha: string, gr: number): Movimiento => ({ tipo: 'recuento', productoId: 'almendras', contado: g(gr), seq, fecha });

  it('un recuento pisa el acumulado: "hay 8300" da 8300, no la suma', () => {
    const movs = [compra(1, '2026-07-01'), recuento(2, '2026-07-05', 8300)];
    expect(stock(almendrasGranel, movs)).toEqual(g(8300));
  });

  it('el ORDEN importa — la realidad no conmuta', () => {
    // Contar 8300 (seq 2) y DESPUÉS vender 200 (seq 3) → 8100.
    const contarLuegoVender = [compra(1, 'a'), recuento(2, 'b', 8300), venta(3, 'c')];
    // Vender 200 (seq 2) y DESPUÉS contar 8300 (seq 3) → 8300 (la medición pisa la venta anterior).
    const venderLuegoContar = [compra(1, 'a'), venta(2, 'b'), recuento(3, 'c', 8300)];

    expect(stock(almendrasGranel, contarLuegoVender)).toEqual(g(8100));
    expect(stock(almendrasGranel, venderLuegoContar)).toEqual(g(8300));
    // Si dieran igual, el recuento seguiría siendo un delta. Dan distinto: es absoluto.
    expect(stock(almendrasGranel, contarLuegoVender)).not.toEqual(stock(almendrasGranel, venderLuegoContar));
  });

  it('MISMA fecha en todos + recuento en el medio: barajar el array NO cambia nada. El orden vive en seq', () => {
    // Este es el test que fallaba con orden-por-fecha: fechas empatadas dejaban decidir a la posición.
    // Con seq el orden total es explícito y sobrevive a que localStorage devuelva todo barajado.
    const f = '2026-07-05';
    const enOrden = [compra(1, f), recuento(2, f, 8300), venta(3, f)];
    const barajado = [venta(3, f), compra(1, f), recuento(2, f, 8300)];
    expect(stock(almendrasGranel, barajado)).toEqual(stock(almendrasGranel, enOrden));
    expect(stock(almendrasGranel, barajado)).toEqual(g(8100)); // 25000 → pisa 8300 → −200
  });
});

describe('Momento de la verdad #2 — fraccionamiento que no cierra deja resto explícito', () => {
  it('25 kg → 48 paquetes de 500 g + 1 kg de resto, y el resto no se pierde en un redondeo', () => {
    const frac = fraccionar('almendras', 'almendras-500', g(25_000), 48, g(500), '2026-07-12');

    // El resto es explícito, no un redondeo mudo: 25000 - 48*500 = 1000 g.
    expect(frac.resto).toEqual(g(1000));

    const movs = conSeq([
      { tipo: 'compra', productoId: 'almendras', cantidad: g(25_000), costo: centavos(300_00_0), fecha: '2026-07-01' },
      frac,
    ]);

    // Del granel salieron los 25 kg completos (paquetes + resto/merma). Queda 0.
    expect(stock(almendrasGranel, movs)).toEqual(g(0));
    // Al envasado entraron 48 unidades.
    expect(stock(almendras500, movs)).toEqual(un(48));
    // Conservación: lo que salió del granel = empaquetado + resto. Nada desaparece sin nombre.
    expect(frac.desde.cantidad.valor).toBe(frac.hacia.cantidad.valor * almendras500.pesoNeto.valor + frac.resto.valor);
  });

  it('pedir más paquetes de los que alcanzan es imposible, no un resto negativo', () => {
    expect(() => fraccionar('almendras', 'almendras-500', g(1000), 3, g(500), '2026-07-12')).toThrow();
  });
});

describe('Momento de la verdad #3 — la incertidumbre de alérgenos se propaga, no se colapsa', () => {
  it('mezclar "declarado ausente" con "sin-cargar" da sin-cargar (incierto), nunca "sin"', () => {
    const declaradoAusente: EstadoAlergeno = { estado: 'declarado', presente: false, fuente: 'fabricante' };
    const sinCargar = estadoDe(almendras500.alergenos, 'gluten'); // no cargado → sin-cargar

    const mezcla = combinar(declaradoAusente, sinCargar);

    // El resultado NO afirma ausencia. Un booleano habría dado `false` = "sin gluten" = el bug.
    expect(mezcla.estado).toBe('sin-cargar');
    expect(mezcla).not.toHaveProperty('presente');
  });

  it('dos declaraciones ausentes sí pueden combinarse en ausente', () => {
    const a: EstadoAlergeno = { estado: 'declarado', presente: false, fuente: 'fabricante' };
    const b: EstadoAlergeno = { estado: 'declarado', presente: false, fuente: 'comercio' };
    expect(combinar(a, b)).toEqual({ estado: 'declarado', presente: false, fuente: 'comercio' });
  });

  it('si cualquiera declara presente, la mezcla queda presente', () => {
    const presente: EstadoAlergeno = { estado: 'declarado', presente: true, fuente: 'comercio' };
    const ausente: EstadoAlergeno = { estado: 'declarado', presente: false, fuente: 'fabricante' };
    expect(combinar(presente, ausente)).toMatchObject({ estado: 'declarado', presente: true });
  });
});
