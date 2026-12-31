
import { Plus } from 'lucide-react'
import { useHelpdesk } from '../context/HelpdeskContext'

import {
  SPARKLINE_OPEN,
  SPARKLINE_RESOLUTION,
  SPARKLINE_URGENT,
} from '../data/mockTickets'

import StatCard from '../components/StatCard'
import TicketTable from '../components/TicketTable'
import WorkloadPanel from '../components/WorkloadPanel'

export default function Dashboard() {
  const {
    kpiStats,
    organizations,
    selectedOrgId,
    orgMap,
    setIsNewTicketOpen,
    apiMode,
    hasToken,
    profileLoading,
    canCreateTicket,
  } = useHelpdesk()

  const isLive = apiMode === 'live' && hasToken

  const activeOrg =
    selectedOrgId === 'all'
      ? null
      : orgMap[Number(selectedOrgId)]

  // Backend does not currently provide organization member counts.
  const totalMembers = isLive
    ? null
    : activeOrg
      ? activeOrg.members || 0
      : organizations.reduce(
          (sum, org) => sum + (org.members || 0),
          0
        )

  // Do not display fabricated SLA analytics in live mode.
  const slaCompliance = isLive
    ? null
    : Number(kpiStats.slaCompliance)

  const breachRisk = isLive
    ? null
    : kpiStats.breachRisk

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-[13px]"
          >
            <span className="text-slate-400">Workspaces</span>
            <span className="text-slate-600">/</span>

            <span className="text-slate-400">
              {activeOrg
                ? activeOrg.name || activeOrg.fullName
                : 'Global Queue'}
            </span>

            <span className="text-slate-600">/</span>

            <span className="font-medium text-white">
              Tickets
            </span>
          </nav>

          <h1 className="sr-only">
            ResolveX Multi-Tenant Helpdesk Dashboard
          </h1>
        </div>

        {/* Only permitted roles can create tickets */}
        {canCreateTicket && (!isLive || !profileLoading) && (
          <button
            id="new-ticket-btn"
            type="button"
            onClick={() => setIsNewTicketOpen(true)}
            className="rx-lime-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13px]"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            New Ticket
          </button>
        )}
      </div>

      <section
        aria-label="Key metrics"
        className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
      >
        <StatCard
          hero
          value={`${kpiStats.activeOrgsCount} Active`}
          label={
            kpiStats.activeOrgsCount === 1
              ? 'Organization'
              : 'Organizations'
          }
          subtext={
            isLive
              ? 'Live DRF sync · Member count unavailable'
              : `Across ${(totalMembers ?? 0).toLocaleString()} users · 98.4% target met`
          }
        />

        <StatCard
          value={kpiStats.openCount}
          label="Open Tickets"
          subtext={
            isLive
              ? 'Live ticket data'
              : '-12% vs yesterday'
          }
          accent="lime"
          sparklineData={isLive ? undefined : SPARKLINE_OPEN}
          sparklineColor="#34D399"
          sparklineId="open-tickets"
        />

        <StatCard
          value={kpiStats.avgResolutionText}
          label="Avg Resolution Time"
          subtext={
            isLive
              ? 'Analytics unavailable'
              : 'Rolling 24h median'
          }
          sparklineData={
            isLive ? undefined : SPARKLINE_RESOLUTION
          }
          sparklineColor="#64748B"
          sparklineId="avg-resolution"
        />

        <StatCard
          value={
            slaCompliance !== null &&
            Number.isFinite(slaCompliance)
              ? `${slaCompliance.toFixed(1)}%`
              : 'N/A'
          }
          label="SLA Compliance"
          progressValue={
            slaCompliance !== null &&
            Number.isFinite(slaCompliance)
              ? slaCompliance
              : 0
          }
          progressTarget={
            isLive
              ? 'Live SLA analytics not implemented'
              : 'Target: 98.0%'
          }
        />

        <StatCard
          value={kpiStats.urgentCount}
          label="Urgent Tickets"
          subtext={
            breachRisk === null
              ? 'SLA analytics unavailable'
              : `${breachRisk} breach risk`
          }
          accent="coral"
          sparklineData={
            isLive ? undefined : SPARKLINE_URGENT
          }
          sparklineColor="#F95738"
          sparklineId="urgent-tickets"
        />
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_288px]">
        <TicketTable
          title="Global Ticket Queue"
          subtitle="Multi-tenant ticket stream · Click any row to manage status & attachments"
          pageSize={6}
          compact
        />

        <WorkloadPanel />
      </div>
    </div>
  )
}
