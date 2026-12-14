# Adaptadores

`persistence/` implementa con Dexie los contratos de repositorio de `application/ports`. La base IndexedDB conserva sus datos con migraciones aditivas; las operaciones de seed, referencias e imágenes usan transacciones explícitas.
