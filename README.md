# rutas-reparto

Herramientas gratis para ordenar entregas, usadas por la skill `rutas-reparto`. Licencia MIT.

| Archivo | Para qué |
|---|---|
| `scripts/rutas.js` | Optimizador sin dependencias (navegador, PWA, Node, Deno): varios vehículos, capacidad, ventanas, comida caliente, tipo de vehículo, paradas opcionales. |
| `scripts/valores.js` | Valores de partida de cada negocio (Rincón de Larco, Somos JJ). Cambiar aquí. |
| `scripts/edge-optimizar-ruta.ts` | Función de Supabase que pide la ruta a VROOM (openrouteservice) sin exponer la clave. |
| `pruebas/` | `node pruebas/pruebas.mjs` y `node pruebas/valores.mjs`. |
| `bench/` | Comparación contra OR-Tools y VROOM (Python). |
| `referencia/comparacion.md` | Herramientas revisadas y recomendación por app. |
| `SKILL.md` | Copia de la skill. |
| `mapa.md` | Mapa mental del proyecto. |

## Uso rápido
```js
import { optimizar, matrizAproximada } from './scripts/rutas.js';
import { RINCON, vueltasRincon, pedidoMenu, elegirVehiculo } from './scripts/valores.js';
```
Los mapas y tiempos vienen de OpenStreetMap (© colaboradores de OpenStreetMap) por openrouteservice.
