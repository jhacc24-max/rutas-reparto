// valores.js — valores de partida de cada negocio. Son aproximados: cambiarlos aqui, no en rutas.js.
// Fuente: lo que conto F el 28 dic 2026. Pendiente que el dueno de cada negocio los confirme.
import { optimizar } from './rutas.js';

const MIN = 60;

// Rincon de Larco: un contenedor termico lleva hasta 6 menus; la entrega mas lejana queda a ~10 min
// y de ahi siguen hasta 5 paradas mas en la misma zona.
export const RINCON = {
  menusPorContenedor: 6,
  contenedoresPorMoto: 1,
  atencionSeg: 2 * MIN,        // entregar y cobrar
  // 10 min a la primera + 5 tramos cortos (~3 min) + 6 entregas de 2 min = 37 min -> 40 de tope
  maxViajeSeg: 40 * MIN,       // el ultimo menu llega a mas tardar 40 min despues de salir de cocina
  velocidadMotoKmh: 22,        // para la matriz aproximada sin internet
};

/** Vehiculos de una tanda: cada moto sale cuando la cocina tiene listo su contenedor.
 *  salidas: [{moto:'m1', sale: segundos desde medianoche}], inicio: nodo del local */
export function vueltasRincon(salidas, inicio = 0, v = RINCON) {
  const cuenta = {};
  return salidas.map(s => ({
    id: `${s.moto}-v${(cuenta[s.moto] = (cuenta[s.moto] || 0) + 1)}`, inicio, capacidad: [v.menusPorContenedor * v.contenedoresPorMoto],
    turno: [s.sale, s.sale + 3 * 60 * MIN],
  }));
}

/** Pedido de menu: carga = numero de menus; maxViaje = comida caliente. */
export const pedidoMenu = (id, nodo, menus = 1, ventana, v = RINCON) => ({
  id, nodo, carga: [menus], atencion: v.atencionSeg, maxViaje: v.maxViajeSeg, ...(ventana ? { ventana } : {}),
});

// Somos JJ: capacidad en cajas (caja de 12 litros de aceite, ~12 kg) y en kg. Cajas dadas por F el
// 28 dic 2026 (moto 4, camioneta 18 a 20, combi 80); kg = cajas x 12 con margen. costo = peso relativo para elegir (gasolina, parqueo).
export const FLOTA_JJ = [
  { id: 'moto', nombre: 'Suzuki DAX', capacidad: [4, 50], tipos: [], costo: 1, velocidadKmh: 22 },   // 1-2 adelante, 2-3 amarradas atras
  { id: 'camioneta', nombre: 'Camioneta VW tolva cerrada', capacidad: [18, 220], tipos: ['cerrado'], costo: 2, velocidadKmh: 20 },
  { id: 'combi', nombre: 'Combi con puerta trasera', capacidad: [80, 900], tipos: ['cerrado'], costo: 2.5, velocidadKmh: 18 },
];
export const JJ = { atencionSeg: 15 * MIN, premioTallerSeg: 10 * MIN }; // taller opcional: vale hasta 10 min de desvio

/** Prueba la flota de la mas barata a la mas cara y devuelve la primera que entrega todo lo obligatorio.
 *  base: {matriz, pedidos}; inicio: nodo del almacen; turno: [ini, fin] */
export function elegirVehiculo(base, inicio, turno, flota = FLOTA_JJ, opt = { tiempoMs: 300 }) {
  for (const v of [...flota].sort((a, b) => a.costo - b.costo)) {
    const r = optimizar({ ...base, vehiculos: [{ id: v.id, inicio, capacidad: v.capacidad, tipos: v.tipos, turno }] }, opt);
    if (!r.obligatoriosFuera.length) return { vehiculo: v, resultado: r };
  }
  return null; // ninguno solo alcanza: partir en dos viajes o dos dias
}
