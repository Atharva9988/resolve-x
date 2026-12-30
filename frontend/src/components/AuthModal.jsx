import { useState } from 'react'
import { KeyRound, LogOut, ShieldCheck, X } from 'lucide-react'
import { useHelpdesk } from '../context/HelpdeskContext'
import { extractApiError } from '../utils/formatters'

function AuthModalContent({ onClose }) {
  const {
    apiUrl,
    updateApiUrl,
    apiMode,
    setApiMode,
    hasToken,
    currentUser,
    signIn,
    signOut,
  } = useHelpdesk()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [urlDraft, setUrlDraft] = useState(apiUrl)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e) => {
    e.preventDefault()
    if (!username.trim() || !password) {
      setError('Enter both username and password.')
      return
    }
    setLoading(true)
    setError('')
    try {
      if (urlDraft.trim() !== apiUrl) {
        updateApiUrl(urlDraft)
      }
      await signIn({ username: username.trim(), password })
      setPassword('')
    } catch (err) {
      setError(extractApiError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="rx-animate-scale relative z-10 w-full max-w-[440px] overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0F141C] shadow-2xl shadow-black/80">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#D2F836]/12 text-[#D2F836]">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-[16px] font-semibold text-white">Django JWT Session</h2>
            <p className="text-[11px] text-slate-400">POST /api/auth/token/</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.06] hover:text-white"
          aria-label="Close authentication modal"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-4 px-6 py-5">
        {hasToken ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 p-4">
              <p className="text-[13px] font-semibold text-[#34D399]">Connected via SimpleJWT</p>
              <p className="mt-1 text-[12px] text-slate-300">
                Signed in as <strong className="text-white">{currentUser.username}</strong>
              </p>
              <p className="rx-mono mt-1 truncate text-[11px] text-slate-400">{apiUrl}</p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setApiMode(apiMode === 'live' ? 'mock' : 'live')}
                className="flex-1 rounded-xl border border-white/[0.1] px-3 py-2 text-[12.5px] font-medium text-slate-200 hover:bg-white/[0.05]"
              >
                Switch to {apiMode === 'live' ? 'Mock Mode' : 'Live Mode'}
              </button>
              <button
                type="button"
                onClick={() => {
                  signOut()
                  onClose()
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#F95738]/30 bg-[#F95738]/10 px-3.5 py-2 text-[12.5px] font-medium text-[#FF7A61] hover:bg-[#F95738]/20"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleLogin} className="space-y-3.5">
            <p className="text-[12px] leading-relaxed text-slate-400">
              Authenticate against your running ResolveX DRF server to load live tickets, or
              continue exploring in Mock Data mode.
            </p>

            {error && (
              <div className="rounded-xl border border-[#F95738]/30 bg-[#F95738]/10 px-3 py-2 text-[12px] text-[#FF8A75]">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="auth-api-url" className="mb-1 block text-[11.5px] font-medium text-slate-300">
                DRF Base URL
              </label>
              <input
                id="auth-api-url"
                type="url"
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                className="rx-mono h-9.5 w-full rounded-xl border border-white/[0.09] bg-[#0B1016] px-3 text-[12px] text-white outline-none focus:border-[#D2F836]/55"
              />
            </div>

            <div>
              <label htmlFor="auth-username" className="mb-1 block text-[11.5px] font-medium text-slate-300">
                Username
              </label>
              <input
                id="auth-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="django_username"
                className="h-9.5 w-full rounded-xl border border-white/[0.09] bg-[#0B1016] px-3 text-[13px] text-white placeholder:text-slate-500 outline-none focus:border-[#D2F836]/55"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1 block text-[11.5px] font-medium text-slate-300">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-9.5 w-full rounded-xl border border-white/[0.09] bg-[#0B1016] px-3 text-[13px] text-white placeholder:text-slate-500 outline-none focus:border-[#D2F836]/55"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-white/[0.09] px-3.5 py-2 text-[12.5px] text-slate-300 hover:bg-white/[0.05]"
              >
                Stay in Demo
              </button>
              <button
                type="submit"
                disabled={loading}
                className="rx-lime-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[12.5px] disabled:opacity-60"
              >
                <KeyRound className="h-3.5 w-3.5" />
                {loading ? 'Signing in...' : 'Obtain JWT Token'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

export default function AuthModal() {
  const { isAuthModalOpen, setIsAuthModalOpen } = useHelpdesk()
  if (!isAuthModalOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div
        className="rx-animate-fade fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={() => setIsAuthModalOpen(false)}
      />
      <AuthModalContent onClose={() => setIsAuthModalOpen(false)} />
    </div>
  )
}
