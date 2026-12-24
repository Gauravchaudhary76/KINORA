import type {
  CompletedExerciseLog,
  DayOfWeek,
  FitnessGoal,
  WorkoutDay,
} from '../types/fitness'

export function getTodayDateKey(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getTodayDayOfWeek(date: Date = new Date()): DayOfWeek {
  const jsDay = date.getDay() // 0 = Sunday .. 6 = Saturday
  const map: DayOfWeek[] = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ]
  return map[jsDay]
}

export function shiftDateKey(baseDate: Date, deltaDays: number): string {
  const d = new Date(baseDate)
  d.setDate(d.getDate() + deltaDays)
  return getTodayDateKey(d)
}

export function computeCurrentStreak(
  logs: CompletedExerciseLog[],
  today: Date = new Date()
): number {
  const activeDates = new Set(logs.map((l) => l.dateKey))
  if (activeDates.size === 0) return 0

  const todayKey = getTodayDateKey(today)
  const yesterdayKey = shiftDateKey(today, -1)

  let offset = 0
  if (activeDates.has(todayKey)) {
    offset = 0
  } else if (activeDates.has(yesterdayKey)) {
    offset = -1
  } else {
    return 0
  }

  let streak = 0
  while (activeDates.has(shiftDateKey(today, offset))) {
    streak += 1
    offset -= 1
  }
  return streak
}

export interface DailyActivityPoint {
  label: string
  dateKey: string
  minutes: number
  calories: number
  exercisesCount: number
}

export function getWeeklyActivitySeries(
  logs: CompletedExerciseLog[],
  today: Date = new Date()
): DailyActivityPoint[] {
  const shortDay = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const points: DailyActivityPoint[] = []

  for (let i = -6; i <= 0; i++) {
    const d = new Date(today)
    d.setDate(d.getDate() + i)
    const dateKey = getTodayDateKey(d)
    const dayLogs = logs.filter((l) => l.dateKey === dateKey)
    points.push({
      label: shortDay[d.getDay()],
      dateKey,
      minutes: dayLogs.reduce((sum, l) => sum + l.durationMinutes, 0),
      calories: dayLogs.reduce((sum, l) => sum + l.caloriesBurned, 0),
      exercisesCount: dayLogs.length,
    })
  }
  return points
}

export function getTodayProgressSummary(
  logs: CompletedExerciseLog[],
  todayPlan: WorkoutDay | undefined,
  targetExercises: number,
  today: Date = new Date()
) {
  const todayKey = getTodayDateKey(today)
  const todayLogs = logs.filter((l) => l.dateKey === todayKey)
  const minutes = todayLogs.reduce((sum, l) => sum + l.durationMinutes, 0)
  const calories = todayLogs.reduce((sum, l) => sum + l.caloriesBurned, 0)

  const plannedTotal =
    todayPlan && !todayPlan.isRestDay && todayPlan.exercises.length > 0
      ? todayPlan.exercises.length
      : targetExercises

  const plannedDone =
    todayPlan && !todayPlan.isRestDay
      ? todayPlan.exercises.filter((e) => e.completed).length
      : 0

  const completedCount = Math.max(todayLogs.length, plannedDone)
  const percentage =
    todayPlan?.isRestDay && todayLogs.length === 0
      ? 100
      : Math.min(100, Math.round((completedCount / Math.max(1, plannedTotal)) * 100))

  return {
    todayLogs,
    minutes,
    calories,
    completedCount,
    plannedTotal,
    percentage,
  }
}

export function getGreeting(hour: number = new Date().getHours()): string {
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function getMotivationalMessage(
  streak: number,
  todayPct: number,
  goal: FitnessGoal
): string {
  if (todayPct >= 100) {
    return 'Session locked in! Recovery, hydration, and sleep turn today’s work into strength.'
  }
  if (streak >= 7) {
    return `${streak}-day streak active. Discipline beats motivation—keep the chain unbroken.`
  }
  if (todayPct >= 50) {
    return 'Past the halfway mark. Crisp form on the final sets builds real mastery.'
  }
  if (goal === 'Master Calisthenics') {
    return 'Gravity is your gym. Own every millimeter of range of motion today.'
  }
  return 'Consistency compounds daily—one focused home session puts you ahead of yesterday.'
}
