import type { Routine, RoutineEntry } from '../domain/model'

const routineId = 'seed-intermittent-fat-loss'
const warmupStations = [
  'seed-crunch',
  'seed-back-extension',
  'seed-hip-mobility',
  'seed-dead-bug',
  'seed-trunk-rotation',
  'seed-bird-dog',
  'seed-cat-cow',
] as const

const earlyDynamicStations = [
  'seed-lateral-shuffle',
  'seed-agility-ladder',
  'seed-mountain-climber',
] as const
const middleDynamicStations = [
  'seed-lateral-shuffle',
  'seed-mountain-climber',
  'seed-agility-ladder',
] as const
const finalDynamicStations = [
  'seed-mountain-climber',
  'seed-lateral-shuffle',
  'seed-agility-ladder',
] as const
const strengthStations = [
  'seed-squat',
  'seed-incline-push-up',
  'seed-band-row',
  'seed-squat',
  'seed-incline-push-up',
  'seed-band-row',
  'seed-squat',
  'seed-incline-push-up',
  'seed-band-row',
  'seed-squat',
  'seed-incline-push-up',
  'seed-band-row',
] as const

function makeEntry(
  index: number,
  exerciseId: string,
  workSeconds: number,
  restAfterSeconds: number,
): RoutineEntry {
  return {
    id: `${routineId}-entry-${String(index + 1).padStart(2, '0')}`,
    exerciseId,
    position: index,
    workSeconds,
    setCount: 1,
    restBetweenSetsSeconds: 0,
    restAfterSeconds,
  }
}

const warmupExerciseIds = Array.from({ length: 2 }, () => warmupStations).flat()
const warmupLongRestAfter = new Set([5, 11])
// 14 × 10 s work + 11 × 20 s rest + 2 × 30 s rest = 7:00.
const warmupEntries = warmupExerciseIds.map((exerciseId, index) =>
  makeEntry(
    index,
    exerciseId,
    10,
    index === warmupExerciseIds.length - 1 ? 0 : warmupLongRestAfter.has(index) ? 30 : 20,
  ),
)

const mainExerciseIds: string[] = []
for (let round = 0; round < 12; round += 1) {
  const dynamicStations = round < 4
    ? earlyDynamicStations
    : round < 8
      ? middleDynamicStations
      : finalDynamicStations
  mainExerciseIds.push(...dynamicStations, strengthStations[round]!)
}

const mainEntries = mainExerciseIds.map((exerciseId, index) =>
  makeEntry(
    warmupEntries.length + index,
    exerciseId,
    8,
    index === mainExerciseIds.length - 1 ? 0 : 24,
  ),
)

const homeStrengthRoutineId = 'seed-home-strength-isometrics-grip'
const homeStrengthEntryDefinitions: readonly Omit<RoutineEntry, 'id' | 'position'>[] = [
  {
    exerciseId: 'seed-inverted-plank',
    workSeconds: 20,
    setCount: 3,
    restBetweenSetsSeconds: 60,
    restAfterSeconds: 60,
    instructions: {
      es: 'Sostené 15–20 s con la cadera elevada y el cuerpo alineado; empujá el suelo y respirá. Si cuesta, doblá las rodillas. Progresá gradualmente hasta 45 s. Evitá ante dolor o inestabilidad de hombro, lesión de muñeca o cirugía reciente de brazos.',
      en: 'Hold for 15–20 s with hips raised and body aligned; push the floor away and keep breathing. Bend your knees to make it easier. Gradually progress to 45 s. Avoid with shoulder pain or instability, a wrist injury, or recent arm surgery.',
    },
  },
  {
    exerciseId: 'seed-horse-stance',
    workSeconds: 30,
    setCount: 3,
    restBetweenSetsSeconds: 60,
    restAfterSeconds: 60,
    instructions: {
      es: 'Sostené 20–30 s con los pies algo más abiertos que los hombros. Bajá solo mientras mantengas el tronco erguido y las rodillas alineadas con los pies; respirá. Progresá hasta 60 s. Consultá antes ante lesión aguda o artrosis dolorosa de rodilla o presión alta descontrolada.',
      en: 'Hold for 20–30 s with feet slightly wider than shoulder-width. Lower only as far as you can keep your torso upright and knees aligned with your feet; keep breathing. Progress to 60 s. Seek guidance first with an acute knee injury, painful osteoarthritis, or uncontrolled high blood pressure.',
    },
  },
  {
    exerciseId: 'seed-isometric-bottom-push-up',
    workSeconds: 15,
    setCount: 3,
    restBetweenSetsSeconds: 60,
    restAfterSeconds: 60,
    instructions: {
      es: 'Sostené 10–15 s con el pecho cerca del suelo, cuerpo alineado y codos a unos 45°; respirá. Podés apoyar las rodillas. Progresá hasta 30 s. Evitá ante lesión del manguito rotador, dolor de muñeca, túnel carpiano o presión alta descontrolada.',
      en: 'Hold for 10–15 s with your chest near the floor, body aligned, and elbows at about 45°; keep breathing. You may rest your knees on the floor. Progress to 30 s. Avoid with a rotator cuff injury, wrist pain, carpal tunnel syndrome, or uncontrolled high blood pressure.',
    },
  },
  {
    exerciseId: 'seed-pinch-grip',
    workSeconds: 45,
    setCount: 3,
    restBetweenSetsSeconds: 60,
    restAfterSeconds: 60,
    instructions: {
      es: 'Bloque de 45 s: sostené un objeto plano y estable 15–20 s por mano, cambiando de lado dentro del bloque. No apoyes la palma; mantené la muñeca recta. Descansá 60 s al completar ambas manos. Evitá ante tendinitis de muñeca, artrosis de manos, dedo en gatillo o túnel carpiano.',
      en: '45 s block: hold a flat, stable object for 15–20 s per hand, switching sides within the block. Keep your palm off the object and wrist straight. Rest 60 s after both hands. Avoid with wrist tendinitis, hand osteoarthritis, trigger finger, or carpal tunnel syndrome.',
    },
  },
  {
    exerciseId: 'seed-elevated-heel-glute-bridge',
    workSeconds: 60,
    setCount: 3,
    restBetweenSetsSeconds: 60,
    restAfterSeconds: 60,
    instructions: {
      es: 'Completá 10–15 repeticiones controladas, sosteniendo 2 s arriba y bajando despacio. El bloque de 60 s es una referencia: si completás las repeticiones antes, pasá al descanso. Usá una superficie firme. Consultá antes ante dolor lumbar agudo, lesión reciente de isquiotibiales o crisis de hernia de disco.',
      en: 'Complete 10–15 controlled reps, holding 2 s at the top and lowering slowly. The 60 s block is a guide: move to rest once you finish the reps. Use a stable surface. Seek guidance first with acute lower-back pain, a recent hamstring injury, or a flare-up of a herniated disc.',
    },
  },
  {
    exerciseId: 'seed-dead-hang',
    workSeconds: 20,
    setCount: 3,
    restBetweenSetsSeconds: 90,
    restAfterSeconds: 60,
    instructions: {
      es: 'Sostené 15–20 s en una barra bien fijada, sin balancearte y respirando. Bajá antes de que se abra el agarre; podés apoyar parcialmente los pies en una silla. Evitá ante inestabilidad o luxación de hombro, lesión del manguito rotador, cirugía reciente de brazos o tendinitis aguda de codo.',
      en: 'Hang for 15–20 s from a securely fixed bar, without swinging and while breathing. Get down before your grip opens; you may partly support your feet on a chair. Avoid with shoulder instability or dislocation, a rotator cuff injury, recent arm surgery, or acute elbow tendinitis.',
    },
  },
  {
    exerciseId: 'seed-single-leg-calf-raise',
    workSeconds: 120,
    setCount: 3,
    restBetweenSetsSeconds: 60,
    restAfterSeconds: 60,
    instructions: {
      es: 'Bloque aproximado de 120 s para ambas piernas: completá 15–20 repeticiones por lado, bajando despacio y sosteniendo 1–2 s arriba. Cambiá de pierna dentro del bloque y descansá 60 s al completarlo. Empezá con ambas piernas si hace falta. Evitá ante lesión aguda o ruptura reciente de Aquiles, fascitis plantar en crisis o esguince reciente de tobillo.',
      en: 'Approximate 120 s block for both legs: complete 15–20 reps per side, lowering slowly and holding 1–2 s at the top. Switch legs within the block and rest 60 s after it. Start with both legs if needed. Avoid with acute Achilles tendinitis or recent rupture, a plantar fasciitis flare-up, or a recent ankle sprain.',
    },
  },
  {
    exerciseId: 'seed-isometric-biceps-curl',
    workSeconds: 30,
    setCount: 3,
    restBetweenSetsSeconds: 60,
    restAfterSeconds: 0,
    instructions: {
      es: 'Sostené 20–30 s con los codos junto al tronco y a 90°, muñecas alineadas y hombros bajos. Usá una carga liviana o una toalla; respirá sin inclinar el cuerpo. Progresá hasta 45 s. Evitá ante tendinitis de bíceps, dolor agudo o lesión reciente de codo o presión alta descontrolada.',
      en: 'Hold for 20–30 s with elbows by your sides at 90°, wrists aligned, and shoulders relaxed. Use a light load or a towel; keep breathing without leaning back. Progress to 45 s. Avoid with biceps tendinitis, acute pain or recent elbow injury, or uncontrolled high blood pressure.',
    },
  },
]

const homeStrengthEntries: RoutineEntry[] = homeStrengthEntryDefinitions.map((entry, index) => ({
  ...entry,
  id: `${homeStrengthRoutineId}-entry-${String(index + 1).padStart(2, '0')}`,
  position: index,
}))

const tennisRoutineId = 'seed-tennis-conditioning-30-second-circuit'

interface TennisRoutineEntryDefinition {
  readonly exerciseId: string
  readonly instructions: NonNullable<RoutineEntry['instructions']>
  readonly restAfterSeconds?: number
}

const tennisEntryDefinitions: readonly TennisRoutineEntryDefinition[] = [
  {
    exerciseId: 'seed-tennis-shadow-forehand',
    instructions: {
      es: 'Ronda 1/5. Usá una raqueta; alterná las posturas abierta, semiabierta y neutra. Hacé split step entre golpes y recuperá la base.',
      en: 'Round 1/5. Use one racquet; alternate open, semi-open, and neutral stances. Split step between strokes and recover to your base.',
    },
  },
  {
    exerciseId: 'seed-tennis-hop-split-step',
    instructions: {
      es: 'Ronda 1/5. Alterná el impulso sobre la pierna derecha y la izquierda y enlazá cada salto con un split step de base amplia.',
      en: 'Round 1/5. Alternate hopping from the right and left leg, linking each hop with a split step and wide base.',
    },
  },
  {
    exerciseId: 'seed-tennis-shadow-backhand',
    instructions: {
      es: 'Ronda 1/5. Usá una raqueta; alterná las posturas abierta, semiabierta y neutra. Hacé split step y recuperá la base entre golpes.',
      en: 'Round 1/5. Use one racquet; alternate open, semi-open, and neutral stances. Split step and recover to your base between strokes.',
    },
  },
  {
    exerciseId: 'seed-push-up',
    instructions: {
      es: 'Ronda 1/5. Colocá las manos aproximadamente al ancho de hombros. Mantené el cuerpo alineado y empujá el suelo con energía.',
      en: 'Round 1/5. Place your hands about shoulder-width apart. Keep your body aligned and push the floor away with intent.',
    },
  },
  {
    exerciseId: 'seed-high-knees',
    restAfterSeconds: 30,
    instructions: {
      es: 'Ronda 1/5. Corré en el lugar, elevá las rodillas cerca de la cintura y acompañá con los brazos. Al terminar, descansá 30 s.',
      en: 'Round 1/5. Run in place, lifting your knees toward waist height and pumping your arms. Rest for 30 s when the round ends.',
    },
  },
  {
    exerciseId: 'seed-tennis-forehand-volley-shadow',
    instructions: {
      es: 'Ronda 2/5. Usá una raqueta y un swing compacto. Hacé split step, avanzá hacia la volea imaginaria y recuperá.',
      en: 'Round 2/5. Use one racquet and a compact swing. Split step, move through the imagined volley, and recover.',
    },
  },
  {
    exerciseId: 'seed-tennis-double-split-step',
    instructions: {
      es: 'Ronda 2/5. Empezá con los pies juntos, hacé el doble split step y volvé a la posición inicial.',
      en: 'Round 2/5. Start with your feet together, perform the double split step, and return to your starting position.',
    },
  },
  {
    exerciseId: 'seed-tennis-backhand-volley-shadow',
    instructions: {
      es: 'Ronda 2/5. Usá una raqueta y un swing compacto. Alterná voleas altas, medias y bajas; hacé split step y recuperá.',
      en: 'Round 2/5. Use one racquet and a compact swing. Alternate high, medium, and low volleys; split step and recover.',
    },
  },
  {
    exerciseId: 'seed-lateral-shuffle',
    instructions: {
      es: 'Ronda 2/5. Desplazate de lado a lado con el cuerpo equilibrado y empujá con fuerza al cambiar de dirección.',
      en: 'Round 2/5. Shuffle side to side with a balanced body and push off firmly as you change direction.',
    },
  },
  {
    exerciseId: 'seed-russian-twist',
    restAfterSeconds: 30,
    instructions: {
      es: 'Ronda 2/5. Rotá el torso de lado a lado con los pies elevados; apoyalos en el suelo para bajar la dificultad. Al terminar, descansá 30 s.',
      en: 'Round 2/5. Rotate your torso from side to side with your feet raised; place them on the floor to make it easier. Rest for 30 s when the round ends.',
    },
  },
  {
    exerciseId: 'seed-tennis-shadow-forehand',
    instructions: {
      es: 'Ronda 3/5. Usá una raqueta; alterná las posturas y coordiná la rotación del tronco con el golpe. Hacé split step y recuperá.',
      en: 'Round 3/5. Use one racquet; alternate stances and coordinate your torso rotation with the stroke. Split step and recover.',
    },
  },
  {
    exerciseId: 'seed-tennis-crossover-step',
    instructions: {
      es: 'Ronda 3/5. Hacé pasos cruzados en el lugar. Mantenete bajo, impulsate desde la pierna exterior y cuidá el equilibrio.',
      en: 'Round 3/5. Do crossover steps in place. Stay low, push off the outside leg, and maintain your balance.',
    },
  },
  {
    exerciseId: 'seed-tennis-shadow-backhand-slice',
    instructions: {
      es: 'Ronda 3/5. Usá una raqueta, hacé split step e iniciá temprano la rotación del tronco. Mantené el equilibrio durante el revés cortado.',
      en: 'Round 3/5. Use a racquet, split step, and begin your torso coil early. Stay balanced through the backhand slice.',
    },
  },
  {
    exerciseId: 'seed-push-up-shoulder-tap',
    instructions: {
      es: 'Ronda 3/5. Desde la plancha alta, tocá el hombro contrario alternando las manos. Mantené una línea recta entre espalda y piernas.',
      en: 'Round 3/5. From a high plank, tap the opposite shoulder with alternating hands. Keep a straight line through your back and legs.',
    },
  },
  {
    exerciseId: 'seed-front-plank',
    restAfterSeconds: 30,
    instructions: {
      es: 'Ronda 3/5. Contraé la zona media y mantené el cuerpo alineado; evitá subir o dejar caer la cadera. Al terminar, descansá 30 s.',
      en: 'Round 3/5. Brace your core and keep your body aligned; do not raise or drop your hips. Rest for 30 s when the round ends.',
    },
  },
  {
    exerciseId: 'seed-tennis-forehand-volley-shadow',
    instructions: {
      es: 'Ronda 4/5. Probá con dos raquetas; usá una si pesan demasiado o cuesta sujetarlas. Mantené el swing compacto y los pies activos.',
      en: 'Round 4/5. Try two racquets; use one if they feel too heavy or are hard to grip. Keep the swing compact and your feet active.',
    },
  },
  {
    exerciseId: 'seed-tennis-split-step-crossover',
    instructions: {
      es: 'Ronda 4/5. Hacé un split step y luego un paso cruzado; alterná qué pierna pasa adelante y cuál queda atrás.',
      en: 'Round 4/5. Perform a split step followed by a crossover; alternate which leg crosses in front and which goes behind.',
    },
  },
  {
    exerciseId: 'seed-tennis-backhand-volley-shadow',
    instructions: {
      es: 'Ronda 4/5. Probá con dos raquetas; usá una si pesan demasiado o cuesta sujetarlas. Mantené el swing compacto y los pies activos.',
      en: 'Round 4/5. Try two racquets; use one if they feel too heavy or are hard to grip. Keep the swing compact and your feet active.',
    },
  },
  {
    exerciseId: 'seed-push-up',
    instructions: {
      es: 'Ronda 4/5. Abrí las manos más que en la flexión anterior. Bajá y subí manteniendo el cuerpo alineado; completá repeticiones con buena técnica.',
      en: 'Round 4/5. Place your hands wider than for the earlier push-ups. Lower and rise with your body aligned; keep each rep controlled.',
    },
  },
  {
    exerciseId: 'seed-crunch',
    restAfterSeconds: 30,
    instructions: {
      es: 'Ronda 4/5. Elevá apenas el torso para contraer los abdominales y volvé al suelo sin tirar del cuello. Al terminar, descansá 30 s.',
      en: 'Round 4/5. Lift your torso slightly to contract your abs, then lower without pulling on your neck. Rest for 30 s when the round ends.',
    },
  },
  {
    exerciseId: 'seed-tennis-forehand-single-leg-balance',
    instructions: {
      es: 'Ronda 5/5. Para una persona diestra: 15 s sobre la pierna izquierda adelantada y 15 s sobre la derecha atrasada. Invertí las piernas si jugás con la izquierda.',
      en: 'Round 5/5. For a right-handed player: 15 s on the left front leg, then 15 s on the right back leg. Reverse the legs if you play left-handed.',
    },
  },
  {
    exerciseId: 'seed-tennis-double-split-step',
    instructions: {
      es: 'Ronda 5/5. Mantené una base amplia, hacé el doble split step con energía y volvé a la posición inicial.',
      en: 'Round 5/5. Keep a wide base, perform the double split step explosively, and return to your starting position.',
    },
  },
  {
    exerciseId: 'seed-tennis-backhand-single-leg-balance',
    instructions: {
      es: 'Ronda 5/5. Sombreá el revés 15 s sobre la pierna izquierda y 15 s sobre la derecha. Podés usar revés a una o dos manos.',
      en: 'Round 5/5. Shadow the backhand for 15 s on the left leg and 15 s on the right. Use a one- or two-handed backhand.',
    },
  },
  {
    exerciseId: 'seed-tennis-hop-split-step',
    instructions: {
      es: 'Ronda 5/5. Alterná el salto sobre la pierna derecha y la izquierda y mantené una base amplia al entrar en el split step.',
      en: 'Round 5/5. Alternate hopping from the right and left leg, keeping a wide base as you enter the split step.',
    },
  },
  {
    exerciseId: 'seed-knee-to-shoulder-crunch',
    instructions: {
      es: 'Ronda 5/5. Empezá con el cuerpo extendido y las piernas elevadas; acercá las rodillas a los hombros y volvé a extenderte.',
      en: 'Round 5/5. Start with your body extended and legs raised; bring your knees toward your shoulders, then extend again.',
    },
  },
  {
    exerciseId: 'seed-push-up',
    instructions: {
      es: 'Ronda 5/5. Colocá las manos aproximadamente al ancho de hombros. Mantené el cuerpo alineado y completá repeticiones con buena técnica.',
      en: 'Round 5/5. Place your hands about shoulder-width apart. Keep your body aligned and complete controlled reps.',
    },
  },
]

const tennisEntries: RoutineEntry[] = tennisEntryDefinitions.map((entry, index) => ({
  id: `${tennisRoutineId}-entry-${String(index + 1).padStart(2, '0')}`,
  exerciseId: entry.exerciseId,
  position: index,
  instructions: entry.instructions,
  workSeconds: 30,
  setCount: 1,
  restBetweenSetsSeconds: 0,
  restAfterSeconds: entry.restAfterSeconds ?? 0,
}))

// 48 × 8 s work + 47 × 24 s rest = 25:12; no rest follows the final station.
export const routineSeeds: readonly Routine[] = [
  {
    id: routineId,
    name: { es: 'Circuito intermitente para bajar grasa', en: 'Intermittent fat-loss circuit' },
    description: {
      es: 'Calentamiento de zona media y movilidad de 7 min; luego, 12 vueltas de tres estaciones dinámicas y una de fuerza. Trabajo de 8 s y pausa de 24 s. Sin pliometría.',
      en: '7-minute core and mobility warm-up, followed by 12 rounds of three dynamic stations and one strength station. Work for 8 s and rest for 24 s. No plyometrics.',
    },
    recommendedDaysPerWeek: 2,
    restDayBetweenSessions: true,
    entries: [...warmupEntries, ...mainEntries],
  },
  {
    id: homeStrengthRoutineId,
    name: { es: 'Fuerza en Casa: Isometrías y Agarre', en: 'At-Home Strength: Isometrics and Grip' },
    description: {
      es: 'Fuerza en casa con isometrías, agarre y movimientos controlados de piernas y tren superior. Las indicaciones aparecen durante cada ejercicio. Frecuencia sugerida: 2 días no consecutivos por semana.',
      en: 'At-home strength with isometric holds, grip work, and controlled lower- and upper-body movements. Cues appear during each exercise. Suggested frequency: 2 nonconsecutive days per week.',
    },
    recommendedDaysPerWeek: 2,
    restDayBetweenSessions: true,
    entries: homeStrengthEntries,
  },
  {
    id: tennisRoutineId,
    name: { es: 'Entrenamiento en casa para Jugadores de Tenis', en: 'At-Home Training for Tennis Players' },
    referenceUrl: 'https://www.youtube.com/watch?v=-QSS3RAlslM',
    description: {
      es: 'Circuito de acondicionamiento para tenis con 26 intervalos de 30 s en cinco rondas. No hay pausas entre ejercicios; descansá 30 s entre las rondas 1–4. El video permite empezar con 2–3 rondas o parar tras la tercera o cuarta. Para sincronizar el timer, iniciá esta rutina cuando el video marque 00:20: los 10 s de preparación de la app llevan al primer ejercicio en 00:30.',
      en: 'Tennis conditioning circuit with 26 thirty-second intervals across five rounds. There are no rests between exercises; rest 30 s between rounds 1–4. The video allows you to start with 2–3 rounds or stop after round three or four. To sync the timer, start this routine when the video shows 00:20: the app’s 10-second preparation leads into the first exercise at 00:30.',
    },
    entries: tennisEntries,
  },
]
