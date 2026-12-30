import { ShieldCheck, CheckCircle2, Info } from 'lucide-react'
import { useHelpdesk } from '../context/HelpdeskContext'
import { REAL_DRF_ENDPOINTS } from '../data/mockTickets'

const METHOD_STYLE = {
  GET: 'bg-[#22D3EE]/12 text-[#22D3EE] border-[#22D3EE]/30',
  POST: 'bg-[#D2F836]/12 text-[#D2F836] border-[#D2F836]/30',
  PATCH: 'bg-[#F59E0B]/12 text-[#FBBF24] border-[#F59E0B]/30',
}

export default function ApiIntegrationPage() {
  const { apiUrl, apiMode, hasToken, setIsAuthModalOpen } = useHelpdesk()

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[12px] text-slate-400">Django REST Framework</p>
          <h1 className="mt-1 text-[24px] font-semibold tracking-tight text-white">
            API &amp; Integration
          </h1>
          <p className="mt-1 text-[13px] text-slate-400">
            Exact endpoint inventory wired into the centralized Axios client (
            <code className="rx-mono text-slate-200">src/services/api.js</code>). No backend files
            were modified.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAuthModalOpen(true)}
          className="rx-lime-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13px]"
        >
          <ShieldCheck className="h-4 w-4" />
          {hasToken ? 'Manage JWT Session' : 'Connect Django JWT'}
        </button>
      </div>

      {/* Status banner */}
      <div className="rx-panel grid grid-cols-1 gap-4 rounded-2xl p-5 md:grid-cols-3">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-slate-500">Base URL</p>
          <p className="rx-mono mt-1 truncate text-[13px] font-medium text-white">{apiUrl}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-slate-500">Active Data Mode</p>
          <p className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-medium text-white">
            <CheckCircle2
              className={`h-4 w-4 ${
                apiMode === 'live' && hasToken ? 'text-[#10B981]' : 'text-[#22D3EE]'
              }`}
            />
            {apiMode === 'live' && hasToken ? 'Live DRF Backend (JWT)' : 'Mock Data Mode'}
          </p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-slate-500">Ticket Rules</p>
          <p className="rx-mono mt-1 text-[12px] text-slate-300">
            open → in_progress → resolved → closed
          </p>
        </div>
      </div>

      {/* Real Endpoints Table */}
      <section className="rx-panel overflow-hidden rounded-2xl">
        <div className="border-b border-white/[0.06] px-5 py-4">
          <h2 className="text-[16px] font-semibold text-white">Supported Backend Endpoints</h2>
          <p className="mt-0.5 text-[12px] text-slate-400">
            Verified from <code className="rx-mono text-slate-300">config/urls.py</code> and{' '}
            <code className="rx-mono text-slate-300">tickets/urls.py</code>
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-left">
            <thead>
              <tr className="border-b border-white/[0.06] text-[11px] text-slate-400">
                <th className="py-3 pl-5 pr-3 font-medium">Method</th>
                <th className="px-3 py-3 font-medium">Endpoint</th>
                <th className="px-3 py-3 font-medium">Description</th>
                <th className="px-3 py-3 pr-5 font-medium">Role Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {REAL_DRF_ENDPOINTS.map((ep) => (
                <tr key={`${ep.method}-${ep.path}`} className="hover:bg-white/[0.02]">
                  <td className="py-3 pl-5 pr-3">
                    <span
                      className={`rx-mono inline-flex rounded-md border px-2 py-0.5 text-[10.5px] font-bold ${
                        METHOD_STYLE[ep.method] || METHOD_STYLE.GET
                      }`}
                    >
                      {ep.method}
                    </span>
                  </td>
                  <td className="rx-mono px-3 py-3 text-[12.5px] text-white">{ep.path}</td>
                  <td className="px-3 py-3 text-[12.5px] text-slate-300">{ep.description}</td>
                  <td className="px-3 py-3 pr-5 text-[11.5px] text-slate-400 whitespace-nowrap">
                    {ep.auth}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Honest note on mock features */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#22D3EE]/20 bg-[#22D3EE]/[0.06] px-4 py-3.5 text-[12.5px] text-slate-300">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
        <p>
          Analytics charts, organization directory listings, SLA countdowns, team workload bars, and
          notifications are powered by client-side mock data until corresponding Django endpoints
          are added.
        </p>
      </div>
    </div>
  )
}
