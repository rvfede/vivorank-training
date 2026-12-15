# VivoRank Training — Diseño técnico V1

| Campo | Valor |
| --- | --- |
| Producto | VivoRank Training |
| Documento | Diseño técnico del MVP |
| Versión | 1.0 |
| Fecha | 12 de diciembre de 2026 |
| Estado | Implementación local revisada; verificaciones físicas pendientes en §11.2 |
| Fuente funcional | [FUNCTIONAL-V1.1.md](FUNCTIONAL-V1.1.md) |
| Referencia UX/UI | [DESIGN.md](DESIGN.md) y prototipos Stitch |

## 1. Propósito y alcance

Este documento define cómo construir la V1 de VivoRank Training según `FUNCTIONAL-V1.1.md`. Las decisiones técnicas y los criterios complementarios indicados aquí se adoptan como baseline de implementación dentro del alcance funcional acordado.

El repositorio contiene la PWA estática de V1, independiente de VivoRank y sin servidor de aplicación, cuentas, API ni sincronización. La persistencia del usuario queda en el navegador; la instalación es opcional.

La base funcional sigue siendo la sección 12.1 del análisis. La sección 12.2 reúne criterios complementarios adoptados para implementar V1.

## 2. Decisiones técnicas de implementación

| Área | Decisión V1 | Motivo |
| --- | --- | --- |
| UI y lenguaje | TypeScript, React y Vite | Componentes reutilizables, tipos para el dominio y salida SPA estática. |
| Navegación | React Router declarativo | URLs simples para las pantallas principales y navegación atrás coherente. Los estados de ejercicio, descanso, pausa y finalización permanecen dentro de una sesión. |
| PWA | `vite-plugin-pwa` con Workbox y actualización con aviso | Genera manifest y service worker; permite precachear el shell y evitar recargas durante una sesión. |
| Persistencia | IndexedDB mediante Dexie | Guarda registros y blobs; facilita consultas, transacciones y migraciones. |
| Temporizador | Motor de dominio independiente de React, con reloj monotónico en primer plano | Evita que el renderizado o callbacks tardíos resten tiempo o acumulen deriva. |
| Audio | Web Audio API, tonos generados localmente y activados desde el gesto de iniciar | No requiere archivos o servicios externos; permite controles separados para sonido y tick. |
| Mantener pantalla despierta | Screen Wake Lock API cuando esté disponible | Mejora opcional; el navegador o sistema pueden rechazar o liberar el bloqueo. |
| Idiomas | Diccionarios locales `es` y `en`; preferencia persistida | Sin traducción remota; los nombres personalizados permanecen literales. |
| Pruebas | Vitest + React Testing Library; Playwright para flujos web y emulación | Reutiliza el entorno Vite. La emulación complementa, pero no reemplaza, las pruebas físicas Android/iOS. |

Se recomienda elegir versiones estables vigentes al iniciar la implementación y registrarlas en el lockfile, sin fijar aquí números que puedan quedar desactualizados. Vite mantiene una plantilla React + TypeScript; `vite-plugin-pwa` integra manifest y Workbox; Dexie ofrece una capa Promise/TypeScript sobre IndexedDB. ([Vite](https://vite.dev/guide/), [vite-plugin-pwa](https://github.com/vite-pwa/docs/blob/main/guide/index.md), [Dexie con TypeScript](https://dexie.org/docs/Typescript), [React Router declarativo](https://reactrouter.com/start/declarative/installation))

## 3. Arquitectura

La interfaz llama casos de uso; estos dependen de reglas de dominio y puertos. Los adaptadores esconden IndexedDB y las APIs del navegador.

```mermaid
flowchart TB
    UI["React: pantallas y componentes"] --> APP["Casos de uso"]
    APP --> DOMAIN["Dominio puro: rutinas, catálogo y sesión"]
    APP --> PORTS["Puertos: repositorios, reloj, audio, pantalla"]
    PORTS --> IDB["Dexie / IndexedDB"]
    PORTS --> WEB["Web Audio, Wake Lock, Page Visibility"]
    PWA["Vite PWA / Workbox"] --> SHELL["Shell y recursos estáticos locales"]
    UI --> PWA
```

### 3.1. Módulos y navegación

- `domain`: entidades, validaciones, cálculo de duración, generación de fases y transiciones. No importa React ni APIs del navegador.
- `application`: casos de uso como `initializeCatalog`, `saveRoutine`, `deleteExercise` y `startSession`.
- `infrastructure`: implementaciones Dexie, audio, Wake Lock y registro de service worker.
- `features`: rutinas, catálogo, preferencias y entrenamiento.
- `shared`: componentes accesibles, tokens, traducciones y manejo de errores.

UX-01…UX-11 son pantallas y estados, no once rutas obligatorias. Rutas sugeridas:

| Ruta | Vista |
| --- | --- |
| `/` | Rutinas y accesos a biblioteca/preferencias |
| `/routines/new`, `/routines/:id/edit` | Editor de rutina |
| `/library`, `/exercises/new`, `/exercises/:id/edit` | Biblioteca y editor de ejercicio |
| `/preferences` | Preferencias |
| `/workout/:routineId` | Sesión; la fase cambia dentro de la vista |
| `/workout/:routineId/summary` | Resumen de la sesión terminada |

Si se recarga o se abre una ruta de entrenamiento, se busca un punto de recuperación local. La sesión se restaura pausada en la fase y el tiempo restante guardados; el tiempo con la app cerrada no avanza. Sin un punto válido, se informa que la sesión no está disponible (CA-22).

## 4. Modelo local de datos

La base vive en IndexedDB del origen de VivoRank Training. No usar `localStorage` para rutinas o imágenes: es síncrono y tiene límites pequeños; IndexedDB se ajusta mejor a datos estructurados y blobs. El almacenamiento se administra por origen y puede ser eliminado por navegador o usuario, por lo que la interfaz debe explicar ese alcance. ([MDN: IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API), [MDN: cuotas y expulsión](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria))

| Store lógico | Clave/índice | Registro |
| --- | --- | --- |
| `exercises` | `id` único; `source` | `ExerciseRecord` |
| `routines` | `id` único; `updatedAt` | `RoutineRecord` |
| `images` | `id` único | `ImageRecord` con `Blob` local |
| `preferences` | `key` único | Idioma, sonido, tick, pantalla despierta |
| `meta` | `key` único | Versión de esquema y marca de inicialización |

Modelo de dominio de implementación:

```text
ExerciseRecord
  id: string                 // IDs seed del manifiesto; UUID para ejercicios propios
  source: "seed" | "custom"  // interno; no requiere distinción visual
  seedNames?: { es: string, en: string }
  customNames?: { es: string, en: string } // nombres propios por idioma; requeridos para source=custom
  description?: { es: string, en: string } // indicación general del ejercicio
  imageId?: string
  createdAt, updatedAt: ISO date

RoutineRecord
  id: string
  name: { es: string, en: string }
  referenceUrl?: string      // fuente o video de referencia
  description?: { es: string, en: string }
  recommendedDaysPerWeek?: integer  // 1..7
  restDayBetweenSessions?: boolean
  entries: RoutineEntry[]
  createdAt, updatedAt: ISO date

RoutineEntry
  id: string                 // identidad de esta incorporación
  exerciseId: string         // referencia al catálogo
  position: integer
  instructions?: { es: string, en: string } // indicaciones propias de esta incorporación
  workSeconds: positive integer
  setCount: integer >= 1
  restBetweenSetsSeconds: integer >= 0
  restAfterSeconds: integer >= 0

ImageRecord
  id: string
  blob: Blob
  mimeType: string
  byteLength: integer
  createdAt: ISO date
```

Tiempos, descansos e indicaciones particulares pertenecen a `RoutineEntry`; el catálogo puede aportar una descripción general reutilizable. Las indicaciones propias de una incorporación tienen prioridad durante la sesión. Por eso el mismo ejercicio puede tener configuraciones distintas en distintas rutinas o aparecer más de una vez.

Los nombres y descripciones seed bilingües se copian del manifiesto a la base al inicializar. `displayExerciseName(exercise, locale)` usa `customNames[locale]` si existe y, si no, `seedNames[locale]`. Nombres y descripciones de ejercicios, nombres y descripciones de rutinas, e indicaciones de cada incorporación tienen campos independientes para `es` y `en`; los editores presentan ambos idiomas. Los ejercicios propios requieren ambos nombres; la descripción y las indicaciones son opcionales. Los objetivos se guardan como identificadores comunes y sus etiquetas se localizan en la interfaz. Cambiar solo la imagen no cambia los textos. Al comenzar una sesión se resuelven y congelan los nombres de ejercicios, junto con imágenes e indicaciones; el nombre localizado de la rutina y su URL de referencia se conservan en su instantánea.

Las imágenes se guardan como `Blob` en IndexedDB. La UI crea URLs de objeto mientras se muestran y las revoca al desmontar o cambiar imagen. La V1 acepta JPEG, PNG y WebP, rechaza SVG y limita cada archivo a 10 MiB. Consultar `navigator.storage.estimate()` si está disponible y manejar `QuotaExceededError`. El manifiesto actual no contiene imágenes iniciales autorizadas.

### 4.1. Transacciones y errores

- Guardar una rutina completa en una transacción; informar éxito solo después del commit.
- Al borrar un ejercicio, comprobar referencias y borrar ejercicio e imagen huérfana dentro de una transacción que abarque `exercises`, `routines` e `images`.
- Reemplazar imagen y referencia en el mismo commit. Si falla, conservar referencia anterior y borrador.
- Usar migraciones aditivas de Dexie; nunca borrar y reconstruir la base como actualización.
- Informar errores de apertura, migración, cuota o guardado; ofrecer reintento y conservar el borrador en memoria cuando siga abierta la vista.

## 5. Inicialización del catálogo

El manifiesto utilizado por la aplicación está en `src/content/exercises-v1.json`; `docs/exercises-v1.json` conserva una copia para consulta. `catalogVersion` identifica contenido editorial; no activa sincronización ni reinicialización.

Flujo `initializeCatalogIfNeeded`:

1. Abrir transacción `readwrite` sobre `exercises` y `meta`.
2. Si `meta.catalogSeeded` no es verdadero, insertar los IDs estables del manifiesto que falten y registrar el marcador con la revisión actual en la misma transacción.
3. Si ya está sembrado, recorrer solo las migraciones explícitas desde `catalogSeedRevision`; insertar los IDs nuevos declarados y completar descripciones ausentes en ejercicios existentes, sin restaurar otros IDs borrados ni sobrescribir descripciones existentes.
4. Actualizar la revisión después de cada migración dentro de la misma transacción.
5. Si falla cualquier escritura, abortar el commit, informar y permitir reintento.

La marca y los ejercicios del manifiesto deben confirmarse juntos en una instalación nueva. Las operaciones bulk de Dexie deben ejecutarse dentro de una transacción explícita: fuera de ella, `bulkAdd` puede dejar elementos parciales si una escritura falla. ([Dexie: transacciones](https://dexie.org/docs/Transaction/Transaction), [Dexie: `bulkAdd`](https://dexie.org/docs/Table/Table.bulkAdd%28%29))

La ampliación 1.0→1.1 añade los 13 IDs declarados; la ampliación 1.1→1.2 añade otros ocho. La migración 1.2→1.3 completa las descripciones ausentes en los ejercicios existentes, y la 1.3→1.4 completa sus objetivos sin restaurar ejercicios eliminados. La ampliación 1.4→1.5 inserta los 14 nuevos IDs del circuito tenístico sin sobrescribir ejercicios existentes. La base Dexie v3 guarda nombres de rutina y nombres propios de ejercicios como pares localizados; los valores antiguos se copian a ambos idiomas durante la migración para preservar el texto existente.

### 5.1. Semillas de rutinas editoriales

Las rutinas editoriales se declaran como contenido local. `DexieRoutineSeedRepository` verifica sus referencias a ejercicios e inserta cada rutina y el marcador `meta.routineSeed:<id>` dentro de una transacción. Si ya existe la rutina se conserva; un marcador existente evita restaurar una rutina que el usuario modificó o eliminó. La migración de presentación `meta.routineSeedMetadata:v3:<id>` completa una sola vez traducciones editoriales y metadatos ausentes, y actualiza nombres seed solo cuando siguen iguales a un nombre editorial conocido, preservando ediciones del usuario. Si el usuario borró uno de los ejercicios requeridos, se omite la rutina en esa apertura y no se restaura el ejercicio. Nuevas rutinas usan IDs y marcadores propios. Nombres, descripción, URL, frecuencia orientativa y descanso entre sesiones se persisten con la rutina y se copian al duplicar.

La primera rutina contiene 14 estaciones de calentamiento: 10 s de trabajo, 11 descansos de 20 s y 2 de 30 s, para 7:00 exactos. El circuito principal contiene 12 vueltas de tres estaciones dinámicas y una de fuerza; son 48 estaciones de 8 s de trabajo y 24 s de pausa, salvo que se omite la pausa final. Duración: 25:12 de circuito y 32:12 total.

## 6. Rutinas y edición

- El listado muestra nombre, descripción, duración calculada y frecuencia orientativa antes de iniciar la rutina.
- El editor usa una copia en memoria; cambios no afectan la rutina guardada hasta Guardar.
- Cancelar descarta el borrador y advierte si hubo cambios.
- Guardar valida nombre y entradas. Se pueden guardar rutinas vacías como borradores, pero nunca iniciarlas.
- Duplicar crea IDs nuevos para rutina e incorporaciones y conserva referencias al catálogo.
- Crear un ejercicio desde el editor conserva el borrador de rutina en memoria y vuelve al flujo al completar la nueva entrada.
- Eliminar un ejercicio referenciado se bloquea. Una sesión iniciada mantiene su instantánea.

Duración planificada, para rutinas con entradas:

`10 s de preparación + sum(workSeconds × setCount) + sum(restBetweenSetsSeconds × (setCount − 1)) + sum(restAfterSeconds de cada entrada salvo la última)`

Descansos cero y el descanso posterior al último ejercicio no crean fases.

## 7. Motor de sesión y temporización

El motor es una máquina de estados pura, conducida por un único controlador por instancia. React observa su estado; los componentes no crean timers independientes.

Estados: `idle`, `running`, `paused`, `completed` y `cancelled`.

Plan derivado de una instantánea:

- `preparation`: 10 s antes del primer trabajo; muestra el primer ejercicio y permite saltar al trabajo.
- `work`: cada serie de trabajo.
- `set-rest`: entre series si quedan series y el descanso es mayor que cero.
- `exercise-rest`: después de completar series, solo si existe siguiente ejercicio y el descanso posterior es mayor que cero.
- `completed`: tras la última fase válida.

Cada fase lleva duración, índice, ejercicio, serie, próximo estado visible y presentación congelada. Las fases de descanso cero se omiten.

### 7.1. Reloj y segundo plano

En primer plano, representar el tiempo como deadline monotónico: `deadline = performance.now() + remainingMs`. Calcular el restante como `max(0, deadline - performance.now())`, mostrar segundos redondeados hacia arriba y programar el próximo `setTimeout` para la frontera visible o vencimiento. Al despertar el callback se vuelve a calcular desde el reloj; nunca se resta un segundo por callback. `performance.now()` es monotónico y no responde a ajustes del reloj del dispositivo, aunque el navegador puede retrasar callbacks. ([MDN: temporización de alta precisión](https://developer.mozilla.org/en-US/docs/Web/API/Performance_API/High_precision_timing))

En `visibilitychange` a `hidden`, guardar en memoria fase, restante y `Date.now()`, detener callbacks de UI/audio y liberar Wake Lock. Al volver a `visible`:

1. Si estaba pausada, conservar el restante exactamente.
2. Si estaba corriendo, calcular tiempo oculto y consumirlo sobre fases pendientes.
3. Mostrar la fase resultante o finalización, sin emitir ticks ni señales atrasadas.
4. Anclar la fase actual otra vez a `performance.now()` y reprogramar.

Los navegadores pueden limitar timers y animaciones en páginas ocultas, de modo que la reconciliación calcula tiempo transcurrido en vez de confiar en callbacks. `Date.now()` puede cambiar si se ajusta el reloj del sistema mientras la app está oculta; en ese caso la reconciliación podría ser imprecisa. No se promete temporización o audio continuos con pantalla bloqueada. ([MDN: Page Visibility](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API))

El tiempo activo de sesión excluye pausas voluntarias. Tiempo oculto no pausado cuenta como activo aunque sus señales no se reproduzcan. Al cerrar o recargar, se guarda un punto de recuperación y se restaura pausado al volver; no se consume el tiempo con la app cerrada ni se declara la sesión completada (CA-22).

### 7.2. Controles

- **Pausar:** congelar restante, retirar deadline, detener tick y liberar Wake Lock.
- **Reanudar:** crear nuevo deadline desde el restante; no iniciar artificialmente otra serie.
- **Siguiente:** omitir restante y avanzar; desde la última fase completa la sesión.
- **Anterior:** reiniciar la fase anterior con su duración completa; deshabilitado antes de la primera.
- **Navegar pausado:** conservar la pausa.
- **Cancelar:** pedir confirmación y no presentar la sesión como completada.
- **Repetir:** crear sesión desde el principio. Se recomienda reutilizar la instantánea original; confirmar antes de implementar si debe usar la rutina guardada más reciente.

La instantánea de sesión conserva parámetros, nombres e imágenes. Las imágenes se leen a memoria al iniciar para que cambios posteriores del catálogo no alteren esa sesión.

### 7.3. Defaults concretos de ejecución

| Decisión | Implementación | Justificación |
| --- | --- | --- |
| Alcance de una sesión activa | Un proveedor conserva una sesión por origen y guarda un checkpoint versionado en IndexedDB. Al cerrar o recargar, restaura la instantánea pausada con restante y tiempo activo acumulado. | Permite retomar sin contar tiempo con la app cerrada ni crear historial. Un bloqueo entre pestañas evita dos relojes para la misma sesión cuando el navegador lo ofrece. |
| Inicio e instantánea | Cargar y validar rutina, catálogo y blobs de imágenes del usuario antes de crear la sesión; copiar bytes de imagen a memoria. Un fallo de lectura/validación deja la sesión sin iniciar. Si no hay imagen propia, la vista usa la ilustración local del ejercicio si existe o el placeholder neutro. | La sesión queda estable frente a cambios guardados posteriores y no afirma que el entrenamiento empezó si no se obtuvo su presentación. |
| Repetir | Crear una sesión nueva con ID y reloj nuevos a partir del snapshot terminado, conservando nombres resueltos, parámetros e imágenes originales. | Aplica la decisión de V1 y no relee una rutina que pudo cambiar desde el inicio. |
| Deadline y deriva | `performance.now()` ancla cada deadline; `setTimeout` despierta para el siguiente segundo visible o vencimiento. El callback recalcula desde el deadline y el siguiente deadline automático se deriva del anterior. | Los retrasos de callback no se suman entre fases y no se decrementa un contador por intervalo. |
| Callback tardío y señales | Una transición visual retrasada se reconcilia desde los deadlines. Se emite como máximo el tick vigente al despertar; no se reproducen ticks atrasados. Las señales de fases vencidas se omiten si ya quedaron fuera de la ventana de transición de 80 ms. | Evita ráfagas y señales que describen una fase pasada. La ventana solo limita audio; la fase se reconcilia igual. |
| Fases transcurridas oculta | Registrar visita `elapsed`, separada de `completed` y `skipped`. El resumen muestra ese trabajo como no verificado. | El temporizador puede avanzar por reloj de pared, pero no puede verificar actividad física. |
| Ajuste del reloj de pared | Calcular el delta oculto con `Date.now()`, limitar deltas negativos a cero y consumir deltas positivos completos. Un salto del reloj hacia adelante puede adelantar la sesión y uno hacia atrás puede subestimar el tiempo. | La PWA no tiene una referencia duradera o confiable de suspensión; esta limitación está documentada y no se oculta con una garantía falsa. |
| Audio | Generar tonos sine locales con Web Audio tras `activate()` desde el gesto de iniciar/repetir. El reproductor serializa notas breves; el controlador prioriza transiciones sobre ticks. La preferencia maestra y la de tick se consultan por separado. | Conserva señales diferenciadas sin descargas ni superposición abrupta. Una API ausente, suspendida o rechazada no bloquea la sesión visual. |
| Wake Lock | Solicitar `screen` cuando la sesión corre, la página está visible y `keepAwake` está activado; liberar en pausa, ocultamiento o fin y solicitar otra vez al volver visible. | Sigue la preferencia sin asumir que el navegador concederá o mantendrá el bloqueo. |

Las pruebas con reloj falso verifican deadlines deterministas durante 60 minutos; su error medido es 0 ms en el scheduler simulado. Ese resultado comprueba que la lógica no acumula deriva bajo ese reloj controlado; no mide retrasos de navegadores ni dispositivos físicos.

## 8. Audio y pantalla despierta

### Audio

Usar `AudioContext` y nodos `Oscillator`/`Gain` para generar tonos locales de inicio, fin de serie y fin de rutina. Crear o reanudar el contexto desde el gesto que inicia la rutina; los navegadores pueden bloquear audio programático hasta una interacción. Si el audio no funciona, la sesión continúa visualmente. ([MDN: buenas prácticas Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices))

- Preferencias separadas `soundEnabled` y `tickEnabled` en IndexedDB.
- Tick solo durante trabajo; ninguno en descanso o pausa.
- Alinear tick al reloj de fase; si coincide con transición, priorizar la transición.
- No generar ráfagas al regresar del segundo plano.
- Señales de fin de serie/inicio de serie sin superposición confusa cuando no hay descanso.
- Sin audio remoto o promesa de audio en segundo plano.

### Mantener pantalla despierta

Si `keepAwake` está activado, solicitar `navigator.wakeLock.request("screen")` durante sesión visible y corriendo; liberarlo al pausar/finalizar/cancelar y volver a solicitarlo si se recupera visibilidad. Detectar soporte y rechazos. El sistema puede liberar el bloqueo por visibilidad, batería o políticas locales. ([MDN: Screen Wake Lock API](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API))

## 9. PWA, offline, instalación y actualizaciones

- La publicación sobre HTTPS y la selección de hosting/dominio quedan fuera de esta implementación local; `training.vivorank.com` no se configura ni es una dependencia.
- Manifest con nombre `VivoRank Training`, nombre corto, `start_url`, `scope`, `display: standalone`, colores y recursos locales de icono 192/512 px. El icono/lockup final está pendiente y no bloquea el diseño técnico. ([MDN: manifest web](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest), [MDN: instalación de PWA](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable))
- Workbox precachea los recursos estáticos incluidos: HTML, JavaScript, CSS, iconos, manifest, JSON seed, las ilustraciones locales de ejercicios seleccionados y el placeholder neutro. Los patrones admiten fuentes y archivos de audio locales si se incorporan; en la build revisada no hay archivos de audio porque Web Audio genera los tonos desde JavaScript.
- Datos e imágenes del usuario viven en IndexedDB, no en Cache Storage.
- Ninguna función central requiere red después de la preparación inicial. No usar fuentes/imágenes externas, fotos de Stitch ni traducción remota.
- Mostrar “Disponible sin conexión” cuando precache terminó. Si falla, la app puede seguir online, pero informa que offline no está listo.
- Usar actualización con aviso. Si hay sesión o edición sucia, aplazar el cambio hasta una vista segura. No recargar automáticamente durante entrenamiento. Las migraciones conservan datos.
- El acceso offline abre el shell local. iOS presenta instrucciones para añadir desde el menú compartir; Android puede usar el flujo que ofrezca el navegador. La app funciona en pestaña también.

El service worker administra solo recursos estáticos; no hay API que requiera caché en runtime. Cambiar de origen no mueve los datos locales. La instalación y el modo standalone dependen de soporte de navegador/sistema. ([MDN: instalación de PWA](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable))

## 10. Localización, accesibilidad y seguridad

### Localización

- Usar el primer idioma compatible de `navigator.languages` (`es` o `en`); español si ninguno coincide.
- Guardar elección manual; prevalece en aperturas futuras.
- Mantener diccionarios locales para controles, validaciones, errores y estados.
- Solo los nombres seed no personalizados cambian con el idioma. Nombres propios quedan literales.
- Usar formateo local de números/tiempos; no descargar traducciones.

### Accesibilidad

Objetivo WCAG 2.2 AA junto con `DESIGN.md`: contraste 4.5:1 para texto normal, 3:1 para texto grande; objetivo táctil de 44 × 44 CSS px para controles principales; foco visible, orden de teclado, etiquetas, safe areas y estados diferenciados también por texto. ([W3C: WCAG 2.2, contraste](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum))

No anunciar cada cambio del reloj mediante `aria-live`; sería ruido para lectores de pantalla. Anunciar cambio de fase, pausa, error y finalización brevemente. Mantener fase/tiempo visibles, controles etiquetados para VoiceOver/TalkBack y respetar `prefers-reduced-motion`.

### Seguridad y privacidad

- Sin analítica, cuenta, datos transmitidos o identificador de usuario.
- Validar tipo/tamaño; rechazar SVG.
- Renderizar nombres como texto y no usar HTML crudo del usuario.
- Servir scripts, estilos, fuentes, imágenes y audio del mismo origen. Propuesta CSP: `default-src 'self'`, `img-src 'self' blob:`, `object-src 'none'` y conexiones `self`.
- Explicar que datos pertenecen al perfil/origen local; borrar datos, reinstalar o cambiar de origen puede ocasionar pérdida. Importación/exportación y backups quedan fuera de V1.

## 11. Validación y criterios de aceptación

La revisión local del 12 de diciembre de 2026 ejecutó las pruebas automatizadas indicadas en §11.1. Los criterios físicos y de instalación de navegador que no se pudieron observar se mantienen pendientes; los resultados automatizados no los sustituyen.

| ID | Verificación | Criterio V1 |
| --- | --- | --- |
| TD-01 | Cálculo conocido | El ejemplo funcional suma 680 s (11:20), incluidos 10 s de preparación, con 16 series, 12 descansos entre series y 3 entre ejercicios. |
| TD-02 | Secuencia | Cubrir 1 serie, descansos cero, descanso posterior al último ejercicio, ejercicio repetido y navegación en running/paused. Sin fases inválidas ni descanso final. |
| TD-03 | Deriva foreground | En ejecución automatizada de 60 min sin bloquear deliberadamente el hilo, transición a no más de 500 ms del deadline, sin acumular retraso entre fases. |
| TD-04 | Pausa | El restante no cambia durante la pausa; no hay tick ni transición. Navegar en pausa no reanuda. |
| TD-05 | Segundo plano | En hardware, volver tras varias fases a la fase correcta, sin sonidos atrasados. Pausa voluntaria conserva restante. No se promete audio continuo. |
| TD-06 | Cierre/recarga | Guardar un punto de recuperación y restaurar la sesión pausada en la fase y restante guardados. |
| TD-07 | Semilla | Primer uso inserta exactamente 43 IDs. La migración 1.0→1.1 añade solo los 13 IDs declarados; reaperturas, catálogo vacío, personalizaciones y reintentos no duplican, restauran IDs anteriores ni pierden datos. |
| TD-08 | Almacenamiento | Guardados válidos sobreviven al cierre normal. Simular quota/error; no mostrar éxito falso y conservar borrador si sigue abierto. |
| TD-09 | Referencias | Ejercicio referenciado no se elimina; tras quitar referencias sí. Cambios del catálogo no alteran una sesión iniciada. |
| TD-10 | Offline | Tras preparar online, abrir y listar/editar/iniciar sin conexión en Android/iOS; no faltan recursos locales esenciales. |
| TD-11 | Instalar/actualizar | Instalar donde se permita, abrir offline, posponer update durante sesión/edición y actualizar sin pérdida de datos. |
| TD-12 | Idiomas | Detectar idioma compatible, persistir elección manual y mantener nombres propios. |
| TD-13 | Audio/Wake Lock | El gesto de inicio habilita audio cuando se permite. Falta de soporte no detiene fases. Wake Lock se libera al cerrar sesión y se vuelve a solicitar al recuperar visibilidad. |
| TD-14 | Accesibilidad | Contraste WCAG AA medido, teclado, revisión VoiceOver/TalkBack y objetivos primarios 44 × 44 CSS px en español/inglés. |

### 11.1. Resultados automatizados y alcance verificado

Los scripts disponibles en `package.json` se ejecutaron sin cambiar sus definiciones:

| Comando | Resultado observado |
| --- | --- |
| `npm test` | 9 archivos, 61 pruebas aprobadas. Incluye dominio, reloj/audio, repositorios simulados en memoria y flujos UI con React Testing Library. |
| `npm run build` | `tsc -b` y Vite correctos. Workbox generó `dist/sw.js` y un precache de 10 recursos estáticos, 487.94 KiB. |
| `npm run lint` | ESLint correcto para `src`. |
| `npm run check:offline` | Correcto con Edge 158.0.4370.61, Playwright, preview local y viewport emulado de 390 × 844 CSS px. Se usó `VIVORANK_TEST_BROWSER_PATH` porque Chromium administrado por Playwright no está instalado en el entorno. |

El chequeo del navegador verificó una primera biblioteca sin rutinas precargadas, registro y control del service worker, navegación offline a la biblioteca, la lista y edición de una rutina, inicio y pausa/reanudación sin red, persistencia de una imagen de usuario en IndexedDB tras recargar y disponibilidad de esa imagen offline. En esa versión verificada, la sesión activa no se restauraba al recargar; el checkpoint pausado nuevo requiere una verificación aparte. El manifest servido offline declaró `name`, `start_url`, `scope`, `display: standalone` e iconos PNG de 192 y 512 px. No hubo solicitudes externas ni fallos de recursos durante la parte offline. Estos pasos corrieron en un contexto temporal de Playwright; no tocaron datos de un perfil personal.

La auditoría automática de UI comprobó el enlace de salto, orden inicial y uso del teclado, indicador de foco, foco al cambiar de ruta, nombres accesibles, ausencia de desbordamiento horizontal a 390 px, controles visibles de al menos 44 × 44 CSS px y respeto a `prefers-reduced-motion`. Los pares de texto medidos fueron 17.27:1 (texto principal), 8.10:1 (texto secundario sobre fondo), 14.82:1 (enlace de salto) y 12.96:1 (estado offline); el borde del selector obtuvo 3.67:1. Cumplen los umbrales aplicados de 4.5:1 para texto y 3:1 para el borde. Esta muestra no equivale a una auditoría exhaustiva de cada pantalla ni a una revisión con lector de pantalla.

Las pruebas de dominio verifican el cálculo de 680 s/11:20, incluida la preparación inicial, fases, pausas, navegación y un scheduler simulado por 60 minutos más la preparación con 0 ms de diferencia bajo ese reloj. Las pruebas de repositorio simulan transacciones y `QuotaExceededError`; la UI conserva el formulario, informa el error de imagen y permite reintentar. El flujo Playwright ejercita IndexedDB nativo del navegador para una imagen y una rutina, pero la inyección de errores de cuota y rollback sigue cubierta por el repositorio simulado, no por una cuota real agotada.

| Criterios técnicos | Estado de esta revisión |
| --- | --- |
| TD-01, TD-02, TD-04 | Aprobados en pruebas automatizadas de dominio y sesión. |
| TD-03 | Aprobado solo bajo reloj falso durante 60 minutos; no mide la latencia de navegadores o hardware. |
| TD-05 | Pendiente: regreso de segundo plano y pausa en teléfonos reales. |
| TD-06 | Verificado en Edge antes de implementar checkpoints; la restauración pausada requiere nueva verificación. |
| TD-07, TD-09 | Las pruebas previas en memoria cubren el seed de 30, rollback/reintento, preservación de edición, bloqueo de referencia y borrado tras quitarla. La ampliación 1.0→1.1 y la rutina editorial añadida después no se verificaron en esta revisión. |
| TD-08 | Error de cuota simulado para imagen y mensaje/reintento de UI aprobados. No se agotó la cuota real del navegador ni se inyectó el error para todas las tablas. |
| TD-10 | Flujo offline de listar, editar e iniciar rutina con imagen aprobado en Edge de escritorio emulando viewport móvil; no sustituye Android/iOS. |
| TD-11 | Manifest, iconos, precache y resguardo de actualizaciones comprobados por build/pruebas. Instalación y actualización en navegador instalado quedan pendientes. |
| TD-12 | Elección manual de inglés conservada tras recarga y offline; nombres seed/locales comprobados. La detección automática no se ejercitó en dispositivos. |
| TD-13 | Audio local cubierto con contexto falso. Reproducción nativa y ciclo de Wake Lock requieren hardware y siguen pendientes. |
| TD-14 | Aprobada la muestra automatizada de teclado, contraste y objetivos táctiles; VoiceOver, TalkBack y cobertura visual completa pendientes. |

La cobertura funcional automatizada incluye el cálculo/secuencia (CA-02…CA-05), pausa y navegación/audio simulado (CA-06…CA-08), resumen y repetición (CA-14, CA-19, CA-21), inicialización y conservación del catálogo (CA-25…CA-29), borrador de ejercicio, referencias y localización (CA-18, CA-20, CA-24), más el recorrido offline de imagen y rutina sin cuenta (CA-10, CA-22, CA-28, CA-30). CA-01, CA-09, CA-11, CA-12, CA-15…CA-17 y CA-23 quedan parcialmente cubiertos por pruebas de capa y no por un único recorrido integral. CA-13 y la parte física de CA-21 siguen pendientes en dispositivos reales; la reproducción de audio para CA-28 tampoco se confirmó físicamente. La falta de verificación física o de instalación se registra como pendiente, no como aprobado.

### 11.2. Dispositivos mínimos

- Un teléfono Android físico con Chrome estable al probar, en pestaña y PWA instalada.
- Un iPhone físico con Safari/iOS estable al probar, en Safari y añadido a inicio.
- En ambos: primera carga online, luego modo avión, edición, imagen, audio, pausa/reanudación, bloqueo, cambio de app, regreso y actualización.
- Playwright puede emular viewport, toque, locale y timezone; APIs de audio, instalación, almacenamiento y suspensión también deben verificarse en dispositivos físicos. ([Playwright: emulación](https://playwright.dev/docs/emulation))

En esta revisión no hubo teléfonos accesibles desde el entorno: `adb` no está disponible y no existe un camino de Safari/iOS en esta estación Windows. No se dispone de modelos, versiones de sistema/navegador ni modos pestaña/instalado para registrar. Por lo tanto, Android y iOS quedan pendientes para offline, instalación, audio, pausa, bloqueo/retorno y actualización; no se simularon esos resultados como hardware.

## 12. Riesgos y decisiones adoptadas para V1

| Punto | Decisión de implementación | Estado |
| --- | --- | --- |
| Comportamientos de §12.2 funcional | Implementar como están escritos | Adoptados como baseline de V1 |
| Stack | React, TypeScript, Vite, React Router, Dexie, `vite-plugin-pwa`/Workbox y npm | Adoptado para V1; elegir versiones estables compatibles al iniciar y registrar el lockfile |
| Repetir sesión | Crear una sesión nueva desde la instantánea original de la sesión terminada | Adoptado para V1 |
| Formatos/tamaño de imagen | JPEG/PNG/WebP, sin SVG, máximo 10 MiB | Adoptado para V1 |
| Tolerancia timer | Transición dentro de 500 ms del deadline en primer plano, sin deriva acumulada | Objetivo de aceptación para V1; validar en hardware y no prometer continuidad en segundo plano |
| Hosting/dominio | PWA estática HTTPS, origen dedicado | Fuera de alcance de la implementación local; no bloquea V1 |
| Icono/lockup | Símbolo temporal de timer hasta disponer del arte final | Pendiente visual; no bloquea arquitectura |
| Backups | IndexedDB local; sin export/import en V1 | Conforme al alcance; advertir posible pérdida |
| Imágenes seed | Ilustraciones originales locales para `seed-crunch`, `seed-back-extension` y `seed-hip-mobility`; placeholder neutro para el resto | No extraer fotos de mockups; las imágenes propias del usuario reemplazan las ilustraciones disponibles |

El principal riesgo técnico es que segundo plano, audio, almacenamiento e instalación dependen del navegador, sistema y contexto. Una PWA no garantiza ejecución continua como proceso nativo. El diseño limita la promesa a mejor esfuerzo y define cómo validarlo.

## 13. Secuencia recomendada

1. Usar las decisiones de §12 como baseline de implementación y registrar su justificación en los handoffs de etapa.
2. Crear el proyecto React/TypeScript/Vite y manifest local.
3. Implementar dominio, Dexie, validaciones y seed transaccional.
4. Implementar flujos de rutina, catálogo e imágenes.
5. Implementar motor y conectar UI, audio, controles y ciclo de vida.
6. Incorporar service worker, precache, actualización e instalación.
7. Validar criterios automatizados, accesibilidad y dispositivos físicos Android/iOS.
8. Ejecutar y completar el Playbook con el orquestador global; dejar las verificaciones de hardware como pendientes si no se realizaron.

## 14. Fuentes técnicas consultadas

- [Vite — guía oficial](https://vite.dev/guide/)
- [vite-plugin-pwa — Workbox](https://github.com/vite-pwa/docs/blob/main/guide/index.md)
- [Dexie — TypeScript](https://dexie.org/docs/Typescript)
- [Dexie — transacciones](https://dexie.org/docs/Transaction/Transaction)
- [Dexie — operaciones bulk](https://dexie.org/docs/Table/Table.bulkAdd%28%29)
- [MDN — IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
- [MDN — cuotas y expulsión](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
- [MDN — Page Visibility](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API)
- [MDN — temporización de alta precisión](https://developer.mozilla.org/en-US/docs/Web/API/Performance_API/High_precision_timing)
- [MDN — Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices)
- [MDN — Screen Wake Lock](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API)
- [MDN — manifest e instalación PWA](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest)
- [W3C — WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- [Playwright — emulación](https://playwright.dev/docs/emulation)
