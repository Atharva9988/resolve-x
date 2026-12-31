
import { useEffect, useState } from 'react'
import { Paperclip, Plus, Trash2, Upload, X } from 'lucide-react'
import { useHelpdesk } from '../context/HelpdeskContext'
import { MAX_ATTACHMENT_BYTES } from '../services/ticketService'
import {
  PRIORITY_META,
  TICKET_PRIORITIES,
  extractApiError,
  formatBytes,
} from '../utils/formatters'

function NewTicketForm({ onClose }) {
  const {
    organizations,
    agents,
    selectedOrgId,
    apiMode,
    hasToken,
    profileLoading,
    canCreateTicket,
    canAssignTickets,
    createTicket,
  } = useHelpdesk()

  const isLive = apiMode === 'live'

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')

  const [organizationId, setOrganizationId] = useState(
    selectedOrgId !== 'all'
      ? String(selectedOrgId)
      : String(organizations[0]?.id || '')
  )

  const [priority, setPriority] = useState('high')
  const [assignedTo, setAssignedTo] = useState('')
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape' && !submitting) {
        onClose()
      }
    }

    window.addEventListener('keydown', onKey)

    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, submitting])

  const handleFileChange = (e) => {
    const picked = e.target.files?.[0]

    if (!picked) return

    if (picked.size > MAX_ATTACHMENT_BYTES) {
      setError('Attachment size cannot exceed 10 MB.')
      e.target.value = ''
      return
    }

    setError('')
    setFile(picked)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (profileLoading) {
      setError('Please wait while your profile loads.')
      return
    }

    if (!canCreateTicket) {
      setError('You do not have permission to create tickets.')
      return
    }

    if (isLive && !hasToken) {
      setError('You must log in before creating a live ticket.')
      return
    }

    if (!title.trim() || title.trim().length < 4) {
      setError('Please enter a descriptive ticket title (at least 4 characters).')
      return
    }

    if (!description.trim() || description.trim().length < 10) {
      setError('Please provide details (at least 10 characters).')
      return
    }

    if (!isLive && !organizationId) {
      setError('Please select an organization.')
      return
    }

    if (assignedTo && !canAssignTickets) {
      setError('You do not have permission to assign tickets.')
      return
    }

    setSubmitting(true)
    setError('')

    try {
      await createTicket({
        title: title.trim(),
        description: description.trim(),
        priority,
        organizationId: isLive ? null : organizationId,
        assignedTo: canAssignTickets ? assignedTo || null : null,
        file,
      })

      onClose()
    } catch (err) {
      setError(extractApiError(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="rx-animate-scale relative z-10 w-full max-w-[560px] overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0F141C] shadow-2xl shadow-black/80">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
        <div>
          <h2
            id="new-ticket-modal-title"
            className="text-[17px] font-semibold text-white"
          >
            Create New Ticket
          </h2>

          <p className="mt-0.5 text-[12px] text-slate-400">
            {isLive
              ? 'Submits to your Django backend.'
              : 'Adds immediately to the local queue (Mock Data mode).'}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/[0.06] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
        {error && (
          <div className="rounded-xl border border-[#F95738]/30 bg-[#F95738]/10 px-3.5 py-2.5 text-[12px] text-[#FF8A75]">
            {error}
          </div>
        )}

        <div>
          <label
            htmlFor="ticket-title-input"
            className="mb-1.5 block text-[12px] font-medium text-slate-300"
          >
            Subject <span className="text-[#F95738]">*</span>
          </label>

          <input
            id="ticket-title-input"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Webhook signature mismatch on invoice.paid"
            className="h-10 w-full rounded-xl border border-white/[0.09] bg-[#0B1016] px-3.5 text-[13px] text-white placeholder:text-slate-500 outline-none transition focus:border-[#D2F836]/55 focus:ring-2 focus:ring-[#D2F836]/15"
            autoFocus
          />
        </div>

        <div>
          <label
            htmlFor="ticket-description-input"
            className="mb-1.5 block text-[12px] font-medium text-slate-300"
          >
            Description <span className="text-[#F95738]">*</span>
          </label>

          <textarea
            id="ticket-description-input"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Include reproduction steps, impacted users, error codes, or trace IDs..."
            className="w-full resize-none rounded-xl border border-white/[0.09] bg-[#0B1016] px-3.5 py-2.5 text-[13px] text-white placeholder:text-slate-500 outline-none transition focus:border-[#D2F836]/55 focus:ring-2 focus:ring-[#D2F836]/15"
          />
        </div>

        <div>
          <span className="mb-1.5 block text-[12px] font-medium text-slate-300">
            Priority
          </span>

          <div className="grid grid-cols-4 gap-2">
            {TICKET_PRIORITIES.map((item) => {
              const active = priority === item.value
              const meta = PRIORITY_META[item.value]

              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setPriority(item.value)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-[12px] font-medium transition ${
                    active
                      ? `${meta.className} ring-1 ring-white/15`
                      : 'border-white/[0.08] bg-[#0B1016] text-slate-400 hover:border-white/[0.15] hover:text-slate-200'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                  {item.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {!isLive && (
            <div>
              <label
                htmlFor="ticket-org-select"
                className="mb-1.5 block text-[12px] font-medium text-slate-300"
              >
                Organization
              </label>

              <select
                id="ticket-org-select"
                value={organizationId}
                onChange={(e) => setOrganizationId(e.target.value)}
                className="h-10 w-full rounded-xl border border-white/[0.09] bg-[#0B1016] px-3 text-[13px] text-white outline-none transition focus:border-[#D2F836]/55"
              >
                {organizations.map((org) => (
                  <option
                    key={org.id}
                    value={String(org.id)}
                    className="bg-[#0F141C]"
                  >
                    {org.name || org.fullName}
                  </option>
                ))}
              </select>
            </div>
          )}

          {canAssignTickets && (
            <div>
              <label
                htmlFor="ticket-agent-select"
                className="mb-1.5 block text-[12px] font-medium text-slate-300"
              >
                Assign Agent
              </label>

              <select
                id="ticket-agent-select"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="h-10 w-full rounded-xl border border-white/[0.09] bg-[#0B1016] px-3 text-[13px] text-white outline-none transition focus:border-[#D2F836]/55"
              >
                <option value="" className="bg-[#0F141C]">
                  Unassigned
                </option>

                {agents
                  .filter((agent) => agent.role === 'AGENT')
                  .map((agent) => (
                    <option
                      key={agent.id}
                      value={String(agent.id)}
                      className="bg-[#0F141C]"
                    >
                      {agent.name || agent.username || agent.email || `Agent #${agent.id}`}
                    </option>
                  ))}
              </select>
            </div>
          )}

          {isLive && !canAssignTickets && (
            <p className="text-[11px] text-slate-500 sm:col-span-2">
              Your organization is assigned automatically by the backend.
              Ticket assignment is restricted to Managers and Organization Admins.
            </p>
          )}
        </div>

        <div>
          <span className="mb-1.5 block text-[12px] font-medium text-slate-300">
            Attachment <span className="text-slate-500">(optional · max 10 MB)</span>
          </span>

          {file ? (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.1] bg-[#0B1016] px-3.5 py-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <Paperclip className="h-4 w-4 shrink-0 text-[#22D3EE]" />

                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-medium text-white">
                    {file.name}
                  </p>

                  <p className="rx-mono text-[10.5px] text-slate-400">
                    {formatBytes(file.size)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setFile(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-[#FF7A61]"
                aria-label="Remove attachment"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-white/[0.14] bg-[#0B1016]/70 px-4 py-3 text-[12px] text-slate-400 transition hover:border-[#D2F836]/40 hover:text-slate-200">
              <Upload className="h-4 w-4 text-[#22D3EE]" />
              <span>Click to attach logs, screenshots, or PDF</span>

              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.txt,.docx"
                className="sr-only"
                onChange={handleFileChange}
              />
            </label>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.06] pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-xl border border-white/[0.09] px-4 py-2 text-[13px] font-medium text-slate-300 transition hover:bg-white/[0.05] hover:text-white disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={submitting || profileLoading || !canCreateTicket || (isLive && !hasToken)}
            className="rx-lime-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13px] disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {submitting ? 'Creating...' : 'Create Ticket'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default function NewTicketModal() {
  const {
    isNewTicketOpen,
    setIsNewTicketOpen,
    canCreateTicket,
    profileLoading,
  } = useHelpdesk()

  if (!isNewTicketOpen || profileLoading || !canCreateTicket) {
    return null
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-ticket-modal-title"
    >
      <div
        className="rx-animate-fade fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={() => setIsNewTicketOpen(false)}
      />

      <NewTicketForm onClose={() => setIsNewTicketOpen(false)} />
    </div>
  )
}
