// Supabase Edge Function "optimizar-ruta": pide la ruta a VROOM (openrouteservice) sin exponer la clave.
// Direccion: api.heigit.org (api.openrouteservice.org se apago en nov 2026; la misma clave sirve).
// Despliegue: supabase secrets set ORS_API_KEY=...   y   supabase functions deploy optimizar-ruta
// Seguridad: exige sesion de Supabase y rol permitido; solo manda coordenadas e ids (nada de nombres,
// telefonos ni direcciones escritas); limita tamano; sin clave en el navegador.
import { createClient } from "npm:@supabase/supabase-js@2";

const ROLES = ["dueno", "caja", "repartidor"]; // ajustar a los roles de la app
const MAX_PEDIDOS = 50, MAX_VEHICULOS = 3;     // limites del plan gratis de openrouteservice
const PERFIL = "driving-car";                   // moto y auto: driving-car; speed_factor por vehiculo
const cors = { "Access-Control-Allow-Origin": Deno.env.get("ORIGEN_APP") ?? "", "Access-Control-Allow-Headers": "authorization, content-type" };

const num = (x: unknown) => typeof x === "number" && Number.isFinite(x);
const coord = (c: unknown) => Array.isArray(c) && c.length === 2 && num(c[0]) && num(c[1]) && Math.abs(c[0] as number) <= 180 && Math.abs(c[1] as number) <= 90;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return new Response("solo POST", { status: 405, headers: cors });
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return new Response("sin sesion", { status: 401, headers: cors });
  const { data: perfil } = await sb.from("perfiles").select("rol").eq("id", user.id).single(); // tabla con RLS
  if (!perfil || !ROLES.includes(perfil.rol)) return new Response("sin permiso", { status: 403, headers: cors });

  let b: any; try { b = await req.json(); } catch { return new Response("json malo", { status: 400, headers: cors }); }
  const pedidos = Array.isArray(b?.pedidos) ? b.pedidos : [], vehiculos = Array.isArray(b?.vehiculos) ? b.vehiculos : [];
  if (!pedidos.length || !vehiculos.length || pedidos.length > MAX_PEDIDOS || vehiculos.length > MAX_VEHICULOS)
    return new Response(JSON.stringify({ usarLocal: true, motivo: "tamano" }), { status: 200, headers: cors });

  // Formato VROOM. [lon, lat]. Tiempos en segundos desde la medianoche de Lima.
  let jobs: unknown[], vehicles: unknown[];
  try {
  jobs = pedidos.map((j: any, i: number) => {
    if (!coord(j.lugar)) throw new Error("lugar malo");
    return { id: i + 1, location: j.lugar, service: num(j.atencion) ? j.atencion : 120,
      ...(Array.isArray(j.carga) ? { delivery: j.carga.map(Number) } : {}),
      ...(Array.isArray(j.ventana) ? { time_windows: [j.ventana.map(Number)] } : {}),
      ...(num(j.prioridad) ? { priority: Math.max(0, Math.min(100, j.prioridad)) } : {}),
      ...(Array.isArray(j.tipos) ? { skills: j.tipos.map(Number) } : {}) };
  });
  vehicles = vehiculos.map((v: any, k: number) => {
    if (!coord(v.inicio)) throw new Error("inicio malo");
    return { id: k + 1, profile: PERFIL, start: v.inicio, ...(v.vuelve === false ? {} : { end: coord(v.fin) ? v.fin : v.inicio }),
      ...(Array.isArray(v.capacidad) ? { capacity: v.capacidad.map(Number) } : {}),
      ...(Array.isArray(v.turno) ? { time_window: v.turno.map(Number) } : {}),
      ...(num(v.velocidad) ? { speed_factor: Math.max(0.5, Math.min(2, v.velocidad)) } : {}),
      ...(num(v.maxViaje) ? { max_travel_time: v.maxViaje } : {}),
      ...(Array.isArray(v.tipos) ? { skills: v.tipos.map(Number) } : {}) };
  });
  } catch (e) { return new Response(String((e as Error).message), { status: 400, headers: cors }); }

  const r = await fetch("https://api.heigit.org/vroom/v0", {
    method: "POST", headers: { Authorization: Deno.env.get("ORS_API_KEY")!, "Content-Type": "application/json" },
    body: JSON.stringify({ jobs, vehicles, options: { g: false } }),
  });
  if (!r.ok) return new Response(JSON.stringify({ usarLocal: true, motivo: `ors ${r.status}` }), { status: 200, headers: cors }); // cupo o caida: la app usa rutas.js
  const s = await r.json();
  // devolver solo el orden y las horas, con los ids propios de la app
  const ids = pedidos.map((j: any) => String(j.id));
  return new Response(JSON.stringify({
    rutas: s.routes.map((ru: any) => ({ vehiculo: vehiculos[ru.vehicle - 1].id, viaje: ru.duration,
      paradas: ru.steps.filter((x: any) => x.type === "job").map((x: any) => ({ id: ids[x.job - 1], llegada: x.arrival, espera: x.waiting_time })) })),
    sinAsignar: (s.unassigned ?? []).map((u: any) => ids[u.id - 1]),
  }), { headers: { ...cors, "Content-Type": "application/json" } });
});
