import { Area, AreaChart, ResponsiveContainer } from 'recharts'

/**
 * Reusable KPI StatCard styled after the ResolveX reference design.
 * Supports:
 *   - hero variant (radial lime/emerald sheen)
 *   - sparkline (Recharts smooth micro AreaChart)
 *   - progressBar (horizontal cyan -> electric lime SLA compliance bar)
 */
export default function StatCard({
  label,
  value,
  subtext,
  accent = 'white',
  hero = false,
  sparklineData,
  sparklineColor = '#10B981',
  sparklineId = 'spark',
  progressValue,
  progressTarget,
  className = '',
}) {
  const valueColorClass =
    accent === 'lime'
      ? 'text-[#D2F836]'
      : accent === 'coral'
        ? 'text-[#F95738]'
        : accent === 'cyan'
          ? 'text-[#22D3EE]'
          : accent === 'emerald'
            ? 'text-[#10B981]'
            : 'text-[#F8FAFC]'

  return (
    <div
      className={`relative flex min-h-[126px] flex-col justify-between overflow-hidden rounded-2xl p-4 sm:p-5 ${
        hero ? 'rx-kpi-hero' : 'rx-panel rx-panel-interactive'
      } ${className}`}
    >
      {hero ? (
        <>
          <div>
            <p className="text-[22px] font-semibold leading-[1.15] tracking-tight text-white xl:text-[24px]">
              {value}
            </p>
            <p className="mt-0.5 text-[15px] font-medium text-slate-200">{label}</p>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-400">{subtext}</p>
        </>
      ) : (
        <>
          <div className="flex items-start justify-between gap-2">
            <div>
              <p
                className={`text-[30px] font-semibold leading-none tracking-tight tabular-nums xl:text-[32px] ${valueColorClass}`}
              >
                {value}
              </p>
              <p className="mt-2 text-[13px] font-medium text-slate-200">{label}</p>
            </div>
          </div>

          {typeof progressValue === 'number' ? (
            <div className="mt-3 space-y-2">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(100, Math.max(0, progressValue))}%`,
                    background: 'linear-gradient(90deg, #22D3EE 0%, #10B981 52%, #D2F836 100%)',
                  }}
                />
              </div>
              <p className="text-[11px] text-slate-400">{progressTarget || subtext}</p>
            </div>
          ) : (
            <div className="mt-2 flex items-end justify-between gap-2">
              <p className="text-[11px] text-slate-400">{subtext}</p>
              {sparklineData && sparklineData.length > 0 && (
                <div className="h-9 w-20 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={sparklineData} margin={{ top: 2, right: 2, bottom: 2, left: 2 }}>
                      <defs>
                        <linearGradient id={`grad-${sparklineId}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={sparklineColor} stopOpacity={0.32} />
                          <stop offset="100%" stopColor={sparklineColor} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <Area
                        type="monotone"
                        dataKey="v"
                        stroke={sparklineColor}
                        strokeWidth={1.75}
                        fill={`url(#grad-${sparklineId})`}
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
