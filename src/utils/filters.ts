import type { BodyPart, DifficultyLevel, Exercise } from '../types/fitness'

export interface ExerciseFilterOptions {
  bodyPart: BodyPart | 'All'
  difficulty: DifficultyLevel | 'All'
  equipmentFreeOnly: boolean
  searchQuery: string
}

export function filterExercises(
  exercises: Exercise[],
  options: ExerciseFilterOptions
): Exercise[] {
  const query = options.searchQuery.trim().toLowerCase()

  return exercises.filter((ex) => {
    if (options.bodyPart !== 'All' && ex.bodyPart !== options.bodyPart) {
      return false
    }
    if (options.difficulty !== 'All' && ex.difficulty !== options.difficulty) {
      return false
    }
    if (options.equipmentFreeOnly && !ex.equipmentFree) {
      return false
    }
    if (query.length > 0) {
      const haystack = [
        ex.name,
        ex.bodyPart,
        ex.difficulty,
        ...ex.targetedMuscles,
        ...ex.equipment,
      ]
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(query)) {
        return false
      }
    }
    return true
  })
}
