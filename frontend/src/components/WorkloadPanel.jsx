import {
  Area,
  AreaChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts'
import {
  RESOLUTION_VELOCITY_DATA,
  SPARKLINE_API_LATENCY,
  TEAM_WORKLOAD,
} from '../data/mockTickets'
import { useHelpdesk } from '../context/HelpdeskContext'

function VelocityTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-white/[0.12] bg-[#0B1016]/95 px-2.5 py-2 text-[11px] shadow-xl">
      <p className="rx-mono font-semibold text-white">{label} UTC</p>
      <p className="mt-1 flex items-center gap-1.5 text-[#D2F836]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#D2F836]" />
        Resolved: <strong>{payload[0].value} tkt/hr</strong>
      </p>
    </div>
  )
}

export default function WorkloadPanel() {
  const { apiMode, hasToken } = useHelpdesk()

  return (
    <div className="flex flex-col gap-4">
      {/* 1. Team Workload & Capacity */}
      <section className="rx-panel rounded-2xl p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-[14.5px] font-semibold text-white">Team Workload &amp; Capacity</h3>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Agent distribution across queue utilization
            </p>
          </div>
          <span className="rx-mono rounded border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 text-[9.5px] text-slate-400">
            Mock
          </span>
        </div>

        <div className="mt-4 space-y-3.5">
          {TEAM_WORKLOAD.map((team) => (
            <div key={team.id} className="grid grid-cols-[100px_1fr_34px] items-center gap-3">
              <span className="truncate text-[12px] text-slate-300">{team.name}</span>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.07]">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${team.utilization}%`,
                    background:
                      'linear-gradient(90deg, #22D3EE 0%, #34D399 48%, #D2F836 100%)',
                  }}
                />
              </div>
              <span className="rx-mono text-right text-[11.5px] font-medium text-slate-200 tabular-nums">
                {team.utilization}%
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Live Resolution Velocity */}
      <section className="rx-panel rounded-2xl p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-[14.5px] font-semibold text-white">Resolution Velocity</h3>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Ticket closure rate last 24 hours
            </p>
          </div>
          <span className="rx-mono rounded border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 text-[9.5px] text-slate-400">
            Mock
          </span>
        </div>

        <div className="relative mt-3">
          <div className="pointer-events-none absolute left-1/2 top-1 z-10 -translate-x-1/2 rounded-md border border-white/[0.1] bg-[#0B1016]/90 px-2 py-0.5 text-[10px] font-medium text-slate-200 shadow-lg whitespace-nowrap">
            Peak: <span className="rx-mono text-[#D2F836]">42 tkt/hr</span> at 10:00
          </div>
          <div className="h-[138px] w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={RESOLUTION_VELOCITY_DATA}
                margin={{ top: 14, right: 6, left: 6, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="rxVelocityFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#D2F836" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#D2F836" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="time" hide />
                <Tooltip content={<VelocityTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.12)', strokeDasharray: '3 3' }} />
                <ReferenceLine
                  x="10:00"
                  stroke="rgba(210,248,54,0.35)"
                  strokeDasharray="3 3"
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  stroke="#D2F836"
                  strokeWidth={2}
                  fill="url(#rxVelocityFill)"
                  activeDot={{ r: 4, fill: '#D2F836', stroke: '#090D12', strokeWidth: 2 }}
                />
                <ReferenceDot
                  x="10:00"
                  y={42}
                  r={4}
                  fill="#D2F836"
                  stroke="#090D12"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* 3. DRF Backend & Service Status (truthful to real repo stack) */}
      <section className="rx-panel rounded-2xl p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-[14.5px] font-semibold text-white">DRF API &amp; Media Status</h3>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Configured backend capabilities
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
              apiMode === 'live' && hasToken
                ? 'border-[#10B981]/30 bg-[#10B981]/10 text-[#34D399]'
                : 'border-[#22D3EE]/25 bg-[#22D3EE]/10 text-[#67E8F9]'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                apiMode === 'live' && hasToken ? 'bg-[#10B981]' : 'bg-[#22D3EE]'
              }`}
            />
            {apiMode === 'live' && hasToken ? 'Live' : 'Mock'}
          </span>
        </div>

        <div className="mt-4 flex items-center gap-3.5">
          <div className="flex-1">
            <div className="h-[68px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={SPARKLINE_API_LATENCY} margin={{ top: 4, right: 2, left: 2, bottom: 2 }}>
                  <defs>
                    <linearGradient id="rxLatencyFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22D3EE" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Area
                    type="monotone"
                    dataKey="v"
                    stroke="#22D3EE"
                    strokeWidth={1.7}
                    fill="url(#rxLatencyFill)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-1.5 flex items-center justify-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#10B981]" />
              <span className="h-2 w-2 rounded-full bg-[#10B981]" />
              <span className="h-2 w-2 rounded-full bg-[#D2F836]" />
              <span className="h-2 w-2 rounded-full bg-[#10B981]" />
              <span className="h-2 w-2 rounded-full bg-[#10B981]" />
            </div>
          </div>

          <dl className="w-[140px] shrink-0 space-y-1.5 text-[11.5px]">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-400">Auth</dt>
              <dd className="rx-mono font-medium text-white">SimpleJWT</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-400">Media</dt>
              <dd className="rx-mono font-medium text-white">Cloudinary</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-400">Max file</dt>
              <dd className="rx-mono font-medium text-white">10 MB</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-400">Page size</dt>
              <dd className="rx-mono font-medium text-[#10B981]">5 / page</dd>
            </div>
          </dl>
        </div>
      </section>
    </div>
  )
}
