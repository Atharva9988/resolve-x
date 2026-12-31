import { useNavigate } from 'react-router-dom'
import { ArrowRight, Building2 } from 'lucide-react'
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
            View your organization and its support ticket activity.
          </p>
        </div>

        <span className="rx-mono rounded-lg border border-white/[0.08] bg-[#0F141C] px-3 py-1.5 text-[11px] text-slate-400">
          Organization Directory
        </span>
      </div>

      {organizations.length === 0 ? (
        <div className="rx-panel rounded-2xl p-8 text-center">
          <Building2 className="mx-auto h-8 w-8 text-slate-500" />
          <h2 className="mt-3 text-[15px] font-semibold text-white">
            No organizations found
          </h2>
          <p className="mt-1 text-[12px] text-slate-400">
            No organization is currently associated with your account.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {organizations.map((org) => {
            const orgTickets = tickets.filter(
              (ticket) =>
                String(ticket.organization) === String(org.id)
            )

            const open = orgTickets.filter(
              (ticket) =>
                ticket.status === 'open' ||
                ticket.status === 'in_progress'
            ).length

            const urgent = orgTickets.filter(
              (ticket) =>
                ticket.priority === 'urgent' &&
                ticket.status !== 'resolved' &&
                ticket.status !== 'closed'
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
                        <h2 className="text-[15.5px] font-semibold text-white">
                          {org.name}
                        </h2>

                        <span className="mt-0.5 inline-block rounded-full border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[10.5px] font-medium text-slate-300">
                          Organization #{org.id}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="mt-3.5 text-[12.5px] leading-relaxed text-slate-400">
                    {org.description || 'No organization description available.'}
                  </p>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-white/[0.06] bg-[#0B1016] p-3 text-center">
                    <div>
                      <p className="rx-mono text-[15px] font-semibold text-[#D2F836]">
                        {open}
                      </p>
                      <p className="text-[10.5px] text-slate-500">
                        Open
                      </p>
                    </div>

                    <div>
                      <p className="rx-mono text-[15px] font-semibold text-[#F95738]">
                        {urgent}
                      </p>
                      <p className="text-[10.5px] text-slate-500">
                        Urgent
                      </p>
                    </div>

                    <div>
                      <p className="rx-mono text-[15px] font-semibold text-white">
                        {orgTickets.length}
                      </p>
                      <p className="text-[10.5px] text-slate-500">
                        Total
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3.5">
                  <span className="inline-flex items-center gap-1.5 text-[12px] text-slate-400">
                    <Building2 className="h-3.5 w-3.5" />
                    ID: {org.id}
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
      )}
    </div>
  )
}