import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision'
import {
  Activity,
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Timer,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useApp } from '../../context/AppContext'
import {
  POSE_CONNECTIONS,
  analyzePoseFrame,
  generateSimulatedLandmarks,
  type CoachExerciseType,
  type PoseAnalysisResult,
  type PoseLandmark,
  type RepPhase,
} from '../../utils/poseAnalysis'
import { GlassCard } from '../common/GlassCard'

const COACH_EXERCISES: {
  id: CoachExerciseType
  subtitle: string
  angleLabel: string
}[] = [
  { id: 'Squats', subtitle: 'Knee depth, alignment & back angle', angleLabel: 'Knee Angle' },
  { id: 'Push-ups', subtitle: 'Elbow depth & core plank line', angleLabel: 'Elbow Angle' },
  { id: 'Lunges', subtitle: 'Front knee depth & upright torso', angleLabel: 'Knee Angle' },
  { id: 'Plank', subtitle: 'Shoulder-hip-ankle alignment hold', angleLabel: 'Body Line' },
]

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'

function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  landmarks: PoseLandmark[],
  hasIssue: boolean,
  mirrored: boolean
) {
  ctx.clearRect(0, 0, width, height)
  const strokeColor = hasIssue ? '#fbbf24' : '#a3e635'
  const glowColor = hasIssue
    ? 'rgba(251, 191, 36, 0.55)'
    : 'rgba(163, 230, 53, 0.6)'

  const toCanvas = (pt: PoseLandmark) => ({
    x: (mirrored ? 1 - pt.x : pt.x) * width,
    y: pt.y * height,
  })

  ctx.save()
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.strokeStyle = strokeColor
  ctx.shadowColor = glowColor
  ctx.shadowBlur = 10

  for (const [startIdx, endIdx] of POSE_CONNECTIONS) {
    const a = landmarks[startIdx]
    const b = landmarks[endIdx]
    if (!a || !b) continue
    if ((a.visibility ?? 1) < 0.2 || (b.visibility ?? 1) < 0.2) continue
    const p1 = toCanvas(a)
    const p2 = toCanvas(b)
    ctx.beginPath()
    ctx.moveTo(p1.x, p1.y)
    ctx.lineTo(p2.x, p2.y)
    ctx.stroke()
  }

  for (const idx of [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) {
    const pt = landmarks[idx]
    if (!pt || (pt.visibility ?? 1) < 0.2) continue
    const p = toCanvas(pt)
    ctx.beginPath()
    ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2)
    ctx.fillStyle = '#090b0f'
    ctx.fill()
    ctx.lineWidth = 2.5
    ctx.strokeStyle = strokeColor
    ctx.stroke()
  }
  ctx.restore()
}

export function AiFormCoachView() {
  const { state, recordCoachSession } = useApp()
  const [selectedExercise, setSelectedExercise] =
    useState<CoachExerciseType>('Squats')
  const [cameraState, setCameraState] = useState<
    'idle' | 'loading' | 'active' | 'simulated' | 'denied' | 'error'
  >('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [reps, setReps] = useState(0)
  const [elapsedSec, setElapsedSec] = useState(0)
  const [analysis, setAnalysis] = useState<PoseAnalysisResult>({
    primaryAngle: 180,
    secondaryAngle: 180,
    formScore: 95,
    qualityLabel: 'Excellent',
    feedback: ['Select an exercise and start your camera when ready.'],
    nextPhase: 'up',
    repIncrement: 0,
    hasIssue: false,
  })
  const [savedToast, setSavedToast] = useState(false)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const landmarkerRef = useRef<PoseLandmarker | null>(null)
  const rafRef = useRef<number | null>(null)
  const phaseRef = useRef<RepPhase>('up')
  const scoreSamplesRef = useRef<number[]>([])
  const simStartRef = useRef<number>(0)

  const stopAllStreams = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    const canvas = canvasRef.current
    if (canvas) {
      const ctx = canvas.getContext('2d')
      ctx?.clearRect(0, 0, canvas.width, canvas.height)
    }
  }, [])

  useEffect(() => {
    return () => {
      stopAllStreams()
      landmarkerRef.current?.close()
      landmarkerRef.current = null
    }
  }, [stopAllStreams])

  // Workout timer while active or simulated
  useEffect(() => {
    if (cameraState !== 'active' && cameraState !== 'simulated') return
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1)
    }, 1000)
    return () => window.clearInterval(id)
  }, [cameraState])

  const resetSessionCounters = () => {
    setReps(0)
    setElapsedSec(0)
    phaseRef.current = 'up'
    scoreSamplesRef.current = []
  }

  const processLandmarks = useCallback(
    (landmarks: PoseLandmark[], mirrored: boolean) => {
      const res = analyzePoseFrame(
        selectedExercise,
        landmarks,
        phaseRef.current
      )
      phaseRef.current = res.nextPhase
      if (res.repIncrement > 0) {
        setReps((r) => r + res.repIncrement)
      }
      scoreSamplesRef.current.push(res.formScore)
      setAnalysis(res)

      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) {
          drawSkeleton(
            ctx,
            canvas.width,
            canvas.height,
            landmarks,
            res.hasIssue,
            mirrored
          )
        }
      }
    },
    [selectedExercise]
  )

  const startLiveCamera = async () => {
    stopAllStreams()
    resetSessionCounters()
    setErrorMessage(null)

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraState('error')
      setErrorMessage(
        'Camera access is not supported in this browser environment.'
      )
      return
    }

    setCameraState('loading')

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      })
      streamRef.current = stream

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }

      if (!landmarkerRef.current) {
        const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm')
        landmarkerRef.current = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MODEL_URL,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
        })
      }

      setCameraState('active')

      let lastVideoTime = -1
      const tick = () => {
        const video = videoRef.current
        const canvas = canvasRef.current
        const landmarker = landmarkerRef.current
        if (!video || !canvas || !landmarker || !streamRef.current) return

        if (video.readyState >= 2) {
          if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
            canvas.width = video.videoWidth || 640
            canvas.height = video.videoHeight || 480
          }
          if (video.currentTime !== lastVideoTime) {
            lastVideoTime = video.currentTime
            const detected = landmarker.detectForVideo(video, performance.now())
            const firstPose = detected.landmarks?.[0]
            if (firstPose) {
              processLandmarks(firstPose, true)
            }
          }
        }
        rafRef.current = requestAnimationFrame(tick)
      }
      rafRef.current = requestAnimationFrame(tick)
    } catch (err) {
      stopAllStreams()
      const domErr = err as DOMException
      if (
        domErr?.name === 'NotAllowedError' ||
        domErr?.name === 'PermissionDeniedError'
      ) {
        setCameraState('denied')
        setErrorMessage(
          'Camera permission was denied. Enable camera access in your browser settings or try Interactive Pose Simulation below.'
        )
      } else if (domErr?.name === 'NotFoundError') {
        setCameraState('error')
        setErrorMessage(
          'No camera device was detected. Connect a webcam or use Interactive Pose Simulation.'
        )
      } else {
        setCameraState('error')
        setErrorMessage(
          'Could not initialize camera or pose model. Check camera access or try Interactive Pose Simulation.'
        )
      }
    }
  }

  const startSimulationMode = () => {
    stopAllStreams()
    resetSessionCounters()
    setErrorMessage(null)
    setCameraState('simulated')
    simStartRef.current = performance.now()

    const canvas = canvasRef.current
    if (canvas) {
      canvas.width = 640
      canvas.height = 480
    }

    const tick = (now: number) => {
      const elapsed = (now - simStartRef.current) / 1000
      const simLandmarks = generateSimulatedLandmarks(selectedExercise, elapsed)
      processLandmarks(simLandmarks, false)
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }

  const handleStopCamera = () => {
    stopAllStreams()
    setCameraState('idle')
  }

  const handleSaveSession = () => {
    const samples = scoreSamplesRef.current
    const avgScore =
      samples.length > 0
        ? Math.round(samples.reduce((a, b) => a + b, 0) / samples.length)
        : analysis.formScore

    recordCoachSession({
      exercise: selectedExercise,
      reps: selectedExercise === 'Plank' ? 1 : Math.max(1, reps),
      durationSeconds: Math.max(15, elapsedSec),
      averageFormScore: avgScore,
    })
    setSavedToast(true)
    setTimeout(() => setSavedToast(false), 2400)
  }

  const activeMeta =
    COACH_EXERCISES.find((item) => item.id === selectedExercise) ??
    COACH_EXERCISES[0]

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0')
    const s = String(sec % 60).padStart(2, '0')
    return `${m}:${s}`
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-lime-400/10 border border-lime-400/25 text-lime-400 text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>MediaPipe Pose Landmarker • On-Device</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">AI Form Coach</h1>
          <p className="text-sm text-[var(--ff-muted)] mt-1">
            Real-time joint angle analysis, skeleton overlay, automatic rep
            counting, and instant posture cues.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs px-3.5 py-2 rounded-xl bg-emerald-400/10 border border-emerald-400/25 text-emerald-300">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>100% local processing — camera video is never uploaded or stored.</span>
        </div>
      </div>

      {/* Exercise Selector */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {COACH_EXERCISES.map((ex) => {
          const active = selectedExercise === ex.id
          return (
            <button
              key={ex.id}
              type="button"
              onClick={() => {
                setSelectedExercise(ex.id)
                resetSessionCounters()
              }}
              className={`p-4 rounded-2xl text-left border transition cursor-pointer ${
                active
                  ? 'bg-lime-400 text-black border-lime-400 shadow-[0_0_24px_rgba(163,230,53,0.3)]'
                  : 'glass-panel hover:border-lime-400/40'
              }`}
            >
              <div className="font-bold text-base">{ex.id}</div>
              <div
                className={`text-xs mt-1 ${
                  active ? 'text-black/75' : 'text-[var(--ff-muted)]'
                }`}
              >
                {ex.subtitle}
              </div>
            </button>
          )
        })}
      </div>

      {/* Main Coach Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Camera + Canvas Feed */}
        <GlassCard className="xl:col-span-2 p-4 space-y-4">
          <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black/70 border border-[var(--ff-border)] flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover -scale-x-100 ${
                cameraState === 'active' ? 'block' : 'hidden'
              }`}
            />
            <canvas
              ref={canvasRef}
              className={`absolute inset-0 w-full h-full object-contain pointer-events-none ${
                cameraState === 'active' || cameraState === 'simulated'
                  ? 'block'
                  : 'hidden'
              }`}
            />

            {cameraState === 'idle' && (
              <div className="text-center p-6 max-w-md space-y-4">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-lime-400/15 border border-lime-400/30 flex items-center justify-center text-lime-400">
                  <Camera className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-lg font-bold">
                    Ready to analyze {selectedExercise}
                  </h2>
                  <p className="text-xs text-[var(--ff-muted)] mt-1">
                    Camera permission is only requested when you press Start
                    Camera. Place your device 5–7 ft away showing your full body.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={startLiveCamera}
                    className="px-4 py-2.5 rounded-xl bg-lime-400 text-black font-semibold text-sm flex items-center gap-2 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Start Camera</span>
                  </button>
                  <button
                    type="button"
                    onClick={startSimulationMode}
                    className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-sm font-medium flex items-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4 h-4 text-lime-400" />
                    <span>Pose Demo Simulation</span>
                  </button>
                </div>
              </div>
            )}

            {cameraState === 'loading' && (
              <div className="text-center space-y-3 p-6">
                <div className="w-10 h-10 mx-auto rounded-full border-2 border-lime-400 border-t-transparent animate-spin" />
                <div className="text-sm font-semibold">
                  Initializing camera &amp; MediaPipe Pose Landmarker...
                </div>
              </div>
            )}

            {(cameraState === 'denied' || cameraState === 'error') && (
              <div className="text-center p-6 max-w-md space-y-4">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold">
                    {cameraState === 'denied'
                      ? 'Camera Permission Denied'
                      : 'Camera Unavailable'}
                  </h3>
                  <p className="text-xs text-[var(--ff-muted)] mt-1">
                    {errorMessage}
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={startLiveCamera}
                    className="px-4 py-2 rounded-xl bg-lime-400 text-black text-xs font-semibold cursor-pointer"
                  >
                    Retry Camera
                  </button>
                  <button
                    type="button"
                    onClick={startSimulationMode}
                    className="px-4 py-2 rounded-xl bg-white/10 text-xs font-semibold cursor-pointer"
                  >
                    Try Pose Simulation
                  </button>
                </div>
              </div>
            )}

            {/* Live Overlay Badge */}
            {(cameraState === 'active' || cameraState === 'simulated') && (
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                <span className="px-3 py-1 rounded-full bg-black/70 border border-lime-400/30 text-xs font-semibold text-lime-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-lime-400 animate-pulse" />
                  {cameraState === 'simulated'
                    ? 'Pose Simulation Active'
                    : 'Live Pose Tracking'}
                </span>
                <span className="px-3 py-1 rounded-full bg-black/70 border border-white/15 text-xs font-semibold">
                  {activeMeta.angleLabel}: {analysis.primaryAngle}°
                </span>
              </div>
            )}
          </div>

          {/* Camera Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {cameraState === 'active' || cameraState === 'simulated' ? (
                <button
                  type="button"
                  onClick={handleStopCamera}
                  className="px-4 py-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <CameraOff className="w-4 h-4" />
                  <span>Turn Camera Off</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startLiveCamera}
                  className="px-4 py-2 rounded-xl bg-lime-400 text-black text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>Start Camera</span>
                </button>
              )}

              <button
                type="button"
                onClick={resetSessionCounters}
                className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-[var(--ff-border)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Counter</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleSaveSession}
              className="px-4 py-2 rounded-xl bg-emerald-400/20 hover:bg-emerald-400/30 border border-emerald-400/40 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {savedToast ? 'Session Logged!' : 'Save Session to Progress'}
              </span>
            </button>
          </div>
        </GlassCard>

        {/* Live Metrics & Feedback Panel */}
        <div className="space-y-4">
          <GlassCard glow className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-lime-400">
                Current Exercise
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/10 font-semibold">
                {selectedExercise}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-white/5 border border-[var(--ff-border)]">
                <div className="text-[11px] text-[var(--ff-muted)] uppercase">
                  {selectedExercise === 'Plank' ? 'Hold Status' : 'Repetitions'}
                </div>
                <div className="text-3xl font-extrabold text-lime-400 mt-1">
                  {selectedExercise === 'Plank'
                    ? analysis.hasIssue
                      ? 'Adjust'
                      : 'Aligned'
                    : reps}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-white/5 border border-[var(--ff-border)]">
                <div className="text-[11px] text-[var(--ff-muted)] uppercase flex items-center gap-1">
                  <Timer className="w-3 h-3" />
                  <span>Workout Timer</span>
                </div>
                <div className="text-3xl font-extrabold mt-1">
                  {formatTimer(elapsedSec)}
                </div>
              </div>
            </div>

            {/* Form Quality Indicator */}
            <div className="p-3.5 rounded-xl bg-white/5 border border-[var(--ff-border)] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--ff-muted)] flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-lime-400" />
                  Form Quality
                </span>
                <span
                  className={`font-bold ${
                    analysis.qualityLabel === 'Excellent'
                      ? 'text-lime-400'
                      : analysis.qualityLabel === 'Good'
                        ? 'text-emerald-300'
                        : 'text-amber-300'
                  }`}
                >
                  {analysis.formScore}% • {analysis.qualityLabel}
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full transition-all duration-200 ${
                    analysis.formScore >= 85
                      ? 'bg-lime-400'
                      : analysis.formScore >= 68
                        ? 'bg-emerald-400'
                        : 'bg-amber-400'
                  }`}
                  style={{ width: `${analysis.formScore}%` }}
                />
              </div>
            </div>
          </GlassCard>

          {/* Live Posture Feedback */}
          <GlassCard className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-lime-400">
              Live Posture Feedback
            </h2>
            <div className="space-y-2">
              {analysis.feedback.map((msg, i) => (
                <div
                  key={i}
                  className={`p-3 rounded-xl border text-sm font-medium ${
                    msg === 'Excellent form!'
                      ? 'bg-lime-400/10 border-lime-400/30 text-lime-300'
                      : 'bg-amber-400/10 border-amber-400/30 text-amber-200'
                  }`}
                >
                  {msg}
                </div>
              ))}
            </div>

            <p className="text-[11px] text-[var(--ff-muted)] leading-relaxed pt-2 border-t border-[var(--ff-border)]">
              Estimate notice: AI posture feedback is an automated computer-vision
              estimate for home training guidance, not a guaranteed medical or
              certified coaching assessment.
            </p>
          </GlassCard>

          {/* Recent Coach Sessions */}
          {state.coachSessions.length > 0 && (
            <GlassCard className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ff-muted)]">
                Recent Coach Sessions
              </h3>
              {state.coachSessions.slice(0, 3).map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-white/5"
                >
                  <span>
                    <strong>{s.exercise}</strong> ({s.reps} reps / {s.durationSeconds}s)
                  </span>
                  <span className="text-lime-400 font-semibold">
                    {s.averageFormScore}% form
                  </span>
                </div>
              ))}
            </GlassCard>
          )}
        </div>
      </div>
    </div>
  )
}
