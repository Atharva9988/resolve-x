/**
 * Display utilities & backend-aligned constants for ResolveX tickets.
 * Status values and transitions mirror tickets/models.py and tickets/serializers.py.
 */

export const TICKET_STATUSES = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
]

export const TICKET_PRIORITIES = [
  { value: 'urgent', label: 'Urgent' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
]

export const ALLOWED_STATUS_TRANSITIONS = {
  open: ['in_progress'],
  in_progress: ['resolved'],
  resolved: ['in_progress', 'closed'],
  closed: [],
}

export const PRIORITY_META = {
  urgent: {
    label: 'URGENT',
    className: 'bg-[#F95738]/12 text-[#FF7A61] border-[#F95738]/30',
    dot: 'bg-[#F95738]',
    rank: 4,
  },
  high: {
    label: 'HIGH',
    className: 'bg-[#F59E0B]/12 text-[#FBBF24] border-[#F59E0B]/30',
    dot: 'bg-[#F59E0B]',
    rank: 3,
  },
  medium: {
    label: 'MEDIUM',
    className: 'bg-[#22D3EE]/12 text-[#67E8F9] border-[#22D3EE]/28',
    dot: 'bg-[#22D3EE]',
    rank: 2,
  },
  low: {
    label: 'LOW',
    className: 'bg-slate-400/10 text-slate-300 border-slate-400/20',
    dot: 'bg-slate-400',
    rank: 1,
  },
}

export const STATUS_META = {
  open: {
    label: 'Open',
    className: 'bg-[#D2F836]/10 text-[#D2F836] border-[#D2F836]/22',
    dot: 'bg-[#D2F836]',
  },
  in_progress: {
    label: 'In Progress',
    className: 'bg-[#22D3EE]/10 text-[#22D3EE] border-[#22D3EE]/25',
    dot: 'bg-[#22D3EE]',
  },
  resolved: {
    label: 'Resolved',
    className: 'bg-[#10B981]/12 text-[#34D399] border-[#10B981]/28',
    dot: 'bg-[#10B981]',
  },
  closed: {
    label: 'Closed',
    className: 'bg-slate-500/12 text-slate-400 border-slate-500/25',
    dot: 'bg-slate-400',
  },
}

export function getSlaBadgeStyle(slaMinutes, status) {
  if (status === 'resolved' || status === 'closed') {
    return 'bg-[#10B981]/12 text-[#34D399] border-[#10B981]/25'
  }
  if (slaMinutes <= 30) {
    return 'bg-[#F95738]/14 text-[#FF8168] border-[#F95738]/30'
  }
  if (slaMinutes <= 120) {
    return 'bg-[#F59E0B]/14 text-[#FBBF24] border-[#F59E0B]/28'
  }
  return 'bg-white/[0.04] text-slate-300 border-white/[0.09]'
}

export function formatSlaRemaining(slaMinutes, status) {
  if (status === 'resolved') return 'SLA met'
  if (status === 'closed') return 'Archived'
  if (slaMinutes <= 0) return 'Breached'
  const hours = Math.floor(slaMinutes / 60)
  const mins = slaMinutes % 60
  return `${hours}h ${String(mins).padStart(2, '0')}m left`
}

export function formatRelativeTime(isoDate) {
  if (!isoDate) return 'Just now'
  const diffMs = Date.now() - new Date(isoDate).getTime()
  const mins = Math.max(1, Math.floor(diffMs / 60000))
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

export function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function formatTicketCode(id) {
  const num = Number(id)
  if (Number.isFinite(num)) {
    return `RX-${4000 + num}`
  }
  return `RX-${id}`
}

export function extractApiError(error) {
  const data = error?.response?.data
  if (!data) return error?.message || 'Network error. Please check your API connection.'
  if (typeof data === 'string') return data
  if (data.detail) return data.detail
  if (data.error) return data.error
  const firstKey = Object.keys(data)[0]
  if (firstKey) {
    const val = data[firstKey]
    return `${firstKey}: ${Array.isArray(val) ? val[0] : val}`
  }
  return 'Request failed.'
}
