
import { useMemo } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useHelpdesk } from '../context/HelpdeskContext'

const STATUS_COLORS = {
  open: '#D2F836',
  in_progress: '#22D3EE',
  resolved: '#10B981',
  closed: '#64748B',
}

const PRIORITY_COLORS = {
  low: '#10B981',
  medium: '#22D3EE',
  high: '#F59E0B',
  urgent: '#F95738',
}

function DarkTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null

  return (
    <div className="rounded-xl border border-white/[0.12] bg-[#0B1016]/95 px-3 py-2 text-[11.5px] shadow-xl">
      {label && (
        <p className="rx-mono mb-1 font-semibold text-white">{label}</p>
      )}

      {payload.map((entry) => (
        <p key={entry.name} className="flex items-center gap-2 text-slate-200">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: entry.color || entry.fill }}
          />
          <span className="text-slate-400">{entry.name}:</span>
          <strong className="rx-mono text-white">{entry.value}</strong>
        </p>
      ))}
    </div>
  )
}

function getDateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export default function AnalyticsPage() {
  const { orgScopedTickets, apiMode, loadingTickets } = useHelpdesk()

  const totalTickets = orgScopedTickets.length

  const resolvedTickets = orgScopedTickets.filter(
    (ticket) => ticket.status === 'resolved' || ticket.status === 'closed'
  ).length

  const openTickets = orgScopedTickets.filter(
    (ticket) => ticket.status === 'open'
  ).length

  const inProgressTickets = orgScopedTickets.filter(
    (ticket) => ticket.status === 'in_progress'
  ).length

  const statusDistribution = useMemo(() => {
    const counts = {
      open: 0,
      in_progress: 0,
      resolved: 0,
      closed: 0,
    }

    orgScopedTickets.forEach((ticket) => {
      if (ticket.status in counts) {
        counts[ticket.status] += 1
      }
    })

    return [
      { name: 'Open', value: counts.open, color: STATUS_COLORS.open },
      {
        name: 'In Progress',
        value: counts.in_progress,
        color: STATUS_COLORS.in_progress,
      },
      { name: 'Resolved', value: counts.resolved, color: STATUS_COLORS.resolved },
      { name: 'Closed', value: counts.closed, color: STATUS_COLORS.closed },
    ]
  }, [orgScopedTickets])

  const priorityDistribution = useMemo(() => {
    const counts = {
      low: 0,
      medium: 0,
      high: 0,
      urgent: 0,
    }

    orgScopedTickets.forEach((ticket) => {
      if (ticket.priority in counts) {
        counts[ticket.priority] += 1
      }
    })

    return [
      { priority: 'Low', tickets: counts.low, fill: PRIORITY_COLORS.low },
      { priority: 'Medium', tickets: counts.medium, fill: PRIORITY_COLORS.medium },
      { priority: 'High', tickets: counts.high, fill: PRIORITY_COLORS.high },
      { priority: 'Urgent', tickets: counts.urgent, fill: PRIORITY_COLORS.urgent },
    ]
  }, [orgScopedTickets])

  const weeklyVolume = useMemo(() => {
    const today = new Date()
    const days = []

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today)
      date.setHours(0, 0, 0, 0)
      date.setDate(date.getDate() - i)

      days.push({
        date: getDateKey(date),
        day: date.toLocaleDateString('en-IN', { weekday: 'short' }),
        opened: 0,
      })
    }

    const dateMap = Object.fromEntries(
      days.map((day) => [day.date, day])
    )

    orgScopedTickets.forEach((ticket) => {
      if (!ticket.created_at) return

      const date = new Date(ticket.created_at)

      if (Number.isNaN(date.getTime())) return

      const key = getDateKey(date)

      if (dateMap[key]) {
        dateMap[key].opened += 1
      }
    })

    return days
  }, [orgScopedTickets])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[12px] text-slate-400">
            Performance &amp; Telemetry
          </p>

          <h1 className="mt-1 text-[24px] font-semibold tracking-tight text-white">
            Analytics
          </h1>

          <p className="mt-1 text-[13px] text-slate-400">
            Ticket analytics calculated from organization records.
          </p>
        </div>

        <span className="rx-mono rounded-lg border border-white/[0.08] bg-[#0F141C] px-3 py-1.5 text-[11px] text-slate-400">
          {apiMode === 'live' ? 'Live API Data' : 'Mock Data'}
        </span>
      </div>

      {loadingTickets && (
        <p className="text-sm text-slate-400">Loading ticket analytics...</p>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total Tickets', value: totalTickets },
          { label: 'Open Tickets', value: openTickets },
          { label: 'In Progress', value: inProgressTickets },
          { label: 'Resolved / Closed', value: resolvedTickets },
        ].map((item) => (
          <div key={item.label} className="rx-panel rounded-2xl p-4">
            <p className="text-[12px] text-slate-400">{item.label}</p>
            <p className="mt-2 text-2xl font-semibold text-white">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Weekly ticket volume */}
        <section className="rx-panel rounded-2xl p-5">
          <div className="mb-4">
            <h2 className="text-[15.5px] font-semibold text-white">
              Weekly Ticket Volume
            </h2>
            <p className="text-[12px] text-slate-400">
              Tickets created during the last 7 days
            </p>
          </div>

          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={weeklyVolume}
                margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="anOpened" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22D3EE" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#22D3EE" stopOpacity={0} />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  stroke="rgba(255,255,255,0.05)"
                  vertical={false}
                />

                <XAxis
                  dataKey="day"
                  stroke="#64748B"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />

                <YAxis
                  allowDecimals={false}
                  stroke="#64748B"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />

                <Tooltip content={<DarkTooltip />} />

                <Area
                  type="monotone"
                  dataKey="opened"
                  name="Created"
                  stroke="#22D3EE"
                  strokeWidth={2}
                  fill="url(#anOpened)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Status distribution */}
        <section className="rx-panel rounded-2xl p-5">
          <div className="mb-4">
            <h2 className="text-[15.5px] font-semibold text-white">
              Ticket Status Breakdown
            </h2>

            <p className="text-[12px] text-slate-400">
              Current distribution of {totalTickets} tickets
            </p>
          </div>

          <div className="grid h-[260px] grid-cols-1 items-center gap-4 sm:grid-cols-[1fr_170px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={92}
                  paddingAngle={4}
                  stroke="none"
                >
                  {statusDistribution.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Pie>

                <Tooltip content={<DarkTooltip />} />
              </PieChart>
            </ResponsiveContainer>

            <div className="space-y-2.5">
              {statusDistribution.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between text-[12.5px]"
                >
                  <span className="flex items-center gap-2 text-slate-300">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.name}
                  </span>

                  <span className="rx-mono font-semibold text-white">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Priority distribution */}
        <section className="rx-panel rounded-2xl p-5 lg:col-span-2">
          <div className="mb-4">
            <h2 className="text-[15.5px] font-semibold text-white">
              Ticket Priority Distribution
            </h2>

            <p className="text-[12px] text-slate-400">
              Number of tickets grouped by priority
            </p>
          </div>

          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={priorityDistribution}
                margin={{ top: 8, right: 8, left: -14, bottom: 0 }}
              >
                <CartesianGrid
                  stroke="rgba(255,255,255,0.05)"
                  vertical={false}
                />

                <XAxis
                  dataKey="priority"
                  stroke="#64748B"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />

                <YAxis
                  allowDecimals={false}
                  stroke="#64748B"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />

                <Tooltip content={<DarkTooltip />} />

                <Bar
                  dataKey="tickets"
                  name="Tickets"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={42}
                >
                  {priorityDistribution.map((item) => (
                    <Cell key={item.priority} fill={item.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  )
}
