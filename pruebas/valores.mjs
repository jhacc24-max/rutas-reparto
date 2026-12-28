// node pruebas/valores.mjs -> revisa los valores de partida de cada negocio
import { matrizAproximada } from '../scripts/rutas.js';
import { optimizar } from '../scripts/rutas.js';
import { RINCON, vueltasRincon, pedidoMenu, elegirVehiculo, FLOTA_JJ, JJ } from '../scripts/valores.js';
let fallas = 0; const ok = (c, m) => { if (!c) { fallas++; console.log('FALLA:', m); } };
const L = [-8.112, -79.028];
const pts = (n, r) => [L, ...Array.from({ length: n }, (_, i) => [L[0] + Math.sin(i * 2.4) * r, L[1] + Math.cos(i * 2.4) * r])];
// Rincon: 12 menus en una zona, 2 motos -> nadie lleva mas de 6 ni llega frio
{
  const M = matrizAproximada(pts(12, 0.02), RINCON.velocidadMotoKmh);
  const p = { matriz: M, pedidos: Array.from({ length: 12 }, (_, i) => pedidoMenu('c' + i, i + 1)), vehiculos: vueltasRincon([{ moto: 'm1', sale: 12 * 3600 }, { moto: 'm2', sale: 12 * 3600 }]) };
  const r = optimizar(p, { tiempoMs: 300 });
  for (const ru of r.rutas) { ok(ru.paradas.length <= 6, 'contenedor con mas de 6'); for (const x of ru.paradas) ok(x.llegada - ru.salida <= RINCON.maxViajeSeg, 'menu frio'); }
  ok(r.sinAsignar.length === 0, 'rincon: quedaron menus fuera');
  console.log('Rincon 12 menus 2 motos:', r.rutas.map(x => `${x.vehiculo} ${x.paradas.length} paradas, ultimo a ${Math.round((x.paradas.at(-1).llegada - x.salida) / 60)} min`).join(' | '));
}
// Somos JJ: pocas cajas -> moto; 15 cajas -> camioneta; 30 y 70 -> combi; bateria (cerrado) -> no moto
const M = matrizAproximada(pts(5, 0.03), 20);
const caso = (cajas, tipo) => ({ matriz: M, pedidos: Array.from({ length: 5 }, (_, i) => ({ id: 't' + i, nodo: i + 1, atencion: JJ.atencionSeg, carga: [cajas / 5, cajas / 5 * 12], ...(tipo && i === 0 ? { tipo } : {}) })) });
for (const [cajas, tipo, espera] of [[3, null, 'moto'], [15, null, 'camioneta'], [30, null, 'combi'], [70, null, 'combi'], [3, 'cerrado', 'camioneta'], [200, null, null]]) {
  const e = elegirVehiculo(caso(cajas, tipo), 0, [9 * 3600, 18 * 3600]);
  ok((e?.vehiculo.id ?? null) === espera, `${cajas} cajas ${tipo || ''}: salio ${e?.vehiculo.id} y debia ${espera}`);
  console.log(`${cajas} cajas${tipo ? ' (cerrado)' : ''} -> ${e ? e.vehiculo.nombre : 'ninguno alcanza: partir el viaje'}`);
}
ok(FLOTA_JJ.length === 3, 'flota');
console.log(fallas ? `${fallas} fallas` : 'todo bien'); process.exit(fallas ? 1 : 0);
