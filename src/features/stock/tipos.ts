// ponytail: APAGADO en todo src/features/stock. Ver ROADMAP fase 1.
// Acá la función objetivo es mostrar modelado de dominio, no el menor código.
// Un campo `stock` "alcanzaría" en producción y borraría justo la tesis de la pieza.

// ── Dinero ────────────────────────────────────────────────────────────────
// Centavos, entero. Nunca floats para plata: 0.1 + 0.2 !== 0.3.
export type Centavos = number & { readonly __centavos: unique symbol };

export function centavos(n: number): Centavos {
  if (!Number.isInteger(n)) throw new Error(`Centavos debe ser entero, vino ${n}`);
  return n as Centavos;
}

// ── Cantidad ──────────────────────────────────────────────────────────────
// Gramos o unidades, NUNCA un number pelado. Un gramo y una unidad no se suman,
// y el compilador lo tiene que impedir (ver sumar/restar en cantidad.ts).
export type Gramos = { readonly unidad: 'g'; readonly valor: number };
export type Unidades = { readonly unidad: 'un'; readonly valor: number };
export type Cantidad = Gramos | Unidades;

export const g = (valor: number): Gramos => ({ unidad: 'g', valor });
export const un = (valor: number): Unidades => ({ unidad: 'un', valor });

// ── Alérgenos ─────────────────────────────────────────────────────────────
// Tres estados por la FUENTE de la declaración, no un booleano. Un booleano acá
// colapsa "sin-cargar" en false = "sin gluten" = el bug que manda a alguien al hospital.
export type Alergeno = 'gluten' | 'lacteos' | 'frutos-secos' | 'soja' | 'huevo' | 'sesamo';

export type EstadoAlergeno =
  | { estado: 'declarado'; presente: boolean; fuente: 'fabricante' | 'comercio' }
  | { estado: 'sin-cargar' };

export const SIN_CARGAR: EstadoAlergeno = { estado: 'sin-cargar' };

// Lo que no está en el mapa es sin-cargar. Ausencia de dato != ausencia de alérgeno.
export type Alergenos = Partial<Record<Alergeno, EstadoAlergeno>>;

// ── Aspecto ───────────────────────────────────────────────────────────────
// Sólo presentación: cómo se dibuja el frasco. No toca el stock. Opcional: si falta, se infiere
// del tipo (granel → frasco de cereal; envasado → caja de galletas).
export type Contenedor = 'frasco' | 'botella' | 'caja' | 'bolsa';
export type Contenido = 'cereal' | 'harina' | 'liquido' | 'galletas' | 'hierbas' | 'frutos-secos';
export type Aspecto = { contenedor: Contenedor; contenido: Contenido };

// ── Producto ──────────────────────────────────────────────────────────────
// Unión discriminada. El split que ningún POS genérico hace: granel pesa, envasado cuenta.
// `descripcion`: texto libre opcional (para qué sirve la hierba, el té, beneficios). No lo pide OFF
// ni toca el stock — es la nota del mostrador. Se muestra en el detalle. Vive en las dos variantes.
export type Producto =
  | {
      tipo: 'granel';
      id: string;
      nombre: string;
      precioPorKg: Centavos;
      alergenos: Alergenos;
      descripcion?: string;
      aspecto?: Aspecto;
    }
  | {
      tipo: 'envasado';
      id: string;
      nombre: string;
      ean: string;
      pesoNeto: Gramos; // peso de un paquete
      precioUnitario: Centavos;
      alergenos: Alergenos;
      descripcion?: string;
      aspecto?: Aspecto;
    };

// ── Movimientos ───────────────────────────────────────────────────────────
// El stock es un fold sobre esto, ORDENADO POR seq. Dos clases de movimiento:
//   - deltas (compra, venta, ajuste, fraccionamiento): dicen "cambió en X". Acumulan.
//   - mediciones (recuento): dicen "hay X". Pisan el acumulado a su seq.
// Por el recuento el fold ya no conmuta: el orden importa.
//
// `seq` es un contador monótono asignado al insertar: orden TOTAL, único, sin empates. Es lo
// que sostiene el fold. `fecha` es metadato para humanos y NO ordena — dos movimientos pueden
// compartir fecha (carga en lote, timestamps iguales) y un reloj no da orden total. Por eso los
// sistemas event-sourced ordenan por secuencia, no por reloj.

// Motivos de un AJUSTE: pérdidas de magnitud conocida. El recuento NO está acá — no es un
// ajuste sino una medición. Un recuento no dice "faltan 300"; dice "hay 8300".
export type MotivoAjuste = 'merma' | 'humedad' | 'rotura' | 'vencido';

type MovBase = { seq: number; fecha: string };

export type Movimiento =
  | (MovBase & { tipo: 'compra'; productoId: string; cantidad: Cantidad; costo: Centavos })
  | (MovBase & { tipo: 'venta'; productoId: string; cantidad: Cantidad; precio: Centavos })
  // ajuste = DELTA signado de una pérdida conocida (merma −300). Acumula, no pisa.
  | (MovBase & { tipo: 'ajuste'; productoId: string; cantidad: Cantidad; motivo: MotivoAjuste })
  // recuento = MEDICIÓN absoluta ("la balanza dice 8300"). Dato primario, no derivado: se guarda
  // lo contado, nunca la diferencia. Pisa el acumulado a su seq. Guardar el delta sería derivar
  // en la escritura y tirar el hecho — el mismo pecado que `producto.stock -= 2`, en chiquito.
  | (MovBase & { tipo: 'recuento'; productoId: string; contado: Cantidad })
  | (MovBase & {
      tipo: 'fraccionamiento';
      desde: { productoId: string; cantidad: Gramos }; // sale del granel (todo lo que se sacó del cajón)
      hacia: { productoId: string; cantidad: Unidades }; // entra al envasado (paquetes armados)
      resto: Gramos; // lo que se sacó y no entró en paquetes. Explícito: no se redondea en silencio.
    })
  // pedido = un ENCARGO al proveedor. NO afecta el stock: está en camino, no en el local. El fold
  // lo ignora para el cálculo; se consulta aparte ("cuánto se encarga"). Un pedido abierto dispara
  // la alerta "ya pedido" para no duplicar la compra.
  | (MovBase & { tipo: 'pedido'; productoId: string; cantidad: Cantidad })
  // pedido-cerrado = cierre MANUAL de un pedido (llegó, o se canceló). Event-sourced: cerrar es un
  // evento nuevo, no mutar el pedido. Referencia al pedido por su seq. Tampoco toca el stock.
  | (MovBase & { tipo: 'pedido-cerrado'; productoId: string; pedidoSeq: number });

// Un movimiento recién creado, antes de que el store le asigne su seq (orden total).
// Los constructores (UI, fraccionar) devuelven esto; el store estampa el seq en un solo lugar.
type DistributiveOmit<T, K extends keyof T> = T extends unknown ? Omit<T, K> : never;
export type NuevoMovimiento = DistributiveOmit<Movimiento, 'seq'>;

// Próximo seq: uno más que el máximo existente. Monótono y robusto a arrays desordenados.
export function proximoSeq(movs: Movimiento[]): number {
  return movs.reduce((max, m) => (m.seq > max ? m.seq : max), 0) + 1;
}
