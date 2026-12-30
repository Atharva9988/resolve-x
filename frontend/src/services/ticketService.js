import api from './api'

/**
 * Ticket & Attachment API service strictly matching tickets/urls.py:
 *   - GET    /api/tickets/                  (paginated, page_size=5 default, max 100)
 *   - POST   /api/tickets/
 *   - GET    /api/tickets/:id/
 *   - PATCH  /api/tickets/:id/
 *   - GET    /api/tickets/:id/attachments/
 *   - POST   /api/tickets/:id/attachments/  (multipart/form-data, max 10 MB)
 */

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024 // 10 MB backend limit

export async function fetchTickets(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
  )
  const { data } = await api.get('/api/tickets/', { params: cleanParams })
  return data
}

export async function fetchTicketById(id) {
  const { data } = await api.get(`/api/tickets/${id}/`)
  return data
}

export async function createTicket(payload) {
  const { data } = await api.post('/api/tickets/', payload)
  return data
}

export async function updateTicket(id, patch) {
  const { data } = await api.patch(`/api/tickets/${id}/`, patch)
  return data
}

export async function fetchTicketAttachments(ticketId) {
  const { data } = await api.get(`/api/tickets/${ticketId}/attachments/`)
  return data
}

export async function uploadTicketAttachment(ticketId, file) {
  if (file.size > MAX_ATTACHMENT_BYTES) {
    throw new Error('File size cannot exceed 10 MB.')
  }
  const formData = new FormData()
  formData.append('file', file)

  const { data } = await api.post(`/api/tickets/${ticketId}/attachments/`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}
