
import api from './api'

/**
 * Organization API service:
 *   - GET /api/organizations/
 *   - GET /api/organizations/:id/
 */

export async function fetchOrganizations() {
  const { data } = await api.get('/api/organizations/')
  return data
}

export async function fetchOrganizationById(id) {
  const { data } = await api.get(`/api/organizations/${id}/`)
  return data
}
