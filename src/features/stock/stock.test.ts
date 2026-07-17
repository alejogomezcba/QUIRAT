import { describe, expect, it } from 'vitest';
import { stock, fraccionar } from './stock';
import { combinar, estadoDe } from './alergenos';
import { centavos, g, un, type Movimiento, type Producto, type EstadoAlergeno } from './tipos';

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

describe('Momento de la verdad #1 — el fold da exacto tras muchos movimientos', () => {
  it('50 movimientos mezclados de granel → stock exacto, al gramo', () => {
    // Compra 25 kg, después 47 ventas en gramos + 2 ajustes de merma. Total esperado calculado a mano.
    const movs: Movimiento[] = [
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
    expect(stock(almendrasGranel, movs)).toEqual(g(8250));
  });

  it('el mismo movimiento no afecta a un producto distinto', () => {
    const movs: Movimiento[] = [
      { tipo: 'compra', productoId: 'almendras', cantidad: g(1000), costo: centavos(0), fecha: '2026-07-01' },
    ];
    expect(stock(almendras500, movs)).toEqual(un(0));
  });
});

describe('Momento de la verdad #2 — fraccionamiento que no cierra deja resto explícito', () => {
  it('25 kg → 48 paquetes de 500 g + 1 kg de resto, y el resto no se pierde en un redondeo', () => {
    const frac = fraccionar('almendras', 'almendras-500', g(25_000), 48, g(500), '2026-07-12');

    // El resto es explícito, no un redondeo mudo: 25000 - 48*500 = 1000 g.
    expect(frac.resto).toEqual(g(1000));

    const movs: Movimiento[] = [
      { tipo: 'compra', productoId: 'almendras', cantidad: g(25_000), costo: centavos(300_00_0), fecha: '2026-07-01' },
      frac,
    ];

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
