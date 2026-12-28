---
markmap:
  colorFreezeLevel: 2
  initialExpandLevel: 2
---
# Skill rutas-reparto
## Siguiente paso
- ⏳ F guarda la skill y crea repo público rutas-reparto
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
- ❓ Minutos máximos comida caliente
- ⏳ Reoptimizar al entrar pedido
- ⏳ Una consulta por local (cadena)
## Somos JJ
- ⏳ rutas.js sola (1 vehículo)
- ⏳ Talleres opcionales con premio
- ❓ Capacidad de combi, camioneta, moto
- ⏳ Agencia a provincias con hora

## Relaciones
- rutas.js de respaldo (28 dic) -> Probar ORS con clave real : valida
- Tabla tiempos_viaje en Supabase -> VROOM por openrouteservice : alimenta
- Factor por franja horaria -> Tabla tiempos_viaje en Supabase : depende de
- Función con sesión y rol -> VROOM por openrouteservice : valida
- Minutos máximos comida caliente -> Tandas de cocina como vueltas : bloquea
- Capacidad de combi, camioneta, moto -> rutas.js sola (1 vehículo) : bloquea
- Coordenadas en ficha del cliente -> Talleres opcionales con premio : alimenta
- F guarda la skill y crea repo público rutas-reparto -> Probar ORS con clave real : bloquea

## Resúmenes
- VROOM por openrouteservice + rutas.js de respaldo (28 dic) + Pruebas contra OR-Tools: 0-6 % : motor listo
