# Decisiones del dominio V1

Estas decisiones completan el baseline de `FUNCTIONAL-V1.1.md`, `PLAYBOOK-V1.md` y `TECHNICAL-DESIGN.md` para la etapa de dominio. No agregan capacidades fuera de V1.

| Decisión | Motivo |
| --- | --- |
| `position` es un entero desde cero y debe ser único dentro de una rutina. | Coincide con los índices de secuencia usados por TypeScript y evita ambigüedad al ordenar. La interfaz puede mostrar posiciones desde uno. |
| Los nombres de rutina y los nombres propios de ejercicios se guardan como pares `es`/`en`; los ejercicios seed conservan `seedNames` bilingües y pueden tener `customNames` bilingües. Los tiempos solo están en `RoutineEntry`. | Hace que rutinas y ejercicios personalizados se presenten en el idioma activo y mantiene parámetros independientes por incorporación. |
| Todo texto editorial de ejercicios y rutinas —nombre, descripción e indicaciones de incorporación— mantiene valores independientes en español e inglés; los objetivos son identificadores con etiquetas localizadas y la URL de referencia es común a ambos idiomas. | Evita mezclar idiomas en el contenido y mantiene uniformes los datos que no son texto. |
| La sesión recibe su ID y locale como datos de entrada; el dominio no genera IDs, fechas ni lee el idioma del dispositivo. | Mantiene las funciones puras y deterministas. La capa de aplicación puede aportar valores desde sus dependencias. |
| Una sesión copia nombres y parámetros al iniciarse; la capa de aplicación puede aportar bytes de imagen ya cargados, que el dominio copia a la instantánea. | Los cambios posteriores del catálogo o la rutina no deben alterar una ejecución ya iniciada. El dominio conserva un ID opaco y datos binarios, sin cargar Blob, crear URLs ni llamar APIs del navegador. |
| Las duraciones se calculan con enteros seguros de JavaScript; no se añade un máximo de producto arbitrario. | Las entradas siguen expresadas en segundos enteros y el cálculo no pierde precisión en productos o sumas grandes. Valores fuera del rango representable se rechazan. |
| `phaseVisits` conserva cada visita con resultado activo, completado, omitido o cancelado. | Retroceder vuelve a iniciar la fase anterior; el registro distingue ese intento de una fase planificada completada. El resumen cuenta fases de trabajo planificadas completadas una vez, marca omisiones y registra repeticiones completadas por separado. |
| El tiempo restante vive en milisegundos y la pausa recibe el restante calculado por el controlador. | Permite conservar precisión al pausar sin introducir un reloj, timer ni API del navegador en el motor. |
| Las rutinas vacías son válidas como borradores, pero `createTrainingSession` las rechaza. | Mantiene la regla de guardado funcional y evita iniciar una sesión sin trabajo. |
| Vitest corre en Node con un worker de threads para las pruebas de dominio. Testing Library, jsdom y Playwright se añaden como herramientas previstas en el baseline V1; las pruebas de UI y navegador pertenecen a etapas posteriores. | El motor no necesita DOM ni navegador. El entorno restringido bloquea el spawn de procesos (`EPERM`), así que el worker de threads permite ejecutar las pruebas sin elevar permisos. |

Las decisiones de esquema, migraciones, siembra y repositorios están en [PERSISTENCE-DECISIONS.md](PERSISTENCE-DECISIONS.md).

## Decisiones de flujos de interfaz V1

Estas decisiones resuelven detalles reversibles de la etapa de rutinas, biblioteca y preferencias. Se mantienen dentro de `FUNCTIONAL-V1.1.md` y `DESIGN.md`.

| Decisión | Motivo |
| --- | --- |
| El selector de ejercicios usa `/routines/new/exercises` y `/routines/:id/edit/exercises`; el borrador y su línea base viven en memoria mientras se recorren esas rutas. | Permite crear o configurar incorporaciones sin guardar parcialmente la rutina. Guardar es la única operación que persiste el borrador; salir mediante Cancelar confirma si está sucio. |
| Al crear un ejercicio desde el selector, Guardar retorna al mismo selector y abre la configuración de incorporación. La incorporación se agrega al borrador solo al guardar parámetros válidos. | Conserva los cambios previos de la rutina y separa catálogo compartido de parámetros propios de cada inclusión. |
| Una incorporación nueva empieza con 30 s de trabajo, 3 series, 15 s de descanso entre series y 45 s posterior. | Son valores editables tomados del ejemplo de cálculo funcional; no se guardan hasta que el usuario agrega la incorporación. |
| Duplicar agrega el sufijo localizado `— copia` o `— copy`; rutina e incorporaciones reciben UUID nuevos y mantienen sus `exerciseId`. | Hace visible la copia independiente y sigue la regla funcional de compartir el catálogo. |
| La primera presentación de un ejercicio inicial usa su nombre del idioma activo. Guardar la imagen sin renombrar deja `customNames` vacío; al editar un nombre se guardan las versiones en español e inglés. | Respeta la localización y evita que un nombre escrito en un idioma se muestre igual en ambos. |
| Antes de quitar una rutina o ejercicio se usa confirmación explícita. El borrado de ejercicio delega en el repositorio transaccional, que vuelve a comprobar referencias y devuelve las rutinas que lo impiden. | Protege datos locales y conserva la validación contra cambios de referencias concurrentes. |
| Los errores de lectura y escritura se muestran junto al flujo; un borrador de rutina queda en memoria y se puede reintentar tras fallar Guardar. | Evita un mensaje de éxito falso y preserva el trabajo aún abierto. |

La interfaz usa el sistema oscuro y acentos de `DESIGN.md`, con tipografía del sistema y recursos locales. El placeholder neutral solo se muestra como ausencia de imagen y no como demostración deportiva.
