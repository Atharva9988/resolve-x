import axios from 'axios'

const DEFAULT_API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'

export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'resolvex_access_token',
  REFRESH_TOKEN: 'resolvex_refresh_token',
  API_BASE_URL: 'resolvex_api_base_url',
  API_MODE: 'resolvex_api_mode',
  USER_PROFILE: 'resolvex_user_profile',
}

export function getApiBaseUrl() {
  try {
    return localStorage.getItem(STORAGE_KEYS.API_BASE_URL) || DEFAULT_API_BASE_URL
  } catch {
    return DEFAULT_API_BASE_URL
  }
}

export function setApiBaseUrl(url) {
  const normalized = (url || DEFAULT_API_BASE_URL).trim().replace(/\/+$/, '')
  try {
    localStorage.setItem(STORAGE_KEYS.API_BASE_URL, normalized)
  } catch {
    // Ignore storage errors in restricted environments
  }
  api.defaults.baseURL = normalized
  return normalized
}

export function getTokens() {
  try {
    return {
      access: localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN),
      refresh: localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN),
    }
  } catch {
    return { access: null, refresh: null }
  }
}

export function setTokens({ access, refresh }) {
  try {
    if (access) localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, access)
    if (refresh) localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refresh)
  } catch {
    // Ignore storage errors
  }
}

export function clearTokens() {
  try {
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN)
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN)
    localStorage.removeItem(STORAGE_KEYS.USER_PROFILE)
  } catch {
    // Ignore storage errors
  }
}

/**
 * Centralized Axios client for the existing ResolveX Django REST Framework backend.
 * Real endpoints documented in config/urls.py and tickets/urls.py:
 *   - POST /api/auth/token/
 *   - POST /api/auth/token/refresh/
 *   - GET, POST /api/tickets/
 *   - GET, PATCH /api/tickets/:id/
 *   - GET, POST /api/tickets/:id/attachments/
 */
const api = axios.create({
  baseURL: getApiBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
})

api.interceptors.request.use(
  (config) => {
    config.baseURL = getApiBaseUrl()
    const { access } = getTokens()
    if (access && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${access}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

let isRefreshing = false
let failedQueue = []

function processQueue(error, newToken = null) {
  failedQueue.forEach((pending) => {
    if (error) {
      pending.reject(error)
    } else {
      pending.resolve(newToken)
    }
  })
  failedQueue = []
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    const status = error.response?.status

    const isAuthEndpoint =
      originalRequest?.url?.includes('/api/auth/token/')

    if (status === 401 && !originalRequest?._retry && !isAuthEndpoint) {
      const { refresh } = getTokens()
      if (!refresh) {
        clearTokens()
        return Promise.reject(error)
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`
          return api(originalRequest)
        })
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        const { data } = await axios.post(
          `${getApiBaseUrl()}/api/auth/token/refresh/`,
          { refresh },
          { headers: { 'Content-Type': 'application/json' } }
        )
        setTokens({ access: data.access, refresh: data.refresh || refresh })
        api.defaults.headers.common.Authorization = `Bearer ${data.access}`
        processQueue(null, data.access)
        originalRequest.headers.Authorization = `Bearer ${data.access}`
        return api(originalRequest)
      } catch (refreshError) {
        processQueue(refreshError, null)
        clearTokens()
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

export default api
