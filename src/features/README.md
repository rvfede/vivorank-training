# Features

La interfaz se organiza por rutinas, ejercicios, preferencias y entrenamiento. Las rutas de gestión conectan sus pantallas con casos de uso expuestos desde el punto de composición de `app/`; las páginas no acceden directamente a Dexie.

- `/` lista, duplica y elimina rutinas.
- `/routines/new` y `/routines/:id/edit` mantienen un borrador en memoria hasta Guardar; las rutas `/exercises` anidadas permiten elegir y configurar incorporaciones.
- `/library` administra el catálogo y `/exercises/new` y `/exercises/:id/edit` editan ejercicios e imágenes locales.
- `/preferences` persiste idioma, sonido, tick y pantalla despierta.
- Las vistas de ejecución y resumen conservan su espacio de ruta para la etapa del temporizador.
