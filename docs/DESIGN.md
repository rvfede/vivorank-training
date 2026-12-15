# VivoRank Training — UX/UI y sistema de diseño

**Versión:** 1.1 · **Fecha:** 11/12/2026 · **Alcance:** exclusivamente V1

## 1. Fuente visual y jerarquía

Conservar el diseño de TrainFlow aportado por el usuario: tema oscuro deportivo premium, contraste alto, temporizador dominante y navegación minimalista. Adaptar únicamente la identidad a VivoRank Training y los estados de la biblioteca inicial. El análisis funcional `FUNCTIONAL-V1.1.md` prevalece sobre cualquier texto, dato de ejemplo o comportamiento sugerido en las capturas.

La carpeta [`stitch_premium_workout_timer_pwa/`](stitch_premium_workout_timer_pwa/image.png) contiene la vista compuesta y los prototipos HTML individuales de Stitch. La vista compuesta es una referencia, no una exportación de las mesas de trabajo originales; no inferir de ella medidas exactas. Si luego se reciben exportaciones originales, pueden reemplazar estas referencias sin cambiar el alcance funcional.

## 2. Identidad visual

- Nombre visible: **VivoRank Training**. Puede mantenerse una sola línea o dividirse según el ancho disponible; no truncar la marca innecesariamente.
- El sistema visual existente se mantiene, incluido el verde lima, sin obligar a copiar la paleta de VivoRank Club. Cambiar el nombre en encabezados, metadatos, manifest PWA, textos de instalación y cualquier otra superficie visible.
- El icono de la PWA y el lockup final de marca no se entregan como artes finales. Para V1 se puede utilizar un símbolo temporal simple de temporizador y el nombre textual, sin inventar un nuevo logotipo corporativo; definir el arte final puede quedar para después de la implementación.
- Mantener una sola apariencia oscura; no incorporar selector de tema.

[Sistema de diseño original de Stitch](stitch_premium_workout_timer_pwa/trainflow_design_system.md) · [vista compuesta](stitch_premium_workout_timer_pwa/image.png)

### 2.1. Paleta de referencia

Valores orientativos extraídos o estimados de la captura comprimida, no tokens exportados del diseño original. Ajustar contraste y consistencia durante implementación. Los significados funcionales se conservan.

| Rol | Color de referencia | Uso |
| --- | --- | --- |
| Fondo principal | `#0E0F13` | Pantallas oscuras |
| Superficie elevada | `#1C1F26` | Tarjetas, inputs, próximos ejercicios |
| Borde / superficie secundaria | `#2D323E` | Separadores, controles secundarios |
| Primario | `#C8FF00` | Acción principal, fase de trabajo |
| Secundario | `#39BCF9` | Descanso entre series |
| Descanso entre ejercicios | `#2DD4BF` | Temporizador y controles de esa fase |
| Terciario | `#FEB800` | Advertencias cuando corresponda |
| Texto principal | `#F2F3F7` | Lectura sobre fondo oscuro |
| Texto secundario | `#A2A9B5` | Metadatos y etiquetas |
| Éxito | `#22C55E` | Finalización |
| Error / destructivo | `#FF5358` | Eliminar, cancelar, errores |

Texto oscuro sobre botones lima/celeste/turquesa. No confiar en el color como único indicador; cada fase tiene texto e identificación propia. Comprobar contraste de texto y controles en la implementación.

### 2.2. Tipografía y componentes

- Tipografía sans-serif deportiva y moderna, con dígitos de ancho fijo o tabulares para el reloj. La familia exacta no es legible de forma fiable en la captura; elegir una opción local/autorizada coherente con la referencia.
- Temporizador como máximo nivel de jerarquía, legible a distancia. Los cambios de segundo no deben mover los controles.
- Tarjetas y campos oscuros, esquinas redondeadas, botones principales de alto contraste y acciones secundarias discretas.
- Controles táctiles amplios (objetivo de diseño: 44 × 44 px o equivalente), separación entre acciones destructivas y primarias, estados de foco y etiquetas accesibles.
- Respetar safe areas y distintas alturas de móvil. No ocultar controles esenciales detrás de contenido, barras del navegador o teclado. En pantallas grandes conservar composición centrada y adaptable.
- Fotografías de los mockups: únicamente referencias visuales. No son assets aprobados para redistribución. La aplicación incluye ilustraciones originales para ejercicios seleccionados y `public/exercise-placeholder.svg` como recurso neutro para los demás; no usar fotos externas como demostraciones.

## 3. Pantallas y estados

Los identificadores UX coinciden con §8 del análisis funcional. La separación de pantallas no obliga a implementar once rutas.

| ID | Referencia | Adaptación para V1 |
| --- | --- | --- |
| UX-01 | [Mis rutinas](stitch_premium_workout_timer_pwa/ux_01_mis_rutinas/code.html) | Encabezado VivoRank Training; tarjetas con descripción, duración y frecuencia; lista, inicio, edición, duplicación, eliminación y creación. Si hay una sesión activa, mostrar una tarjeta con estado, fase, restante, progreso y retorno directo; tras recuperar, ofrecer continuar, reiniciar o descartar. |
| UX-02 | [Editor de rutina](stitch_premium_workout_timer_pwa/ux_02_editor_de_rutina/code.html) | Nombre, descripción breve, frecuencia sugerida, duración estimada, orden de ejercicios, configuración por incorporación, quitar y agregar, cancelar y guardar. Advertir cambios sin guardar. |
| UX-03 | [Editor de ejercicio](stitch_premium_workout_timer_pwa/ux_03_editor_de_ejercicio_cat_logo/code.html) | Nombre en idioma activo, imagen opcional, cambiar/quitar y guardar. Crear o editar desde la biblioteca o editor de rutina. Si el usuario renombra un ejercicio inicial, conservar su nombre propio en ambos idiomas. |
| UX-04 | [Biblioteca](stitch_premium_workout_timer_pwa/ux_04_biblioteca_de_ejercicios/code.html) | Mostrar los 43 ejercicios iniciales junto con los propios, sin pestañas de origen ni filtros obligatorios. Editar, eliminar con validación de referencias, seleccionar en modo incorporación, crear ejercicio. |
| UX-05 | [Ejercicio activo](stitch_premium_workout_timer_pwa/ux_05_ejercicio_activo/code.html) | Verde lima, reloj grande, progreso, ejercicio/serie actual, imagen opcional, próxima fase, sonido, anterior/pausa/siguiente y cancelar. Sin preparación inicial. |
| UX-06 | [Descanso entre series](stitch_premium_workout_timer_pwa/ux_06_descanso_entre_series/code.html) | Celeste, etiqueta de descanso, reloj grande, siguiente serie del mismo ejercicio y controles. |
| UX-07 | [Descanso entre ejercicios](stitch_premium_workout_timer_pwa/ux_07_descanso_entre_ejercicios/code.html) | Turquesa, etiqueta de descanso, reloj grande, identificación del próximo ejercicio, configuración pertinente y controles. |
| UX-08 | [Pausa](stitch_premium_workout_timer_pwa/ux_08_pausa/code.html) | Reloj congelado, estado y fase actual visibles, reanudar como CTA, navegación y cancelar con confirmación. |
| UX-09 | [Finalización](stitch_premium_workout_timer_pwa/ux_09_finalizaci_n/code.html) | Nombre, duración planificada y tiempo real de sesión sin pausas; repetir o volver. No afirmar que se realizaron todas las series si fueron omitidas/repetidas. No historial persistente. |
| UX-10 | [Preferencias](stitch_premium_workout_timer_pwa/ux_10_preferencias/code.html) | Sonido, tick, mantener pantalla encendida cuando sea posible, idioma español/inglés. Indicaciones sobre almacenamiento local y capacidades limitadas. |
| UX-11 | [Configuración de ejercicio en rutina](stitch_premium_workout_timer_pwa/ux_11_configurar_ejercicio_en_rutina/code.html) | Ejercicio seleccionado, duración de serie, cantidad de series, descanso entre series y posterior. Validación visible; guardar los parámetros propios de esta incorporación. |

## 4. Estados complementarios requeridos

No están todos representados en la captura. Diseñarlos con los mismos componentes, sin ampliar el producto:

- Sin rutinas (por ejemplo, tras eliminar la semilla): explicar cómo crear una; no volver a insertar rutinas editoriales ya procesadas.
- Biblioteca vacía por eliminación del usuario: permitir agregar sin volver a cargar el catálogo por defecto.
- Imagen ausente: presentación neutra consistente; no mostrar enlaces rotos ni requerir conexión.
- Datos inválidos, borrador vacío, intento de eliminación de ejercicio referenciado, confirmación de acciones destructivas, edición sin guardar.
- Fallo de inicialización o almacenamiento: indicar el error y ofrecer reintento cuando corresponda, sin declarar guardado exitoso.
- Capacidades no disponibles (audio, pantalla despierta, ejecución suspendida): informar cuando sea pertinente; no bloquear innecesariamente la ejecución principal.
- Estado offline: las funciones locales siguen disponibles; no usar una pantalla de bloqueo por falta de conexión.

## 5. Localización y contenido

Mantener la paridad de acciones, validaciones y estados en español e inglés. No traducir automáticamente nombres propios. Los textos largos y nombres localizados deben adaptarse sin desbordar los controles. El catálogo se precarga con nombres bilingües; su comportamiento al editar está definido en §2.2.1 del análisis funcional.

## 6. Revisión de diseño antes de cerrar V1

Comparar implementación y referencias en dispositivos móviles; verificar legibilidad, estados diferenciados, adaptación de marca, controles accesibles, duración y datos correctos, vista sin imágenes y funcionamiento offline. Los detalles ausentes de las capturas se resuelven de forma consistente con este documento y la especificación funcional, sin agregar funcionalidades. Probar el temporizador y el audio en dispositivos reales; no prometer continuidad universal en segundo plano.
