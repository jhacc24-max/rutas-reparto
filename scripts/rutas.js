// rutas.js — optimizador de reparto liviano, sin dependencias (navegador, PWA, Node, Deno).
// Resuelve VRP con: varios vehiculos, capacidad (varias medidas), ventanas de horario,
// tiempo de atencion por parada, tiempo maximo "comida caliente" por pedido, turno del
// vehiculo, paradas opcionales con premio (talleres a visitar) y pedidos obligatorios.
// Metodo: insercion por arrepentimiento (regret-2) + busqueda local (mover, cambiar,
// 2-opt) + "romper y reconstruir" (ruin & recreate, estilo SISR) con limite de tiempo.
// Licencia MIT. Pensado para <= ~150 paradas; para mas, usar VROOM (ver SKILL.md).

const OBLIGATORIO = 1e9;

/**
 * @param {object} p
 *  p.matriz: number[][] segundos de viaje (de i a j), incluye depositos.
 *  p.pedidos: [{id, nodo, atencion?:seg, ventana?:[ini,fin], carga?:number[],
 *              premio?:seg (si existe, es opcional), maxViaje?:seg desde salida del vehiculo}]
 *  p.vehiculos: [{id, inicio:nodo, fin?:nodo, capacidad?:number[], turno?:[ini,fin],
 *              maxViaje?:seg total, tipos?:string[]}]  (pedido.tipo exige vehiculo con ese tipo)
 * @param {object} opt {tiempoMs=400, semilla=1}
 */
export function optimizar(p, opt = {}) {
  // varios arranques con distinta semilla y se queda el mejor (reparte el tiempo)
  const intentos = Math.max(1, opt.intentos ?? 3), ms = opt.tiempoMs ?? 400;
  let mejor = null;
  for (let k = 0; k < intentos; k++) {
    const r = resolverUno(p, { tiempoMs: ms / intentos, semilla: (opt.semilla ?? 1) + k * 7919 });
    const clave = x => x.obligatoriosFuera.length * 1e12 + x.costo;
    if (!mejor || clave(r) < clave(mejor)) mejor = r;
  }
  return mejor;
}

function resolverUno(p, opt) {
  const M = p.matriz, P = p.pedidos, V = p.vehiculos;
  validar(p);
  const limite = Date.now() + (opt.tiempoMs ?? 400);
  let semilla = opt.semilla ?? 1;
  const azar = () => ((semilla = (semilla * 1103515245 + 12345) % 2147483648) / 2147483648);
  const nd = P.length, dims = Math.max(1, ...P.map(j => (j.carga || []).length), ...V.map(v => (v.capacidad || []).length));
  const castigo = j => (j.premio == null ? OBLIGATORIO : j.premio);

  // vecinos mas cercanos (para romper zonas juntas)
  const vecinos = P.map((a, i) => P.map((b, k) => [k, M[a.nodo][b.nodo] + M[b.nodo][a.nodo]]).filter(x => x[0] !== i).sort((x, y) => x[1] - y[1]).map(x => x[0]));

  // costo (segundos de viaje) de la ruta del vehiculo v, o Infinity si no cumple.
  // Si se da extra>=0, se evalua como si el pedido extra estuviera en la posicion ins (sin copiar arreglos).
  function evaluar(v, ruta, ins = -1, extra = -1) {
    const veh = V[v], cap = veh.capacidad, n = ruta.length + (extra >= 0 ? 1 : 0);
    const en = q => (extra < 0 ? ruta[q] : q < ins ? ruta[q] : q === ins ? extra : ruta[q - 1]);
    if (cap) {
      for (let d = 0; d < dims; d++) {
        let s = 0; for (let q = 0; q < n; q++) s += (P[en(q)].carga || [])[d] || 0;
        if (s > (cap[d] ?? Infinity)) return Infinity;
      }
    }
    const t0 = veh.turno ? veh.turno[0] : 0;
    let t = t0, pos = veh.inicio, viaje = 0;
    for (let q = 0; q < n; q++) {
      const j = P[en(q)];
      if (j.tipo && !(veh.tipos || []).includes(j.tipo)) return Infinity;
      const dt = M[pos][j.nodo]; t += dt; viaje += dt;
      if (j.ventana) { if (t > j.ventana[1]) return Infinity; if (t < j.ventana[0]) t = j.ventana[0]; }
      if (j.maxViaje != null && t - t0 > j.maxViaje) return Infinity;
      t += j.atencion || 0; pos = j.nodo;
    }
    const fin = veh.fin ?? veh.inicio;
    if (fin != null && fin >= 0) { const dt = M[pos][fin]; t += dt; viaje += dt; }
    if (veh.turno && t > veh.turno[1]) return Infinity;
    if (veh.maxViaje != null && viaje > veh.maxViaje) return Infinity;
    return viaje;
  }

  const costoTotal = s => s.costos.reduce((a, b) => a + b, 0) + s.fuera.reduce((a, k) => a + castigo(P[k]), 0);

  function mejorLugar(s, k) { // mejor (delta, ruta, posicion)
    let b1 = Infinity, b2 = Infinity, br = -1, bp = -1;
    for (let r = 0; r < V.length; r++) {
      const ruta = s.rutas[r]; let mejorR = Infinity, posR = -1;
      for (let i = 0; i <= ruta.length; i++) {
        const c = evaluar(r, ruta, i, k);
        const d = c - s.costos[r];
        if (d < mejorR) { mejorR = d; posR = i; }
      }
      if (mejorR < b1) { b2 = b1; b1 = mejorR; br = r; bp = posR; } else if (mejorR < b2) b2 = mejorR;
    }
    return { d: b1, r: br, i: bp, arrep: b2 - b1 };
  }

  function insertar(s, lista, arrepentimiento) {
    let pend = [...lista];
    while (pend.length) {
      let elegido = -1, info = null, mejor = -Infinity;
      if (arrepentimiento) {
        for (const k of pend) {
          const m = mejorLugar(s, k); if (!isFinite(m.d)) continue;
          const valor = (isFinite(m.arrep) ? m.arrep : 1e7) + (castigo(P[k]) >= OBLIGATORIO ? 1e8 : 0);
          if (valor > mejor) { mejor = valor; elegido = k; info = m; }
        }
      } else {
        elegido = pend[0]; info = mejorLugar(s, elegido);
      }
      if (elegido < 0) { s.fuera.push(...pend); break; }
      pend = pend.filter(x => x !== elegido);
      if (!isFinite(info.d) || info.d >= castigo(P[elegido])) { s.fuera.push(elegido); continue; }
      s.rutas[info.r].splice(info.i, 0, elegido);
      s.costos[info.r] = evaluar(info.r, s.rutas[info.r]);
    }
  }

  function busquedaLocal(s) {
    let mejoro = true;
    while (mejoro && Date.now() < limite) {
      mejoro = false;
      for (let r1 = 0; r1 < V.length; r1++) for (let a = 0; a < s.rutas[r1].length; a++) {
        // mover un pedido (dentro o a otra ruta)
        const k = s.rutas[r1][a];
        const sin = s.rutas[r1].filter((_, i) => i !== a), cSin = evaluar(r1, sin);
        for (let r2 = 0; r2 < V.length; r2++) {
          const base = r2 === r1 ? sin : s.rutas[r2];
          for (let i = 0; i <= base.length; i++) {
            if (r2 === r1 && i === a) continue;
            const c = evaluar(r2, base, i, k);
            const delta = r2 === r1 ? c - s.costos[r1] : (cSin + c) - (s.costos[r1] + s.costos[r2]);
            if (delta < -1e-6) {
              const nueva = [...base.slice(0, i), k, ...base.slice(i)];
              if (r2 === r1) { s.rutas[r1] = nueva; s.costos[r1] = c; }
              else { s.rutas[r1] = sin; s.costos[r1] = cSin; s.rutas[r2] = nueva; s.costos[r2] = c; }
              mejoro = true; break;
            }
          }
          if (mejoro) break;
        }
        if (mejoro) break;
      }
      if (mejoro) continue;
      // or-opt: mover un tramo de 2 o 3 pedidos seguidos (tambien invertido)
      for (let L = 2; L <= 3 && !mejoro; L++) for (let r1 = 0; r1 < V.length && !mejoro; r1++) for (let a = 0; a + L <= s.rutas[r1].length && !mejoro; a++) {
        const tramo = s.rutas[r1].slice(a, a + L), sin = [...s.rutas[r1].slice(0, a), ...s.rutas[r1].slice(a + L)], cSin = evaluar(r1, sin);
        for (let r2 = 0; r2 < V.length && !mejoro; r2++) {
          const base = r2 === r1 ? sin : s.rutas[r2];
          for (let i = 0; i <= base.length && !mejoro; i++) for (const t of [tramo, [...tramo].reverse()]) {
            const nueva = [...base.slice(0, i), ...t, ...base.slice(i)], c = evaluar(r2, nueva);
            const delta = r2 === r1 ? c - s.costos[r1] : (cSin + c) - (s.costos[r1] + s.costos[r2]);
            if (delta < -1e-6) {
              if (r2 === r1) { s.rutas[r1] = nueva; s.costos[r1] = c; }
              else { s.rutas[r1] = sin; s.costos[r1] = cSin; s.rutas[r2] = nueva; s.costos[r2] = c; }
              mejoro = true; break;
            }
          }
        }
      }
      if (mejoro) continue;
      // 2-opt dentro de cada ruta
      for (let r = 0; r < V.length && !mejoro; r++) {
        const ruta = s.rutas[r];
        for (let i = 0; i < ruta.length - 1 && !mejoro; i++) for (let j = i + 1; j < ruta.length; j++) {
          const nueva = [...ruta.slice(0, i), ...ruta.slice(i, j + 1).reverse(), ...ruta.slice(j + 1)];
          const c = evaluar(r, nueva);
          if (c < s.costos[r] - 1e-6) { s.rutas[r] = nueva; s.costos[r] = c; mejoro = true; break; }
        }
      }
      if (mejoro) continue;
      // 2-opt*: intercambiar las colas de dos rutas
      for (let r1 = 0; r1 < V.length && !mejoro; r1++) for (let r2 = r1 + 1; r2 < V.length && !mejoro; r2++) {
        const A = s.rutas[r1], B = s.rutas[r2];
        for (let i = 0; i <= A.length && !mejoro; i++) for (let j = 0; j <= B.length; j++) {
          if ((i === 0 && j === 0) || (i === A.length && j === B.length)) continue;
          const n1 = [...A.slice(0, i), ...B.slice(j)], n2 = [...B.slice(0, j), ...A.slice(i)];
          const c1 = evaluar(r1, n1); if (!isFinite(c1)) continue;
          const c2 = evaluar(r2, n2);
          if (c1 + c2 < s.costos[r1] + s.costos[r2] - 1e-6) { s.rutas[r1] = n1; s.rutas[r2] = n2; s.costos[r1] = c1; s.costos[r2] = c2; mejoro = true; break; }
        }
      }
      if (mejoro) continue;
      // cambiar dos pedidos entre rutas
      for (let r1 = 0; r1 < V.length && !mejoro; r1++) for (let r2 = r1 + 1; r2 < V.length && !mejoro; r2++)
        for (let a = 0; a < s.rutas[r1].length && !mejoro; a++) for (let b = 0; b < s.rutas[r2].length; b++) {
          const n1 = [...s.rutas[r1]], n2 = [...s.rutas[r2]]; [n1[a], n2[b]] = [n2[b], n1[a]];
          const c1 = evaluar(r1, n1), c2 = evaluar(r2, n2);
          if (c1 + c2 < s.costos[r1] + s.costos[r2] - 1e-6) { s.rutas[r1] = n1; s.rutas[r2] = n2; s.costos[r1] = c1; s.costos[r2] = c2; mejoro = true; break; }
        }
      if (mejoro) continue;
      // meter un opcional que quedo fuera si ahora conviene
      for (const k of [...s.fuera]) {
        const m = mejorLugar(s, k);
        if (isFinite(m.d) && m.d < castigo(P[k])) { s.fuera = s.fuera.filter(x => x !== k); s.rutas[m.r].splice(m.i, 0, k); s.costos[m.r] = evaluar(m.r, s.rutas[m.r]); mejoro = true; }
      }
    }
  }

  const copiar = s => ({ rutas: s.rutas.map(r => [...r]), costos: [...s.costos], fuera: [...s.fuera] });

  // 1) solucion inicial
  let actual = { rutas: V.map(() => []), costos: V.map((_, r) => evaluar(r, [])), fuera: [] };
  insertar(actual, P.map((_, i) => i), nd <= 80);
  busquedaLocal(actual);
  let mejorSol = copiar(actual), mejorCosto = costoTotal(actual), costoAct = mejorCosto;

  // 2) romper y reconstruir mientras haya tiempo
  let it = 0;
  const totalMs = opt.tiempoMs ?? 400, t0 = Date.now();
  while (Date.now() < limite && nd > 1) {
    it++;
    const prueba = copiar(actual);
    const semillaK = Math.floor(azar() * nd), cuantos = Math.min(nd, 2 + Math.floor(azar() * Math.min(10, Math.ceil(nd * 0.2))));
    // romper: la mitad de las veces una zona (vecinos), la otra mitad un tramo seguido de una ruta + su zona
    let quitar;
    if (azar() < 0.5) quitar = [semillaK, ...vecinos[semillaK].slice(0, cuantos - 1)];
    else {
      const r = prueba.rutas.findIndex(x => x.includes(semillaK)), ruta = r >= 0 ? prueba.rutas[r] : [];
      const i = ruta.indexOf(semillaK), L = Math.ceil(cuantos / 2);
      quitar = [...new Set([...ruta.slice(Math.max(0, i - (L >> 1)), i + L), ...vecinos[semillaK].slice(0, cuantos - L), semillaK])];
    }
    for (const k of quitar) {
      for (let r = 0; r < V.length; r++) { const i = prueba.rutas[r].indexOf(k); if (i >= 0) { prueba.rutas[r].splice(i, 1); prueba.costos[r] = evaluar(r, prueba.rutas[r]); } }
      prueba.fuera = prueba.fuera.filter(x => x !== k);
    }
    // los que estaban fuera tambien vuelven a probar suerte (cambia que pedidos quedan fuera)
    for (const k of prueba.fuera.splice(0)) if (!quitar.includes(k)) quitar.push(k);
    const orden = azar() < 0.5 ? quitar.sort(() => azar() - 0.5) : quitar.sort((a, b) => ((P[a].ventana || [0, 9e9])[1]) - ((P[b].ventana || [0, 9e9])[1]));
    insertar(prueba, orden, false);
    let c = costoTotal(prueba);
    // la busqueda local es cara: solo se pule lo que ya pinta bien
    if (c < costoAct * 1.03) { busquedaLocal(prueba); c = costoTotal(prueba); }
    // recocido simulado: acepta a veces algo peor para salir de pozos; la temperatura baja con el tiempo
    const temp = 0.01 * Math.min(mejorCosto, 1e7) * Math.max(0, 1 - (Date.now() - t0) / totalMs);
    if (c < costoAct - temp * Math.log(azar() + 1e-12)) { actual = prueba; costoAct = c; }
    if (c < mejorCosto - 1e-6) { mejorSol = copiar(prueba); mejorCosto = c; }
  }
  const salida = armarSalida(mejorSol, p, evaluar, it); salida.costo = mejorCosto; return salida;
}

function armarSalida(s, p, evaluar, it) {
  const { matriz: M, pedidos: P, vehiculos: V } = p;
  const rutas = s.rutas.map((ruta, r) => {
    const veh = V[r]; let t = veh.turno ? veh.turno[0] : 0, pos = veh.inicio; const salida = t;
    const paradas = ruta.map(k => {
      const j = P[k]; t += M[pos][j.nodo]; const llegada = t;
      if (j.ventana && t < j.ventana[0]) t = j.ventana[0];
      const espera = t - llegada; t += j.atencion || 0; pos = j.nodo;
      return { id: j.id, llegada, espera, sale: t };
    });
    const fin = veh.fin ?? veh.inicio; if (fin != null && fin >= 0) t += M[pos][fin];
    return { vehiculo: veh.id, salida, regreso: t, viaje: s.costos[r], paradas };
  }).filter(r => r.paradas.length);
  return {
    rutas, sinAsignar: s.fuera.map(k => P[k].id),
    viajeTotal: rutas.reduce((a, r) => a + r.viaje, 0), vueltas: it,
    obligatoriosFuera: s.fuera.filter(k => P[k].premio == null).map(k => P[k].id),
  };
}

function validar(p) {
  if (!Array.isArray(p.matriz) || !p.matriz.length) throw new Error('falta matriz');
  const n = p.matriz.length;
  if (!p.matriz.every(f => Array.isArray(f) && f.length === n && f.every(x => Number.isFinite(x) && x >= 0))) throw new Error('matriz no cuadrada o con valores malos');
  if (!Array.isArray(p.vehiculos) || !p.vehiculos.length) throw new Error('faltan vehiculos');
  if (p.pedidos.length > 300) throw new Error('demasiados pedidos para el navegador: usar VROOM');
  for (const j of p.pedidos) if (!(j.nodo >= 0 && j.nodo < n)) throw new Error(`pedido ${j.id}: nodo fuera de la matriz`);
  for (const v of p.vehiculos) if (!(v.inicio >= 0 && v.inicio < n)) throw new Error(`vehiculo ${v.id}: inicio fuera de la matriz`);
}

/** Matriz aproximada sin internet: distancia en linea recta x factor de calles / velocidad.
 *  factor ~1.35 en ciudad; kmh: moto 22, auto 18 en hora punta (calibrar con viajes reales). */
export function matrizAproximada(coords, kmh = 20, factor = 1.35) {
  const R = 6371, rad = x => x * Math.PI / 180;
  return coords.map(([la1, lo1]) => coords.map(([la2, lo2]) => {
    const a = Math.sin(rad(la2 - la1) / 2) ** 2 + Math.cos(rad(la1)) * Math.cos(rad(la2)) * Math.sin(rad(lo2 - lo1) / 2) ** 2;
    const km = 2 * R * Math.asin(Math.sqrt(a)) * factor;
    return Math.round(km / kmh * 3600);
  }));
}
