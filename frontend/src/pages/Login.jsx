
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShieldCheck, KeyRound } from 'lucide-react'
import { useHelpdesk } from '../context/HelpdeskContext'
import { extractApiError } from '../utils/formatters'

export default function Login() {
  const { signIn, profileLoading, hasToken, authProfile } = useHelpdesk()
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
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
      await signIn({
        username: username.trim(),
        password,
      })

      setPassword('')
      navigate('/', { replace: true })
    } catch (err) {
      setError(extractApiError(err))
    } finally {
      setLoading(false)
    }
  }

  if (profileLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B1016] text-slate-300">
        Restoring your session...
      </div>
    )
  }

  if (hasToken && authProfile) {
    navigate('/', { replace: true })
    return null
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0B1016] px-4 text-white">
      <div className="w-full max-w-md rounded-2xl border border-white/[0.1] bg-[#0F141C] p-7 shadow-2xl">

        <div className="mb-7 text-center">
          <h1 className="text-3xl font-bold">ResolveX</h1>
          <p className="mt-2 text-sm text-slate-400">
            Sign in to your helpdesk workspace
          </p>
        </div>

        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D2F836]/10 text-[#D2F836]">
            <ShieldCheck className="h-5 w-5" />
          </span>

          <div>
            <h2 className="font-semibold">Welcome back</h2>
            <p className="text-xs text-slate-400">
              Authenticate using your Django account
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">

          <div>
            <label className="mb-1.5 block text-sm text-slate-300">
              Username
            </label>

            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              autoComplete="username"
              className="w-full rounded-xl border border-white/10 bg-[#0B1016] px-3 py-3 text-sm outline-none focus:border-[#D2F836]/60"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm text-slate-300">
              Password
            </label>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              className="w-full rounded-xl border border-white/10 bg-[#0B1016] px-3 py-3 text-sm outline-none focus:border-[#D2F836]/60"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D2F836] px-4 py-3 font-semibold text-[#0B1016] transition hover:bg-[#c2e52c] disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" />
            {loading ? 'Signing in...' : 'Sign In'}
          </button>

        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          Secure authentication powered by Django REST Framework and SimpleJWT.
        </p>

      </div>
    </div>
  )
}
