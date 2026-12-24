import {
  CheckCircle2,
  Lock,
  ShieldAlert,
  Sparkles,
  Swords,
  Unlock,
} from 'lucide-react'
import { useState } from 'react'
import {
  CALISTHENICS_SKILLS,
  type CalisthenicsSkill,
} from '../../data/calisthenics'
import { useApp } from '../../context/AppContext'
import type { DifficultyLevel } from '../../types/fitness'
import { getCalisthenicsLevelLabel } from '../../utils/achievements'
import { ExerciseVisual } from '../common/ExerciseVisual'
import { GlassCard } from '../common/GlassCard'
import { ProgressRing } from '../common/ProgressRing'

const LEVELS: DifficultyLevel[] = ['Beginner', 'Intermediate', 'Advanced']

export function CalisthenicsAcademyView() {
  const { state, completeAcademySkill, logExercise } = useApp()
  const [selectedLevel, setSelectedLevel] =
    useState<DifficultyLevel>('Beginner')
  const [selectedSkill, setSelectedSkill] = useState<CalisthenicsSkill>(
    CALISTHENICS_SKILLS[0]
  )

  const totalSkills = CALISTHENICS_SKILLS.length
  const completedCount = state.completedAcademyIds.length
  const masteryPct = Math.round((completedCount / totalSkills) * 100)
  const levelTitle = getCalisthenicsLevelLabel(completedCount)

  const isSkillUnlocked = (skill: CalisthenicsSkill) => {
    if (skill.prerequisites.length === 0) return true
    if (state.unlockedAcademyIds.includes(skill.id)) return true
    return skill.prerequisites.every((prereqId) =>
      state.completedAcademyIds.includes(prereqId)
    )
  }

  const levelSkills = CALISTHENICS_SKILLS.filter(
    (s) => s.level === selectedLevel
  )

  const handleCompleteSkill = (skill: CalisthenicsSkill) => {
    completeAcademySkill(skill.id, skill.unlocksIds)
    logExercise(
      {
        id: skill.id,
        name: `Academy: ${skill.name}`,
        bodyPart: 'Full Body',
        difficulty: skill.level,
        equipmentFree: skill.equipment[0]?.startsWith('None') ?? false,
        equipment: skill.equipment,
        targetedMuscles: skill.targetMuscles,
        setsReps: skill.targetRequirement,
        estimatedMinutes: 8,
        estimatedCalories: 55,
        demoMotion: skill.demoMotion,
        instructions: skill.instructions,
        commonMistakes: [],
        benefits: [],
        easierVariation: 'Prerequisite Skill',
        harderVariation: skill.nextProgression,
      },
      'academy',
      skill.targetRequirement
    )
  }

  const selectedUnlocked = isSkillUnlocked(selectedSkill)
  const selectedCompleted = state.completedAcademyIds.includes(selectedSkill.id)

  return (
    <div className="space-y-6">
      {/* Header & Overall Mastery */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-lime-400/10 border border-lime-400/25 text-lime-400 text-xs font-semibold mb-2">
            <Swords className="w-3.5 h-3.5" />
            <span>Zero-to-Advanced Progression Tree</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            Calisthenics Training Academy
          </h1>
          <p className="text-sm text-[var(--ff-muted)] mt-1">
            Hit each skill&apos;s repetition or hold-time target to unlock the
            next progression tier.
          </p>
        </div>

        <GlassCard glow className="flex items-center gap-4 py-3 px-5">
          <ProgressRing percentage={masteryPct} size={74} strokeWidth={7} />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[var(--ff-muted)]">
              Calisthenics Rank
            </div>
            <div className="text-lg font-bold text-lime-400">{levelTitle}</div>
            <div className="text-xs text-[var(--ff-muted)]">
              {completedCount} of {totalSkills} skills mastered
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Level Tabs */}
      <div className="flex flex-wrap gap-2.5">
        {LEVELS.map((lvl) => {
          const active = selectedLevel === lvl
          const skillsInLvl = CALISTHENICS_SKILLS.filter((s) => s.level === lvl)
          const doneInLvl = skillsInLvl.filter((s) =>
            state.completedAcademyIds.includes(s.id)
          ).length
          return (
            <button
              key={lvl}
              type="button"
              onClick={() => {
                setSelectedLevel(lvl)
                if (skillsInLvl[0]) setSelectedSkill(skillsInLvl[0])
              }}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition flex items-center gap-2 cursor-pointer ${
                active
                  ? 'bg-lime-400 text-black shadow-[0_0_20px_rgba(163,230,53,0.3)]'
                  : 'bg-white/5 border border-[var(--ff-border)] text-[var(--ff-muted)] hover:text-[var(--ff-text)]'
              }`}
            >
              <span>{lvl}</span>
              <span
                className={`text-xs px-2 py-0.5 rounded-full ${
                  active ? 'bg-black/15 text-black' : 'bg-white/10'
                }`}
              >
                {doneInLvl}/{skillsInLvl.length}
              </span>
            </button>
          )
        })}
      </div>

      {/* Skill Tree + Selected Skill Detail */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        <div className="xl:col-span-2 space-y-3">
          {levelSkills.map((skill) => {
            const unlocked = isSkillUnlocked(skill)
            const completed = state.completedAcademyIds.includes(skill.id)
            const active = selectedSkill.id === skill.id
            return (
              <button
                key={skill.id}
                type="button"
                onClick={() => setSelectedSkill(skill)}
                className={`w-full text-left p-4 rounded-2xl border transition flex items-center justify-between gap-3 cursor-pointer ${
                  active
                    ? 'border-lime-400 bg-lime-400/10'
                    : 'glass-panel hover:border-white/25'
                } ${!unlocked ? 'opacity-70' : ''}`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-base">{skill.name}</span>
                    {completed && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-lime-400 text-black font-bold">
                        Mastered
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[var(--ff-muted)] mt-1">
                    Target: {skill.targetRequirement}
                  </div>
                </div>
                <div className="shrink-0">
                  {completed ? (
                    <CheckCircle2 className="w-5 h-5 text-lime-400" />
                  ) : unlocked ? (
                    <Unlock className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <Lock className="w-5 h-5 text-[var(--ff-muted)]" />
                  )}
                </div>
              </button>
            )
          })}
        </div>

        {/* Detail Card */}
        <GlassCard className="xl:col-span-3 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-lime-400/15 text-lime-400 border border-lime-400/25">
                {selectedSkill.level} Tier
              </span>
              <h2 className="text-2xl font-bold mt-2">{selectedSkill.name}</h2>
              <p className="text-xs text-[var(--ff-muted)] mt-1">
                Equipment: {selectedSkill.equipment.join(', ')}
              </p>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-white/5 border border-[var(--ff-border)] text-right">
              <div className="text-[10px] uppercase tracking-wider text-[var(--ff-muted)]">
                Unlock Target
              </div>
              <div className="text-sm font-bold text-lime-400">
                {selectedSkill.targetRequirement}
              </div>
            </div>
          </div>

          <ExerciseVisual
            exerciseId={selectedSkill.id}
            motionType={selectedSkill.demoMotion}
            label={selectedSkill.name}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-white/5 border border-[var(--ff-border)]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-lime-400 mb-2">
                Execution Cues
              </h3>
              <ol className="space-y-1.5 text-sm">
                {selectedSkill.instructions.map((step, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="text-lime-400 font-bold">{idx + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-white/5 border border-[var(--ff-border)]">
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--ff-muted)] mb-1.5">
                  Target Muscles
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedSkill.targetMuscles.map((m) => (
                    <span
                      key={m}
                      className="text-xs px-2 py-0.5 rounded bg-white/10"
                    >
                      {m}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white/5 border border-[var(--ff-border)] text-xs space-y-1.5">
                <div>
                  <span className="text-[var(--ff-muted)]">Prerequisites: </span>
                  <span className="font-semibold">
                    {selectedSkill.prerequisites.length === 0
                      ? 'None (Entry Skill)'
                      : selectedSkill.prerequisites
                          .map(
                            (pid) =>
                              CALISTHENICS_SKILLS.find((s) => s.id === pid)
                                ?.name ?? pid
                          )
                          .join(', ')}
                  </span>
                </div>
                <div>
                  <span className="text-[var(--ff-muted)]">
                    Next Progression:{' '}
                  </span>
                  <span className="font-semibold text-lime-400">
                    {selectedSkill.nextProgression}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--ff-border)] flex flex-wrap items-center justify-between gap-3">
            {!selectedUnlocked ? (
              <div className="flex items-center gap-2 text-xs text-amber-300">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>
                  Complete the prerequisite skill(s) above to unlock this
                  progression.
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-emerald-300">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>
                  {selectedCompleted
                    ? 'Skill mastered! Next progression unlocked.'
                    : 'Unlocked! Hit the target reps/hold time, then mark mastered.'}
                </span>
              </div>
            )}

            <button
              type="button"
              disabled={!selectedUnlocked || selectedCompleted}
              onClick={() => handleCompleteSkill(selectedSkill)}
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition flex items-center gap-2 ${
                selectedCompleted
                  ? 'bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 cursor-default'
                  : selectedUnlocked
                    ? 'bg-lime-400 text-black hover:bg-lime-300 cursor-pointer'
                    : 'bg-white/5 text-[var(--ff-muted)] border border-[var(--ff-border)] cursor-not-allowed'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {selectedCompleted
                  ? 'Mastered'
                  : selectedUnlocked
                    ? 'Complete Target & Unlock Next'
                    : 'Locked'}
              </span>
            </button>
          </div>
        </GlassCard>
      </div>
    </div>
  )
}
