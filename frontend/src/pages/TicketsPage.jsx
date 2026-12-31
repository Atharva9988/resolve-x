
import { Plus, RefreshCw } from 'lucide-react'
import { useHelpdesk } from '../context/HelpdeskContext'
import TicketTable from '../components/TicketTable'

export default function TicketsPage() {
  const {
    kpiStats,
    setIsNewTicketOpen,
    apiMode,
    hasToken,
    loadLiveTickets,
    loadingTickets,
    canCreateTicket,
    profileLoading,
  } = useHelpdesk()

  const isLive = apiMode === 'live' && hasToken

  const showCreateButton =
    canCreateTicket && (!isLive || !profileLoading)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[12px] text-slate-400">
            Workspaces / Ticket Queue
          </p>
          <h1 className="mt-1 text-[24px] font-semibold tracking-tight text-white">
            Tickets
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          {isLive && (
            <button
              type="button"
              onClick={loadLiveTickets}
              disabled={loadingTickets}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.09] bg-[#0F141C] px-3.5 py-2 text-[13px] font-medium text-slate-200 transition hover:border-white/[0.18] hover:text-white disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  loadingTickets ? 'animate-spin' : ''
                }`}
              />
              Sync DRF
            </button>
          )}

          {showCreateButton && (
            <button
              type="button"
              onClick={() => setIsNewTicketOpen(true)}
              className="rx-lime-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13px]"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              New Ticket
            </button>
          )}
        </div>
      </div>

      {/* Compact status strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: 'Total Tickets',
            value: kpiStats.totalCount,
            color: 'text-white',
          },
          {
            label: 'Active Open',
            value: kpiStats.openCount,
            color: 'text-[#D2F836]',
          },
          {
            label: 'Unassigned',
            value: kpiStats.unassignedCount,
            color: 'text-[#22D3EE]',
          },
          {
            label: 'Urgent Active',
            value: kpiStats.urgentCount,
            color: 'text-[#F95738]',
          },
        ].map((item) => (
          <div key={item.label} className="rx-panel rounded-xl px-4 py-3">
            <p className="text-[11.5px] text-slate-400">
              {item.label}
            </p>
            <p
              className={`mt-1 text-[24px] font-semibold leading-none tabular-nums ${item.color}`}
            >
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <TicketTable
        title="All Support Tickets"
        subtitle="Full search, priority/status filtering, sorting, and CSV export"
        showToolbar
        pageSize={8}
      />
    </div>
  )
}
