import type { DemoMotion } from '../types/fitness'

export interface Point {
  x: number
  y: number
}

export interface PoseKeyframe {
  head: Point
  shoulder: Point
  elbow: Point
  wrist: Point
  hip: Point
  knee: Point
  ankle: Point
  // Optional far-side limbs for asymmetric exercises (lunges, dead bug, pistol squat, single-leg)
  elbow2?: Point
  wrist2?: Point
  knee2?: Point
  ankle2?: Point
}

export type SceneProp =
  | 'floor'
  | 'wall'
  | 'incline-bench'
  | 'chair-front'
  | 'chair-back'
  | 'bar'
  | 'low-bar'
  | 'parallel-bars'
  | 'step'
  | 'backpack'
  | 'towel-curl'
  | 'doorframe'

export interface ExercisePoseSpec {
  prop: SceneProp
  activeLimbs: ('arms' | 'legs' | 'torso' | 'core')[]
  keyframes: PoseKeyframe[] // smoothly cycles 0 -> 1 -> ... -> 0
  durationMs?: number
}

const POSES: Record<string, ExercisePoseSpec> = {
  // ================= WALL / INCLINE / FLOOR PUSH-UPS =================
  'cal-wall-pushups': {
    prop: 'wall',
    activeLimbs: ['arms'],
    durationMs: 2200,
    keyframes: [
      {
        head: { x: 108, y: 34 },
        shoulder: { x: 112, y: 50 },
        elbow: { x: 138, y: 54 },
        wrist: { x: 166, y: 54 },
        hip: { x: 96, y: 88 },
        knee: { x: 84, y: 110 },
        ankle: { x: 74, y: 132 },
      },
      {
        head: { x: 142, y: 40 },
        shoulder: { x: 136, y: 56 },
        elbow: { x: 136, y: 74 },
        wrist: { x: 166, y: 54 },
        hip: { x: 106, y: 92 },
        knee: { x: 90, y: 112 },
        ankle: { x: 74, y: 132 },
      },
    ],
  },

  'incline-pushups': {
    prop: 'incline-bench',
    activeLimbs: ['arms'],
    durationMs: 2200,
    keyframes: [
      {
        head: { x: 142, y: 46 },
        shoulder: { x: 134, y: 60 },
        elbow: { x: 142, y: 76 },
        wrist: { x: 152, y: 92 },
        hip: { x: 88, y: 96 },
        knee: { x: 64, y: 114 },
        ankle: { x: 40, y: 132 },
      },
      {
        head: { x: 154, y: 66 },
        shoulder: { x: 142, y: 78 },
        elbow: { x: 124, y: 76 },
        wrist: { x: 152, y: 92 },
        hip: { x: 92, y: 105 },
        knee: { x: 66, y: 118 },
        ankle: { x: 40, y: 132 },
      },
    ],
  },

  'cal-knee-pushups': {
    prop: 'floor',
    activeLimbs: ['arms'],
    durationMs: 2100,
    keyframes: [
      {
        head: { x: 162, y: 74 },
        shoulder: { x: 148, y: 84 },
        elbow: { x: 148, y: 108 },
        wrist: { x: 148, y: 131 },
        hip: { x: 104, y: 106 },
        knee: { x: 62, y: 131 },
        ankle: { x: 42, y: 114 },
      },
      {
        head: { x: 168, y: 106 },
        shoulder: { x: 150, y: 112 },
        elbow: { x: 130, y: 110 },
        wrist: { x: 148, y: 131 },
        hip: { x: 106, y: 122 },
        knee: { x: 62, y: 131 },
        ankle: { x: 42, y: 114 },
      },
    ],
  },

  'standard-pushups': {
    prop: 'floor',
    activeLimbs: ['arms', 'core'],
    durationMs: 2100,
    keyframes: [
      {
        head: { x: 170, y: 74 },
        shoulder: { x: 154, y: 84 },
        elbow: { x: 154, y: 108 },
        wrist: { x: 154, y: 131 },
        hip: { x: 98, y: 104 },
        knee: { x: 66, y: 118 },
        ankle: { x: 36, y: 131 },
      },
      {
        head: { x: 174, y: 110 },
        shoulder: { x: 156, y: 114 },
        elbow: { x: 134, y: 110 },
        wrist: { x: 154, y: 131 },
        hip: { x: 98, y: 120 },
        knee: { x: 66, y: 126 },
        ankle: { x: 36, y: 131 },
      },
    ],
  },

  'bodyweight-tricep-extensions': {
    prop: 'floor',
    activeLimbs: ['arms'],
    durationMs: 2300,
    keyframes: [
      {
        head: { x: 166, y: 76 },
        shoulder: { x: 150, y: 86 },
        elbow: { x: 154, y: 108 },
        wrist: { x: 164, y: 131 },
        hip: { x: 96, y: 105 },
        knee: { x: 66, y: 118 },
        ankle: { x: 36, y: 131 },
      },
      {
        head: { x: 158, y: 98 },
        shoulder: { x: 142, y: 106 },
        elbow: { x: 142, y: 131 },
        wrist: { x: 168, y: 131 },
        hip: { x: 92, y: 118 },
        knee: { x: 64, y: 124 },
        ankle: { x: 36, y: 131 },
      },
    ],
  },

  'pike-pushups': {
    prop: 'floor',
    activeLimbs: ['arms'],
    durationMs: 2300,
    keyframes: [
      {
        head: { x: 130, y: 78 },
        shoulder: { x: 122, y: 66 },
        elbow: { x: 136, y: 98 },
        wrist: { x: 150, y: 131 },
        hip: { x: 88, y: 34 },
        knee: { x: 68, y: 82 },
        ankle: { x: 48, y: 131 },
      },
      {
        head: { x: 152, y: 114 },
        shoulder: { x: 132, y: 98 },
        elbow: { x: 120, y: 114 },
        wrist: { x: 150, y: 131 },
        hip: { x: 90, y: 42 },
        knee: { x: 68, y: 86 },
        ankle: { x: 48, y: 131 },
      },
    ],
  },

  'elevated-pike-hspu-prep': {
    prop: 'chair-back',
    activeLimbs: ['arms'],
    durationMs: 2300,
    keyframes: [
      {
        head: { x: 140, y: 72 },
        shoulder: { x: 134, y: 58 },
        elbow: { x: 142, y: 94 },
        wrist: { x: 150, y: 131 },
        hip: { x: 114, y: 26 },
        knee: { x: 84, y: 58 },
        ankle: { x: 58, y: 92 },
      },
      {
        head: { x: 156, y: 114 },
        shoulder: { x: 142, y: 96 },
        elbow: { x: 124, y: 112 },
        wrist: { x: 150, y: 131 },
        hip: { x: 114, y: 38 },
        knee: { x: 84, y: 66 },
        ankle: { x: 58, y: 92 },
      },
    ],
  },

  'cal-handstand-pushups': {
    prop: 'wall',
    activeLimbs: ['arms'],
    durationMs: 2400,
    keyframes: [
      {
        head: { x: 146, y: 94 },
        shoulder: { x: 144, y: 78 },
        elbow: { x: 144, y: 105 },
        wrist: { x: 144, y: 131 },
        hip: { x: 150, y: 46 },
        knee: { x: 156, y: 28 },
        ankle: { x: 162, y: 12 },
      },
      {
        head: { x: 146, y: 120 },
        shoulder: { x: 144, y: 104 },
        elbow: { x: 126, y: 114 },
        wrist: { x: 144, y: 131 },
        hip: { x: 150, y: 70 },
        knee: { x: 156, y: 48 },
        ankle: { x: 162, y: 28 },
      },
    ],
  },

  // ================= BACK =================
  'prone-y-t-w-raises': {
    prop: 'floor',
    activeLimbs: ['arms', 'torso'],
    durationMs: 2400,
    keyframes: [
      {
        head: { x: 152, y: 122 },
        shoulder: { x: 136, y: 125 },
        elbow: { x: 162, y: 128 },
        wrist: { x: 186, y: 128 },
        hip: { x: 86, y: 126 },
        knee: { x: 56, y: 128 },
        ankle: { x: 28, y: 130 },
      },
      {
        head: { x: 152, y: 112 },
        shoulder: { x: 136, y: 118 },
        elbow: { x: 154, y: 98 },
        wrist: { x: 176, y: 88 },
        hip: { x: 86, y: 126 },
        knee: { x: 56, y: 128 },
        ankle: { x: 28, y: 130 },
      },
    ],
  },

  'towel-sliding-lat-pulldown': {
    prop: 'floor',
    activeLimbs: ['arms', 'torso'],
    durationMs: 2400,
    keyframes: [
      {
        head: { x: 142, y: 120 },
        shoulder: { x: 126, y: 124 },
        elbow: { x: 158, y: 126 },
        wrist: { x: 188, y: 128 },
        hip: { x: 82, y: 126 },
        knee: { x: 54, y: 128 },
        ankle: { x: 26, y: 130 },
      },
      {
        head: { x: 152, y: 108 },
        shoulder: { x: 134, y: 114 },
        elbow: { x: 114, y: 112 },
        wrist: { x: 138, y: 126 },
        hip: { x: 86, y: 124 },
        knee: { x: 56, y: 128 },
        ankle: { x: 26, y: 130 },
      },
    ],
  },

  'doorway-inverted-row': {
    prop: 'low-bar',
    activeLimbs: ['arms', 'torso'],
    durationMs: 2200,
    keyframes: [
      {
        head: { x: 154, y: 84 },
        shoulder: { x: 140, y: 92 },
        elbow: { x: 132, y: 74 },
        wrist: { x: 124, y: 56 },
        hip: { x: 96, y: 110 },
        knee: { x: 66, y: 120 },
        ankle: { x: 36, y: 131 },
      },
      {
        head: { x: 142, y: 48 },
        shoulder: { x: 126, y: 60 },
        elbow: { x: 110, y: 72 },
        wrist: { x: 124, y: 56 },
        hip: { x: 88, y: 92 },
        knee: { x: 62, y: 112 },
        ankle: { x: 36, y: 131 },
      },
    ],
  },

  // ================= SHOULDERS =================
  'wall-scapular-slides': {
    prop: 'wall',
    activeLimbs: ['arms'],
    durationMs: 2400,
    keyframes: [
      {
        head: { x: 150, y: 30 },
        shoulder: { x: 154, y: 48 },
        elbow: { x: 134, y: 56 },
        wrist: { x: 154, y: 42 },
        hip: { x: 154, y: 88 },
        knee: { x: 152, y: 110 },
        ankle: { x: 148, y: 132 },
      },
      {
        head: { x: 150, y: 30 },
        shoulder: { x: 154, y: 48 },
        elbow: { x: 146, y: 26 },
        wrist: { x: 158, y: 12 },
        hip: { x: 154, y: 88 },
        knee: { x: 152, y: 110 },
        ankle: { x: 148, y: 132 },
      },
    ],
  },

  // ================= BICEPS =================
  'isometric-towel-bicep-curl': {
    prop: 'towel-curl',
    activeLimbs: ['arms'],
    durationMs: 2100,
    keyframes: [
      {
        head: { x: 100, y: 26 },
        shoulder: { x: 102, y: 46 },
        elbow: { x: 102, y: 74 },
        wrist: { x: 126, y: 82 },
        elbow2: { x: 96, y: 72 },
        wrist2: { x: 126, y: 84 },
        hip: { x: 100, y: 86 },
        knee: { x: 126, y: 92 },
        ankle: { x: 126, y: 124 },
        knee2: { x: 94, y: 110 },
        ankle2: { x: 90, y: 132 },
      },
      {
        head: { x: 100, y: 26 },
        shoulder: { x: 102, y: 46 },
        elbow: { x: 104, y: 72 },
        wrist: { x: 122, y: 50 },
        elbow2: { x: 96, y: 72 },
        wrist2: { x: 122, y: 52 },
        hip: { x: 100, y: 86 },
        knee: { x: 126, y: 88 },
        ankle: { x: 126, y: 120 },
        knee2: { x: 94, y: 110 },
        ankle2: { x: 90, y: 132 },
      },
    ],
  },

  'backpack-bicep-curls': {
    prop: 'backpack',
    activeLimbs: ['arms'],
    durationMs: 2100,
    keyframes: [
      {
        head: { x: 104, y: 26 },
        shoulder: { x: 104, y: 46 },
        elbow: { x: 104, y: 74 },
        wrist: { x: 112, y: 98 },
        hip: { x: 102, y: 86 },
        knee: { x: 102, y: 110 },
        ankle: { x: 102, y: 132 },
      },
      {
        head: { x: 104, y: 26 },
        shoulder: { x: 104, y: 46 },
        elbow: { x: 106, y: 74 },
        wrist: { x: 124, y: 50 },
        hip: { x: 102, y: 86 },
        knee: { x: 102, y: 110 },
        ankle: { x: 102, y: 132 },
      },
    ],
  },

  'pelican-curl-negatives': {
    prop: 'doorframe',
    activeLimbs: ['arms'],
    durationMs: 2300,
    keyframes: [
      {
        head: { x: 86, y: 40 },
        shoulder: { x: 92, y: 56 },
        elbow: { x: 118, y: 58 },
        wrist: { x: 146, y: 58 },
        hip: { x: 104, y: 94 },
        knee: { x: 114, y: 113 },
        ankle: { x: 124, y: 132 },
      },
      {
        head: { x: 126, y: 36 },
        shoulder: { x: 122, y: 54 },
        elbow: { x: 118, y: 74 },
        wrist: { x: 146, y: 58 },
        hip: { x: 120, y: 92 },
        knee: { x: 122, y: 112 },
        ankle: { x: 124, y: 132 },
      },
    ],
  },

  // ================= TRICEPS & DIPS =================
  'bench-tricep-dips': {
    prop: 'chair-back',
    activeLimbs: ['arms'],
    durationMs: 2100,
    keyframes: [
      {
        head: { x: 104, y: 48 },
        shoulder: { x: 98, y: 64 },
        elbow: { x: 88, y: 78 },
        wrist: { x: 80, y: 92 },
        hip: { x: 102, y: 96 },
        knee: { x: 134, y: 98 },
        ankle: { x: 140, y: 131 },
      },
      {
        head: { x: 104, y: 72 },
        shoulder: { x: 98, y: 88 },
        elbow: { x: 74, y: 84 },
        wrist: { x: 80, y: 92 },
        hip: { x: 102, y: 116 },
        knee: { x: 136, y: 108 },
        ankle: { x: 140, y: 131 },
      },
    ],
  },

  'cal-dips': {
    prop: 'parallel-bars',
    activeLimbs: ['arms'],
    durationMs: 2100,
    keyframes: [
      {
        head: { x: 110, y: 24 },
        shoulder: { x: 110, y: 40 },
        elbow: { x: 110, y: 58 },
        wrist: { x: 110, y: 74 },
        hip: { x: 106, y: 78 },
        knee: { x: 102, y: 102 },
        ankle: { x: 94, y: 122 },
      },
      {
        head: { x: 112, y: 52 },
        shoulder: { x: 110, y: 68 },
        elbow: { x: 92, y: 66 },
        wrist: { x: 110, y: 74 },
        hip: { x: 104, y: 100 },
        knee: { x: 98, y: 118 },
        ankle: { x: 90, y: 128 },
      },
    ],
  },

  // ================= FOREARMS =================
  'wrist-extensor-flexor-pulses': {
    prop: 'floor',
    activeLimbs: ['arms'],
    durationMs: 1800,
    keyframes: [
      {
        head: { x: 152, y: 76 },
        shoulder: { x: 136, y: 84 },
        elbow: { x: 138, y: 108 },
        wrist: { x: 140, y: 131 },
        hip: { x: 84, y: 86 },
        knee: { x: 82, y: 131 },
        ankle: { x: 52, y: 131 },
      },
      {
        head: { x: 162, y: 70 },
        shoulder: { x: 146, y: 78 },
        elbow: { x: 144, y: 102 },
        wrist: { x: 140, y: 126 },
        hip: { x: 90, y: 84 },
        knee: { x: 82, y: 131 },
        ankle: { x: 52, y: 131 },
      },
    ],
  },

  'dead-hang-or-towel-hang': {
    prop: 'bar',
    activeLimbs: ['arms'],
    durationMs: 2600,
    keyframes: [
      {
        head: { x: 110, y: 58 },
        shoulder: { x: 110, y: 64 },
        elbow: { x: 102, y: 42 },
        wrist: { x: 100, y: 22 },
        elbow2: { x: 118, y: 42 },
        wrist2: { x: 120, y: 22 },
        hip: { x: 110, y: 96 },
        knee: { x: 110, y: 114 },
        ankle: { x: 110, y: 132 },
      },
      {
        head: { x: 110, y: 54 },
        shoulder: { x: 110, y: 60 },
        elbow: { x: 100, y: 40 },
        wrist: { x: 100, y: 22 },
        elbow2: { x: 120, y: 40 },
        wrist2: { x: 120, y: 22 },
        hip: { x: 110, y: 92 },
        knee: { x: 110, y: 112 },
        ankle: { x: 110, y: 130 },
      },
    ],
  },

  // ================= ABS & CORE =================
  'dead-bug': {
    prop: 'floor',
    activeLimbs: ['core', 'arms', 'legs'],
    durationMs: 2400,
    keyframes: [
      {
        head: { x: 52, y: 120 },
        shoulder: { x: 70, y: 124 },
        elbow: { x: 70, y: 104 },
        wrist: { x: 70, y: 84 },
        elbow2: { x: 76, y: 104 },
        wrist2: { x: 76, y: 84 },
        hip: { x: 114, y: 126 },
        knee: { x: 114, y: 98 },
        ankle: { x: 142, y: 98 },
        knee2: { x: 120, y: 98 },
        ankle2: { x: 148, y: 98 },
      },
      {
        head: { x: 52, y: 120 },
        shoulder: { x: 70, y: 124 },
        elbow: { x: 48, y: 118 },
        wrist: { x: 28, y: 118 },
        elbow2: { x: 76, y: 104 },
        wrist2: { x: 76, y: 84 },
        hip: { x: 114, y: 126 },
        knee: { x: 114, y: 98 },
        ankle: { x: 142, y: 98 },
        knee2: { x: 144, y: 122 },
        ankle2: { x: 174, y: 120 },
      },
    ],
  },

  'forearm-plank': {
    prop: 'floor',
    activeLimbs: ['core'],
    durationMs: 2400,
    keyframes: [
      {
        head: { x: 168, y: 96 },
        shoulder: { x: 152, y: 102 },
        elbow: { x: 152, y: 130 },
        wrist: { x: 170, y: 130 },
        hip: { x: 96, y: 114 },
        knee: { x: 66, y: 122 },
        ankle: { x: 36, y: 131 },
      },
      {
        head: { x: 168, y: 94 },
        shoulder: { x: 152, y: 100 },
        elbow: { x: 152, y: 130 },
        wrist: { x: 170, y: 130 },
        hip: { x: 96, y: 112 },
        knee: { x: 66, y: 121 },
        ankle: { x: 36, y: 131 },
      },
    ],
  },

  'hollow-body-hold': {
    prop: 'floor',
    activeLimbs: ['core'],
    durationMs: 2400,
    keyframes: [
      {
        head: { x: 66, y: 108 },
        shoulder: { x: 80, y: 118 },
        elbow: { x: 56, y: 104 },
        wrist: { x: 34, y: 92 },
        hip: { x: 114, y: 128 },
        knee: { x: 144, y: 118 },
        ankle: { x: 174, y: 104 },
      },
      {
        head: { x: 64, y: 104 },
        shoulder: { x: 78, y: 116 },
        elbow: { x: 54, y: 100 },
        wrist: { x: 32, y: 88 },
        hip: { x: 114, y: 128 },
        knee: { x: 144, y: 115 },
        ankle: { x: 174, y: 98 },
      },
    ],
  },

  // ================= QUADS =================
  'bodyweight-squat': {
    prop: 'floor',
    activeLimbs: ['legs'],
    durationMs: 2200,
    keyframes: [
      {
        head: { x: 104, y: 26 },
        shoulder: { x: 102, y: 44 },
        elbow: { x: 104, y: 66 },
        wrist: { x: 114, y: 82 },
        hip: { x: 100, y: 82 },
        knee: { x: 104, y: 108 },
        ankle: { x: 102, y: 132 },
      },
      {
        head: { x: 108, y: 54 },
        shoulder: { x: 102, y: 70 },
        elbow: { x: 124, y: 70 },
        wrist: { x: 146, y: 68 },
        hip: { x: 80, y: 102 },
        knee: { x: 114, y: 102 },
        ankle: { x: 102, y: 132 },
      },
    ],
  },

  'cal-pistol-squats': {
    prop: 'floor',
    activeLimbs: ['legs'],
    durationMs: 2400,
    keyframes: [
      {
        head: { x: 100, y: 26 },
        shoulder: { x: 98, y: 44 },
        elbow: { x: 118, y: 48 },
        wrist: { x: 138, y: 50 },
        hip: { x: 96, y: 82 },
        knee: { x: 100, y: 108 },
        ankle: { x: 98, y: 132 },
        knee2: { x: 122, y: 88 },
        ankle2: { x: 148, y: 92 },
      },
      {
        head: { x: 104, y: 62 },
        shoulder: { x: 98, y: 78 },
        elbow: { x: 122, y: 76 },
        wrist: { x: 144, y: 76 },
        hip: { x: 82, y: 112 },
        knee: { x: 108, y: 106 },
        ankle: { x: 98, y: 132 },
        knee2: { x: 116, y: 114 },
        ankle2: { x: 148, y: 114 },
      },
    ],
  },

  'reverse-lunge': {
    prop: 'floor',
    activeLimbs: ['legs'],
    durationMs: 2200,
    keyframes: [
      {
        head: { x: 112, y: 26 },
        shoulder: { x: 112, y: 44 },
        elbow: { x: 106, y: 64 },
        wrist: { x: 112, y: 78 },
        hip: { x: 112, y: 82 },
        knee: { x: 114, y: 108 },
        ankle: { x: 114, y: 132 },
        knee2: { x: 108, y: 108 },
        ankle2: { x: 108, y: 132 },
      },
      {
        head: { x: 110, y: 46 },
        shoulder: { x: 108, y: 64 },
        elbow: { x: 102, y: 82 },
        wrist: { x: 112, y: 94 },
        hip: { x: 104, y: 98 },
        knee: { x: 134, y: 100 },
        ankle: { x: 136, y: 132 },
        knee2: { x: 88, y: 124 },
        ankle2: { x: 64, y: 132 },
      },
    ],
  },

  'bulgarian-split-squat': {
    prop: 'chair-back',
    activeLimbs: ['legs'],
    durationMs: 2200,
    keyframes: [
      {
        head: { x: 116, y: 28 },
        shoulder: { x: 114, y: 46 },
        elbow: { x: 108, y: 66 },
        wrist: { x: 114, y: 80 },
        hip: { x: 112, y: 82 },
        knee: { x: 128, y: 108 },
        ankle: { x: 132, y: 132 },
        knee2: { x: 92, y: 102 },
        ankle2: { x: 62, y: 92 },
      },
      {
        head: { x: 118, y: 48 },
        shoulder: { x: 114, y: 66 },
        elbow: { x: 108, y: 84 },
        wrist: { x: 114, y: 96 },
        hip: { x: 108, y: 100 },
        knee: { x: 138, y: 100 },
        ankle: { x: 136, y: 132 },
        knee2: { x: 88, y: 122 },
        ankle2: { x: 62, y: 92 },
      },
    ],
  },

  // ================= HAMSTRINGS & GLUTES =================
  'glute-bridges': {
    prop: 'floor',
    activeLimbs: ['legs', 'core'],
    durationMs: 2200,
    keyframes: [
      {
        head: { x: 46, y: 120 },
        shoulder: { x: 64, y: 126 },
        elbow: { x: 84, y: 130 },
        wrist: { x: 104, y: 130 },
        hip: { x: 108, y: 128 },
        knee: { x: 138, y: 96 },
        ankle: { x: 152, y: 131 },
      },
      {
        head: { x: 46, y: 120 },
        shoulder: { x: 64, y: 126 },
        elbow: { x: 84, y: 130 },
        wrist: { x: 104, y: 130 },
        hip: { x: 106, y: 98 },
        knee: { x: 142, y: 88 },
        ankle: { x: 152, y: 131 },
      },
    ],
  },

  'single-leg-glute-bridge': {
    prop: 'floor',
    activeLimbs: ['legs', 'core'],
    durationMs: 2200,
    keyframes: [
      {
        head: { x: 46, y: 120 },
        shoulder: { x: 64, y: 126 },
        elbow: { x: 84, y: 130 },
        wrist: { x: 104, y: 130 },
        hip: { x: 108, y: 128 },
        knee: { x: 138, y: 96 },
        ankle: { x: 152, y: 131 },
        knee2: { x: 124, y: 98 },
        ankle2: { x: 144, y: 74 },
      },
      {
        head: { x: 46, y: 120 },
        shoulder: { x: 64, y: 126 },
        elbow: { x: 84, y: 130 },
        wrist: { x: 104, y: 130 },
        hip: { x: 106, y: 98 },
        knee: { x: 142, y: 88 },
        ankle: { x: 152, y: 131 },
        knee2: { x: 142, y: 76 },
        ankle2: { x: 174, y: 56 },
      },
    ],
  },

  'hamstring-walkouts': {
    prop: 'floor',
    activeLimbs: ['legs'],
    durationMs: 2400,
    keyframes: [
      {
        head: { x: 44, y: 120 },
        shoulder: { x: 62, y: 126 },
        elbow: { x: 82, y: 130 },
        wrist: { x: 102, y: 130 },
        hip: { x: 104, y: 98 },
        knee: { x: 140, y: 90 },
        ankle: { x: 150, y: 131 },
      },
      {
        head: { x: 44, y: 120 },
        shoulder: { x: 62, y: 126 },
        elbow: { x: 82, y: 130 },
        wrist: { x: 102, y: 130 },
        hip: { x: 104, y: 108 },
        knee: { x: 144, y: 118 },
        ankle: { x: 184, y: 131 },
      },
    ],
  },

  'single-leg-rdl-bodyweight': {
    prop: 'floor',
    activeLimbs: ['legs', 'torso'],
    durationMs: 2400,
    keyframes: [
      {
        head: { x: 110, y: 26 },
        shoulder: { x: 110, y: 44 },
        elbow: { x: 106, y: 66 },
        wrist: { x: 110, y: 84 },
        hip: { x: 108, y: 82 },
        knee: { x: 110, y: 108 },
        ankle: { x: 110, y: 132 },
        knee2: { x: 104, y: 108 },
        ankle2: { x: 100, y: 132 },
      },
      {
        head: { x: 154, y: 74 },
        shoulder: { x: 140, y: 78 },
        elbow: { x: 140, y: 100 },
        wrist: { x: 140, y: 118 },
        hip: { x: 104, y: 80 },
        knee: { x: 108, y: 106 },
        ankle: { x: 110, y: 132 },
        knee2: { x: 74, y: 78 },
        ankle2: { x: 44, y: 76 },
      },
    ],
  },

  'elevated-single-leg-hip-thrust': {
    prop: 'chair-back',
    activeLimbs: ['legs', 'core'],
    durationMs: 2200,
    keyframes: [
      {
        head: { x: 64, y: 78 },
        shoulder: { x: 70, y: 92 },
        elbow: { x: 84, y: 98 },
        wrist: { x: 96, y: 104 },
        hip: { x: 104, y: 120 },
        knee: { x: 138, y: 94 },
        ankle: { x: 150, y: 131 },
      },
      {
        head: { x: 64, y: 78 },
        shoulder: { x: 70, y: 92 },
        elbow: { x: 84, y: 98 },
        wrist: { x: 96, y: 104 },
        hip: { x: 108, y: 92 },
        knee: { x: 146, y: 92 },
        ankle: { x: 150, y: 131 },
      },
    ],
  },

  // ================= CALVES =================
  'standing-calf-raises': {
    prop: 'floor',
    activeLimbs: ['legs'],
    durationMs: 1900,
    keyframes: [
      {
        head: { x: 110, y: 28 },
        shoulder: { x: 110, y: 46 },
        elbow: { x: 104, y: 66 },
        wrist: { x: 108, y: 84 },
        hip: { x: 110, y: 82 },
        knee: { x: 112, y: 108 },
        ankle: { x: 110, y: 132 },
      },
      {
        head: { x: 110, y: 18 },
        shoulder: { x: 110, y: 36 },
        elbow: { x: 104, y: 56 },
        wrist: { x: 108, y: 74 },
        hip: { x: 110, y: 72 },
        knee: { x: 112, y: 98 },
        ankle: { x: 112, y: 122 },
      },
    ],
  },

  'bent-knee-soleus-raises': {
    prop: 'wall',
    activeLimbs: ['legs'],
    durationMs: 2000,
    keyframes: [
      {
        head: { x: 152, y: 56 },
        shoulder: { x: 156, y: 74 },
        elbow: { x: 144, y: 88 },
        wrist: { x: 136, y: 100 },
        hip: { x: 154, y: 106 },
        knee: { x: 122, y: 106 },
        ankle: { x: 120, y: 132 },
      },
      {
        head: { x: 152, y: 54 },
        shoulder: { x: 156, y: 72 },
        elbow: { x: 144, y: 86 },
        wrist: { x: 136, y: 98 },
        hip: { x: 154, y: 104 },
        knee: { x: 122, y: 100 },
        ankle: { x: 122, y: 122 },
      },
    ],
  },

  'single-leg-deficit-calf-raise': {
    prop: 'step',
    activeLimbs: ['legs'],
    durationMs: 2100,
    keyframes: [
      {
        head: { x: 110, y: 30 },
        shoulder: { x: 110, y: 46 },
        elbow: { x: 104, y: 66 },
        wrist: { x: 108, y: 82 },
        hip: { x: 110, y: 82 },
        knee: { x: 110, y: 104 },
        ankle: { x: 108, y: 126 },
      },
      {
        head: { x: 110, y: 16 },
        shoulder: { x: 110, y: 32 },
        elbow: { x: 104, y: 52 },
        wrist: { x: 108, y: 68 },
        hip: { x: 110, y: 68 },
        knee: { x: 110, y: 92 },
        ankle: { x: 112, y: 112 },
      },
    ],
  },

  // ================= FULL BODY & ACADEMY SKILLS =================
  'inchworm-walkouts': {
    prop: 'floor',
    activeLimbs: ['arms', 'core', 'legs'],
    durationMs: 2800,
    keyframes: [
      {
        head: { x: 86, y: 62 },
        shoulder: { x: 84, y: 74 },
        elbow: { x: 90, y: 102 },
        wrist: { x: 96, y: 131 },
        hip: { x: 64, y: 76 },
        knee: { x: 62, y: 104 },
        ankle: { x: 60, y: 131 },
      },
      {
        head: { x: 168, y: 76 },
        shoulder: { x: 154, y: 84 },
        elbow: { x: 154, y: 108 },
        wrist: { x: 154, y: 131 },
        hip: { x: 100, y: 104 },
        knee: { x: 80, y: 118 },
        ankle: { x: 60, y: 131 },
      },
    ],
  },

  'mountain-climber-burpee': {
    prop: 'floor',
    activeLimbs: ['arms', 'legs', 'core'],
    durationMs: 2600,
    keyframes: [
      {
        head: { x: 110, y: 20 },
        shoulder: { x: 110, y: 36 },
        elbow: { x: 108, y: 22 },
        wrist: { x: 110, y: 10 },
        hip: { x: 110, y: 74 },
        knee: { x: 112, y: 100 },
        ankle: { x: 110, y: 124 },
      },
      {
        head: { x: 168, y: 76 },
        shoulder: { x: 152, y: 84 },
        elbow: { x: 152, y: 108 },
        wrist: { x: 152, y: 131 },
        hip: { x: 98, y: 104 },
        knee: { x: 66, y: 118 },
        ankle: { x: 36, y: 131 },
      },
    ],
  },

  'cal-pullups': {
    prop: 'bar',
    activeLimbs: ['arms', 'torso'],
    durationMs: 2200,
    keyframes: [
      {
        head: { x: 110, y: 56 },
        shoulder: { x: 110, y: 64 },
        elbow: { x: 102, y: 42 },
        wrist: { x: 100, y: 22 },
        elbow2: { x: 118, y: 42 },
        wrist2: { x: 120, y: 22 },
        hip: { x: 110, y: 96 },
        knee: { x: 110, y: 114 },
        ankle: { x: 110, y: 132 },
      },
      {
        head: { x: 110, y: 20 },
        shoulder: { x: 110, y: 34 },
        elbow: { x: 90, y: 42 },
        wrist: { x: 100, y: 22 },
        elbow2: { x: 130, y: 42 },
        wrist2: { x: 120, y: 22 },
        hip: { x: 110, y: 68 },
        knee: { x: 110, y: 92 },
        ankle: { x: 110, y: 116 },
      },
    ],
  },

  'cal-hanging-knee-raises': {
    prop: 'bar',
    activeLimbs: ['core', 'legs'],
    durationMs: 2200,
    keyframes: [
      {
        head: { x: 108, y: 54 },
        shoulder: { x: 108, y: 62 },
        elbow: { x: 108, y: 42 },
        wrist: { x: 108, y: 22 },
        hip: { x: 108, y: 94 },
        knee: { x: 108, y: 114 },
        ankle: { x: 108, y: 132 },
      },
      {
        head: { x: 106, y: 54 },
        shoulder: { x: 106, y: 62 },
        elbow: { x: 108, y: 42 },
        wrist: { x: 108, y: 22 },
        hip: { x: 114, y: 92 },
        knee: { x: 136, y: 74 },
        ankle: { x: 134, y: 96 },
      },
    ],
  },

  'cal-muscle-ups': {
    prop: 'bar',
    activeLimbs: ['arms', 'torso'],
    durationMs: 2600,
    keyframes: [
      {
        head: { x: 106, y: 54 },
        shoulder: { x: 106, y: 62 },
        elbow: { x: 108, y: 42 },
        wrist: { x: 110, y: 26 },
        hip: { x: 104, y: 94 },
        knee: { x: 104, y: 114 },
        ankle: { x: 104, y: 132 },
      },
      {
        head: { x: 114, y: 12 },
        shoulder: { x: 112, y: 24 },
        elbow: { x: 102, y: 34 },
        wrist: { x: 110, y: 26 },
        hip: { x: 110, y: 58 },
        knee: { x: 110, y: 86 },
        ankle: { x: 110, y: 112 },
      },
    ],
  },

  'cal-front-lever': {
    prop: 'bar',
    activeLimbs: ['core', 'torso', 'arms'],
    durationMs: 2600,
    keyframes: [
      {
        head: { x: 64, y: 62 },
        shoulder: { x: 80, y: 64 },
        elbow: { x: 96, y: 42 },
        wrist: { x: 112, y: 22 },
        hip: { x: 122, y: 64 },
        knee: { x: 150, y: 64 },
        ankle: { x: 178, y: 64 },
      },
      {
        head: { x: 64, y: 60 },
        shoulder: { x: 80, y: 62 },
        elbow: { x: 96, y: 42 },
        wrist: { x: 112, y: 22 },
        hip: { x: 122, y: 62 },
        knee: { x: 150, y: 62 },
        ankle: { x: 178, y: 62 },
      },
    ],
  },

  'cal-back-lever': {
    prop: 'bar',
    activeLimbs: ['arms', 'torso', 'core'],
    durationMs: 2600,
    keyframes: [
      {
        head: { x: 158, y: 64 },
        shoulder: { x: 142, y: 64 },
        elbow: { x: 126, y: 42 },
        wrist: { x: 110, y: 22 },
        hip: { x: 100, y: 64 },
        knee: { x: 72, y: 64 },
        ankle: { x: 44, y: 64 },
      },
      {
        head: { x: 158, y: 62 },
        shoulder: { x: 142, y: 62 },
        elbow: { x: 126, y: 42 },
        wrist: { x: 110, y: 22 },
        hip: { x: 100, y: 62 },
        knee: { x: 72, y: 62 },
        ankle: { x: 44, y: 62 },
      },
    ],
  },

  'cal-planche-progressions': {
    prop: 'floor',
    activeLimbs: ['arms', 'core'],
    durationMs: 2400,
    keyframes: [
      {
        head: { x: 162, y: 80 },
        shoulder: { x: 146, y: 88 },
        elbow: { x: 138, y: 110 },
        wrist: { x: 130, y: 131 },
        hip: { x: 100, y: 90 },
        knee: { x: 72, y: 92 },
        ankle: { x: 44, y: 94 },
      },
      {
        head: { x: 166, y: 80 },
        shoulder: { x: 150, y: 88 },
        elbow: { x: 140, y: 110 },
        wrist: { x: 130, y: 131 },
        hip: { x: 102, y: 88 },
        knee: { x: 74, y: 88 },
        ankle: { x: 46, y: 88 },
      },
    ],
  },

  // ================= NEW EXERCISES POSES =================
  'decline-pushups': {
    prop: 'chair-back',
    activeLimbs: ['arms'],
    durationMs: 2100,
    keyframes: [
      {
        head: { x: 170, y: 96 },
        shoulder: { x: 152, y: 102 },
        elbow: { x: 154, y: 118 },
        wrist: { x: 154, y: 131 },
        hip: { x: 106, y: 96 },
        knee: { x: 82, y: 94 },
        ankle: { x: 58, y: 92 },
      },
      {
        head: { x: 172, y: 118 },
        shoulder: { x: 154, y: 120 },
        elbow: { x: 132, y: 114 },
        wrist: { x: 154, y: 131 },
        hip: { x: 108, y: 106 },
        knee: { x: 82, y: 100 },
        ankle: { x: 58, y: 92 },
      },
    ],
  },

  'arm-circles-and-holds': {
    prop: 'floor',
    activeLimbs: ['arms'],
    durationMs: 2000,
    keyframes: [
      {
        head: { x: 110, y: 26 },
        shoulder: { x: 110, y: 46 },
        elbow: { x: 86, y: 60 },
        wrist: { x: 74, y: 74 },
        elbow2: { x: 134, y: 60 },
        wrist2: { x: 146, y: 74 },
        hip: { x: 110, y: 84 },
        knee: { x: 106, y: 108 },
        ankle: { x: 104, y: 132 },
        knee2: { x: 114, y: 108 },
        ankle2: { x: 116, y: 132 },
      },
      {
        head: { x: 110, y: 26 },
        shoulder: { x: 110, y: 46 },
        elbow: { x: 78, y: 44 },
        wrist: { x: 54, y: 44 },
        elbow2: { x: 142, y: 44 },
        wrist2: { x: 166, y: 44 },
        hip: { x: 110, y: 84 },
        knee: { x: 106, y: 108 },
        ankle: { x: 104, y: 132 },
        knee2: { x: 114, y: 108 },
        ankle2: { x: 116, y: 132 },
      },
    ],
  },

  'cobra-tricep-press': {
    prop: 'floor',
    activeLimbs: ['arms'],
    durationMs: 2200,
    keyframes: [
      {
        head: { x: 164, y: 118 },
        shoulder: { x: 146, y: 122 },
        elbow: { x: 130, y: 118 },
        wrist: { x: 146, y: 131 },
        hip: { x: 96, y: 126 },
        knee: { x: 64, y: 128 },
        ankle: { x: 32, y: 130 },
      },
      {
        head: { x: 160, y: 82 },
        shoulder: { x: 144, y: 94 },
        elbow: { x: 145, y: 114 },
        wrist: { x: 146, y: 131 },
        hip: { x: 96, y: 124 },
        knee: { x: 64, y: 128 },
        ankle: { x: 32, y: 130 },
      },
    ],
  },

  'side-plank-dips': {
    prop: 'floor',
    activeLimbs: ['core'],
    durationMs: 2100,
    keyframes: [
      {
        head: { x: 168, y: 86 },
        shoulder: { x: 152, y: 94 },
        elbow: { x: 152, y: 130 },
        wrist: { x: 170, y: 130 },
        hip: { x: 100, y: 106 },
        knee: { x: 68, y: 118 },
        ankle: { x: 36, y: 131 },
      },
      {
        head: { x: 168, y: 94 },
        shoulder: { x: 152, y: 100 },
        elbow: { x: 152, y: 130 },
        wrist: { x: 170, y: 130 },
        hip: { x: 100, y: 128 },
        knee: { x: 68, y: 130 },
        ankle: { x: 36, y: 131 },
      },
    ],
  },

  'v-ups': {
    prop: 'floor',
    activeLimbs: ['core'],
    durationMs: 2200,
    keyframes: [
      {
        head: { x: 54, y: 118 },
        shoulder: { x: 72, y: 124 },
        elbow: { x: 48, y: 122 },
        wrist: { x: 26, y: 120 },
        hip: { x: 114, y: 128 },
        knee: { x: 148, y: 126 },
        ankle: { x: 182, y: 124 },
      },
      {
        head: { x: 88, y: 74 },
        shoulder: { x: 96, y: 92 },
        elbow: { x: 118, y: 78 },
        wrist: { x: 140, y: 66 },
        hip: { x: 114, y: 128 },
        knee: { x: 130, y: 96 },
        ankle: { x: 144, y: 68 },
      },
    ],
  },

  'wall-sit-hold': {
    prop: 'wall',
    activeLimbs: ['legs'],
    durationMs: 2600,
    keyframes: [
      {
        head: { x: 154, y: 56 },
        shoulder: { x: 158, y: 72 },
        elbow: { x: 146, y: 88 },
        wrist: { x: 138, y: 100 },
        hip: { x: 156, y: 104 },
        knee: { x: 120, y: 104 },
        ankle: { x: 120, y: 132 },
      },
      {
        head: { x: 154, y: 57 },
        shoulder: { x: 158, y: 73 },
        elbow: { x: 146, y: 89 },
        wrist: { x: 138, y: 101 },
        hip: { x: 156, y: 105 },
        knee: { x: 120, y: 105 },
        ankle: { x: 120, y: 132 },
      },
    ],
  },

  'sissy-squat-assisted': {
    prop: 'doorframe',
    activeLimbs: ['legs'],
    durationMs: 2300,
    keyframes: [
      {
        head: { x: 108, y: 26 },
        shoulder: { x: 110, y: 44 },
        elbow: { x: 128, y: 48 },
        wrist: { x: 148, y: 48 },
        hip: { x: 110, y: 82 },
        knee: { x: 110, y: 108 },
        ankle: { x: 110, y: 132 },
      },
      {
        head: { x: 76, y: 60 },
        shoulder: { x: 86, y: 74 },
        elbow: { x: 118, y: 62 },
        wrist: { x: 148, y: 50 },
        hip: { x: 108, y: 102 },
        knee: { x: 132, y: 116 },
        ankle: { x: 110, y: 128 },
      },
    ],
  },

  'good-mornings-bodyweight': {
    prop: 'floor',
    activeLimbs: ['legs', 'torso'],
    durationMs: 2300,
    keyframes: [
      {
        head: { x: 110, y: 26 },
        shoulder: { x: 110, y: 44 },
        elbow: { x: 96, y: 36 },
        wrist: { x: 106, y: 26 },
        hip: { x: 108, y: 82 },
        knee: { x: 110, y: 108 },
        ankle: { x: 110, y: 132 },
      },
      {
        head: { x: 152, y: 74 },
        shoulder: { x: 138, y: 78 },
        elbow: { x: 138, y: 66 },
        wrist: { x: 148, y: 68 },
        hip: { x: 96, y: 82 },
        knee: { x: 106, y: 108 },
        ankle: { x: 110, y: 132 },
      },
    ],
  },

  'nordic-curl-negatives': {
    prop: 'chair-back',
    activeLimbs: ['legs'],
    durationMs: 2600,
    keyframes: [
      {
        head: { x: 104, y: 42 },
        shoulder: { x: 104, y: 58 },
        elbow: { x: 114, y: 74 },
        wrist: { x: 126, y: 80 },
        hip: { x: 104, y: 94 },
        knee: { x: 104, y: 131 },
        ankle: { x: 64, y: 131 },
      },
      {
        head: { x: 162, y: 106 },
        shoulder: { x: 148, y: 110 },
        elbow: { x: 160, y: 118 },
        wrist: { x: 170, y: 128 },
        hip: { x: 124, y: 120 },
        knee: { x: 104, y: 131 },
        ankle: { x: 64, y: 131 },
      },
    ],
  },

  'donkey-kicks': {
    prop: 'floor',
    activeLimbs: ['legs'],
    durationMs: 2000,
    keyframes: [
      {
        head: { x: 154, y: 78 },
        shoulder: { x: 138, y: 86 },
        elbow: { x: 138, y: 108 },
        wrist: { x: 138, y: 131 },
        hip: { x: 84, y: 88 },
        knee: { x: 84, y: 131 },
        ankle: { x: 56, y: 131 },
        knee2: { x: 88, y: 118 },
        ankle2: { x: 64, y: 122 },
      },
      {
        head: { x: 154, y: 78 },
        shoulder: { x: 138, y: 86 },
        elbow: { x: 138, y: 108 },
        wrist: { x: 138, y: 131 },
        hip: { x: 84, y: 88 },
        knee: { x: 46, y: 74 },
        ankle: { x: 42, y: 46 },
        knee2: { x: 84, y: 131 },
        ankle2: { x: 56, y: 131 },
      },
    ],
  },

  'tibialis-wall-raises': {
    prop: 'wall',
    activeLimbs: ['legs'],
    durationMs: 1800,
    keyframes: [
      {
        head: { x: 154, y: 28 },
        shoulder: { x: 158, y: 46 },
        elbow: { x: 154, y: 66 },
        wrist: { x: 154, y: 84 },
        hip: { x: 156, y: 84 },
        knee: { x: 142, y: 108 },
        ankle: { x: 128, y: 132 },
      },
      {
        head: { x: 154, y: 28 },
        shoulder: { x: 158, y: 46 },
        elbow: { x: 154, y: 66 },
        wrist: { x: 154, y: 84 },
        hip: { x: 156, y: 84 },
        knee: { x: 142, y: 108 },
        ankle: { x: 128, y: 125 },
      },
    ],
  },

  'mountain-climbers': {
    prop: 'floor',
    activeLimbs: ['legs', 'core', 'arms'],
    durationMs: 1500,
    keyframes: [
      {
        head: { x: 168, y: 76 },
        shoulder: { x: 152, y: 84 },
        elbow: { x: 152, y: 108 },
        wrist: { x: 152, y: 131 },
        hip: { x: 102, y: 102 },
        knee: { x: 126, y: 106 },
        ankle: { x: 122, y: 126 },
        knee2: { x: 68, y: 118 },
        ankle2: { x: 38, y: 131 },
      },
      {
        head: { x: 168, y: 76 },
        shoulder: { x: 152, y: 84 },
        elbow: { x: 152, y: 108 },
        wrist: { x: 152, y: 131 },
        hip: { x: 102, y: 102 },
        knee: { x: 68, y: 118 },
        ankle: { x: 38, y: 131 },
        knee2: { x: 126, y: 106 },
        ankle2: { x: 122, y: 126 },
      },
    ],
  },
}

// Alias related exercises to their exact matching biomechanical pose spec
const EXERCISE_ALIAS: Record<string, string> = {
  'archer-pushups': 'standard-pushups',
  'diamond-pushups': 'standard-pushups',
  'wide-grip-pushups': 'standard-pushups',
  'pseudo-planche-pushups': 'standard-pushups',
  'sphinx-pushups': 'bodyweight-tricep-extensions',
  'wall-pushups-chest': 'cal-wall-pushups',
  'standing-wall-angels': 'wall-scapular-slides',
  'superman-back-extensions': 'prone-y-t-w-raises',
  'towel-door-rows': 'pelican-curl-negatives',
  'hindu-pushups': 'pike-pushups',
  'wall-handstand-hold': 'cal-handstand-pushups',
  'isometric-wall-bicep-hold': 'isometric-towel-bicep-curl',
  'table-edge-chin-rows': 'doorway-inverted-row',
  'chin-ups': 'cal-pullups',
  'finger-open-close-burnout': 'arm-circles-and-holds',
  'knuckle-plank-hold': 'standard-pushups',
  'false-grip-hang': 'dead-hang-or-towel-hang',
  'glute-march-bicycle-crunch': 'dead-bug',
  'jump-squats': 'bodyweight-squat',
  'staggered-stance-rdl': 'single-leg-rdl-bodyweight',
  'fire-hydrants': 'donkey-kicks',
  'frog-pumps': 'glute-bridges',
  'pogo-ankle-hops': 'standing-calf-raises',
  'single-leg-bent-knee-calf-raise': 'single-leg-deficit-calf-raise',
  'jumping-jacks-flow': 'arm-circles-and-holds',
  'bear-crawl-shoulder-taps': 'wrist-extensor-flexor-pulses',
  'cal-standard-pushups': 'standard-pushups',
  'cal-diamond-pushups': 'standard-pushups',
  'cal-pike-pushups': 'pike-pushups',
  'cal-bodyweight-squats': 'bodyweight-squat',
  'cal-plank': 'forearm-plank',
  'cal-assisted-pullups': 'cal-pullups',
  'cal-bulgarian-split-squats': 'bulgarian-split-squat',
  'fingertip-wall-holds': 'forearm-plank',
  'towel-sliding-leg-curls': 'hamstring-walkouts',
  'burpee-pushup-sprawl': 'mountain-climber-burpee',
}

const MOTION_FALLBACK: Record<DemoMotion, string> = {
  pushup: 'standard-pushups',
  squat: 'bodyweight-squat',
  plank: 'forearm-plank',
  lunge: 'reverse-lunge',
  pull: 'cal-pullups',
  dip: 'bench-tricep-dips',
  raise: 'prone-y-t-w-raises',
  bridge: 'glute-bridges',
  calf: 'standing-calf-raises',
  burpee: 'mountain-climber-burpee',
  curl: 'backpack-bicep-curls',
  crunch: 'dead-bug',
}

export function getPoseSpec(
  exerciseId?: string,
  motionType: DemoMotion = 'squat'
): ExercisePoseSpec {
  if (exerciseId) {
    const resolvedId = EXERCISE_ALIAS[exerciseId] ?? exerciseId
    if (POSES[resolvedId]) return POSES[resolvedId]
  }
  const fallbackKey = MOTION_FALLBACK[motionType] ?? 'bodyweight-squat'
  return POSES[fallbackKey]
}
