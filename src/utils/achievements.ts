import { CALISTHENICS_SKILLS } from '../data/calisthenics'
import type { AppState } from '../types/fitness'
import { getWeeklyCompletionPercentage } from './planner'
import { computeCurrentStreak } from './stats'

export interface AchievementBadge {
  id: string
  title: string
  description: string
  category: 'Consistency' | 'Strength' | 'Calisthenics' | 'Milestone'
  unlocked: boolean
  progress: number
  target: number
  unit: string
}

export function getCalisthenicsLevelLabel(completedCount: number): string {
  if (completedCount >= 14) return 'Calisthenics Master'
  if (completedCount >= 9) return 'Advanced Mover'
  if (completedCount >= 4) return 'Intermediate Athlete'
  return 'Calisthenics Initiate'
}

export function computeAchievements(state: AppState): AchievementBadge[] {
  const totalLogs = state.logs.length
  const streak = Math.max(
    computeCurrentStreak(state.logs),
    state.records.longestStreak
  )
  const weeklyPct = getWeeklyCompletionPercentage(state.weeklyPlan)

  const beginnerSkillIds = CALISTHENICS_SKILLS.filter(
    (s) => s.level === 'Beginner'
  ).map((s) => s.id)
  const beginnerDoneCount = beginnerSkillIds.filter((id) =>
    state.completedAcademyIds.includes(id)
  ).length

  const pushupLoggedCount = state.logs.filter((l) =>
    l.exerciseName.toLowerCase().includes('push-up')
  ).length
  const squatLoggedCount = state.logs.filter((l) =>
    l.exerciseName.toLowerCase().includes('squat')
  ).length

  const pushupProgress = Math.max(
    state.records.maxPushups,
    pushupLoggedCount * 10
  )
  const squatProgress = Math.max(
    state.records.maxSquats,
    squatLoggedCount * 12
  )

  const activeDaysTotal = new Set(state.logs.map((l) => l.dateKey)).size

  return [
    {
      id: 'first-workout',
      title: 'First Workout',
      description: 'Complete and log your very first FitForm AI exercise.',
      category: 'Milestone',
      unlocked: totalLogs >= 1,
      progress: Math.min(1, totalLogs),
      target: 1,
      unit: 'exercise',
    },
    {
      id: 'seven-day-streak',
      title: '7-Day Streak',
      description: 'Train consistently for 7 consecutive days.',
      category: 'Consistency',
      unlocked: streak >= 7,
      progress: Math.min(7, streak),
      target: 7,
      unit: 'days',
    },
    {
      id: 'consistency-champion',
      title: 'Consistency Champion',
      description: 'Complete 100% of your active workouts in a weekly plan.',
      category: 'Consistency',
      unlocked: weeklyPct >= 100,
      progress: weeklyPct,
      target: 100,
      unit: '%',
    },
    {
      id: 'pushup-master',
      title: 'Push-up Master',
      description:
        'Hit 25+ Push-ups in AI Coach or complete Standard Push-ups in Academy.',
      category: 'Strength',
      unlocked:
        pushupProgress >= 25 ||
        state.completedAcademyIds.includes('cal-standard-pushups'),
      progress: Math.min(25, pushupProgress),
      target: 25,
      unit: 'reps eq.',
    },
    {
      id: 'squat-master',
      title: 'Squat Master',
      description:
        'Hit 30+ Squats in AI Coach or master Bodyweight Squats in Academy.',
      category: 'Strength',
      unlocked:
        squatProgress >= 30 ||
        state.completedAcademyIds.includes('cal-bodyweight-squats'),
      progress: Math.min(30, squatProgress),
      target: 30,
      unit: 'reps eq.',
    },
    {
      id: 'calisthenics-beginner',
      title: 'Calisthenics Beginner',
      description: 'Complete all 6 Beginner skills in the Calisthenics Academy.',
      category: 'Calisthenics',
      unlocked: beginnerDoneCount >= beginnerSkillIds.length,
      progress: beginnerDoneCount,
      target: beginnerSkillIds.length,
      unit: 'skills',
    },
    {
      id: 'thirty-day-challenge',
      title: '30-Day Fitness Challenge',
      description: 'Log workouts across 30 total active training days.',
      category: 'Milestone',
      unlocked: activeDaysTotal >= 30,
      progress: Math.min(30, activeDaysTotal),
      target: 30,
      unit: 'days',
    },
  ]
}
