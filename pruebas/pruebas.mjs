// node pruebas/pruebas.mjs  -> revisa que el optimizador nunca rompa las reglas
import { optimizar, matrizAproximada } from '../scripts/rutas.js';
let fallas = 0; const ok = (c, m) => { if (!c) { fallas++; console.log('FALLA:', m); } };
let s = 7; const az = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
const base = [-8.112, -79.028];
function caso(n, nv, extra = {}) {
  const coords = [base, ...Array.from({ length: n }, () => [base[0] + (az() - .5) * .08, base[1] + (az() - .5) * .08])];
  const pedidos = Array.from({ length: n }, (_, i) => ({ id: 'p' + i, nodo: i + 1, atencion: 120, carga: [1 + Math.floor(az() * 3)],
    ...(az() < .4 ? { ventana: [0, 3600] } : {}), ...(extra.pedido ? extra.pedido(i) : {}) }));
  const vehiculos = Array.from({ length: nv }, (_, k) => ({ id: 'v' + k, inicio: 0, capacidad: [20], turno: [0, 4 * 3600], ...(extra.veh ? extra.veh(k) : {}) }));
  return { matriz: matrizAproximada(coords, 22), pedidos, vehiculos };
}
function revisar(p, r, nombre) {
  const porId = Object.fromEntries(p.pedidos.map(j => [j.id, j]));
  const vistos = new Set();
  for (const ru of r.rutas) {
    const v = p.vehiculos.find(x => x.id === ru.vehiculo);
    const carga = ru.paradas.reduce((a, x) => a + ((porId[x.id].carga || [])[0] || 0), 0);
    ok(carga <= (v.capacidad?.[0] ?? Infinity), `${nombre}: capacidad ${carga}`);
    ok(!v.turno || ru.regreso <= v.turno[1], `${nombre}: turno`);
    for (const x of ru.paradas) {
      const j = porId[x.id]; ok(!vistos.has(x.id), `${nombre}: repetido ${x.id}`); vistos.add(x.id);
      if (j.ventana) ok(x.llegada <= j.ventana[1], `${nombre}: ventana ${x.id}`);
      if (j.maxViaje != null) ok(x.llegada + x.espera - ru.salida <= j.maxViaje, `${nombre}: comida fria ${x.id}`);
      if (j.tipo) ok((v.tipos || []).includes(j.tipo), `${nombre}: vehiculo equivocado ${x.id}`);
    }
  }
  ok(vistos.size + r.sinAsignar.length === p.pedidos.length, `${nombre}: faltan pedidos`);
}
for (const [nombre, p] of Object.entries({
  normal_30_3: caso(30, 3),
  comida_caliente_20_2: caso(20, 2, { pedido: () => ({ maxViaje: 1800 }) }),
  tipos_15_2: caso(15, 2, { pedido: i => (i % 4 === 0 ? { tipo: 'cerrado' } : {}), veh: k => (k === 0 ? { tipos: ['cerrado'] } : {}) }),
  opcionales_20_1: caso(20, 1, { pedido: i => (i < 6 ? { premio: 300 } : {}) }),
  uno_solo: caso(1, 1),
})) { const r = optimizar(p, { tiempoMs: 300 }); revisar(p, r, nombre); console.log(nombre, 'viaje', Math.round(r.viajeTotal / 60), 'min, fuera', r.sinAsignar.length); }
// entradas malas deben fallar con mensaje
for (const malo of [{ matriz: [], pedidos: [], vehiculos: [] }, { matriz: [[0, 1], [1]], pedidos: [], vehiculos: [{ id: 'a', inicio: 0 }] }]) {
  let tiro = false; try { optimizar(malo); } catch { tiro = true; } ok(tiro, 'entrada mala no fallo');
}
console.log(fallas ? `${fallas} fallas` : 'todo bien'); process.exit(fallas ? 1 : 0);
