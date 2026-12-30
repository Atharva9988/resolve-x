import { useMemo } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useHelpdesk } from '../context/HelpdeskContext'
import {
  RESOLUTION_BY_PRIORITY,
  SLA_TREND_DATA,
  WEEKLY_VOLUME_DATA,
} from '../data/mockTickets'

function DarkTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-white/[0.12] bg-[#0B1016]/95 px-3 py-2 text-[11.5px] shadow-xl">
      {label && <p className="rx-mono mb-1 font-semibold text-white">{label}</p>}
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

export default function AnalyticsPage() {
  const { orgScopedTickets } = useHelpdesk()

  const statusDistribution = useMemo(() => {
    const counts = { open: 0, in_progress: 0, resolved: 0, closed: 0 }
    orgScopedTickets.forEach((t) => {
      if (t.status in counts) counts[t.status] += 1
    })
    return [
      { name: 'Open', value: counts.open, color: '#D2F836' },
      { name: 'In Progress', value: counts.in_progress, color: '#22D3EE' },
      { name: 'Resolved', value: counts.resolved, color: '#10B981' },
      { name: 'Closed', value: counts.closed, color: '#64748B' },
    ]
  }, [orgScopedTickets])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[12px] text-slate-400">Performance &amp; Telemetry</p>
          <h1 className="mt-1 text-[24px] font-semibold tracking-tight text-white">Analytics</h1>
          <p className="mt-1 text-[13px] text-slate-400">
            Visualizations below use mock analytics data since dedicated reporting endpoints are not
            yet exposed by the Django backend.
          </p>
        </div>
        <span className="rx-mono rounded-lg border border-white/[0.08] bg-[#0F141C] px-3 py-1.5 text-[11px] text-slate-400">
          Mock Analytics Dataset
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Weekly Volume */}
        <section className="rx-panel rounded-2xl p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-[15.5px] font-semibold text-white">Weekly Ticket Volume</h2>
              <p className="text-[12px] text-slate-400">Opened vs resolved tickets (7 days)</p>
            </div>
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={WEEKLY_VOLUME_DATA} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="anOpened" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22D3EE" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#22D3EE" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="anResolved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#D2F836" stopOpacity={0.26} />
                    <stop offset="100%" stopColor="#D2F836" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="day" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip content={<DarkTooltip />} />
                <Area type="monotone" dataKey="opened" name="Opened" stroke="#22D3EE" strokeWidth={2} fill="url(#anOpened)" />
                <Area type="monotone" dataKey="resolved" name="Resolved" stroke="#D2F836" strokeWidth={2} fill="url(#anResolved)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Status Distribution */}
        <section className="rx-panel rounded-2xl p-5">
          <div className="mb-4">
            <h2 className="text-[15.5px] font-semibold text-white">Live Queue Status Breakdown</h2>
            <p className="text-[12px] text-slate-400">
              Computed directly from active tickets ({orgScopedTickets.length})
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
                <div key={item.name} className="flex items-center justify-between text-[12.5px]">
                  <span className="flex items-center gap-2 text-slate-300">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    {item.name}
                  </span>
                  <span className="rx-mono font-semibold text-white">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Resolution Time by Priority */}
        <section className="rx-panel rounded-2xl p-5">
          <div className="mb-4">
            <h2 className="text-[15.5px] font-semibold text-white">Resolution Time by Priority</h2>
            <p className="text-[12px] text-slate-400">Median minutes vs SLA target</p>
          </div>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={RESOLUTION_BY_PRIORITY} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="priority" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip content={<DarkTooltip />} />
                <Bar dataKey="minutes" name="Actual (min)" fill="#D2F836" radius={[6, 6, 0, 0]} maxBarSize={32} />
                <Bar dataKey="target" name="Target (min)" fill="rgba(34,211,238,0.35)" radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* SLA Trend */}
        <section className="rx-panel rounded-2xl p-5">
          <div className="mb-4">
            <h2 className="text-[15.5px] font-semibold text-white">6-Week SLA Compliance Trend</h2>
            <p className="text-[12px] text-slate-400">Percentage of tickets resolved inside SLA</p>
          </div>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={SLA_TREND_DATA} margin={{ top: 10, right: 12, left: -14, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="week" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis domain={[96, 100]} stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip content={<DarkTooltip />} />
                <Line
                  type="monotone"
                  dataKey="rate"
                  name="SLA %"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#10B981', stroke: '#090D12', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: '#D2F836' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  )
}
