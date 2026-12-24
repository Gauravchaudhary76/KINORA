import { AnimatePresence, motion } from 'framer-motion'
import {
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Smartphone,
  User,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'

export function AuthModal() {
  const {
    authModalOpen,
    authModalInitialTab,
    closeAuthModal,
    signIn,
    signUp,
    isCloudConfigured,
  } = useAuth()

  const [mode, setMode] = useState<'signin' | 'signup'>(authModalInitialTab)
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  useEffect(() => {
    if (authModalOpen) {
      setMode(authModalInitialTab)
      setErrorMsg(null)
      setSuccessMsg(null)
    }
  }, [authModalOpen, authModalInitialTab])

  if (!authModalOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setSuccessMsg(null)

    if (!email.trim() || !password) {
      setErrorMsg('Please enter your email and password.')
      return
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.')
      return
    }

    setSubmitting(true)
    if (mode === 'signin') {
      const res = await signIn(email, password)
      setSubmitting(false)
      if (!res.ok) {
        setErrorMsg(res.error ?? 'Could not sign in.')
      }
    } else {
      const res = await signUp(email, password, displayName)
      setSubmitting(false)
      if (!res.ok) {
        setErrorMsg(res.error ?? 'Could not create account.')
      } else if (res.needsEmailVerification) {
        setSuccessMsg(
          'Account created! Check your email inbox for the confirmation link, then sign in on PC or mobile.'
        )
      }
    }
  }

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="kinora-auth-heading"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          className="kin-hero-surface w-full max-w-md rounded-2xl p-6 relative space-y-5"
        >
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close sign in dialog"
            className="absolute top-4 right-4 p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-[var(--ff-border)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-lime-400/15 border border-lime-400/30 text-[var(--ff-accent)] text-[11px] font-bold uppercase tracking-wider mb-2">
              <Cloud className="w-3.5 h-3.5" />
              <span>PC &amp; Mobile Cloud Sync</span>
            </div>
            <h2
              id="kinora-auth-heading"
              className="text-2xl font-extrabold tracking-tight"
            >
              {mode === 'signin' ? 'Sign In to KINORA' : 'Create KINORA Account'}
            </h2>
            <p className="text-xs text-[var(--ff-muted)] mt-1">
              Save workouts, weekly plans, AI Form Coach stats, KINORA Run GPS
              logs, and FuelScan diary across PC and mobile.
            </p>
          </div>

          {/* Tabs */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-black/30 border border-[var(--ff-border)]">
            <button
              type="button"
              onClick={() => {
                setMode('signin')
                setErrorMsg(null)
                setSuccessMsg(null)
              }}
              className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                mode === 'signin'
                  ? 'bg-lime-400 text-black'
                  : 'text-[var(--ff-muted)] hover:text-[var(--ff-text)]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup')
                setErrorMsg(null)
                setSuccessMsg(null)
              }}
              className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                mode === 'signup'
                  ? 'bg-lime-400 text-black'
                  : 'text-[var(--ff-muted)] hover:text-[var(--ff-text)]'
              }`}
            >
              Sign Up
            </button>
          </div>

          {!isCloudConfigured && (
            <div className="p-3 rounded-xl bg-amber-400/10 border border-amber-400/30 text-xs text-amber-300">
              Cloud backend keys are missing in this build. Add{' '}
              <code>VITE_SUPABASE_URL</code> and{' '}
              <code>VITE_SUPABASE_ANON_KEY</code> to enable cross-device auth.
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-300">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-xs text-emerald-300 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs text-[var(--ff-muted)] mb-1">
                  Display Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[var(--ff-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Gaurav"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-black/35 border border-[var(--ff-border)] text-sm focus:border-lime-400 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs text-[var(--ff-muted)] mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[var(--ff-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="athlete@example.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-black/35 border border-[var(--ff-border)] text-sm focus:border-lime-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-[var(--ff-muted)] mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[var(--ff-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-black/35 border border-[var(--ff-border)] text-sm focus:border-lime-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ff-muted)] hover:text-[var(--ff-text)] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !isCloudConfigured}
              className="w-full py-3 rounded-xl bg-lime-400 text-black font-extrabold text-sm hover:bg-lime-300 disabled:opacity-50 transition cursor-pointer"
            >
              {submitting
                ? mode === 'signin'
                  ? 'Signing In...'
                  : 'Creating Account...'
                : mode === 'signin'
                  ? 'Sign In & Sync Data'
                  : 'Sign Up & Save to Cloud'}
            </button>
          </form>

          <div className="pt-2 border-t border-[var(--ff-border)] flex items-center gap-2 text-[11px] text-[var(--ff-muted)]">
            <Smartphone className="w-3.5 h-3.5 text-lime-400 shrink-0" />
            <span>
              Your local progress merges automatically on sign in so nothing is
              lost between devices.
            </span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
