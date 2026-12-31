import { useMemo, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  MoreHorizontal,
  Paperclip,
  RotateCcw,
  Search,
} from 'lucide-react'
import { useHelpdesk } from '../context/HelpdeskContext'
import {
  PRIORITY_META,
  STATUS_META,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  formatRelativeTime,
  formatSlaRemaining,
  getSlaBadgeStyle,
} from '../utils/formatters'
import OrgBadge from './OrgBadge'
import Avatar from './Avatar'

const QUICK_TABS = [
  { key: 'all', label: 'All' },
  { key: 'unassigned', label: 'Unassigned' },
  { key: 'urgent', label: 'Escalated' },
  { key: 'open', label: 'Open' },
]

export default function TicketTable({
  title = 'Global Ticket Queue',
  subtitle = 'Real-time multi-tenant stream',
  showToolbar = false,
  compact = false,
  pageSize = 6,
}) {

  const {
  orgScopedTickets,
  orgMap,
  agentMap,
  globalSearch,
  setActiveTicketId,
  loadingTickets,
  apiError,
  setIsNewTicketOpen,
  pushToast,
  canCreateTicket,
  apiMode,
  hasToken,
  profileLoading,
} = useHelpdesk()

const isLive = apiMode === 'live' && hasToken

const showCreateButton =
  canCreateTicket && (!isLive || !profileLoading)

  const [quickTab, setQuickTab] = useState('all')
  const [localSearch, setLocalSearch] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortBy, setSortBy] = useState('recent')
  const [page, setPage] = useState(1)

  const effectiveSearch = (localSearch || globalSearch).trim().toLowerCase()

  const filteredTickets = useMemo(() => {
    let list = [...orgScopedTickets]

    if (quickTab === 'unassigned') {
      list = list.filter((t) => !t.assigned_to && t.status !== 'closed' && t.status !== 'resolved')
    } else if (quickTab === 'urgent') {
      list = list.filter(
        (t) =>
          (t.priority === 'urgent' || t.priority === 'high') &&
          t.status !== 'closed' &&
          t.status !== 'resolved'
      )
    } else if (quickTab === 'open') {
      list = list.filter((t) => t.status === 'open' || t.status === 'in_progress')
    }

    if (priorityFilter !== 'all') {
      list = list.filter((t) => t.priority === priorityFilter)
    }

    if (statusFilter !== 'all') {
      list = list.filter((t) => t.status === statusFilter)
    }

    if (effectiveSearch) {
      list = list.filter((t) => {
        const org = orgMap[t.organization]
        const agent = agentMap[t.assigned_to]
        return (
          t.title.toLowerCase().includes(effectiveSearch) ||
          (t.code || '').toLowerCase().includes(effectiveSearch) ||
          (t.description || '').toLowerCase().includes(effectiveSearch) ||
          (org?.fullName || '').toLowerCase().includes(effectiveSearch) ||
          (agent?.name || '').toLowerCase().includes(effectiveSearch)
        )
      })
    }

    if (sortBy === 'priority') {
      list.sort(
        (a, b) => (PRIORITY_META[b.priority]?.rank || 0) - (PRIORITY_META[a.priority]?.rank || 0)
      )
    } else if (sortBy === 'sla') {
      list.sort((a, b) => {
        const aDone = a.status === 'resolved' || a.status === 'closed'
        const bDone = b.status === 'resolved' || b.status === 'closed'
        if (aDone !== bDone) return aDone ? 1 : -1
        return (a.slaMinutes ?? 9999) - (b.slaMinutes ?? 9999)
      })
    } else {
      list.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    }

    return list
  }, [orgScopedTickets, quickTab, priorityFilter, statusFilter, effectiveSearch, sortBy, orgMap, agentMap])

  const totalPages = Math.max(1, Math.ceil(filteredTickets.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const visibleTickets = filteredTickets.slice((safePage - 1) * pageSize, safePage * pageSize)

  const hasFilters =
    quickTab !== 'all' ||
    priorityFilter !== 'all' ||
    statusFilter !== 'all' ||
    localSearch !== ''

  const resetFilters = () => {
    setQuickTab('all')
    setPriorityFilter('all')
    setStatusFilter('all')
    setLocalSearch('')
    setSortBy('recent')
    setPage(1)
  }

  const handleExportCsv = () => {
    const header = ['Code', 'Title', 'Organization', 'Priority', 'Status', 'Assignee', 'Updated']
    const rows = filteredTickets.map((t) => [
      t.code,
      `"${(t.title || '').replace(/"/g, '""')}"`,
      orgMap[t.organization]?.name || t.organization,
      t.priority,
      t.status,
      agentMap[t.assigned_to]?.name || 'Unassigned',
      t.updated_at,
    ])
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'resolvex-tickets.csv'
    link.click()
    URL.revokeObjectURL(url)
    pushToast(`Exported ${filteredTickets.length} tickets to CSV.`, 'success')
  }

  return (
    <section className="rx-panel flex flex-col overflow-hidden rounded-2xl">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-white/[0.06] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <h2 className="text-[17px] font-semibold tracking-tight text-white">{title}</h2>
          <p className="mt-0.5 text-[12px] text-slate-400">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <span className="rx-mono text-[12px] text-slate-400">
            <strong className="font-semibold text-white">{filteredTickets.length}</strong> total
          </span>

          <div
            role="tablist"
            aria-label="Quick ticket filters"
            className="inline-flex items-center rounded-lg border border-white/[0.07] bg-[#0B1016] p-0.5"
          >
            {QUICK_TABS.map((tab) => {
              const active = quickTab === tab.key
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setQuickTab(tab.key)
                    setPage(1)
                  }}
                  className={`rounded-md px-2.5 py-1 text-[11.5px] font-medium transition ${
                    active
                      ? 'bg-white/[0.1] text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Expanded filter toolbar */}
      {showToolbar && (
        <div className="flex flex-wrap items-center gap-2.5 border-b border-white/[0.05] bg-[#0C1118]/70 px-4 py-3 sm:px-5">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => {
                setLocalSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Filter by ID, subject, org, or agent..."
              className="h-8.5 w-full rounded-lg border border-white/[0.08] bg-[#0F141C] pl-8.5 pr-3 text-[12px] text-slate-100 placeholder:text-slate-500 outline-none focus:border-[#D2F836]/45"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
              <Filter className="h-3.5 w-3.5" />
            </div>
            <select
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by priority"
              className="h-8.5 rounded-lg border border-white/[0.08] bg-[#0F141C] px-2.5 text-[12px] text-slate-200 outline-none focus:border-[#D2F836]/45"
            >
              <option value="all" className="bg-[#0F141C]">All Priorities</option>
              {TICKET_PRIORITIES.map((p) => (
                <option key={p.value} value={p.value} className="bg-[#0F141C]">
                  {p.label}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by status"
              className="h-8.5 rounded-lg border border-white/[0.08] bg-[#0F141C] px-2.5 text-[12px] text-slate-200 outline-none focus:border-[#D2F836]/45"
            >
              <option value="all" className="bg-[#0F141C]">All Statuses</option>
              {TICKET_STATUSES.map((s) => (
                <option key={s.value} value={s.value} className="bg-[#0F141C]">
                  {s.label}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort tickets"
              className="h-8.5 rounded-lg border border-white/[0.08] bg-[#0F141C] px-2.5 text-[12px] text-slate-200 outline-none focus:border-[#D2F836]/45"
            >
              <option value="recent" className="bg-[#0F141C]">Sort: Latest</option>
              <option value="priority" className="bg-[#0F141C]">Sort: Priority</option>
              <option value="sla" className="bg-[#0F141C]">Sort: SLA Urgency</option>
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-8.5 items-center gap-1.5 rounded-lg border border-white/[0.08] px-2.5 text-[12px] text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex h-8.5 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#0F141C] px-3 text-[12px] font-medium text-slate-200 transition hover:border-white/[0.16] hover:text-white"
            >
              <Download className="h-3.5 w-3.5 text-[#22D3EE]" />
              Export
            </button>
          </div>
        </div>
      )}

      {/* API Error notice */}
      {apiError && (
        <div className="border-b border-[#F95738]/25 bg-[#F95738]/10 px-5 py-2.5 text-[12px] text-[#FF8A75]">
          {apiError}
        </div>
      )}

      {/* Desktop table view */}
      <div className="hidden overflow-x-auto md:block">
        <table className={`w-full border-collapse text-left ${compact ? 'min-w-[680px]' : 'min-w-[780px]'}`}>
          <thead>
            <tr className="border-b border-white/[0.06] text-[11px] font-medium tracking-wide text-slate-400">
              <th className={`py-3 font-medium ${compact ? 'pl-4 pr-2' : 'pl-5 pr-3'}`}>
                Ticket ID &amp; Subject
              </th>
              <th className={`py-3 font-medium ${compact ? 'px-2' : 'px-3'}`}>Organization</th>
              <th className={`py-3 font-medium ${compact ? 'px-2' : 'px-3'}`}>Priority</th>
              <th className={`py-3 font-medium ${compact ? 'px-2' : 'px-3'}`}>Status</th>
              <th className={`py-3 font-medium ${compact ? 'px-2' : 'px-3'}`}>Assigned To</th>
              <th
                className={`py-3 font-medium ${compact ? 'hidden px-2 2xl:table-cell' : 'px-3'}`}
              >
                Activity
              </th>
              <th className={`py-3 font-medium ${compact ? 'px-2' : 'px-3'}`}>SLA</th>
              <th className={`py-3 text-right font-medium ${compact ? 'pl-1 pr-3.5' : 'pl-2 pr-4'}`}>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {loadingTickets ? (
              <tr>
                <td colSpan={8} className="px-5 py-12 text-center text-[13px] text-slate-400">
                  Loading tickets from ResolveX API...
                </td>
              </tr>
            ) : visibleTickets.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-5 py-12 text-center">
                  <p className="text-[14px] font-medium text-slate-200">No tickets match your filters</p>
                  <p className="mt-1 text-[12px] text-slate-500">
                    Try adjusting your search or create a new ticket.
                  </p>
                  <div className="mt-4 flex items-center justify-center gap-2">
                    {hasFilters && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="rounded-lg border border-white/[0.1] px-3 py-1.5 text-[12px] text-slate-200 hover:bg-white/[0.06]"
                      >
                        Clear filters
                      </button>
                    )}
                      {showCreateButton && (
                        <button
                          type="button"
                          onClick={() => setIsNewTicketOpen(true)}
                          className="rx-lime-btn rounded-lg px-3.5 py-1.5 text-[12px]"
                        >
                          + New Ticket
                        </button>
                      )}
                  </div>
                </td>
              </tr>
            ) : (
              visibleTickets.map((ticket) => {
                const org = orgMap[ticket.organization]
                const agent = agentMap[ticket.assigned_to]
                const priority = PRIORITY_META[ticket.priority] || PRIORITY_META.medium
                const status = STATUS_META[ticket.status] || STATUS_META.open
                const slaStyle = getSlaBadgeStyle(ticket.slaMinutes, ticket.status)
                const attachmentCount = ticket.attachments?.length || 0

                return (
                  <tr
                    key={ticket.id}
                    onClick={() => setActiveTicketId(ticket.id)}
                    className="group cursor-pointer transition hover:bg-white/[0.025]"
                  >
                    <td className={`align-middle ${compact ? 'py-3 pl-4 pr-2' : 'py-3.5 pl-5 pr-3'}`}>
                      <div className={compact ? 'max-w-[205px] 2xl:max-w-[245px]' : 'max-w-[280px]'}>
                        <div className="flex items-center gap-2">
                          <p className="rx-mono text-[11px] font-semibold text-slate-400 group-hover:text-[#D2F836]">
                            [{ticket.code}]
                          </p>
                          {compact && (
                            <span className="inline-flex items-center gap-1 text-[10.5px] text-slate-500 2xl:hidden">
                              <span>{formatRelativeTime(ticket.updated_at)}</span>
                              {attachmentCount > 0 && (
                                <span className="inline-flex items-center gap-0.5 text-slate-400">
                                  <Paperclip className="h-2.5 w-2.5" />
                                  {attachmentCount}
                                </span>
                              )}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-[12.5px] font-medium text-slate-100">
                          {ticket.title}
                        </p>
                      </div>
                    </td>

                    <td className={`align-middle ${compact ? 'px-2 py-3' : 'px-3 py-3.5'}`}>
                      <OrgBadge org={org} size="sm" showName />
                    </td>

                    <td className={`align-middle ${compact ? 'px-2 py-3' : 'px-3 py-3.5'}`}>
                      <span
                        className={`rx-mono inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide ${priority.className}`}
                      >
                        {priority.label}
                      </span>
                    </td>

                    <td className={`align-middle ${compact ? 'px-2 py-3' : 'px-3 py-3.5'}`}>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${status.className}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                        {status.label}
                      </span>
                    </td>

                    <td className={`align-middle ${compact ? 'px-2 py-3' : 'px-3 py-3.5'}`}>
                      {agent ? (
                        <div className="flex items-center gap-2">
                          <Avatar person={agent} size="sm" />
                          <span className="truncate text-[12px] font-medium text-slate-200 whitespace-nowrap">
                            {compact ? agent.name.split(' ')[0] + ' ' + agent.name.split(' ')[1]?.[0] + '.' : agent.name}
                          </span>
                        </div>
                      ) : (
                        <span className="inline-flex items-center rounded-md border border-dashed border-white/[0.14] px-2 py-0.5 text-[11px] text-slate-400">
                          Unassigned
                        </span>
                      )}
                    </td>

                    <td
                      className={`align-middle whitespace-nowrap ${
                        compact ? 'hidden px-2 py-3 2xl:table-cell' : 'px-3 py-3.5'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-[11.5px] text-slate-400">
                        <span>{formatRelativeTime(ticket.updated_at)}</span>
                        <span className="text-slate-600">•</span>
                        <span>{ticket.activityCount || 1} upd</span>
                        {attachmentCount > 0 && (
                          <span
                            className="inline-flex items-center gap-0.5 text-slate-300"
                            title={`${attachmentCount} attachment(s)`}
                          >
                            <Paperclip className="h-3 w-3" />
                            {attachmentCount}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className={`align-middle whitespace-nowrap ${compact ? 'px-2 py-3' : 'px-3 py-3.5'}`}>
                      <span
                        className={`rx-mono inline-flex items-center rounded-md border px-2 py-0.5 text-[10.5px] font-medium ${slaStyle}`}
                      >
                        {formatSlaRemaining(ticket.slaMinutes, ticket.status)}
                      </span>
                    </td>

                    <td className={`text-right align-middle ${compact ? 'py-3 pl-1 pr-3.5' : 'py-3.5 pl-2 pr-4'}`}>
                      <button
                        type="button"
                        aria-label={`Inspect ticket ${ticket.code}`}
                        onClick={(e) => {
                          e.stopPropagation()
                          setActiveTicketId(ticket.id)
                        }}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.02] text-slate-400 transition hover:border-white/[0.18] hover:bg-white/[0.08] hover:text-white"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile card list */}
      <div className="divide-y divide-white/[0.06] md:hidden">
        {visibleTickets.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-[13px] font-medium text-slate-200">No matching tickets</p>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 rounded-lg border border-white/[0.1] px-3 py-1.5 text-[12px] text-slate-200"
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          visibleTickets.map((ticket) => {
            const org = orgMap[ticket.organization]
            const agent = agentMap[ticket.assigned_to]
            const priority = PRIORITY_META[ticket.priority] || PRIORITY_META.medium
            const status = STATUS_META[ticket.status] || STATUS_META.open
            const slaStyle = getSlaBadgeStyle(ticket.slaMinutes, ticket.status)

            return (
              <button
                key={ticket.id}
                type="button"
                onClick={() => setActiveTicketId(ticket.id)}
                className="block w-full px-4 py-3.5 text-left transition active:bg-white/[0.04]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rx-mono text-[11px] font-semibold text-slate-400">
                    [{ticket.code}]
                  </span>
                  <span
                    className={`rx-mono inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-medium ${slaStyle}`}
                  >
                    {formatSlaRemaining(ticket.slaMinutes, ticket.status)}
                  </span>
                </div>
                <p className="mt-1 text-[13.5px] font-medium text-white">{ticket.title}</p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <OrgBadge org={org} size="sm" showName />
                  <span
                    className={`rx-mono rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${priority.className}`}
                  >
                    {priority.label}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-medium ${status.className}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                    {status.label}
                  </span>
                </div>
                <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="flex items-center gap-1.5">
                    {agent ? (
                      <>
                        <Avatar person={agent} size="xs" />
                        <span>{agent.name}</span>
                      </>
                    ) : (
                      <span className="italic text-slate-500">Unassigned</span>
                    )}
                  </span>
                  <span>{formatRelativeTime(ticket.updated_at)}</span>
                </div>
              </button>
            )
          })
        )}
      </div>

      {/* Pagination footer */}
      <div className="flex items-center justify-between border-t border-white/[0.06] px-4 py-3 text-[12px] text-slate-400 sm:px-5">
        <span>
          Showing{' '}
          <strong className="font-medium text-slate-200">
            {filteredTickets.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
            {Math.min(safePage * pageSize, filteredTickets.length)}
          </strong>{' '}
          of <strong className="font-medium text-slate-200">{filteredTickets.length}</strong>
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            aria-label="Previous page"
            className="inline-flex h-7.5 w-7.5 items-center justify-center rounded-lg border border-white/[0.08] bg-[#0B1016] text-slate-300 transition hover:border-white/[0.18] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="rx-mono min-w-[44px] text-center text-[11px] text-slate-300">
            {safePage}/{totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            aria-label="Next page"
            className="inline-flex h-7.5 w-7.5 items-center justify-center rounded-lg border border-white/[0.08] bg-[#0B1016] text-slate-300 transition hover:border-white/[0.18] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </section>
  )
}
