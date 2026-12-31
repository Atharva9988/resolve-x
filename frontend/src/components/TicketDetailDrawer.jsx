
import { useEffect, useState } from 'react'
import { ArrowRight, Clock, FileText, Paperclip, Upload, X } from 'lucide-react'
import { useHelpdesk } from '../context/HelpdeskContext'
import { MAX_ATTACHMENT_BYTES } from '../services/ticketService'
import {
  ALLOWED_STATUS_TRANSITIONS,
  PRIORITY_META,
  STATUS_META,
  extractApiError,
  formatBytes,
  formatRelativeTime,
  formatSlaRemaining,
  getSlaBadgeStyle,
} from '../utils/formatters'
import OrgBadge from './OrgBadge'
import Avatar from './Avatar'

function DrawerContent({ ticket, onClose }) {
  const {
    orgMap,
    agentMap,
    agents,
    apiMode,
    canUpdateTicketStatus,
    canAssignTickets,
    canUploadAttachments,
    updateTicket,
    loadAttachmentsForTicket,
    addAttachmentToTicket,
    pushToast,
  } = useHelpdesk()

  const isLive = apiMode === 'live'

  const [busy, setBusy] = useState(false)
  const [uploadError, setUploadError] = useState('')

  useEffect(() => {
    loadAttachmentsForTicket(ticket.id)
  }, [ticket.id, loadAttachmentsForTicket])

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape' && !busy) onClose()
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, busy])

  const org = orgMap[ticket.organization]
  const agent = agentMap[ticket.assigned_to]
  const priority = PRIORITY_META[ticket.priority] || PRIORITY_META.medium
  const status = STATUS_META[ticket.status] || STATUS_META.open
  const nextStatuses = ALLOWED_STATUS_TRANSITIONS[ticket.status] || []

  const handleStatusChange = async (nextStatus) => {
    if (!canUpdateTicketStatus || busy) return

    setBusy(true)

    try {
      await updateTicket(ticket.id, { status: nextStatus })
    } catch (err) {
      pushToast(extractApiError(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  const handleAssignChange = async (e) => {
    if (!canAssignTickets || busy) return

    const val = e.target.value

    setBusy(true)

    try {
      await updateTicket(ticket.id, {
        assigned_to: val ? Number(val) : null,
      })
    } catch (err) {
      pushToast(extractApiError(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  const handleUpload = async (e) => {
    const file = e.target.files?.[0]

    if (!file) return

    if (!canUploadAttachments) {
      setUploadError('You do not have permission to upload attachments.')
      e.target.value = ''
      return
    }

    if (file.size > MAX_ATTACHMENT_BYTES) {
      setUploadError('File size cannot exceed 10 MB.')
      e.target.value = ''
      return
    }

    setUploadError('')
    setBusy(true)

    try {
      await addAttachmentToTicket(ticket.id, file)
    } catch (err) {
      setUploadError(extractApiError(err))
    } finally {
      setBusy(false)
      e.target.value = ''
    }
  }

  return (
    <aside className="rx-animate-slide-right relative z-10 flex h-full w-full max-w-[460px] flex-col border-l border-white/[0.1] bg-[#0D1219] shadow-2xl">
      <div className="flex items-start justify-between gap-3 border-b border-white/[0.06] px-6 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rx-mono text-[12px] font-semibold text-[#D2F836]">
              [{ticket.code}]
            </span>

            <span
              className={`rx-mono rounded-md border px-2 py-0.5 text-[10px] font-semibold ${priority.className}`}
            >
              {priority.label}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10.5px] font-medium ${status.className}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
              {status.label}
            </span>
          </div>

          <h2 className="mt-2 text-[16.5px] font-semibold leading-snug text-white">
            {ticket.title}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close ticket details"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.06] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/[0.07] bg-[#0F141C] p-3.5">
          <div>
            <p className="text-[10.5px] uppercase tracking-wider text-slate-500">
              Organization
            </p>

            <div className="mt-1.5">
              <OrgBadge org={org} size="sm" showName />
            </div>
          </div>

          <div>
            <p className="text-[10.5px] uppercase tracking-wider text-slate-500">
              SLA Window
            </p>

            <div className="mt-1.5">
              {isLive ? (
                <span className="text-[11px] text-slate-500">
                  Analytics unavailable
                </span>
              ) : (
                <span
                  className={`rx-mono inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${getSlaBadgeStyle(
                    ticket.slaMinutes,
                    ticket.status
                  )}`}
                >
                  {formatSlaRemaining(ticket.slaMinutes, ticket.status)}
                </span>
              )}
            </div>
          </div>

          <div>
            <p className="text-[10.5px] uppercase tracking-wider text-slate-500">
              Created
            </p>

            <p className="mt-1 flex items-center gap-1.5 text-[12px] text-slate-300">
              <Clock className="h-3.5 w-3.5 text-slate-500" />
              {formatRelativeTime(ticket.created_at)}
            </p>
          </div>

          <div>
            <p className="text-[10.5px] uppercase tracking-wider text-slate-500">
              Updated
            </p>

            <p className="mt-1 text-[12px] text-slate-300">
              {formatRelativeTime(ticket.updated_at)}
            </p>
          </div>
        </div>

        <div>
          <h3 className="text-[12px] font-semibold uppercase tracking-wider text-slate-400">
            Description
          </h3>

          <p className="mt-2 rounded-xl border border-white/[0.06] bg-[#0F141C] p-3.5 text-[13px] leading-relaxed text-slate-300">
            {ticket.description}
          </p>
        </div>

        {canUpdateTicketStatus && (
          <div>
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-slate-400">
              Status Workflow
            </h3>

            <p className="mt-1 text-[11px] text-slate-500">
              Enforces backend transitions: open → in_progress → resolved → closed
            </p>

            <div className="mt-2.5 flex flex-wrap gap-2">
              {nextStatuses.length > 0 ? (
                nextStatuses.map((nextKey) => {
                  const meta = STATUS_META[nextKey]

                  return (
                    <button
                      key={nextKey}
                      type="button"
                      disabled={busy}
                      onClick={() => handleStatusChange(nextKey)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#D2F836]/25 bg-[#D2F836]/10 px-3 py-1.5 text-[12px] font-medium text-[#D2F836] transition hover:bg-[#D2F836]/18 disabled:opacity-50"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                      Move to {meta.label}
                    </button>
                  )
                })
              ) : (
                <span className="rounded-lg border border-white/[0.07] bg-white/[0.03] px-3 py-1.5 text-[12px] text-slate-400">
                  Ticket is closed (terminal state).
                </span>
              )}
            </div>
          </div>
        )}

        <div>
          {canAssignTickets ? (
            <>
              <label
                htmlFor="drawer-assign-select"
                className="text-[12px] font-semibold uppercase tracking-wider text-slate-400"
              >
                Assigned Agent
              </label>

              <div className="mt-2 flex items-center gap-2.5">
                {agent && <Avatar person={agent} size="md" showStatus />}

                <select
                  id="drawer-assign-select"
                  value={ticket.assigned_to || ''}
                  disabled={busy}
                  onChange={handleAssignChange}
                  className="h-9.5 flex-1 rounded-xl border border-white/[0.09] bg-[#0F141C] px-3 text-[13px] text-white outline-none focus:border-[#D2F836]/55 disabled:opacity-50"
                >
                  <option value="" className="bg-[#0F141C]">
                    Unassigned
                  </option>

                  {agents
                    .filter((a) => a.role === 'AGENT')
                    .map((a) => (
                      <option
                        key={a.id}
                        value={String(a.id)}
                        className="bg-[#0F141C]"
                      >
                        {a.name || a.username || a.email || `Agent #${a.id}`}
                      </option>
                    ))}
                </select>
              </div>
            </>
          ) : (
            <div>
              <h3 className="text-[12px] font-semibold uppercase tracking-wider text-slate-400">
                Assigned Agent
              </h3>

              <div className="mt-2 flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-[#0F141C] px-3 py-2.5">
                {agent && <Avatar person={agent} size="md" showStatus />}

                <span className="text-[12px] text-slate-300">
                  {agent
                    ? agent.name || agent.username || agent.email
                    : 'Unassigned'}
                </span>
              </div>
            </div>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-slate-400">
              <Paperclip className="h-3.5 w-3.5" />
              Attachments ({ticket.attachments?.length || 0})
            </h3>

            {canUploadAttachments && (
              <label
                className={`inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:bg-white/[0.08] ${
                  busy
                    ? 'cursor-not-allowed opacity-50'
                    : 'cursor-pointer'
                }`}
              >
                <Upload className="h-3 w-3 text-[#22D3EE]" />
                Upload

                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.txt,.docx"
                  className="sr-only"
                  disabled={busy}
                  onChange={handleUpload}
                />
              </label>
            )}
          </div>

          {uploadError && (
            <p className="mt-2 text-[11.5px] text-[#FF8A75]">
              {uploadError}
            </p>
          )}

          <div className="mt-2.5 space-y-2">
            {ticket.attachments?.length > 0 ? (
              ticket.attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#0F141C] px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#22D3EE]/12 text-[#22D3EE]">
                      <FileText className="h-4 w-4" />
                    </span>

                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-medium text-slate-100">
                        {att.original_filename}
                      </p>

                      <p className="text-[11px] text-slate-500">
                        {formatBytes(att.file_size)}
                        {att.uploaded_by ? ` · ${att.uploaded_by}` : ''}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-white/[0.1] bg-[#0F141C]/60 px-4 py-5 text-center text-[12px] text-slate-500">
                No attachments yet. Supported via Cloudinary (max 10 MB).
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  )
}

export default function TicketDetailDrawer() {
  const {
    activeTicket,
    setActiveTicketId,
    profileLoading,
  } = useHelpdesk()

  if (!activeTicket || profileLoading) return null

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-detail-title"
    >
      <div
        className="rx-animate-fade fixed inset-0 bg-black/70 backdrop-blur-sm"
        onClick={() => setActiveTicketId(null)}
      />

      <DrawerContent
        key={activeTicket.id}
        ticket={activeTicket}
        onClose={() => setActiveTicketId(null)}
      />
    </div>
  )
}
