
import { useState } from 'react'
import { Save, ShieldCheck } from 'lucide-react'
import { useHelpdesk } from '../context/HelpdeskContext'

export default function SettingsPage() {
  const {
    apiUrl,
    updateApiUrl,
    apiMode,
    setApiMode,
    hasToken,
    currentUser,
    setIsAuthModalOpen,
    pushToast,

    // Workspace preferences from HelpdeskContext
    slaAlerts,
    soundAlerts,
    updateSlaAlerts,
    updateSoundAlerts,
  } = useHelpdesk()

  const [urlInput, setUrlInput] = useState(apiUrl)

  const handleSaveUrl = (e) => {
    e.preventDefault()

    if (!urlInput.trim()) return

    updateApiUrl(urlInput)
  }

  const handleSlaAlertsChange = () => {
    updateSlaAlerts(!slaAlerts)
    pushToast('SLA alert preference updated.', 'info')
  }

  const handleSoundAlertsChange = () => {
    updateSoundAlerts(!soundAlerts)
    pushToast('Audio notification preference updated.', 'info')
  }

  return (
    <div className="mx-auto max-w-[820px] space-y-5">
      <div>
        <p className="text-[12px] text-slate-400">
          Workspace Configuration
        </p>

        <h1 className="mt-1 text-[24px] font-semibold tracking-tight text-white">
          Settings
        </h1>
      </div>

      {/* API Configuration */}
      <section className="rx-panel rounded-2xl p-5 sm:p-6">
        <h2 className="text-[16px] font-semibold text-white">
          Backend Connection
        </h2>

        <p className="mt-1 text-[12.5px] text-slate-400">
          Configure the base URL used by Axios (
          <code className="rx-mono text-slate-300">
            src/services/api.js
          </code>
          ) for Django REST Framework integration.
        </p>

        <form
          onSubmit={handleSaveUrl}
          className="mt-4 flex flex-col gap-2.5 sm:flex-row"
        >
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            aria-label="Django API Base URL"
            className="rx-mono h-10 flex-1 rounded-xl border border-white/[0.09] bg-[#0B1016] px-3.5 text-[12.5px] text-white outline-none focus:border-[#D2F836]/55"
          />

          <button
            type="submit"
            className="rx-lime-btn inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-[13px]"
          >
            <Save className="h-4 w-4" />
            Save URL
          </button>
        </form>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
          <div>
            <p className="text-[13.5px] font-medium text-white">
              Data Source Mode
            </p>

            <p className="text-[12px] text-slate-400">
              Use Mock Data for instant preview or switch to Live DRF API with a JWT token.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-white/[0.08] bg-[#0B1016] p-1">
            <button
              type="button"
              onClick={() => setApiMode('mock')}
              className={`rounded-lg px-3.5 py-1.5 text-[12px] font-medium transition ${
                apiMode === 'mock'
                  ? 'bg-white/[0.1] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Mock Data
            </button>

            <button
              type="button"
              onClick={() => setApiMode('live')}
              className={`rounded-lg px-3.5 py-1.5 text-[12px] font-medium transition ${
                apiMode === 'live'
                  ? 'bg-[#D2F836] font-semibold text-[#090D12]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Live API
            </button>
          </div>
        </div>
      </section>

      {/* JWT Authentication */}
      <section className="rx-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-3.5">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#D2F836]/12 text-[#D2F836]">
            <ShieldCheck className="h-5 w-5" />
          </span>

          <div>
            <h2 className="text-[15px] font-semibold text-white">
              {hasToken
                ? `Authenticated as ${currentUser.username}`
                : 'JWT Session Not Connected'}
            </h2>

            <p className="text-[12px] text-slate-400">
              {hasToken
                ? 'Bearer token active with automatic /api/auth/token/refresh/ rotation.'
                : 'Sign in using your Django credentials to obtain SimpleJWT tokens.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsAuthModalOpen(true)}
          className="rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-2 text-[12.5px] font-medium text-white transition hover:bg-white/[0.08]"
        >
          {hasToken ? 'Manage Session' : 'Sign in with JWT'}
        </button>
      </section>

      {/* Workspace Preferences */}
      <section className="rx-panel rounded-2xl p-5 sm:p-6">
        <h2 className="text-[16px] font-semibold text-white">
          Workspace Preferences
        </h2>

        <div className="mt-4 divide-y divide-white/[0.06]">

          {/* SLA Alerts */}
          <div className="flex items-center justify-between py-3.5">
            <div>
              <p className="text-[13.5px] font-medium text-slate-100">
                SLA Breach Risk Alerts
              </p>

              <p className="text-[12px] text-slate-400">
                Highlight tickets under 30m SLA window.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={slaAlerts}
              aria-label="SLA Breach Risk Alerts"
              onClick={handleSlaAlertsChange}
              className={`relative h-6 w-11 rounded-full transition ${
                slaAlerts
                  ? 'bg-[#D2F836]'
                  : 'bg-white/[0.14]'
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-[#090D12] shadow transition-all ${
                  slaAlerts
                    ? 'left-[22px]'
                    : 'left-0.5'
                }`}
              />
            </button>
          </div>

          {/* Audio Alerts */}
          <div className="flex items-center justify-between py-3.5">
            <div>
              <p className="text-[13.5px] font-medium text-slate-100">
                Audio Cue on Urgent Ticket
              </p>

              <p className="text-[12px] text-slate-400">
                Play a subtle tone for new urgent escalations.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={soundAlerts}
              aria-label="Audio Cue on Urgent Ticket"
              onClick={handleSoundAlertsChange}
              className={`relative h-6 w-11 rounded-full transition ${
                soundAlerts
                  ? 'bg-[#D2F836]'
                  : 'bg-white/[0.14]'
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-[#090D12] shadow transition-all ${
                  soundAlerts
                    ? 'left-[22px]'
                    : 'left-0.5'
                }`}
              />
            </button>
          </div>

        </div>
      </section>
    </div>
  )
}
