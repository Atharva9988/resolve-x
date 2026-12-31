
import { Ticket, Users, Mail } from 'lucide-react'
import { useHelpdesk } from '../context/HelpdeskContext'
import Avatar from '../components/Avatar'

export default function TeamsPage() {
  const { agents, tickets, apiMode, loadingAgents, apiError } = useHelpdesk()

  const activeAgents = agents.filter(
    (agent) => ['ORG_ADMIN', 'MANAGER', 'AGENT'].includes(agent.role)
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[12px] text-slate-400">Organization Directory</p>
          <h1 className="mt-1 text-[24px] font-semibold tracking-tight text-white">
            Teams &amp; Workload
          </h1>
          <p className="mt-1 text-[13px] text-slate-400">
            Organization members and their currently assigned tickets.
          </p>
        </div>
      </div>

      {/* Organization summary */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div className="rx-panel rounded-2xl p-4">
          <div className="flex items-center gap-2 text-slate-400">
            <Users className="h-4 w-4" />
            <p className="text-[12px]">Team Members</p>
          </div>
          <p className="mt-2 text-2xl font-semibold text-white">
            {activeAgents.length}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Administrators, managers and agents
          </p>
        </div>

        <div className="rx-panel rounded-2xl p-4">
          <div className="flex items-center gap-2 text-slate-400">
            <Ticket className="h-4 w-4" />
            <p className="text-[12px]">Assigned Open Tickets</p>
          </div>
          <p className="mt-2 text-2xl font-semibold text-white">
            {tickets.filter(
              (ticket) =>
                ticket.assigned_to != null &&
                ticket.status !== 'resolved' &&
                ticket.status !== 'closed'
            ).length}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Across the available ticket records
          </p>
        </div>
      </div>

      {/* API error */}
      {apiMode === 'live' && apiError && (
        <div className="rx-panel rounded-2xl p-4 text-sm text-red-400">
          Unable to load team information. Check your API connection.
        </div>
      )}

      {/* Agent directory */}
      {activeAgents.length === 0 ? (
        <div className="rx-panel rounded-2xl p-8 text-center">
          <Users className="mx-auto h-8 w-8 text-slate-500" />
          <h2 className="mt-3 text-sm font-semibold text-white">
            No team members found
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            No administrators, managers or agents are available in this organization.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {activeAgents.map((agent) => {
            const assigned = tickets.filter(
              (ticket) =>
                String(ticket.assigned_to) === String(agent.id) &&
                ticket.status !== 'resolved' &&
                ticket.status !== 'closed'
            ).length

            return (
              <article
                key={agent.id}
                className="rx-panel rx-panel-interactive rounded-2xl p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar person={agent} size="lg" showStatus />
                    <div>
                      <h2 className="text-[15px] font-semibold text-white">
                        {agent.name || agent.username}
                      </h2>
                      <p className="text-[12px] text-slate-400">
                        {agent.team || agent.role?.replaceAll('_', ' ')}
                      </p>
                    </div>
                  </div>

                  <span className="rx-mono rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-slate-300">
                    {agent.role}
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-white/[0.06] pt-3.5">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span className="truncate text-[12px] text-slate-300">
                    {agent.email || 'No email available'}
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-2 text-[12px] text-slate-300">
                  <Ticket className="h-3.5 w-3.5 text-[#D2F836]" />
                  <span>{assigned} active assigned tickets</span>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
