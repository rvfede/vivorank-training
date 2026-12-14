# Casos de uso

Los casos de uso coordinan reglas de dominio y contratos de `ports/`. No importan Dexie ni APIs del navegador. El punto de composición de `app/` entrega las implementaciones concretas.

- `catalog/initialize-catalog.ts`: seed inicial idempotente por marcador, con escritura atómica delegada al puerto.
- `routines/`, `exercises/` y `preferences/`: guardado validado, creación de ejercicios con IDs provistos por un puerto y acciones de catálogo.
- `ports/repositories.ts`: contratos para rutinas, ejercicios, imágenes, preferencias, metadatos y seed.
