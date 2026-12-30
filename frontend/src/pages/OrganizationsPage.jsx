import { useNavigate } from 'react-router-dom'
import { ArrowRight, Users } from 'lucide-react'
import { useHelpdesk } from '../context/HelpdeskContext'
import OrgBadge from '../components/OrgBadge'

export default function OrganizationsPage() {
  const navigate = useNavigate()
  const { organizations, tickets, setSelectedOrgId } = useHelpdesk()

  const handleOpenOrg = (orgId) => {
    setSelectedOrgId(String(orgId))
    navigate('/tickets')
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[12px] text-slate-400">Multi-Tenant Directory</p>
          <h1 className="mt-1 text-[24px] font-semibold tracking-tight text-white">
            Organizations
          </h1>
          <p className="mt-1 text-[13px] text-slate-400">
            Tenant directory uses mock data — the current Django backend scopes tickets to the
            authenticated user&apos;s organization automatically.
          </p>
        </div>
        <span className="rx-mono rounded-lg border border-white/[0.08] bg-[#0F141C] px-3 py-1.5 text-[11px] text-slate-400">
          Mock Tenant Directory
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {organizations.map((org) => {
          const orgTickets = tickets.filter((t) => t.organization === org.id)
          const open = orgTickets.filter(
            (t) => t.status === 'open' || t.status === 'in_progress'
          ).length
          const urgent = orgTickets.filter(
            (t) => t.priority === 'urgent' && t.status !== 'resolved' && t.status !== 'closed'
          ).length

          return (
            <article
              key={org.id}
              className="rx-panel rx-panel-interactive flex flex-col justify-between rounded-2xl p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <OrgBadge org={org} size="lg" />
                    <div>
                      <h2 className="text-[15.5px] font-semibold text-white">{org.fullName}</h2>
                      <span className="mt-0.5 inline-block rounded-full border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[10.5px] font-medium text-slate-300">
                        {org.tier}
                      </span>
                    </div>
                  </div>
                  <span className="rx-mono text-[12px] font-semibold text-[#10B981]">
                    {org.slaCurrent.toFixed(1)}%
                  </span>
                </div>

                <p className="mt-3.5 text-[12.5px] leading-relaxed text-slate-400">
                  {org.description}
                </p>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-white/[0.06] bg-[#0B1016] p-3 text-center">
                  <div>
                    <p className="rx-mono text-[15px] font-semibold text-[#D2F836]">{open}</p>
                    <p className="text-[10.5px] text-slate-500">Open</p>
                  </div>
                  <div>
                    <p className="rx-mono text-[15px] font-semibold text-[#F95738]">{urgent}</p>
                    <p className="text-[10.5px] text-slate-500">Urgent</p>
                  </div>
                  <div>
                    <p className="rx-mono text-[15px] font-semibold text-white">
                      {orgTickets.length}
                    </p>
                    <p className="text-[10.5px] text-slate-500">Total</p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3.5">
                <span className="inline-flex items-center gap-1.5 text-[12px] text-slate-400">
                  <Users className="h-3.5 w-3.5" />
                  {org.members.toLocaleString()} seats
                </span>
                <button
                  type="button"
                  onClick={() => handleOpenOrg(org.id)}
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-[#D2F836] transition hover:gap-1.5"
                >
                  View Queue
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
