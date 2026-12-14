# Registro de implementación y verificación V1

Este registro documenta decisiones reversibles tomadas al completar la PWA, la localización y la revisión de accesibilidad de `VivoRank Training`. El alcance sigue `FUNCTIONAL-V1.1.md`, `TECHNICAL-DESIGN.md` y `DESIGN.md`.

## Decisiones adoptadas

- El manifest usa el nombre **VivoRank Training**, `standalone`, inicio y alcance locales, favicon SVG y símbolos temporales de temporizador en PNG de 192 × 192 y 512 × 512. El icono de 192 × 192 y los metadatos de modo web de Apple sirven la instalación desde Safari en iOS.
- `vite-plugin-pwa` genera el service worker Workbox en modo `prompt`. El precache incluye HTML, JavaScript, CSS, JSON local, manifest, iconos y SVG neutro; los patrones también cubren fuentes y formatos de audio locales por si se agregan al paquete.
- El JSON semilla se emite como recurso local con hash de Vite y Workbox lo precachea. Los diccionarios en español/inglés y el generador de tonos Web Audio están en el JavaScript local precacheado. No se solicitan archivos de audio ni traducciones remotas.
- Workbox solo precachea recursos estáticos. Rutinas, ejercicios propios, imágenes y preferencias continúan en IndexedDB. No se modificó el esquema ni las migraciones Dexie; las actualizaciones no borran ni reconstruyen la base.
- La interfaz muestra preparación, disponibilidad o fallo del uso offline. Un fallo de registro/precache no bloquea las pantallas cuando hay conexión.
- Una versión nueva queda en espera hasta que la persona use el aviso de actualización en una vista segura. Si otra pestaña la activa, esta pestaña también aplaza su recarga hasta salir del entrenamiento/resumen y guardar o cerrar los cambios.
- Las instrucciones de instalación aparecen separadas para Android y Safari en iPhone/iPad. Se explica el menú del navegador y Compartir respectivamente; no se presupone una API de prompt común.
- El idioma se mantiene en diccionarios locales. También se actualizan `lang`, título y descripción del documento; los nombres propios del usuario siguen literales.

## Revisión de accesibilidad

- Navegación por teclado con enlace para saltar al contenido, foco visible y movimiento del foco al área principal tras cambiar de ruta. El chequeo automatizado comprobó esos pasos en el navegador. Los botones compactos y controles de navegación tienen objetivos de 44 px o mayores; campos y acciones principales miden al menos 48 px. El selector de preferencia mantiene una zona de toque de 52 × 44 px.
- Los campos usan etiquetas visibles o asociadas, los grupos de controles tienen nombres en el idioma activo y los estados también se expresan con texto. El reloj usa `role="timer"` y `aria-live="off"`; una región viva separada anuncia la fase o la pausa, sin incorporar el segundo restante.
- Se conserva `viewport-fit=cover` y el espaciado con `safe-area-inset-*`. `prefers-reduced-motion` elimina el movimiento de pulsación y reduce las transiciones.
- Se calcularon razones de contraste con la fórmula de luminancia relativa sRGB de WCAG. El chequeo Playwright mide pares representativos en el DOM: texto principal 17.27:1, texto secundario 8.10:1, enlace de salto 14.82:1, estado offline 12.96:1 y borde del selector 3.67:1. Es una muestra automatizada, no una revisión exhaustiva de todas las pantallas.

| Uso | Primer plano | Fondo | Contraste |
| --- | --- | --- | ---: |
| Texto principal | `#F2F3F7` | `#0E0F13` | 17.27:1 |
| Texto secundario | `#A2A9B5` | `#1C1F26` | 6.97:1 |
| Texto de acción principal | `#171B0B` | `#C8FF00` | 14.82:1 |
| Botón principal al pasar el puntero | `#171B0B` | `#D4FF35` | 15.15:1 |
| Reloj de descanso azul | `#39BCF9` | `#142631` | 7.20:1 |
| Reloj de descanso turquesa | `#2DD4BF` | `#142824` | 8.30:1 |
| Texto de error | `#FFD5D5` | `#2A191D` | 12.53:1 |
| Texto de advertencia | `#FFEBB3` | `#282314` | 13.27:1 |
| Placeholder de campo | `#7B8492` | `#121419` | 4.88:1 |
| Borde de campo/control | `#657080` | `#121419` | 3.67:1 |
| Borde sobre superficie | `#657080` | `#1C1F26` | 3.28:1 |
| Borde de botón secundario | `#657080` | `#20232B` | 3.13:1 |
| Borde de botón secundario con puntero | `#8792A3` | `#282D37` | 4.39:1 |
| Borde de interruptor | `#8590A0` | `#292E38` | 4.21:1 |
| Estado offline | `#DCF5C9` | `#1D291A` | 12.96:1 |

## Chequeos automatizados

- `npm run build`: correcto; Workbox generó el service worker y un precache local de 10 recursos únicos (487.94 KiB).
- `npm run lint`: correcto.
- `npm test`: 9 archivos y 61 pruebas correctos. Se añadió desmontaje de UI entre casos para evitar que el DOM de una prueba filtre alertas a otra.
- `npm run check:offline`: correcto con Edge 158.0.4370.61 en vista móvil emulada contra `vite preview` local. El contexto nuevo no mostró rutinas precargadas; tras preparar online, listó y editó una rutina en offline, la inició, pausó/reanudó y verificó que recargarla no restaura la sesión. Subió una imagen PNG, confirmó que volvió desde IndexedDB tras recarga y la mostró offline. Hubo cero solicitudes externas y cero fallos offline. El chequeo también comprobó teclado/foco, viewport de 390 px sin desbordamiento horizontal, controles con nombre y tamaño accesibles, contraste de los pares de la tabla y `prefers-reduced-motion`. Workbox controló el shell; el seed, JavaScript, CSS, manifest, iconos y placeholder aparecieron en el precache. Las imágenes de usuario se mantuvieron en IndexedDB y no en Cache Storage.
- El manifest disponible offline informó nombre `VivoRank Training`, inicio y alcance `/`, modo `standalone` e iconos PNG declarados de 192 y 512 px. Se verificó la configuración del manifest; la instalación real no se probó.
- `npm run check:offline` requiere `npm run preview -- --host 127.0.0.1 --port 4173`. Chromium administrado por Playwright no estaba instalado y el sandbox bloqueó el spawn; se usó Edge instalado mediante `VIVORANK_TEST_BROWSER_PATH`. El navegador fue lanzado en revisión elevada para completar este chequeo solicitado.

Para repetir el chequeo offline, ejecutar `npm run build`, iniciar `npm run preview -- --host 127.0.0.1` y correr `npm run check:offline`. Si se usa un navegador instalado en vez del Chromium administrado por Playwright, definir `VIVORANK_TEST_BROWSER_PATH` con su ejecutable.

## Verificación pendiente en hardware y navegadores instalados

- La build incluye manifest, iconos y service worker y la pantalla muestra instrucciones para Android y iOS. La instalación real desde Chrome para Android, Safari iOS u otro navegador compatible no se probó.
- No había dispositivos físicos accesibles desde este entorno: `adb` no está disponible y no hay acceso a Safari/iOS en esta estación Windows. No se registraron modelos, versiones, modo pestaña/instalado ni resultados de dispositivo; Android e iOS siguen pendientes para offline, audio, pausa, bloqueo/retorno y actualización.
- Comprobar el sonido físico tras iniciar, la concesión/liberación de Wake Lock y la reconciliación al cambiar de app y volver. Las pruebas de AudioContext falso, Edge de escritorio y reloj simulado no sustituyen esta revisión.
- Revisar foco, regiones vivas y nombres de controles con VoiceOver y TalkBack. La prueba automatizada de teclado y contraste no sustituye lectores de pantalla.
