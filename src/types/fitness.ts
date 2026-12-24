export type NavSection =
  | 'dashboard'
  | 'run'
  | 'fuelscan'
  | 'library'
  | 'coach'
  | 'planner'
  | 'academy'
  | 'achievements'
  | 'profile'

export type BodyPart =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Biceps'
  | 'Triceps'
  | 'Forearms'
  | 'Abs and Core'
  | 'Quads'
  | 'Hamstrings'
  | 'Glutes'
  | 'Calves'
  | 'Full Body'

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced'

export type FitnessGoal =
  | 'Build Muscle'
  | 'Lose Fat'
  | 'Master Calisthenics'
  | 'Improve Mobility & Core'
  | 'General Fitness'

export type EquipmentOption =
  | 'No Equipment'
  | 'Resistance Band'
  | 'Pull-up Bar'
  | 'Chair / Couch'
  | 'Backpack / Towel'

export type DemoMotion =
  | 'pushup'
  | 'squat'
  | 'plank'
  | 'lunge'
  | 'pull'
  | 'dip'
  | 'raise'
  | 'bridge'
  | 'calf'
  | 'burpee'
  | 'curl'
  | 'crunch'

export interface Exercise {
  id: string
  name: string
  bodyPart: BodyPart
  difficulty: DifficultyLevel
  equipmentFree: boolean
  equipment: string[]
  targetedMuscles: string[]
  setsReps: string
  estimatedMinutes: number
  estimatedCalories: number
  demoMotion: DemoMotion
  instructions: string[]
  commonMistakes: string[]
  benefits: string[]
  easierVariation: string
  harderVariation: string
}

export type DayOfWeek =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday'

export interface PlannedExercise {
  exerciseId: string
  customSetsReps?: string
  completed: boolean
}

export interface WorkoutDay {
  day: DayOfWeek
  title: string
  focus: BodyPart[]
  isRestDay: boolean
  completed: boolean
  durationMinutes: number
  exercises: PlannedExercise[]
  notes?: string
}

export type ThemeMode = 'dark' | 'light'

export type BackgroundStyle =
  | 'mesh-carbon'
  | 'cyber-grid'
  | 'aurora-pulse'
  | 'obsidian-minimal'

export interface DailyGoals {
  targetMinutes: number
  targetCalories: number
  targetExercises: number
}

export interface UserProfile {
  name: string
  age: number
  heightCm: number
  weightKg: number
  fitnessLevel: DifficultyLevel
  fitnessGoal: FitnessGoal
  availableDays: DayOfWeek[]
  workoutDurationMinutes: number
  equipment: EquipmentOption[]
  dailyGoals: DailyGoals
  themeMode: ThemeMode
  backgroundStyle: BackgroundStyle
}

export interface CompletedExerciseLog {
  id: string
  exerciseId: string
  exerciseName: string
  bodyPart: BodyPart
  completedAt: string // ISO string
  dateKey: string // YYYY-MM-DD
  durationMinutes: number
  caloriesBurned: number
  repsOrHold?: string
  source: 'library' | 'planner' | 'coach' | 'academy' | 'run'
}

export interface FormCoachSessionLog {
  id: string
  exercise: 'Squats' | 'Push-ups' | 'Lunges' | 'Plank'
  dateKey: string
  completedAt: string
  reps: number
  durationSeconds: number
  averageFormScore: number
}

export interface PersonalRecords {
  maxPushups: number
  maxSquats: number
  maxPlankSeconds: number
  longestStreak: number
}

export interface AppState {
  version: number
  profile: UserProfile
  weeklyPlan: WorkoutDay[]
  logs: CompletedExerciseLog[]
  coachSessions: FormCoachSessionLog[]
  unlockedAcademyIds: string[]
  completedAcademyIds: string[]
  records: PersonalRecords
}
