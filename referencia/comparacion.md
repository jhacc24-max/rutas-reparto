# Comparación de herramientas de rutas (revisado 28 dic 2026)

## Optimizadores abiertos (resuelven el orden de paradas)
| Herramienta | Licencia | Último cambio | Dónde corre | Para sus apps |
|---|---|---|---|---|
| Google OR-Tools | Apache-2.0 | 27 dic 2026 | Python/C++/Java en servidor o Colab; sin versión oficial para navegador | Muy completo, pero pide servidor. Solo para estudios. |
| VROOM | BSD-2 | 9 dic 2026 | C++ en servidor; gratis dentro de openrouteservice (50 paradas, 3 vehículos por consulta) | **Motor principal** vía ORS. Rápido (0,1-0,4 s) y de calidad igual a OR-Tools en las pruebas. |
| PyVRP | MIT | 23 dic 2026 | Python 3.12+ en servidor o Colab | Excelente para estudios; no en celular. |
| Timefold | Apache-2.0 | 18 dic 2026 | Java/JVM en servidor | Fuerte en turnos y planes de personal; pesado para estas apps. |
| jsprit | Apache-2.0 | 19 nov 2026 | Java en servidor | Activo pero lento de cambios; VROOM le gana en velocidad. |
| u-routing (npm, WASM) | MIT | versión 0.2.1 | Navegador | Nuevo y poco probado: no cumple "graduado". Vigilar. |
| or-tools-wasm (comunidad) | Apache-2.0 | dic 2026, 81 estrellas | Navegador | No confirma que traiga el módulo de rutas; repo de 1,26 GB. Vigilar. |
| **rutas.js (propio)** | MIT | 28 dic 2026 | Navegador, PWA, Node, Deno | **Respaldo sin internet**: 0-6 % más largo que OR-Tools en las pruebas. |

## Mapas y tiempos de viaje (matriz) con OpenStreetMap
| Herramienta | Licencia | Último cambio | Uso gratis |
|---|---|---|---|
| openrouteservice (ORS) | GPL-3.0 (servidor) | 15 dic 2026 | API gratis con clave, ahora en api.heigit.org (la dirección vieja api.openrouteservice.org se apagó en nov 2026): matriz hasta 3 500 celdas (50x50), optimización 50 paradas/3 vehículos, ruta hasta 50 puntos. Cupo diario: su página de planes no cargó hoy; antes era ~500 matrices y ~500 optimizaciones al día. |
| OSRM | BSD-2 | 25 dic 2026 | Servidor público: 1 consulta por segundo, sin uso fuerte. No para producción. |
| Valhalla | MIT | 27 dic 2026 | Solo propio (servidor). |
| GraphHopper | Apache-2.0 | 17 dic 2026 | API con cupo gratis pequeño; propio pide servidor. |
Ninguno trae tráfico en vivo: se compensa con el factor por franja horaria (regla 4 de la skill).

## De pago (ideas que se llevan a lo gratis)
| Servicio | Qué hace bien | Cómo lo copiamos gratis |
|---|---|---|
| Routific | Reoptimiza en el día, hora estimada en vivo al cliente, reparto parejo entre choferes | Regla 3 (reoptimizar), aviso push con hora, `turno`/capacidad por moto |
| OptimoRoute | Planes a semanas, pedidos recurrentes, pausas | Paso 4 (varios días por fecha de recompra) |
| Onfleet | Asignación automática, aviso de llegada, prueba de entrega con foto y firma | Aviso push al acercarse; foto opcional |
| Google Route Optimization API | Ventanas blandas con costo, costo por km y por hora, tráfico | VROOM `priority`, `premio` en rutas.js, factor horario aprendido. Cobra por envío; no pude leer el precio de hoy. |
Lo que no hace lo gratis: tráfico en vivo y soporte. Para Trujillo con estos volúmenes no cambia la decisión.

## Recomendación por app
- **Rincón de Larco** (y floristería): VROOM por ORS desde la función de Supabase, cada tanda de cocina como vuelta, comida caliente con tiempo máximo, rutas.js de respaldo en la PWA del repartidor. Para la cadena: una consulta por local.
- **Bot de Somos JJ**: 1 vehículo, así que rutas.js alcanza sola (igual a OR-Tools en la prueba) y no gasta cupo; ORS solo para la matriz de clientes nuevos. Talleres de la ruta como opcionales con premio, horario del taller como ventana, vehículo elegido por carga, agencia a provincias como parada con hora de cierre.
