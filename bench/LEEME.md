# Comparación de rutas.js contra OR-Tools y VROOM
pip install ortools pyvroom ; cd bench ; python3 gen.py ; node corre.mjs ; python3 ort.py ; python3 vr.py
Casos inventados en Trujillo (sin datos de clientes). Resultado 28 dic 2026 (minutos de viaje):
| caso | rutas.js 2 s | OR-Tools 10 s | VROOM |
|---|---|---|---|
| 40 pedidos, 3 motos, ventanas | 307 (+6 %) | 290 | 294 |
| 60 pedidos, 4 motos (sobrecargado) | 276 (+4 %) | 267 | 250* |
| 1 auto, 15 pedidos + 8 talleres opcionales | 164 (igual) | 164 | 176* |
| 12 pedidos de flores, 1 vehículo | 109 (igual) | 109 | 109 |
*VROOM decide qué dejar fuera con otra regla (prioridad), no es comparación exacta.
