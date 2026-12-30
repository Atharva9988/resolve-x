import api, { clearTokens, setTokens, STORAGE_KEYS } from './api'

/**
 * SimpleJWT authentication service.
 * Uses only the endpoints defined in config/urls.py:
 *   - POST /api/auth/token/
 *   - POST /api/auth/token/refresh/
 */
export async function loginWithJwt({ username, password }) {
  const { data } = await api.post('/api/auth/token/', { username, password })
  setTokens({ access: data.access, refresh: data.refresh })
  const profile = { username, role: 'AUTHENTICATED', source: 'jwt' }
  try {
    localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(profile))
  } catch {
    // Ignore storage errors
  }
  return { tokens: data, profile }
}

export async function refreshJwtToken(refresh) {
  const { data } = await api.post('/api/auth/token/refresh/', { refresh })
  setTokens({ access: data.access, refresh: data.refresh || refresh })
  return data
}

export function logoutJwt() {
  clearTokens()
}

export function getStoredProfile() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER_PROFILE)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}
