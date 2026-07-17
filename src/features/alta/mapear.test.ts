import { describe, expect, it } from 'vitest';
import { mapearOff } from './mapear';
import { estadoDe } from '../stock/alergenos';
import { g } from '../stock/tipos';

// Fichas capturadas de la API real de OFF (2026-07). No inventadas: así vienen los datos.
const PRINCE = {
  code: '7622210449283',
  product_name: 'Prince Goût Chocolat au blé complet',
  product_name_es: 'Príncipe Galletas de Chocolate',
  generic_name: 'BISCUITS FOURRÉS (35%) PARFUM CHOCOLAT',
  product_quantity: 300,
  product_quantity_unit: 'g',
  allergens_tags: ['en:eggs', 'en:gluten', 'en:milk', 'en:soybeans'],
  image_front_url: 'https://images.openfoodfacts.org/images/products/762/221/044/9283/front_en.605.400.jpg',
};

const COCA = {
  code: '5449000000996',
  product_name: 'coca-cola',
  product_name_es: 'Coca-Cola',
  generic_name: '',
  product_quantity: 330,
  product_quantity_unit: 'ml', // líquido: no son gramos
  allergens_tags: [], // vacío: NO significa "sin alérgenos"
};

describe('mapper OFF → dominio, contra fichas reales', () => {
  it('ficha completa (Prince): nombre es_AR, peso en gramos, alérgenos del fabricante', () => {
    const b = mapearOff(PRINCE.code, PRINCE);
    expect(b.nombre).toBe('Príncipe Galletas de Chocolate'); // es gana sobre el francés
    expect(b.pesoNeto).toEqual(g(300));
    expect(b.foto).toContain('openfoodfacts.org');
    expect(estadoDe(b.alergenos, 'gluten')).toEqual({ estado: 'declarado', presente: true, fuente: 'fabricante' });
    expect(estadoDe(b.alergenos, 'lacteos')).toMatchObject({ presente: true });
  });

  it('un alérgeno NO listado en una ficha que sí trae otros → sin-cargar, jamás ausente', () => {
    // Prince declara gluten/lácteos/huevo/soja pero NADA de sésamo. No inferimos ausencia.
    const b = mapearOff(PRINCE.code, PRINCE);
    expect(estadoDe(b.alergenos, 'sesamo')).toEqual({ estado: 'sin-cargar' });
  });

  it('allergens_tags vacío (Coca) → TODO sin-cargar, no "sin alérgenos"', () => {
    const b = mapearOff(COCA.code, COCA);
    expect(estadoDe(b.alergenos, 'gluten')).toEqual({ estado: 'sin-cargar' });
    expect(b.alergenos).toEqual({}); // mapa vacío, no una lista de ausencias
  });

  it('unidad líquida (ml) → sin peso, cae a alta manual, no crashea ni miente un gramaje', () => {
    const b = mapearOff(COCA.code, COCA);
    expect(b.pesoNeto).toBeUndefined();
  });

  it('kg se convierte a gramos', () => {
    const b = mapearOff('x', { product_quantity: 1, product_quantity_unit: 'kg' });
    expect(b.pesoNeto).toEqual(g(1000));
  });

  it('ficha vacía / EAN sin datos → borrador sin nombre ni peso, alérgenos sin-cargar, sin crash', () => {
    const b = mapearOff('0000000000000', {});
    expect(b.nombre).toBeUndefined();
    expect(b.pesoNeto).toBeUndefined();
    expect(b.alergenos).toEqual({});
    expect(b.ean).toBe('0000000000000');
  });

  it('sin product_name_es cae al product_name (idiomas mezclados)', () => {
    const b = mapearOff('x', { product_name: 'Solo en inglés' });
    expect(b.nombre).toBe('Solo en inglés');
  });

  it('product_quantity basura ("6 x 90 g") → sin peso, no un NaN silencioso', () => {
    const b = mapearOff('x', { product_quantity: '6 x 90 g', product_quantity_unit: 'g' });
    expect(b.pesoNeto).toBeUndefined();
  });
});
