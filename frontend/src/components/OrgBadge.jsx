export default function OrgBadge({ org, size = 'sm', showName = false }) {
  if (!org) {
    return (
      <span className="inline-flex items-center gap-2 text-xs text-slate-400">
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-white/[0.06] text-[10px] font-semibold text-slate-300 ring-1 ring-white/10">
          ?
        </span>
        {showName && <span>Unknown</span>}
      </span>
    )
  }

  const sizeClass =
    size === 'lg'
      ? 'h-9 w-9 rounded-xl text-xs'
      : size === 'md'
        ? 'h-7 w-7 rounded-lg text-[11px]'
        : 'h-6 w-6 rounded-md text-[10px]'

  return (
    <span className="inline-flex min-w-0 items-center gap-2.5">
      <span
        className={`inline-flex shrink-0 items-center justify-center bg-gradient-to-br ${org.color} font-bold tracking-tight text-white shadow-inner ring-1 ring-white/15 ${sizeClass}`}
      >
        {org.code}
      </span>
      {showName && (
        <span className="truncate text-[13px] font-medium text-slate-200">{org.name}</span>
      )}
    </span>
  )
}
