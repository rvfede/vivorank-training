# VivoRank Training V1 — Playbook de implementación

## Propósito

Playbook ejecutable por etapas para implementar el MVP documentado de VivoRank Training. La fuente funcional es `docs/FUNCTIONAL-V1.1.md`; la guía visual es `docs/DESIGN.md`; las decisiones de arquitectura y validación están en `docs/TECHNICAL-DESIGN.md`.

La implementación es una PWA estática, bilingüe, offline-first y local. Este Playbook no autoriza despliegues, configuración de DNS, publicación, integración con el producto VivoRank existente ni ejecución del orquestador desde una etapa.

## Contrato y ejecución

Este archivo sigue el contrato `codex-orchestrator` 0.2.0 / Playbook V1.0.0. Se verificó la copia instalada del paquete y su `release-manifest.json`.

Desde la raíz del repositorio, ejecuta el runner real y guarda esta ejecución en una raíz nueva para conservar intactos los artefactos anteriores:

```powershell
codex-orchestrator --plan .\docs\PLAYBOOK-V1.md --runner real --output-root .\.tmp\codex-plan-orchestrator\clean-run-2026-12-12
```

El runner predeterminado del CLI es `mock`; por eso el comando indica `--runner real`. La raíz de salida nueva crea `.tmp/codex-plan-orchestrator/clean-run-2026-12-12/playbook-v1/` y no reutiliza `.tmp/codex-plan-orchestrator/playbook-v1/`. Los registros anteriores permanecen disponibles para auditoría.

## Decisiones de implementación de V1

El Playbook adopta las decisiones documentadas aquí y en `docs/TECHNICAL-DESIGN.md` como baseline de implementación desde la primera etapa.

| Área | Decisión adoptada |
| --- | --- |
| Stack | React + TypeScript + Vite, React Router, Dexie, `vite-plugin-pwa`/Workbox y npm; registrar versiones compatibles en el lockfile. |
| Reglas funcionales | Adoptar el baseline complementario de `FUNCTIONAL-V1.1.md` §12.2. |
| Repetir entrenamiento | Crear una sesión nueva desde la instantánea original de la sesión terminada. |
| Imágenes del usuario | Aceptar JPEG/PNG/WebP, rechazar SVG y limitar cada archivo a 10 MiB. |
| Temporizador | Objetivo automatizado: transición dentro de 500 ms del deadline en primer plano, sin deriva acumulada. |

Hosting, dominio e icono/lockup no bloquean la implementación local. No configurar `training.vivorank.com`, DNS ni hosting; su uso todavía es una propuesta. El arte de marca final queda pendiente, pero tampoco bloquea la implementación.

## Alcance de implementación

- Crear y mantener rutinas manuales con entradas ordenadas y configuraciones independientes.
- Catálogo local de 43 ejercicios en la revisión 1.1, editable, reutilizable y ampliado mediante migraciones aditivas que preservan eliminaciones y personalizaciones.
- Rutinas editoriales autorizadas explícitamente por el usuario, insertadas una sola vez y sin restaurar eliminaciones posteriores.
- Sesiones temporizadas de una sola pasada con trabajo, descansos, pausa, reanudación, navegación, cancelación y resumen.
- Preferencias y nombres de interfaz en español e inglés.
- PWA instalable donde el navegador lo permita, con recursos locales disponibles offline después de la preparación inicial.
- Adaptar la dirección visual Stitch a VivoRank Training, respetando que las capturas son referencia.

Fuera de alcance: backend, cuentas, sincronización, colaboración, importación/exportación, historial persistente, rutinas de ejemplo no solicitadas, planes deportivos, IA, monetización, comunidad y garantía de continuidad en segundo plano.

## Reglas compartidas para todas las etapas

- Antes de actuar, leer `AGENTS.md`, `.codex/repo-instructions.md`, `CLAUDE.md` y cualquier instrucción equivalente vigente. Si una regla del repo contradice una instrucción de este Playbook, seguir la fuente que el repo declare como prevalente y documentar el conflicto.
- Usar `FUNCTIONAL-V1.1.md` como fuente de comportamiento y `TECHNICAL-DESIGN.md` como baseline de implementación adoptado.
- No ampliar el alcance. No crear backend, login, analítica, sincronización, historial, export/import, rutinas predefinidas no solicitadas o servicios remotos obligatorios.
- No usar ni redistribuir fotografías de los mockups, ni fuentes, audio o imágenes remotas. Mantener todos los recursos críticos locales. Un placeholder de ejercicio debe ser neutro y no ilustrar técnica deportiva.
- No desplegar, publicar, cambiar DNS ni modificar servicios VivoRank. No ejecutar el orquestador dentro de una etapa.
- Resolver las decisiones técnicas y complementarias dentro del alcance autorizado. Adoptar defaults razonados cuando sean reversibles o estén respaldados por la documentación, y registrar la decisión y su justificación. Consultar al usuario solo ante una decisión material que no pueda resolverse con el contexto disponible.
- Al cerrar una etapa, resumir archivos modificados, decisiones aplicadas, comandos ejecutados y resultado. Las pruebas y comandos concretos se determinan según el `package.json` real, no se inventan.

### Etapa 1: base de la aplicación

Establecer la aplicación Vite/React/TypeScript con una estructura mantenible, manifest preliminar y tokens visuales de VivoRank Training, respetando el alcance V1.

#### Criterio de cierre

Existe una SPA compilable con rutas base, tema oscuro, marca de texto y estructura por dominio/features/infrastructure. El manifest usa un icono temporal neutro y deja explícito que el arte final queda pendiente.

### Prompt etapa 1

```text
Restricciones canónicas: primero lee las instrucciones del repo (`AGENTS.md`, `.codex/repo-instructions.md`, `CLAUDE.md` o equivalentes). La fuente funcional es `docs/FUNCTIONAL-V1.1.md`; no amplíes el alcance más allá de rutinas editoriales que el usuario solicite. No crees backend, auth, analytics, sync, historial, import/export ni dependencias remotas. No despliegues, publiques, cambies DNS ni ejecutes el orquestador.

Lee `docs/FUNCTIONAL-V1.1.md`, `docs/DESIGN.md` y `docs/TECHNICAL-DESIGN.md`. Establece una aplicación nueva en la raíz del repo usando el stack adoptado: React, TypeScript, Vite, React Router, Dexie, `vite-plugin-pwa`/Workbox y npm. Usa versiones estables compatibles y guarda el lockfile. No copies las páginas HTML gigantes de Stitch como código de producción ni sus fotos/fuentes remotas.

Construye solo el esqueleto: rutas de primer nivel, estructura por dominio/casos de uso/adaptadores/features, tema oscuro inicial y tokens de referencia, título VivoRank Training y manifest preliminar. Mantén responsividad, safe areas, foco visible y nombres bilingües previstos. No inventes un logotipo corporativo; usa tratamiento textual o icono temporal neutro.

Inspecciona las instrucciones locales de nuevo antes de elegir validaciones. Ejecuta únicamente el scaffold/build/lint disponible en el proyecto y reporta resultados reales. Cierra con árbol de carpetas, dependencias y comandos creados. No avances a funciones de producto en esta etapa.
```

### Etapa 2: dominio, validaciones y máquina de fases

Implementar las reglas de rutinas y entrenamiento como lógica pura, independiente de UI y almacenamiento. Dejar los contratos listos para que persistencia y pantallas los consuman.

#### Criterio de cierre

Los cálculos y transiciones cubren el ejemplo de 11:20 con preparación inicial, descansos cero, series únicas, descanso posterior solo antes de otro ejercicio, duplicados de ejercicio y controles manuales. Las validaciones mantienen enteros en segundos y rechazan configuraciones inválidas.

### Prompt etapa 2

```text
Restricciones canónicas: lee primero las instrucciones del repo. `docs/FUNCTIONAL-V1.1.md` es la fuente funcional; sigue el alcance de `docs/PLAYBOOK-V1.md` y el baseline de `docs/TECHNICAL-DESIGN.md`. No amplíes el producto ni agregues backend, auth, sync, historial o export/import; agrega solo rutinas editoriales solicitadas por el usuario. No despliegues ni ejecutes el orquestador.

Resuelve los detalles técnicos dentro del alcance con defaults documentados o reversibles y registra las decisiones y su justificación. Consulta al usuario solo ante una decisión material que no pueda resolverse con el contexto disponible.

Implementa el dominio puro: entidades/tipos para catálogo, rutina, entrada de rutina y sesión; validación de nombre y parámetros; cálculo de duración; construcción de fases; transiciones running/paused/completed/cancelled; reglas anterior/siguiente; pausas sin avance; registro de omisiones/repeticiones para no afirmar trabajo no realizado. Mantén los tiempos de trabajo y descanso en cada incorporación, nunca en el ejercicio del catálogo.

Usa la rutina funcional de ejemplo y los casos de aceptación como base. Las fases de descanso de cero segundos no se construyen; no hay descanso entre series tras la última serie ni descanso posterior al último ejercicio. Al iniciar, muestra el primer ejercicio durante 10 s y permite saltar la preparación. No conectes IndexedDB, React, audio o APIs del navegador en el motor.

Agrega pruebas de dominio para las reglas anteriores usando Vitest, según `docs/TECHNICAL-DESIGN.md`. Si aún no existe un runner, configúralo junto con las dependencias de desarrollo previstas para V1. Ejecuta las validaciones disponibles y reporta resultados, archivos modificados y cualquier criterio que siga pendiente.
```

### Etapa 3: persistencia, catálogo semilla e imágenes

Crear el esquema local IndexedDB, las migraciones iniciales, la inicialización transaccional e integración de repositorios. Cubrir errores sin perder datos guardados.

#### Criterio de cierre

La base tiene stores para ejercicios, rutinas, imágenes, preferencias y metadatos; los 43 IDs se insertan en una instalación nueva y las ampliaciones posteriores usan migraciones aditivas. El marcador sobrevive a catálogo vacío. Un fallo de siembra revierte el lote y permite reintentar.

### Prompt etapa 3

```text
Restricciones canónicas: lee primero las instrucciones del repo. Respeta `docs/FUNCTIONAL-V1.1.md` y el baseline de `docs/TECHNICAL-DESIGN.md`; no amplíes el alcance. Sin backend, cuentas, sincronización, import/export o historial. No uses servicios remotos ni fotos de Stitch. No despliegues ni ejecutes el orquestador.

Usa los defaults documentados para resolver detalles de implementación y registra las decisiones y su justificación.

Implementa IndexedDB mediante el adaptador elegido, migraciones aditivas, repositorios de rutinas/ejercicios/imágenes/preferencias/meta y un límite de dependencias desde los casos de uso. Importa `docs/exercises-v1.json` como recurso local de la aplicación. El seed usa los IDs estables, inserta solo ausentes y guarda marcador/revisión en la misma transacción; si el marcador ya existe, no reinserta ni restaura nada aunque el catálogo esté vacío.

Haz las escrituras de los 43 ejercicios y el marcador atómicas. Preserva nombres/imágenes personalizadas en futuras aperturas y versiones. Las ampliaciones del catálogo deben declarar una migración aditiva con los IDs nuevos y no restaurar ejercicios previamente eliminados. Eliminar un ejercicio consulta referencias dentro de una transacción; solo elimina si no está referenciado. Guardar/reemplazar imagen y referencia debe ser consistente. Acepta JPEG, PNG y WebP, rechaza SVG y limita cada archivo a 10 MiB; trata `QuotaExceededError` sin informar éxito falso. Usa un placeholder local neutro nuevo si falta imagen; no extraigas imágenes de mockups.

Agrega pruebas de repositorio/siembra: primera inicialización, repetición, catálogo vaciado tras inicializar, registros ya existentes, fallo a mitad del seed, actualización y preservación de datos. Ejecuta las validaciones disponibles, conserva datos ante errores y entrega el esquema y resultados.
```

### Etapa 4: flujos de rutinas, biblioteca e idioma

Implementar los flujos de gestión local y las pantallas de edición con un borrador separado del registro guardado.

#### Criterio de cierre

Se crean, editan, duplican y eliminan rutinas; se mantiene la edición sin guardar; el catálogo refleja nombre/imagen en sus referencias; no se borra un ejercicio usado; la biblioteca e interfaz funcionan en `es` y `en`.

### Prompt etapa 4

```text
Restricciones canónicas: lee primero las instrucciones del repo. `docs/FUNCTIONAL-V1.1.md` prevalece sobre Stitch; sigue el alcance de `docs/PLAYBOOK-V1.md` y las decisiones adoptadas en `docs/TECHNICAL-DESIGN.md`. No amplíes alcance ni añadas backend, auth, sync, historial o import/export; agrega solo rutinas editoriales solicitadas por el usuario. No despliegues ni ejecutes el orquestador.

Resuelve detalles reversibles con los defaults documentados y registra las decisiones; consulta al usuario solo ante una elección material sin respuesta en las fuentes.

Implementa las rutas/pantallas de rutinas, editor, biblioteca, selector y editor de ejercicio. Alinea jerarquía, tema oscuro, acentos de fase, cards y controles con `docs/DESIGN.md` y los prototipos `docs/stitch_premium_workout_timer_pwa/`, adaptando la marca a VivoRank Training. Los prototipos son referencias: no copies imágenes demostrativas, nombres de marca TrainFlow ni recursos externos a la aplicación. No uses el placeholder como demostración deportiva.

El editor mantiene el borrador en memoria hasta Guardar; Cancelar confirma si hay cambios. Duplicar crea IDs nuevos para rutina e incorporaciones, conservando referencias al mismo catálogo. Al crear un ejercicio desde un editor de rutina, restaura su borrador y agrega la nueva incorporación al completar su configuración. Validar referencias antes de borrar ejercicios. Los nombres iniciales siguen el idioma activo; los personalizados son literales en ambos idiomas. Persistir selector de idioma y preferencias definidas para V1.

Conecta pantallas a casos de uso y repositorios, no directamente a Dexie. Incluye estados vacíos, error de almacenamiento y confirmación destructiva. Agrega pruebas de componentes/flujos apropiadas para las acciones principales. Ejecuta validaciones existentes y entrega una lista de diferencias visuales o funcionales pendientes.
```

### Etapa 5: sesión, temporizador, audio y segundo plano

Conectar el motor de dominio con la vista de entrenamiento y capacidades opcionales de audio/pantalla despierta.

#### Criterio de cierre

La sesión usa instantánea, los controles mantienen los estados definidos, el reloj no acumula deriva por callbacks tardíos, el retorno de segundo plano reconcilia fases sin sonidos atrasados y la falta de audio/Wake Lock no bloquea el flujo.

### Prompt etapa 5

```text
Restricciones canónicas: lee primero las instrucciones del repo. Sigue `docs/FUNCTIONAL-V1.1.md` y las decisiones adoptadas en `docs/TECHNICAL-DESIGN.md`. No amplíes alcance, no prometas continuidad universal en segundo plano, no agregues backend/auth/sync/historial. No despliegues ni ejecutes el orquestador.

Resuelve detalles de implementación con los defaults documentados y registra las decisiones y su justificación.

Implementa una sola sesión activa por instancia. Al iniciar, valida y crea una instantánea de parámetros, nombres e imágenes. Muestra una preparación inicial de 10 s con el primer ejercicio y sus indicaciones; la primera serie empieza al terminar o al saltarla. Renderiza ejercicio, descansos, pausa, próxima fase, progreso y resumen. Conecta pausa/reanudar/anterior/siguiente/cancelar/repetir con las reglas establecidas; omisiones manuales no se presentan como ejercicio realizado.

Usa deadline basado en `performance.now()` en primer plano y recalcula restante; no decrementar un contador por intervalo. En `visibilitychange`, captura restante/estado y al volver reconcilia el tiempo oculto si corría, preserva pausa voluntaria y nunca reproduce ráfagas de sonidos atrasados. Si se recarga/cierra, no restaura la sesión. Implementa las limitaciones documentadas de reloj de pared al reconciliar suspensión.

Implementa audio con tonos Web Audio locales; crea/reanuda contexto desde el gesto de iniciar; control maestro y tick separados; tick durante trabajo solamente; omite tick simultáneo con transición. Si audio no está disponible, mantener flujo visual. Usa Wake Lock cuando esté disponible y soportado; liberar al pausar o finalizar y volver a solicitar al regresar visible.

Agrega pruebas con reloj falso para fases, deriva, pausa, pasos, límites, cero descansos, segundo plano y señales de audio. Ejecuta pruebas/build disponibles y reporta tolerancia medida; no afirmes prueba de dispositivos físicos si no se realizó.
```

### Etapa 6: PWA, offline, preferencias y accesibilidad

Completar manifest/service worker, preparación offline, actualización segura, contenido bilingüe, accesibilidad y errores visibles de capacidad.

#### Criterio de cierre

Shell y recursos autorizados están precacheados, actualización no interrumpe sesión/edición, preferencias/errores están localizados y la app degrada con claridad cuando alguna API no está disponible.

### Prompt etapa 6

```text
Restricciones canónicas: lee las instrucciones del repo. Usa el alcance funcional y el baseline técnico documentados; no inventes capacidades de fondo, servicios remotos o nuevas funciones. No backend, auth, sync, analítica, history, import/export, fotos de mockups ni dependencias remotas para el entrenamiento. No despliegues ni ejecutes el orquestador.

Resuelve detalles reversibles con los defaults documentados y registra cualquier decisión adoptada.

Configura manifest `VivoRank Training`, service worker y Workbox según `docs/TECHNICAL-DESIGN.md`. Precachea el shell, CSS/JS, diccionarios, manifest/iconos locales, catálogo semilla, sonidos generados/locales y placeholder neutro. Los datos del usuario permanecen en IndexedDB, no Cache Storage. Si no se puede preparar offline, comunícalo sin bloquear la app online.

El aviso de actualización no reemplaza el cliente mientras hay sesión activa o edición sucia; aplica al llegar a una vista segura. Conserva el comportamiento ante migraciones de base. Añade instrucciones de instalación distintas para Android/iOS sin asumir que existe una API común de prompt.

Completa localización es/en para acciones, validaciones, errores y estados. Revisa accesibilidad según `docs/DESIGN.md` y WCAG 2.2 AA: contraste medido, foco/teclado, controles principales de 44 × 44 CSS px, labels, regiones live sin anunciar cada tick, safe areas, nombres localizados y reduced motion. Añade notas de capacidades limitadas para audio/Wake Lock/segundo plano.

Ejecuta chequeos automatizados disponibles y revisa solicitudes de red en modo offline automatizado. Documenta cualquier punto que solo se pueda verificar en hardware.
```

### Etapa 7: integración, aceptación y entrega

Integrar las funciones y verificar criterios funcionales/tecnológicos sin publicar el producto.

#### Criterio de cierre

Los criterios automatizables de V1 pasan; las verificaciones pendientes de hardware quedan registradas con dispositivo/versión/resultado o como no ejecutadas. La documentación refleja el código real y no declara capacidades no comprobadas.

### Prompt etapa 7

```text
Restricciones canónicas: primero lee instrucciones locales. `FUNCTIONAL-V1.1.md` es la fuente funcional; no amplíes el MVP. No añadas backend, auth, sync, historial, import/export, analítica ni infraestructura VivoRank existente; limita las rutinas editoriales a las solicitadas por el usuario. No despliegues, publiques, configures DNS ni ejecutes el orquestador.

Lee criterios CA-01…CA-30 de `docs/FUNCTIONAL-V1.1.md` y TD-01…TD-14 de `docs/TECHNICAL-DESIGN.md`. Corre los comandos de test/build/lint realmente definidos en el `package.json`; no supongas scripts. Completa las pruebas automatizadas de dominio, repositorio, UI, PWA y accesibilidad. Corrige fallas dentro del alcance acordado, sin borrar datos guardados. Mantén los defaults documentados y registra la justificación de decisiones nuevas que sigan dentro del alcance.

Revisa la compilación y recursos offline, instalación desde navegadores compatibles, carga y persistencia de imágenes, internacionalización, navegación por teclado, contraste y errores de cuota. Para Android e iOS reales, si los dispositivos están disponibles, registra modelo, sistema/navegador, modo pestaña/instalado y resultados de offline, audio, pausa, bloqueo/retorno y actualización. Si no están disponibles, deja esos criterios como pendientes y nunca simules resultados.

Actualiza `docs/TECHNICAL-DESIGN.md` con desviaciones reales, limita las promesas a lo verificado y resume archivos, comandos, resultados, limitaciones y pasos restantes. No publiques ni despliegues.
```
