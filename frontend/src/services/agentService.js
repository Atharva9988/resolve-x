import api from './api'

export async function fetchAgents() {
  const { data } = await api.get('/api/agents/')
  return data
}