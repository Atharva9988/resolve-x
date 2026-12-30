import { Clock, CheckCircle2, Ticket } from 'lucide-react'
import { useHelpdesk } from '../context/HelpdeskContext'
import { TEAM_WORKLOAD } from '../data/mockTickets'
import Avatar from '../components/Avatar'

export default function TeamsPage() {
  const { agents, tickets } = useHelpdesk()

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[12px] text-slate-400">Operations &amp; Capacity</p>
          <h1 className="mt-1 text-[24px] font-semibold tracking-tight text-white">
            Teams &amp; Workload
          </h1>
          <p className="mt-1 text-[13px] text-slate-400">
            Agent capacity and team distribution use mock data. Role badges mirror the Django user
            model (ORG_ADMIN, MANAGER, AGENT, CUSTOMER).
          </p>
        </div>
      </div>

      {/* Team utilization summary */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        {TEAM_WORKLOAD.map((team) => (
          <div key={team.id} className="rx-panel rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <p className="text-[13px] font-semibold text-white">{team.name}</p>
              <span className="rx-mono text-[12px] font-semibold text-[#D2F836]">
                {team.utilization}%
              </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/[0.07]">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${team.utilization}%`,
                  background: 'linear-gradient(90deg, #22D3EE 0%, #34D399 50%, #D2F836 100%)',
                }}
              />
            </div>
            <p className="mt-2.5 text-[11px] text-slate-400">
              {team.tickets} active · {team.agents} agents
            </p>
          </div>
        ))}
      </div>

      {/* Agent directory */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {agents.map((agent) => {
          const assigned = tickets.filter(
            (t) =>
              t.assigned_to === agent.id && t.status !== 'resolved' && t.status !== 'closed'
          ).length

          return (
            <article key={agent.id} className="rx-panel rx-panel-interactive rounded-2xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar person={agent} size="lg" showStatus />
                  <div>
                    <h2 className="text-[15px] font-semibold text-white">{agent.name}</h2>
                    <p className="text-[12px] text-slate-400">{agent.team}</p>
                  </div>
                </div>
                <span className="rx-mono rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-slate-300">
                  {agent.role}
                </span>
              </div>

              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-[11.5px]">
                  <span className="text-slate-400">Capacity utilization</span>
                  <span className="rx-mono font-medium text-white">{agent.capacity}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${agent.capacity}%`,
                      background:
                        agent.capacity > 80
                          ? 'linear-gradient(90deg, #F59E0B, #F95738)'
                          : 'linear-gradient(90deg, #22D3EE, #D2F836)',
                    }}
                  />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-3.5 text-[11.5px]">
                <div className="flex items-center gap-1.5 text-slate-300">
                  <Ticket className="h-3.5 w-3.5 text-[#D2F836]" />
                  <span>{assigned} open</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-300">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                  <span>{agent.resolvedToday} done</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-300">
                  <Clock className="h-3.5 w-3.5 text-[#22D3EE]" />
                  <span>{agent.avgResponseMin}m resp</span>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
