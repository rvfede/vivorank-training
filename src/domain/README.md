# Dominio

Reglas puras de catálogo, rutinas y sesiones. Este módulo no depende de React, IndexedDB, audio, temporizadores ni APIs del navegador.

- `model.ts` define las entidades, instantáneas y fases.
- `validation.ts` valida nombres, referencias y parámetros enteros.
- `routine.ts` calcula duración planificada.
- `session.ts` congela la presentación al iniciar, construye fases y aplica transiciones. El controlador externo aporta el tiempo restante al pausar.

Las rutinas vacías son válidas como borradores, pero no pueden iniciar una sesión. Los tiempos pertenecen a `RoutineEntry`; el catálogo conserva identidad y presentación.
