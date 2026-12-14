export const exerciseObjectives = [
  'strength',
  'speed',
  'endurance',
  'mobility',
  'balance',
  'coordination',
] as const

export type ExerciseObjective = typeof exerciseObjectives[number]

export function exerciseObjectiveLabel(objective: ExerciseObjective, locale: 'es' | 'en'): string {
  const labels: Record<ExerciseObjective, { readonly es: string; readonly en: string }> = {
    strength: { es: 'Fuerza', en: 'Strength' },
    speed: { es: 'Velocidad y potencia', en: 'Speed and power' },
    endurance: { es: 'Resistencia', en: 'Endurance' },
    mobility: { es: 'Movilidad y flexibilidad', en: 'Mobility and flexibility' },
    balance: { es: 'Equilibrio', en: 'Balance' },
    coordination: { es: 'Coordinación', en: 'Coordination' },
  }
  return labels[objective][locale]
}
