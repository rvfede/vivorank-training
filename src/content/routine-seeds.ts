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

// 48 × 8 s work + 47 × 24 s rest = 25:12; no rest follows the final station.
export const routineSeeds: readonly Routine[] = [
  {
    id: routineId,
    name: 'Circuito intermitente para bajar grasa',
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
    name: 'Fuerza en Casa: Isometrías y Agarre',
    description: {
      es: 'Fuerza en casa con isometrías, agarre y movimientos controlados de piernas y tren superior. Las indicaciones aparecen durante cada ejercicio. Frecuencia sugerida: 2 días no consecutivos por semana.',
      en: 'At-home strength with isometric holds, grip work, and controlled lower- and upper-body movements. Cues appear during each exercise. Suggested frequency: 2 nonconsecutive days per week.',
    },
    recommendedDaysPerWeek: 2,
    restDayBetweenSessions: true,
    entries: homeStrengthEntries,
  },
]
