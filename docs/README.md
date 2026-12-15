# Catálogo inicial — V1

`exercises-v1.json` contiene los 51 ejercicios del catálogo inicial de VivoRank Training y 14 ejercicios tenísticos añadidos en la revisión 1.5, todos con nombres y descripciones breves en español e inglés. Es un manifiesto de contenido, no una definición del esquema físico de almacenamiento ni un contrato público de API.

- `id`: identidad inicial estable, no derivar del nombre traducido.
- `name.es`, `name.en`: nombres iniciales para ambos idiomas.
- `description.es`, `description.en`: indicaciones generales de ejecución para ambos idiomas. Las indicaciones específicas de una incorporación en una rutina tienen prioridad.
- `editorialGroup`: agrupación editorial de los registros; no exige categorías, filtros ni campos persistentes en el producto.
- `image`: referencia opcional a un recurso local autorizado. Todos los valores son `null` en este paquete. No hay imágenes demostrativas aportadas ni licencias verificadas.

El manifiesto del catálogo no incluye series, tiempos, descansos ni prescripciones personales. La rutina editorial y sus indicaciones específicas se mantienen por separado en `src/content/routine-seeds.ts`; no interpretar las descripciones del catálogo como una recomendación para un usuario particular.

## Recursos visuales

La aplicación usa el placeholder local neutro `public/exercise-placeholder.svg`, no una representación de la técnica de un ejercicio. Nunca se debe mostrar una imagen de referencia como si fuera una fotografía o instrucción de ejecución.

Las imágenes reales son opcionales. Si se incorporan, documentar origen, autor, licencia comercial/distribución y atribución cuando corresponda; incluir los recursos en la aplicación para su uso offline. No extraer las fotos de los mockups ni cargar imágenes de sitios externos sin autorización. No bloquear la V1 por falta de estos recursos.

## Política de inicialización

El documento funcional (§2.2.1, RF-23 a RF-25 y CA-25 a CA-29) es la fuente de verdad. La versión del manifiesto es editorial y no implica una política automática de sincronización ni de actualización del catálogo del usuario.

## Inventario bilingüe

| ID | Español | English | Grupo editorial |
| --- | --- | --- | --- |
| seed-squat | Sentadillas | Squats | lower-body |
| seed-lunge | Estocadas | Lunges | lower-body |
| seed-lateral-lunge | Estocadas laterales | Lateral lunges | lower-body |
| seed-glute-bridge | Puente de glúteos | Glute bridge | lower-body |
| seed-calf-raise | Elevación de talones | Calf raises | lower-body |
| seed-wall-sit | Sentadilla isométrica contra la pared | Wall sit | lower-body |
| seed-push-up | Flexiones | Push-ups | upper-body |
| seed-incline-push-up | Flexiones inclinadas | Incline push-ups | upper-body |
| seed-pull-up | Dominadas | Pull-ups | upper-body |
| seed-band-row | Remo con banda | Resistance band row | upper-body |
| seed-shoulder-press | Press de hombros | Shoulder press | upper-body |
| seed-biceps-curl | Curl de bíceps | Biceps curls | upper-body |
| seed-front-plank | Plancha frontal | Front plank | core |
| seed-side-plank | Plancha lateral | Side plank | core |
| seed-crunch | Abdominales (crunch) | Crunches | core |
| seed-dead-bug | Dead bug | Dead bug | core |
| seed-bird-dog | Bird dog | Bird dog | core |
| seed-mountain-climber | Escaladores | Mountain climbers | core |
| seed-jumping-jack | Jumping jacks | Jumping jacks | cardio-agility |
| seed-burpee | Burpees | Burpees | cardio-agility |
| seed-lateral-hop | Saltos laterales | Lateral hops | cardio-agility |
| seed-lateral-shuffle | Desplazamientos laterales | Lateral shuffles | cardio-agility |
| seed-high-knees | Skipping (rodillas altas) | High knees | cardio-agility |
| seed-jump-rope | Salto de cuerda | Jump rope | cardio-agility |
| seed-trunk-rotation | Rotación de tronco | Trunk rotations | mobility |
| seed-hip-mobility | Movilidad de cadera | Hip mobility | mobility |
| seed-shoulder-mobility | Movilidad de hombros | Shoulder mobility | mobility |
| seed-ankle-mobility | Movilidad de tobillos | Ankle mobility | mobility |
| seed-cat-cow | Gato-vaca | Cat-cow | mobility |
| seed-hip-flexor-stretch | Estiramiento de flexores de cadera | Hip flexor stretch | mobility |
| seed-jump-clap | Salto y aplauso | Jump and clap | cardio-agility |
| seed-barbell-snatch | Arranque con barra | Barbell snatch | cardio-agility |
| seed-dumbbell-vitalization | Vitalización con mancuerna | Dumbbell vitalization | cardio-agility |
| seed-bench-press | Press de banca | Bench press | upper-body |
| seed-swiss-ball-push-up | Flexiones con apoyo en pelota suiza | Swiss-ball push-ups | upper-body |
| seed-swiss-ball-upright-row | Remo erguido con pelota suiza | Swiss-ball upright row | upper-body |
| seed-cable-row | Remo en polea | Cable row | upper-body |
| seed-inverted-row | Remo invertido | Inverted row | upper-body |
| seed-deadlift | Peso muerto | Deadlift | lower-body |
| seed-lateral-step-up | Subida lateral al banco | Lateral bench step-up | lower-body |
| seed-single-leg-leg-press | Prensa a una pierna | Single-leg leg press | lower-body |
| seed-back-extension | Extensiones lumbares | Back extensions | core |
| seed-agility-ladder | Pasos en escalera de coordinación | Agility ladder footwork | cardio-agility |
| seed-inverted-plank | Plancha invertida | Reverse plank | core |
| seed-horse-stance | Postura del caballo | Horse stance | lower-body |
| seed-isometric-bottom-push-up | Flexión isométrica abajo | Bottom-position push-up hold | upper-body |
| seed-pinch-grip | Agarre en pinza | Pinch grip | upper-body |
| seed-elevated-heel-glute-bridge | Puente de glúteos con talones elevados | Elevated-heel glute bridge | lower-body |
| seed-dead-hang | Suspensión pasiva en barra | Passive bar hang | upper-body |
| seed-single-leg-calf-raise | Elevación unilateral de talón | Single-leg calf raise | lower-body |
| seed-isometric-biceps-curl | Curl isométrico de bíceps | Isometric biceps curl | upper-body |
| seed-tennis-shadow-forehand | Sombra de derecha | Shadow forehand | cardio-agility |
| seed-tennis-hop-split-step | Salto y split step alternado | Alternating hop and split step | cardio-agility |
| seed-tennis-shadow-backhand | Sombra de revés | Shadow backhand | cardio-agility |
| seed-tennis-forehand-volley-shadow | Volea de derecha en sombra | Shadow forehand volley | cardio-agility |
| seed-tennis-double-split-step | Doble split step | Double split step | cardio-agility |
| seed-tennis-backhand-volley-shadow | Volea de revés en sombra | Shadow backhand volley | cardio-agility |
| seed-russian-twist | Giros rusos | Russian twists | core |
| seed-tennis-crossover-step | Pasos cruzados | Crossover steps | cardio-agility |
| seed-tennis-shadow-backhand-slice | Sombra de revés cortado | Shadow backhand slice | cardio-agility |
| seed-push-up-shoulder-tap | Toques de hombro en plancha alta | High-plank shoulder taps | core |
| seed-tennis-split-step-crossover | Split step y paso cruzado | Split step and crossover | cardio-agility |
| seed-tennis-forehand-single-leg-balance | Sombra de derecha en equilibrio a una pierna | Single-leg forehand shadow | cardio-agility |
| seed-tennis-backhand-single-leg-balance | Sombra de revés en equilibrio a una pierna | Single-leg backhand shadow | cardio-agility |
| seed-knee-to-shoulder-crunch | Crunch de rodillas al hombro | Knee-to-shoulder crunch | core |
