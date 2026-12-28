import { optimizar } from '../scripts/rutas.js';
import fs from 'fs';
const casos = JSON.parse(fs.readFileSync('casos.json'));
const out = {};
for (const c of casos) for (const ms of [300, 2000]) {
  const t = Date.now(); const r = optimizar(c, { tiempoMs: ms });
  out[c.nombre+'_'+ms] = { viaje: r.viajeTotal, fuera: r.sinAsignar.length, oblig: r.obligatoriosFuera.length, ms: Date.now()-t, vueltas: r.vueltas, rutas: r.rutas.length };
}
console.log(JSON.stringify(out, null, 1));
