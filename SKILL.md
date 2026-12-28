---
name: rutas-reparto
description: Úsala al planear, ordenar o reoptimizar entregas o visitas con mapa (delivery de menús, flores, repuestos, ruta de un vendedor, talleres) en cualquier app, web o bot: elige el motor gratis, arma los datos y aplica las reglas de reparto.
---

# Rutas de reparto (gratis y con pocos tokens)

Responde en español. No escribas un optimizador nuevo: usa los archivos del repo `jhacc24-max/rutas-reparto` (cópialos a la app, no los reescribas). Si el repo no está, pide al usuario agregarlo; solo si no puede, copia `scripts/rutas.js` desde la carpeta del canal "rutas".

## Qué motor usar
1. **Con internet, hasta 50 paradas y 3 vehículos**: VROOM por openrouteservice (gratis, con clave). La app llama a la función de Supabase `optimizar-ruta` (`scripts/edge-optimizar-ruta.ts`); la clave va en `supabase secrets`, nunca en el navegador.
2. **Sin internet, cupo agotado o la función responde `usarLocal`**: `scripts/rutas.js` en el mismo celular o PC (sin servidor, 0,3-2 s). Usa la matriz guardada; si no hay, `matrizAproximada()`.
3. **Más grande** (cadena con varios locales, más de 3 motos por local): parte por local o por zona y resuelve cada parte. `rutas.js` aguanta hasta ~150 paradas. Más que eso pide VROOM en un servidor prendido: díselo al usuario antes.
4. **Varios días** (pedidos anticipados, visitas): primero reparte clientes por día según su fecha de recompra, luego arma la ruta de cada día.
5. OR-Tools o PyVRP solo para estudios fuera de la app (Colab o Actions): comparar escenarios, flota, horarios.

## Datos que hay que tener (lista de chequeo)
- [ ] Punto de salida y si el vehículo vuelve (`fin: -1` = no vuelve).
- [ ] Coordenadas de cada parada (guardadas en la ficha del cliente, no buscadas cada vez).
- [ ] Tiempo de atención por parada (menú ~2 min; repuestos 10-20 min).
- [ ] Ventana de horario del cliente (si tiene) y turno del vehículo.
- [ ] Carga por pedido y capacidad por vehículo (unidades, kg o volumen; puede ser más de una medida).
- [ ] Tipo de vehículo exigido (`tipo`/`tipos`: ej. carga que necesita toldo cerrado).
- [ ] Tiempo máximo desde la salida (`maxViaje`): comida caliente.
- [ ] Paradas opcionales con `premio` = minutos de desvío que valen (prospectos, talleres).
- [ ] Tiempos de viaje: tabla `tiempos_viaje` en Supabase para clientes frecuentes; pedir a ORS solo los pares nuevos.

## Reglas de reparto (aplícalas siempre)
1. Tiempos en segundos desde la medianoche de Lima; mostrar en hora local.
2. Cada salida de cocina o "vuelta" es un vehículo más con su propio turno (moto 1 vuelta 1, moto 1 vuelta 2...).
3. Reoptimizar al entrar un pedido: solo con lo no despachado, desde donde está el repartidor y la hora actual.
4. Sin tráfico en vivo: guardar llegada real de cada parada y calcular un factor por franja horaria (ej. 12-14 h) que multiplica la matriz. Revisar el factor cada mes.
5. Si quedan obligatorios fuera (`obligatoriosFuera`), avisar al dueño con la causa probable (falta vehículo, ventana imposible, comida se enfriaría) y proponer: otra vuelta, otro vehículo o avisar al cliente.
6. Aviso al cliente con la hora estimada y al acercarse (push gratis); la prueba de entrega (foto) es opcional por app.
7. El precio del delivery lo sigue poniendo el dueño por zona; la ruta no cambia precios.
8. Elegir vehículo por carga: correr con cada vehículo posible y quedarse con el más barato que cumple.
9. Navegación dentro de la app: trazo con ORS directions y mapa MapLibre o Leaflet con teselas libres; citar a OpenStreetMap.

## Seguridad (además de la skill seguridad-apps)
- Solo coordenadas e ids salen hacia ORS: nunca nombres, teléfonos ni direcciones escritas.
- La función exige sesión y rol, limita tamaño y valida números; RLS en `tiempos_viaje`, `rutas` y `paradas`.
- La ubicación del repartidor solo la ven el dueño y el cliente de ese pedido, y se borra al cerrar el día.
- No usar el servidor público de OSRM para producción (máximo 1 consulta por segundo, sin uso fuerte).

## Probar
`node pruebas/pruebas.mjs` revisa capacidad, ventanas, comida caliente, tipo de vehículo, opcionales y entradas malas. Ante un cambio en `rutas.js`, correr también `bench/` contra OR-Tools y anotar la diferencia.
