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
  } = useHelpdesk()

  const activeOrg = selectedOrgId === 'all' ? null : orgMap[Number(selectedOrgId)]
  const totalMembers = activeOrg
    ? activeOrg.members
    : organizations.reduce((sum, o) => sum + o.members, 0)

  return (
    <div className="space-y-5">
      {/* Sub-header breadcrumb row + Primary CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px]">
            <span className="text-slate-400">Workspaces</span>
            <span className="text-slate-600">/</span>
            <span className="text-slate-400">
              {activeOrg ? activeOrg.name : 'Global Queue'}
            </span>
            <span className="text-slate-600">/</span>
            <span className="font-medium text-white">Tickets</span>
          </nav>
          <h1 className="sr-only">ResolveX Multi-Tenant Helpdesk Dashboard</h1>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            id="new-ticket-btn"
            type="button"
            onClick={() => setIsNewTicketOpen(true)}
            className="rx-lime-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13px]"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            New Ticket
          </button>
        </div>
      </div>

      {/* 5-card KPI row matching the reference screenshot */}
      <section
        aria-label="Key metrics"
        className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
      >
        <StatCard
          hero
          value={`${kpiStats.activeOrgsCount} Active`}
          label={kpiStats.activeOrgsCount === 1 ? 'Organization' : 'Organizations'}
          subtext={`Across ${totalMembers.toLocaleString()} users · ${
            apiMode === 'live' && hasToken ? 'Live DRF sync' : '98.4% target met'
          }`}
        />

        <StatCard
          value={kpiStats.openCount}
          label="Open Tickets"
          subtext="-12% vs yesterday"
          accent="lime"
          sparklineData={SPARKLINE_OPEN}
          sparklineColor="#34D399"
          sparklineId="open-tickets"
        />

        <StatCard
          value={kpiStats.avgResolutionText}
          label="Avg Resolution Time"
          subtext="Rolling 24h median"
          sparklineData={SPARKLINE_RESOLUTION}
          sparklineColor="#64748B"
          sparklineId="avg-resolution"
        />

        <StatCard
          value={`${kpiStats.slaCompliance.toFixed(1)}%`}
          label="SLA Compliance"
          progressValue={kpiStats.slaCompliance}
          progressTarget="Target: 98.0% · Mock analytics"
        />

        <StatCard
          value={kpiStats.urgentCount}
          label="Urgent Tickets"
          subtext={`${kpiStats.breachRisk} breach risk`}
          accent="coral"
          sparklineData={SPARKLINE_URGENT}
          sparklineColor="#F95738"
          sparklineId="urgent-tickets"
        />
      </section>

      {/* Main 2-column area: Ticket Queue + Right Analytics Rail */}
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
