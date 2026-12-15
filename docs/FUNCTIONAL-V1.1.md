# VivoRank Training — Análisis funcional

| Campo | Valor |
| --- | --- |
| Producto | VivoRank Training |
| Documento | Análisis funcional del MVP |
| Versión | 1.1 — alcance V1 actualizado |
| Fecha | 11 de diciembre de 2026 |
| Estado | Alcance V1 confirmado; reglas complementarias y diseño visual de referencia documentados |
| Plataforma | PWA independiente, gratuita, mobile-first |

## 1. Propósito y visión

VivoRank Training es una aplicación web progresiva gratuita e independiente que permite crear, configurar y ejecutar rutinas de entrenamiento temporizadas, compuestas por ejercicios, series y descansos, a partir de una biblioteca inicial de ejercicios que el usuario puede ampliar y personalizar. Su finalidad es que el usuario pueda concentrarse en el entrenamiento sin controlar manualmente el tiempo ni recordar qué actividad sigue.

El producto debe ser agnóstico respecto de la disciplina y la metodología de entrenamiento. Debe permitir representar entrenamientos por intervalos, intermitentes, HIIT, isométricos, circuitos secuenciales y ejercicios de preparación física que se puedan medir por tiempo. No prescribe intensidades, ejercicios, cargas, repeticiones físicas ni recomendaciones deportivas.

El MVP será de uso individual, con una experiencia visual premium, adaptable a móviles y sin necesidad de una cuenta ni de un backend. El funcionamiento offline y el almacenamiento local forman parte del alcance V1. La aplicación utiliza la marca VivoRank, pero no depende del producto VivoRank existente: no comparte autenticación, base de datos, código, servicios ni despliegue. `training.vivorank.com` es una posible dirección de publicación, todavía sin configuración y fuera de la implementación local V1.

### 1.1. Objetivos de uso

- Crear una rutina personalizada a partir de ejercicios iniciales o propios, sin depender de plantillas obligatorias.
- Configurar tiempos y series diferentes para cada ejercicio.
- Ejecutar la rutina completa automáticamente, con señales visuales y sonoras claras.
- Reutilizar y modificar rutinas guardadas.
- Utilizar la aplicación desde un teléfono, incluso sin conexión después de su instalación o primera carga online exitosa.

### 1.2. Alcance y estado de las decisiones

Los requisitos originales son el temporizador, la secuencia configurable de ejercicios, duración y cantidad de series, descansos entre series y ejercicios, nombre e imagen por ejercicio y los sonidos durante el entrenamiento, al comienzo y al final de cada serie. En conversaciones posteriores se definieron funciones de edición y persistencia local, controles de ejecución, una PWA offline y una interfaz premium. Este documento conserva las seis decisiones originales confirmadas el 11 de diciembre de 2026 e incorpora el alcance acordado posteriormente: marca VivoRank Training, PWA independiente y gratuita, y biblioteca inicial editable de ejercicios. No incorpora las alternativas de evolución comercial exploradas. La sección 12 registra las decisiones confirmadas y los criterios complementarios adoptados para implementar V1. El diseño técnico que los concreta está en `TECHNICAL-DESIGN.md`; `DESIGN.md` y Stitch siguen siendo referencias visuales.

## 2. Usuario y modelo funcional

Existe un único tipo de usuario: la persona que configura y realiza su propio entrenamiento. No requiere registrarse ni iniciar sesión. Las rutinas y preferencias corresponden al perfil local del navegador o de la PWA instalada.

### 2.1. Rutina

Una rutina es una secuencia ordenada de uno o más ejercicios configurados. Es reutilizable y no cambia por el mero hecho de ejecutarse. La biblioteca incluye la rutina editorial `Circuito intermitente para bajar grasa`; se guarda una vez por instalación local, conserva las ediciones y no se restaura si el usuario la elimina. Si falta un ejercicio que requiere la semilla, la app no restaura ese ejercicio ni bloquea la apertura.

| Atributo | Regla funcional |
| --- | --- |
| Nombre | Obligatorio; no puede quedar vacío. |
| Descripción | Opcional; breve y disponible en español e inglés para semillas editoriales. |
| Frecuencia sugerida | Opcional; de 1 a 7 días por semana, con indicación opcional de descanso entre sesiones. Es una referencia general, no una prescripción personalizada. |
| Ejercicios | Lista ordenada. Se requiere al menos uno para iniciar. |
| Duración estimada | Derivada automáticamente de las series y descansos. |

### 2.2. Catálogo de ejercicios y configuración dentro de una rutina

El catálogo local es independiente de las rutinas y permite reutilizar un ejercicio en varias de ellas. Cada ejercicio del catálogo tiene una identidad estable. La biblioteca es única, local y editable; la revisión 1.1 contiene 43 ejercicios definidos en `docs/exercises-v1.json`. La rutina editorial inicial es opcional y editable; no hay categorías visibles requeridas.

La rutina intermitente aplica el calentamiento de zona media de 7:00, con 10 segundos de trabajo y pausas de 20 o 30 segundos. Después ejecuta 12 vueltas de cuatro estaciones: tres dinámicas y una de fuerza, cada una con 8 segundos de trabajo y 24 segundos de pausa. El circuito principal dura 25:12 y la rutina completa 32:12. No incorpora estaciones pliométricas.

| Atributo del catálogo | Regla funcional |
| --- | --- |
| Nombre | Obligatorio; no puede quedar vacío. Los nombres iniciales tienen versión española e inglesa; los nombres personalizados se conservan literalmente. |
| Imagen | Algunos ejercicios iniciales tienen una ilustración local predeterminada. Una imagen propia la reemplaza; al quitarla vuelve la ilustración predeterminada si existe. Si no hay ninguna, se muestra el recurso neutro. |

Cada incorporación de un ejercicio a una rutina referencia un elemento del catálogo y mantiene su propia configuración:

| Atributo de la incorporación | Regla funcional |
| --- | --- |
| Ejercicio | Referencia a un ejercicio existente del catálogo. |
| Duración de cada serie | Tiempo positivo, expresado en segundos enteros. |
| Cantidad de series | Entero mayor o igual a 1. |
| Descanso entre series | Entero de segundos mayor o igual a 0. |
| Descanso después del ejercicio | Entero de segundos mayor o igual a 0; solo aplica si existe un ejercicio siguiente. |
| Orden | Posición dentro de la rutina. |

En VivoRank Training, una serie es un período temporizado de trabajo. No se confunde la cantidad de series con la cantidad de repeticiones físicas realizadas dentro de ellas. Un mismo ejercicio puede tener diferentes tiempos, series y descansos en distintas rutinas, e incluso aparecer más de una vez en una misma rutina con configuraciones independientes.

**Reglas complementarias adoptadas para V1:** editar el nombre o la imagen en el catálogo actualiza su presentación en todas las rutinas que lo referencian, sin modificar sus tiempos. Quitar un ejercicio de una rutina no lo elimina del catálogo. No se permite eliminar del catálogo un ejercicio que esté referenciado por una rutina; se informa al usuario y se le permite quitar primero las referencias. Al duplicar una rutina se copian sus configuraciones y orden, pero se conservan las referencias al mismo catálogo.

### 2.2.1. Inicialización y personalización del catálogo

- En el primer uso exitoso, cargar el catálogo inicial completo desde recursos incluidos en la aplicación, sin servicios externos. Los ejercicios aparecen una sola vez y están disponibles offline tras preparar la PWA.
- Los ejercicios iniciales y los creados por el usuario se editan, reutilizan y eliminan con las mismas reglas funcionales. No se exige distinguir visualmente su origen.
- La inicialización debe quedar registrada de forma persistente y completarse de manera consistente con la escritura del catálogo. Si falla, informar y permitir reintentar sin duplicados ni pérdida de datos ya guardados. La lista vacía no implica que el catálogo no haya sido inicializado.
- No volver a insertar los ejercicios eliminados ni restablecer nombres o imágenes personalizados al reabrir o actualizar normalmente la aplicación. Si el usuario borra completamente los datos de la aplicación, se considera un nuevo primer uso.
- Los ejercicios iniciales muestran el nombre correspondiente al idioma de la interfaz mientras no hayan sido renombrados. Al renombrar uno, el nombre personalizado pasa a ser el único nombre visible en ambos idiomas; no se traduce automáticamente. Editar solo su imagen no modifica sus nombres. El identificador estable se conserva en todos los casos.
- El manifiesto de catálogo 1.1 tiene 43 ejercicios con nombres en español e inglés e imágenes opcionales. La migración 1.0→1.1 añade una sola vez los 13 IDs nuevos y no restaura ejercicios anteriores borrados ni cambia personalizaciones. El catálogo no incluye duraciones, series, descansos ni prescripciones. Solo se podrán incorporar imágenes con derechos de uso y distribución adecuados; la app es válida con imágenes ausentes y recurso visual neutro.

Estas reglas complementarias de precarga forman parte del baseline de V1; su implementación física está definida en el diseño técnico.

### 2.3. Sesión de entrenamiento

Una sesión es una ejecución de una rutina. La aplicación utiliza una instantánea de la configuración, nombres e imágenes existentes al iniciar esa sesión. Los cambios posteriores en la rutina guardada o en el catálogo no alteran la sesión en curso. Solo se permite una sesión activa por origen local; cuando el navegador ofrece Web Locks, la app impide que dos pestañas controlen el mismo entrenamiento. No se sincronizan sesiones entre dispositivos.

## 3. Gestión de rutinas

| ID | Requisito funcional |
| --- | --- |
| RF-01 | Mostrar las rutinas guardadas, su nombre, cantidad de ejercicios y duración estimada. |
| RF-02 | Crear una rutina y asignarle un nombre. |
| RF-03 | Editar una rutina existente. |
| RF-04 | Duplicar una rutina como copia independiente, incluidas las configuraciones independientes de cada incorporación; comparte las referencias al catálogo. |
| RF-05 | Eliminar una rutina previa confirmación. |
| RF-06 | Seleccionar ejercicios del catálogo, configurar sus tiempos y series, quitar y reordenar incorporaciones dentro de una rutina. |
| RF-07 | Incorporar, reemplazar o eliminar la imagen opcional de un ejercicio del catálogo. |
| RF-08 | Calcular y actualizar la duración estimada cuando se modifica un ejercicio. |
| RF-09 | Guardar los cambios localmente y advertir si se abandona la edición con cambios sin guardar. |
| RF-10 | Validar los datos antes de iniciar una rutina. No iniciar si está vacía o contiene configuraciones inválidas. |

**Regla complementaria adoptada para V1:** se pueden guardar rutinas vacías como borradores, pero no ejecutarlas. Los ejercicios incorporados deben tener valores válidos al guardarse. El flujo debe permitir cancelar una edición sin alterar la versión guardada.

### 3.1. Gestión del catálogo de ejercicios

| ID | Requisito funcional |
| --- | --- |
| RF-18 | Listar los ejercicios locales y permitir su selección al editar una rutina. |
| RF-19 | Crear y editar ejercicios del catálogo, con nombre e imagen opcional. |
| RF-20 | Eliminar ejercicios del catálogo previa confirmación, siempre que ninguna rutina los referencie; en caso contrario, informar qué impide la eliminación. |
| RF-21 | Permitir crear un ejercicio desde el flujo de edición de una rutina sin perder los cambios no guardados. |
| RF-22 | Permitir reutilizar un ejercicio del catálogo con configuraciones de tiempo y series independientes en cada incorporación. |
| RF-23 | Inicializar el catálogo local de 43 ejercicios en una instalación nueva y aplicar una sola vez cada ampliación editorial versionada, utilizando los recursos incluidos en la PWA. |
| RF-24 | Permitir editar y eliminar los ejercicios iniciales de la misma forma que los propios; no restaurar automáticamente elementos eliminados o modificados. |
| RF-25 | Mostrar los nombres iniciales en el idioma seleccionado mientras no hayan sido personalizados y conservar los nombres personalizados literalmente. |
| RF-26 | Insertar una sola vez cada rutina editorial declarada, validar sus ejercicios y preservar las ediciones o eliminaciones posteriores. |
| RF-27 | Mostrar descripción, duración calculada y frecuencia semanal sugerida en la tarjeta desde la que se selecciona una rutina; permitir editar y duplicar estos metadatos. |

La biblioteca es personal y local, con un conjunto inicial básico. No incluye catálogo compartido, búsqueda online ni contenido remoto obligatorio.

## 4. Reglas de temporización

### 4.1. Secuencia de fases

1. Preparación inicial de 10 s: muestra el primer ejercicio y sus indicaciones; el usuario puede comenzar antes.
2. Primera serie del primer ejercicio.
3. Descanso entre series, si todavía quedan series de ese ejercicio y el descanso es mayor que cero.
4. Siguiente serie del mismo ejercicio; repetir hasta completarlas todas.
5. Descanso entre ejercicios, si existe un ejercicio siguiente y el descanso es mayor que cero.
6. Primera serie del siguiente ejercicio y repetición del proceso.
7. Finalización al terminar la última serie del último ejercicio.

Reglas:

- No existe descanso entre series después de la última serie de un ejercicio.
- El descanso después de un ejercicio corresponde al ejercicio que acaba de terminar, no al siguiente.
- No existe descanso después del último ejercicio de la rutina.
- Las fases de duración cero se omiten sin intervención del usuario.
- Un ejercicio con una única serie no genera descanso entre series.
- La preparación inicial se suma a la duración estimada y no cuenta como trabajo omitido si se salta.
- La rutina se ejecuta una sola vez y en el orden establecido. La repetición automática del circuito completo no está incluida en el MVP.
- La transición entre fases es automática.

### 4.2. Cálculo de duración estimada

Para cada ejercicio:

`tiempo de trabajo = duración de la serie × cantidad de series`

`tiempo de descanso entre series = descanso entre series × (cantidad de series − 1)`

La duración de la rutina es la suma del trabajo, los descansos entre series, los descansos posteriores de todos los ejercicios excepto el último y 10 s de preparación inicial cuando la rutina tiene ejercicios. Las pausas voluntarias no forman parte de la duración estimada.

Ejemplo ilustrativo:

| Ejercicio | Serie | Cantidad | Descanso entre series | Descanso posterior |
| --- | ---: | ---: | ---: | ---: |
| Sentadillas | 30 s | 3 | 15 s | 45 s |
| Flexiones | 20 s | 4 | 20 s | 45 s |
| Plancha | 40 s | 3 | 15 s | 30 s |
| Saltos laterales | 15 s | 6 | 10 s | 0 s |

- Trabajo: 380 s (6:20).
- Descanso entre series: 170 s (2:50).
- Descanso entre ejercicios: 120 s (2:00).
- Duración estimada, incluida la preparación: **680 s (11:20)**.

## 5. Ejecución del entrenamiento

### 5.1. Estados visibles

| Estado | Comportamiento |
| --- | --- |
| Preparación | Muestra el primer ejercicio y sus indicaciones durante 10 s; permite comenzar antes. |
| Ejercicio | Cuenta regresiva de la serie actual; identifica ejercicio y número de serie. |
| Descanso entre series | Cuenta regresiva del descanso; identifica la próxima serie del mismo ejercicio. |
| Descanso entre ejercicios | Cuenta regresiva del descanso; muestra el siguiente ejercicio. |
| Pausado | Conserva la fase y su tiempo restante; detiene el avance y las señales periódicas. |
| Finalizado | Muestra un resumen de la sesión y ofrece regresar a las rutinas o repetirla. |

Cancelar una sesión es una acción que termina la ejecución sin presentarla como entrenamiento completado.

### 5.2. Controles

| ID | Acción | Comportamiento |
| --- | --- | --- |
| RF-11 | Iniciar | Valida la rutina, crea la sesión y muestra 10 s de preparación antes de la primera serie. |
| RF-12 | Pausar | Congela el tiempo restante de la fase actual y detiene las transiciones automáticas. |
| RF-13 | Reanudar | Continúa desde la fase y el tiempo restante; no reinicia la serie ni la rutina. |
| RF-14 | Siguiente fase | Omite el tiempo restante de la fase actual y pasa a la siguiente fase válida. |
| RF-15 | Fase anterior | Regresa a la fase anterior y la inicia con su duración completa; no se habilita si no hay fase anterior. |
| RF-16 | Cancelar | Solicita confirmación y vuelve al listado o detalle de la rutina. |
| RF-17 | Repetir rutina | Al finalizar, crea una nueva sesión desde el comienzo usando la instantánea original de la sesión terminada. |

Al adelantar o retroceder mientras la sesión está pausada, se mantiene la pausa hasta que el usuario decida reanudar. El progreso representa la posición en la secuencia planificada, no una medición del esfuerzo real. La navegación manual está incluida en el MVP. Avanzar desde la última fase finaliza la sesión, registrando cualquier tiempo omitido; si no hay fase anterior, el control de retroceso está deshabilitado.

### 5.3. Información durante la sesión

- Nombre de la rutina.
- Nombre e imagen del ejercicio actual, cuando exista.
- Tipo de fase: ejercicio o descanso.
- Indicaciones del ejercicio actual, cuando estén definidas.
- Tiempo restante de la fase en formato legible, con dígitos grandes.
- Número de serie actual respecto del total del ejercicio.
- Posición del ejercicio dentro de la rutina.
- Progreso general de la secuencia.
- Próxima actividad y, cuando sea posible, su duración.
- Controles de pausa/reanudación y navegación.
- Indicador y control de sonido.

Durante el descanso entre ejercicios se prioriza la identificación visual del siguiente ejercicio. La interfaz no debe obligar al usuario a interactuar para pasar a la fase siguiente.

### 5.4. Finalización

Al terminar, mostrar el nombre de la rutina, la duración planificada y el tiempo de sesión sin contar las pausas. Si se omitieron o repitieron fases mediante controles manuales, no presentar todos los ejercicios y series como efectivamente realizados. No se registra la actividad física real ni se necesita un historial persistente para este MVP.

## 6. Experiencia sonora

El usuario debe poder identificar las transiciones sin mirar constantemente la pantalla.

| Evento | Señal |
| --- | --- |
| Comienzo de serie | Pitido de inicio distinguible. |
| Durante la serie | Tick periódico. Un tick por segundo, excluyendo los instantes con señal de transición. |
| Final de serie | Pitido de finalización, diferente al de inicio. |
| Descanso | Sin tick de trabajo; la señal de fin de serie identifica la entrada al descanso. |
| Fin de descanso | Señal de inicio de la siguiente serie. |
| Fin de rutina | Señal diferenciada de finalización. |

Si coinciden el fin de una serie y el inicio de otra por no existir descanso, las señales se deben distinguir sin superponerse de forma confusa. El diseño sonoro concreto se definirá durante la implementación. La pausa debe detener el tick y las señales de avance; la reanudación no dispara artificialmente un nuevo comienzo de serie si continúa una serie ya iniciada.

**Regla complementaria adoptada para V1:** control global de sonido y control independiente del tick, con cambio inmediato y persistencia local de preferencias. Las transiciones siguen siendo visibles si el sonido está desactivado o no está disponible.

## 7. Preferencias de usuario

| Preferencia | Valor inicial de V1 |
| --- | --- |
| Sonido | Activado. |
| Tick durante el ejercicio | Activado. |
| Mantener pantalla encendida | Activado cuando el dispositivo lo permita. |
| Idioma de interfaz | Español o inglés; por defecto, idioma del dispositivo si es compatible, español en caso contrario. Selección manual persistente. |

La interfaz completa, incluidos estados, mensajes, errores y controles, estará disponible en español e inglés. Los nombres de rutinas y ejercicios introducidos o renombrados por el usuario no se traducen automáticamente. Los nombres iniciales no personalizados cambian con el idioma de la interfaz, según la sección 2.2.1.

No se requiere control de volumen propio si el volumen del dispositivo cubre la necesidad. Los valores iniciales se usan durante la implementación; la presentación de los controles puede ajustarse en UX/UI sin cambiar este comportamiento.

## 8. Mapa de pantallas y experiencia de usuario

| ID | Pantalla o estado | Función principal |
| --- | --- | --- |
| UX-01 | Inicio / Mis rutinas | Listar rutinas y acceder a crear, editar o iniciar. Mostrar la sesión activa con su fase, restante, progreso y acción para volver. Si se recuperó tras cierre, ofrecer continuar, reiniciar o descartar. Incluye estado vacío. |
| UX-02 | Editor de rutina | Definir nombre, ordenar ejercicios, editar y guardar. |
| UX-03 | Editor de ejercicio del catálogo | Definir nombre e imagen; crear o editar el ejercicio reutilizable. |
| UX-04 | Biblioteca de ejercicios | Listar la biblioteca inicial y los ejercicios propios, crear, editar, eliminar y seleccionar ejercicios reutilizables. |
| UX-05 | Ejercicio activo | Temporizador, información del ejercicio y controles esenciales. |
| UX-06 | Descanso entre series | Tiempo restante y siguiente serie. |
| UX-07 | Descanso entre ejercicios | Tiempo restante y referencia al próximo ejercicio. |
| UX-08 | Pausa | Estado actual congelado y acciones de reanudación/cancelación. |
| UX-09 | Finalización | Resumen y acciones posteriores. |
| UX-10 | Preferencias | Configuración de audio, pantalla e idioma. |
| UX-11 | Configuración de ejercicio en rutina | Seleccionar ejercicio y configurar duración, series y descansos específicos de la incorporación. |

Los estados de ejecución pueden implementarse dentro de una misma pantalla; el listado anterior define lo que debe diseñarse visualmente, no una obligación de crear once rutas distintas.

### 8.1. Lineamientos de UX/UI

- Identidad deportiva premium, sobria, moderna y minimalista. Tema oscuro premium como única apariencia del MVP; la dirección artística concreta se resolverá en UX/UI.
- Priorizar mobile-first, con adaptación a otros tamaños de pantalla.
- El temporizador es el elemento de mayor jerarquía visual durante la sesión.
- Diferenciar ejercicio, descanso y pausa mediante texto, color y otros indicadores; el color no debe ser la única señal.
- Controles táctiles amplios, buen contraste y lectura a distancia.
- Navegación simple, sin dashboards ni métricas que no aporten al objetivo del MVP.
- Contemplar rutinas inicialmente vacías, biblioteca precargada o vacía tras eliminación, ejercicios sin imagen, errores de inicialización y validación, falta de almacenamiento y capacidades del dispositivo no disponibles.
- Evitar acciones destructivas o interrupciones accidentales durante el entrenamiento.

Las referencias visuales existentes y las reglas de adaptación de marca se documentan en `DESIGN.md` y `docs/stitch_premium_workout_timer_pwa/`. Se conservan las once pantallas y el tema oscuro premium. Los prototipos son referencias de UX/UI, no una especificación técnica ni un conjunto de assets de producción; los detalles visuales no cubiertos se resuelven siguiendo las referencias disponibles y pueden ajustarse en revisión visual sin bloquear la funcionalidad V1.

## 9. Requisitos no funcionales y restricciones

| ID | Requisito |
| --- | --- |
| RNF-01 | PWA instalable en los dispositivos y navegadores compatibles. |
| RNF-02 | Acceso offline a rutinas, biblioteca inicial y personalizada, imágenes disponibles localmente, preferencias y ejecución tras la primera carga/preparación online exitosa. |
| RNF-03 | Persistencia local de rutinas, catálogo, imágenes y preferencias sin cuenta, backend ni sincronización. Los cambios guardados sobreviven al cierre normal y reapertura de la aplicación, sujeto a las políticas de almacenamiento del navegador. |
| RNF-04 | Temporización consistente: evitar que los retrasos de renderizado o de eventos del navegador acumulen errores en condiciones normales de ejecución en primer plano. |
| RNF-05 | Solicitar mantener la pantalla encendida cuando la plataforma lo permita; degradar correctamente si no está disponible. |
| RNF-06 | No depender de imágenes o audios alojados externamente para ejecutar una rutina guardada offline. |
| RNF-07 | Interfaz accesible y usable durante el ejercicio, con contraste, controles adecuados y señales no exclusivamente sonoras o cromáticas. |
| RNF-08 | Informar errores de guardado, falta de espacio o archivos inválidos sin indicar éxito falso ni eliminar inadvertidamente los datos ya guardados. |
| RNF-09 | Evitar servicios externos de pago necesarios para el funcionamiento central de la aplicación. |
| RNF-10 | Interfaz y nombres iniciales disponibles en español e inglés, sin depender de servicios de traducción online. |
| RNF-11 | Despliegue y funcionamiento independientes del producto VivoRank existente; no compartir autenticación, almacenamiento ni servicios de aplicación. |
| RNF-12 | Incluir los datos del catálogo inicial y cualquier recurso visual inicial en la aplicación; no depender de descargas remotas durante el entrenamiento. |

### 9.1. Pantalla bloqueada, segundo plano y cierre

El temporizador debe continuar al cambiar de aplicación o bloquear la pantalla cuando la plataforma lo permita. No se pausa automáticamente por el mero hecho de perder visibilidad. Una pausa voluntaria sí debe conservarse hasta que el usuario reanude.

Una PWA puede sufrir restricciones de audio, temporización y almacenamiento según el navegador y el dispositivo. No se promete ejecución sonora ininterrumpida con la pantalla bloqueada o en segundo plano. El diseño técnico debe validar el comportamiento en dispositivos objetivo.

**Reglas complementarias adoptadas para reconciliar interrupciones en V1:**

- Si la sesión sigue disponible al regresar, reconciliar la fase y el tiempo restante con el tiempo real transcurrido desde la última referencia temporal, sin acumular retrasos de eventos del navegador.
- Si transcurrieron varias fases mientras la aplicación estuvo suspendida, mostrar la fase correspondiente o el estado finalizado. No reproducir en ráfaga ticks ni señales de transiciones pasadas. No presentar las fases transcurridas como actividad física verificada.
- Una sesión pausada voluntariamente no avanza durante la ausencia de la aplicación.
- Si se cierra o recarga la app, restaurar el punto local más reciente en estado pausado, conservando fase, restante y tiempo activo acumulado. El tiempo con la app cerrada no avanza. Permitir continuar, reiniciar desde el comienzo o descartar; nunca marcar como completada por cierre.
- Mantener la pantalla encendida cuando la plataforma lo permita para reducir interrupciones. La temporización y el audio en segundo plano son capacidades de mejor esfuerzo, no una garantía universal.

## 10. Fuera del alcance del MVP

- Cuentas de usuario, autenticación, backend, sincronización entre dispositivos y colaboración.
- Catálogos compartidos o colaborativos, bibliotecas remotas, programas deportivos, rutinas predefinidas no solicitadas y contenidos de terceros no autorizados. El catálogo básico, la rutina editorial autorizada y los ejercicios personalizados sí están incluidos.
- Cuenta regresiva de preparación inicial y temas visuales alternativos.
- Prescripción deportiva individualizada, IA para crear entrenamientos o recomendaciones médicas. Las rutinas editoriales solicitadas pueden mostrar una frecuencia general.
- Contabilización de repeticiones físicas, pesos, calorías, frecuencia cardíaca u otras métricas de rendimiento.
- Historial persistente de sesiones, estadísticas y gráficos.
- Repetición automática del circuito completo o estructuras de bloques anidados.
- Integraciones con relojes, wearables u otros servicios de fitness.
- Monetización (incluida afiliación y publicidad), suscripciones, marketplace y publicación en tiendas de aplicaciones. No se exige integración funcional con el producto VivoRank existente.
- Garantía de funcionamiento continuo con la pantalla bloqueada o en segundo plano.

No se define un roadmap de versiones posteriores. Cualquier ampliación se evaluará después de usar el MVP.

## 11. Criterios de aceptación funcional

| ID | Escenario | Resultado esperado |
| --- | --- | --- |
| CA-01 | Crear una rutina con varios ejercicios de tiempos y cantidades diferentes. | Se guarda y aparece en el listado; la duración estimada es correcta. |
| CA-02 | Ejecutar la rutina de ejemplo de la sección 4 sin pausas. | Se generan 16 series, 12 descansos entre series, 3 descansos entre ejercicios y una preparación inicial de 10 s; la duración planificada es 11:20. |
| CA-03 | Ejecutar un ejercicio de una serie con descanso configurado entre series. | No se crea descanso entre series. |
| CA-04 | Configurar descansos de 0 segundos. | Se omiten las fases de descanso correspondientes. |
| CA-05 | Completar el último ejercicio con descanso posterior configurado. | La sesión finaliza sin ejecutar ese descanso. |
| CA-06 | Pausar a mitad de una serie o descanso y reanudar. | Se conserva el tiempo restante; no se producen transiciones ni ticks durante la pausa. |
| CA-07 | Adelantar o retroceder en ejecución o pausa. | Se aplican las reglas de navegación acordadas, sin estados inválidos ni reproducción errónea de señales. |
| CA-08 | Ejecutar con sonido activado y luego desactivado. | Las señales corresponden a las fases; al desactivarlas no se reproduce audio y el flujo visual continúa. |
| CA-09 | Cerrar y reabrir después de guardar o duplicar una rutina con imágenes. | La configuración, orden e imágenes permanecen disponibles, sujeto a conservación del almacenamiento local. Los tiempos de la copia son independientes, y las referencias al catálogo son compartidas. |
| CA-10 | Usar la PWA sin conexión tras completar su preparación online. | Es posible listar, editar y ejecutar rutinas con imágenes y sonidos locales. |
| CA-11 | Intentar iniciar una rutina vacía o con duración/cantidad inválida. | Se impide el inicio y se explica el error. |
| CA-12 | Cancelar una sesión o eliminar una rutina. | Se solicita confirmación y no se elimina ni interrumpe si el usuario cancela la acción. |
| CA-13 | Cambiar de aplicación o bloquear pantalla durante la ejecución. | No se pausa solo por perder visibilidad. Si la sesión sigue disponible, al regresar se reconcilia con el tiempo transcurrido; no se garantiza audio ni procesamiento continuo en segundo plano. |
| CA-14 | Finalizar una sesión con fases omitidas o repetidas manualmente. | Se muestra un resumen coherente sin afirmar que todas las series fueron realizadas. |
| CA-15 | Guardar cuando el almacenamiento no está disponible o no tiene capacidad. | Se informa el fallo y se preservan los datos ya guardados cuando sea posible. |
| CA-16 | Crear un ejercicio en el catálogo y usarlo en dos rutinas con tiempos distintos. | Ambas referencian el ejercicio; editar los tiempos de una no modifica la otra. |
| CA-17 | Cambiar nombre e imagen de un ejercicio del catálogo. | Las rutinas que lo referencian muestran los datos actualizados; una sesión ya iniciada conserva su instantánea. |
| CA-18 | Intentar eliminar un ejercicio referenciado; luego quitarlo de las rutinas y eliminarlo. | La primera eliminación se bloquea y explica; la segunda se permite previa confirmación. |
| CA-19 | Iniciar una rutina válida. | Muestra el primer ejercicio durante 10 s antes de la primera serie; el usuario puede comenzar antes. |
| CA-20 | Cambiar entre español e inglés y reabrir offline. | Interfaz y mensajes en el idioma elegido; se conserva la preferencia y los nombres propios ingresados por el usuario. |
| CA-21 | Regresar de segundo plano después de varias fases o con una pausa voluntaria activa. | Se reconcilia la fase si la sesión sigue disponible; no se emiten sonidos atrasados ni se altera el tiempo restante de una sesión pausada. |
| CA-22 | Recargar o cerrar completamente la aplicación durante una sesión. | Recuperar en estado pausado la fase, el restante y el tiempo activo acumulado del checkpoint; el tiempo cerrado no avanza. Permitir continuar, reiniciar o descartar. No declarar la sesión completada. |
| CA-23 | Duplicar una rutina, modificar sus tiempos y quitar una incorporación. | No se altera la configuración de la original ni se elimina el ejercicio del catálogo. |
| CA-24 | Crear una rutina e incorporar un ejercicio nuevo desde su editor. | Se conserva la edición en curso y el ejercicio queda disponible para reutilizarse. |
| CA-25 | Abrir por primera vez la PWA y completar la inicialización. | El catálogo contiene los 43 ejercicios y aparece la rutina `Circuito intermitente para bajar grasa`, una sola vez, con descripción y frecuencia. Su tarjeta muestra la duración calculada antes de iniciarla. |
| CA-26 | Reabrir o actualizar después de editar o eliminar ejercicios o rutinas iniciales. | Se conservan cambios y eliminaciones; la migración de ejercicios añade solo los 13 IDs declarados y las semillas de rutina no pisan ni recrean rutinas ya procesadas. |
| CA-27 | Cambiar idioma con ejercicios iniciales intactos, renombrados y ejercicios propios. | Solo los nombres iniciales no personalizados cambian de idioma; los identificadores y referencias se conservan, incluidos los ejercicios cuya imagen se editó. |
| CA-28 | Ejecutar offline una rutina con ejercicios iniciales y propios, con y sin imagen. | Se dispone de nombres, recursos locales y sonidos; los ejercicios sin imagen muestran el recurso neutro o presentación equivalente; no se requieren servicios remotos. |
| CA-29 | Simular error durante inicialización y volver a intentar. | Se informa el fallo, no se declara éxito falso y se recupera una inicialización consistente sin duplicados ni pérdida de datos previos. |
| CA-30 | Usar la PWA en una instalación limpia sin cuenta ni acceso al producto VivoRank existente. | Se puede crear una rutina y ejecutar el entrenamiento gratuitamente sin autenticación, backend ni dependencias de VivoRank. |
| CA-31 | Seleccionar una rutina con descripción y frecuencia, duplicarla y editar los metadatos. | La tarjeta muestra duración calculada, descripción y frecuencia; la copia conserva esos datos y las ediciones persisten. |

La tolerancia temporal medible, dispositivos de prueba y pruebas automatizadas del motor se definirán en diseño técnico.

## 12. Decisiones funcionales y criterios complementarios

### 12.1. Decisiones confirmadas por el usuario — 11 de diciembre de 2026

| ID | Decisión | Definición confirmada |
| --- | --- | --- |
| DF-01 | Estructura de entrenamiento | Secuencia ordenada de ejercicios, sin repetición automática del circuito completo. |
| DF-02 | Biblioteca de ejercicios | Catálogo de ejercicios reutilizables en distintas rutinas. |
| DF-03 | Ejecución en segundo plano | Continuar el temporizador cuando la plataforma lo permita. |
| DF-04 | Controles de entrenamiento | Pausar, reanudar, avanzar, retroceder y cancelar. |
| DF-05 | Preparación y audio | Sin preparación inicial; señales sonoras y tick durante el ejercicio. |
| DF-06 | Idioma y apariencia | Español e inglés; tema oscuro premium. |
| DF-07 | Marca y distribución | VivoRank Training, PWA independiente del producto VivoRank existente y gratuita. |
| DF-08 | Biblioteca inicial | Conjunto básico precargado, ampliable y editable por el usuario. |

### 12.2. Criterios complementarios adoptados para implementar el MVP

Las siguientes reglas desarrollan las decisiones funcionales confirmadas y forman parte del baseline de implementación de V1. Se mantienen dentro del alcance acordado:

- Catálogo: nombre e imagen compartidos; tiempos y series específicos de cada incorporación; bloqueo de eliminación mientras existan referencias; instantánea de sesión al iniciar. Selección inicial de 43 ejercicios, política de nombres bilingües, inicialización única y migraciones editoriales aditivas según la sección 2.2.1. No se exigen imágenes de todos los ejercicios ni clasificaciones visibles.
- Segundo plano: reconciliar el tiempo transcurrido sin reproducir seales atrasadas. Si la app se cierra, recuperar pausada desde el checkpoint local y no contar el tiempo cerrado.
- Navegación: avanzar omite el resto de la fase; retroceder reinicia la fase anterior; conservar la pausa al navegar estando pausado; confirmar cancelación.
- Audio: tick cada segundo durante las series, sin tick en los descansos; controles persistentes de sonido y tick por separado; señales diferenciadas de inicio, fin de serie y fin de rutina.
- Idioma: detectar español o inglés del dispositivo al primer uso, con español como alternativa y selector manual persistente.
- Guardado de borradores vacíos no ejecutables, confirmaciones destructivas y resumen final sin historial persistente.
- Repetición: iniciar una sesión nueva desde el comienzo con la instantánea original de la sesión terminada.
- Imágenes del usuario: aceptar JPEG, PNG y WebP; rechazar SVG; limitar cada archivo a 10 MiB.

La persistencia es exclusivamente local. No se incluye exportación/importación en el MVP base; borrar los datos del navegador o reinstalar puede ocasionar pérdida de rutinas e imágenes. Un respaldo manual queda fuera de alcance salvo decisión expresa.

Las ocho definiciones principales quedan cerradas a nivel de alcance. La selección inicial concreta y las reglas complementarias de §12.2 son criterios de implementación adoptados para V1. El stack, el esquema físico y el objetivo del temporizador están definidos en `TECHNICAL-DESIGN.md`; la dirección visual existente se recoge en `DESIGN.md`.

## 13. Entregables y siguiente paso

Con el alcance V1 cerrado:

1. Consultar las referencias UX/UI de `docs/stitch_premium_workout_timer_pwa/` y la adaptación de marca, sin ampliar el alcance funcional.
2. Implementar con el baseline funcional de este documento y las decisiones técnicas de `TECHNICAL-DESIGN.md`; registrar cualquier decisión material nueva que no pueda resolverse con ese contexto.
3. Ejecutar `PLAYBOOK-V1.md` con el orquestador global y el runner real.
4. Validar el MVP contra estos criterios funcionales y los diseños de referencia; registrar como no ejecutadas las verificaciones que requieran hardware no disponible.

Este proyecto también se utilizará como caso real de aceptación del orquestador global de Playbooks. Esa validación es un objetivo del proceso de desarrollo, no una funcionalidad de VivoRank Training. No debe crear dependencias con el producto VivoRank existente ni introducir requisitos de producto artificiales. La pertenencia a la marca VivoRank no implica integración técnica. No se requiere diseñar ni implementar versiones futuras.
