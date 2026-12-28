---
markmap:
  colorFreezeLevel: 2
  initialExpandLevel: 2
---
# Skill rutas-reparto
## Siguiente paso
- ⏳ F une el PR #1 de rutas-reparto
## Investigación
- ✅ OR-Tools revisado (27 dic)
- ✅ VROOM, PyVRP, Timefold, jsprit
- ✅ ORS, OSRM, Valhalla, GraphHopper
- ✅ Ideas de pago: Routific, Onfleet, Google
- ❓ Cupo diario de ORS hoy
## Motor
- ✅ VROOM por openrouteservice
- ✅ rutas.js de respaldo (28 dic)
- ✅ Pruebas contra OR-Tools: 0-6 %
- ⏳ Probar ORS con clave real
## Datos
- ⏳ Tabla tiempos_viaje en Supabase
- ⏳ Coordenadas en ficha del cliente
- ⏳ Factor por franja horaria
## Seguridad
- ✅ Función con sesión y rol
- ✅ Solo coordenadas salen a ORS
- ⏳ RLS en rutas y paradas
## Rincón de Larco
- ⏳ Tandas de cocina como vueltas
- ✅ Comida caliente: 40 min, 6 por contenedor
- ⏳ Reoptimizar al entrar pedido
- ⏳ Una consulta por local (cadena)
## Somos JJ
- ⏳ rutas.js sola (1 vehículo)
- ✅ Elegir vehículo por carga (28 dic)
- ⏳ Talleres opcionales con premio
- ✅ Cajas: moto 4, camioneta 18, combi 80
- ⏳ Agencia a provincias con hora

## Relaciones
- rutas.js de respaldo (28 dic) -> Probar ORS con clave real : valida
- Tabla tiempos_viaje en Supabase -> VROOM por openrouteservice : alimenta
- Factor por franja horaria -> Tabla tiempos_viaje en Supabase : depende de
- Función con sesión y rol -> VROOM por openrouteservice : valida
- Comida caliente: 40 min, 6 por contenedor -> Tandas de cocina como vueltas : alimenta
- Cajas: moto 4, camioneta 18, combi 80 -> rutas.js sola (1 vehículo) : valida
- Coordenadas en ficha del cliente -> Talleres opcionales con premio : alimenta
- F une el PR #1 de rutas-reparto -> Probar ORS con clave real : bloquea

## Resúmenes
- VROOM por openrouteservice + rutas.js de respaldo (28 dic) + Pruebas contra OR-Tools: 0-6 % : motor listo
