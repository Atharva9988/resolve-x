export default function Avatar({ person, size = 'sm', showStatus = false, className = '' }) {
  const sizeMap = {
    xs: 'h-6 w-6 text-[10px]',
    sm: 'h-7 w-7 text-[11px]',
    md: 'h-8 w-8 text-xs',
    lg: 'h-10 w-10 text-sm',
  }

  const statusColor =
    person?.status === 'online'
      ? 'bg-[#10B981]'
      : person?.status === 'away'
        ? 'bg-[#F59E0B]'
        : 'bg-slate-500'

  const initials =
    person?.initials ||
    (person?.name
      ? person.name
          .split(' ')
          .map((part) => part[0])
          .join('')
          .slice(0, 2)
          .toUpperCase()
      : '—')

  return (
    <span className={`relative inline-flex shrink-0 ${className}`}>
      {person?.avatar ? (
        <img
          src={person.avatar}
          alt={person.name || 'User avatar'}
          className={`${sizeMap[size]} rounded-full object-cover object-top ring-1 ring-white/15`}
        />
      ) : (
        <span
          className={`${sizeMap[size]} inline-flex items-center justify-center rounded-full font-semibold ring-1 ring-white/15 ${
            person?.color || 'bg-white/[0.08] text-slate-300'
          }`}
        >
          {initials}
        </span>
      )}
      {showStatus && person?.status && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ${statusColor} ring-2 ring-[#0B1016]`}
        />
      )}
    </span>
  )
}
