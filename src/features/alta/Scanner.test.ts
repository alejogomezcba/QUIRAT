import { describe, expect, it } from 'vitest';
import { mensajeError } from './Scanner';

// Lo único con lógica pura del escáner: distinguir "permiso denegado" del resto.
// El loop de cámara es API del navegador y se prueba a mano; esto no.
describe('mensajeError del escáner', () => {
  it('permiso denegado se dice explícito, no se traga', () => {
    const e = new DOMException('denied', 'NotAllowedError');
    expect(mensajeError(e)).toMatch(/denegado/i);
  });

  it('cualquier otro fallo cae al mensaje genérico con salida a manual', () => {
    expect(mensajeError(new Error('boom'))).toMatch(/input manual/i);
    expect(mensajeError(new DOMException('no cam', 'NotFoundError'))).toMatch(/input manual/i);
  });
});
