import { EXERCISES } from '../data/exercises'
import type {
  BodyPart,
  DayOfWeek,
  DifficultyLevel,
  EquipmentOption,
  Exercise,
  FitnessGoal,
  PlannedExercise,
  UserProfile,
  WorkoutDay,
} from '../types/fitness'

export const DAYS_OF_WEEK: DayOfWeek[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]

interface SplitTemplate {
  title: string
  focus: BodyPart[]
}

const SPLIT_PRESETS: Record<number, SplitTemplate[]> = {
  1: [{ title: 'Full Body Foundation', focus: ['Full Body', 'Abs and Core'] }],
  2: [
    { title: 'Upper Body Push & Pull', focus: ['Chest', 'Back', 'Shoulders'] },
    { title: 'Lower Body & Core', focus: ['Quads', 'Glutes', 'Hamstrings', 'Abs and Core'] },
  ],
  3: [
    { title: 'Push (Chest, Shoulders, Triceps)', focus: ['Chest', 'Shoulders', 'Triceps'] },
    { title: 'Pull & Core (Back, Biceps, Abs)', focus: ['Back', 'Biceps', 'Forearms', 'Abs and Core'] },
    { title: 'Legs & Glutes', focus: ['Quads', 'Hamstrings', 'Glutes', 'Calves'] },
  ],
  4: [
    { title: 'Chest & Triceps', focus: ['Chest', 'Triceps'] },
    { title: 'Back, Biceps & Forearms', focus: ['Back', 'Biceps', 'Forearms'] },
    { title: 'Lower Body Power', focus: ['Quads', 'Hamstrings', 'Glutes', 'Calves'] },
    { title: 'Shoulders, Core & Full Body', focus: ['Shoulders', 'Abs and Core', 'Full Body'] },
  ],
  5: [
    { title: 'Chest & Triceps', focus: ['Chest', 'Triceps'] },
    { title: 'Back & Biceps', focus: ['Back', 'Biceps'] },
    { title: 'Legs (Quads, Hamstrings, Calves)', focus: ['Quads', 'Hamstrings', 'Calves'] },
    { title: 'Shoulders & Abs', focus: ['Shoulders', 'Abs and Core'] },
    { title: 'Full Body & Glutes', focus: ['Full Body', 'Glutes'] },
  ],
  6: [
    { title: 'Chest & Triceps', focus: ['Chest', 'Triceps'] },
    { title: 'Back & Biceps', focus: ['Back', 'Biceps'] },
    { title: 'Legs (Quads, Hamstrings, Glutes)', focus: ['Quads', 'Hamstrings', 'Glutes'] },
    { title: 'Shoulders & Abs', focus: ['Shoulders', 'Abs and Core'] },
    { title: 'Full Body Conditioning', focus: ['Full Body', 'Calves'] },
    { title: 'Calisthenics Skill & Grip', focus: ['Chest', 'Back', 'Forearms', 'Abs and Core'] },
  ],
  7: [
    { title: 'Chest & Triceps', focus: ['Chest', 'Triceps'] },
    { title: 'Back & Biceps', focus: ['Back', 'Biceps'] },
    { title: 'Legs', focus: ['Quads', 'Hamstrings', 'Calves'] },
    { title: 'Shoulders & Abs', focus: ['Shoulders', 'Abs and Core'] },
    { title: 'Full Body', focus: ['Full Body'] },
    { title: 'Calisthenics & Glutes', focus: ['Glutes', 'Forearms', 'Abs and Core'] },
    { title: 'Active Core & Mobility', focus: ['Abs and Core', 'Shoulders'] },
  ],
}

function isExerciseAllowedByEquipment(
  ex: Exercise,
  userEquipment: EquipmentOption[]
): boolean {
  if (ex.equipmentFree) return true
  const eqText = ex.equipment.join(' ').toLowerCase()
  return userEquipment.some((item) => {
    if (item === 'No Equipment') return false
    if (item === 'Chair / Couch') return eqText.includes('chair') || eqText.includes('couch') || eqText.includes('table')
    if (item === 'Pull-up Bar') return eqText.includes('bar')
    if (item === 'Backpack / Towel') return eqText.includes('backpack') || eqText.includes('towel')
    if (item === 'Resistance Band') return eqText.includes('band')
    return false
  })
}

function difficultyRank(level: DifficultyLevel): number {
  if (level === 'Beginner') return 1
  if (level === 'Intermediate') return 2
  return 3
}

function scoreExerciseForProfile(
  ex: Exercise,
  level: DifficultyLevel,
  goal: FitnessGoal
): number {
  let score = 0
  const diffDelta = Math.abs(difficultyRank(ex.difficulty) - difficultyRank(level))
  if (diffDelta === 0) score += 10
  else if (diffDelta === 1) score += 5
  else score += 1

  if (ex.equipmentFree) score += 2
  if (goal === 'Lose Fat' && ex.bodyPart === 'Full Body') score += 4
  if (goal === 'Improve Mobility & Core' && ex.bodyPart === 'Abs and Core') score += 4
  if (goal === 'Master Calisthenics' && (ex.demoMotion === 'pushup' || ex.demoMotion === 'pull' || ex.demoMotion === 'plank')) {
    score += 3
  }
  return score
}

export function getTargetExerciseCount(durationMinutes: number): number {
  if (durationMinutes <= 20) return 3
  if (durationMinutes <= 35) return 4
  if (durationMinutes <= 50) return 5
  return 6
}

export function generateWeeklyPlan(
  profile: UserProfile,
  catalog: Exercise[] = EXERCISES
): WorkoutDay[] {
  const activeDays = DAYS_OF_WEEK.filter((d) => profile.availableDays.includes(d))
  const templateList =
    activeDays.length > 0
      ? SPLIT_PRESETS[Math.min(7, activeDays.length)] ?? SPLIT_PRESETS[5]
      : []

  const availableExercises = catalog.filter((ex) =>
    isExerciseAllowedByEquipment(ex, profile.equipment)
  )
  const targetCount = getTargetExerciseCount(profile.workoutDurationMinutes)

  let templateIdx = 0

  return DAYS_OF_WEEK.map((day) => {
    if (!activeDays.includes(day)) {
      return {
        day,
        title: 'Rest & Recovery',
        focus: [],
        isRestDay: true,
        completed: false,
        durationMinutes: 0,
        exercises: [],
        notes: 'Light stretching, hydration, and active recovery walk.',
      }
    }

    const template = templateList[templateIdx % templateList.length]
    templateIdx += 1

    const matching = availableExercises
      .filter((ex) => template.focus.includes(ex.bodyPart))
      .sort(
        (a, b) =>
          scoreExerciseForProfile(b, profile.fitnessLevel, profile.fitnessGoal) -
          scoreExerciseForProfile(a, profile.fitnessLevel, profile.fitnessGoal)
      )

    // Interleave across focus body parts so a multi-muscle day covers each part
    const picked: Exercise[] = []
    const usedIds = new Set<string>()
    let round = 0
    while (picked.length < targetCount && round < 5) {
      for (const part of template.focus) {
        if (picked.length >= targetCount) break
        const candidate = matching.find(
          (ex) => ex.bodyPart === part && !usedIds.has(ex.id)
        )
        if (candidate) {
          usedIds.add(candidate.id)
          picked.push(candidate)
        }
      }
      round += 1
    }

    // Backfill if still below targetCount
    for (const ex of matching) {
      if (picked.length >= targetCount) break
      if (!usedIds.has(ex.id)) {
        usedIds.add(ex.id)
        picked.push(ex)
      }
    }

    const plannedExercises: PlannedExercise[] = picked.map((ex) => ({
      exerciseId: ex.id,
      completed: false,
    }))

    const estimatedDuration =
      picked.reduce((acc, ex) => acc + ex.estimatedMinutes, 0) ||
      profile.workoutDurationMinutes

    return {
      day,
      title: template.title,
      focus: template.focus,
      isRestDay: false,
      completed: false,
      durationMinutes: Math.max(estimatedDuration, Math.min(profile.workoutDurationMinutes, 20)),
      exercises: plannedExercises,
    }
  })
}

export function swapWorkoutDays(
  plan: WorkoutDay[],
  dayA: DayOfWeek,
  dayB: DayOfWeek
): WorkoutDay[] {
  if (dayA === dayB) return plan
  const idxA = plan.findIndex((d) => d.day === dayA)
  const idxB = plan.findIndex((d) => d.day === dayB)
  if (idxA === -1 || idxB === -1) return plan

  const copy = [...plan]
  const itemA = copy[idxA]
  const itemB = copy[idxB]

  copy[idxA] = { ...itemB, day: dayA }
  copy[idxB] = { ...itemA, day: dayB }
  return copy
}

export function getWeeklyCompletionPercentage(plan: WorkoutDay[]): number {
  const activeDays = plan.filter((d) => !d.isRestDay)
  if (activeDays.length === 0) return 0
  const completedCount = activeDays.filter((d) => d.completed).length
  return Math.round((completedCount / activeDays.length) * 100)
}
