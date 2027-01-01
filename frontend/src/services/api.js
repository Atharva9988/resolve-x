
import axios from 'axios'

const DEFAULT_API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'

export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'resolvex_access_token',
  REFRESH_TOKEN: 'resolvex_refresh_token',
  API_BASE_URL: 'resolvex_api_base_url',
  API_MODE: 'resolvex_api_mode',
  USER_PROFILE: 'resolvex_user_profile',
}

// Custom event for authentication changes in the current tab.
export const AUTH_CLEARED_EVENT = 'resolvex:auth-cleared'

export function getApiBaseUrl() {
  try {
    return (
      localStorage.getItem(STORAGE_KEYS.API_BASE_URL) ||
      DEFAULT_API_BASE_URL
    )
  } catch {
    return DEFAULT_API_BASE_URL
  }
}

export function setApiBaseUrl(url) {
  const normalized = (url || DEFAULT_API_BASE_URL)
    .trim()
    .replace(/\/+$/, '')

  try {
    localStorage.setItem(STORAGE_KEYS.API_BASE_URL, normalized)
  } catch {
    // Ignore storage errors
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
    if (access) {
      localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, access)
    }

    if (refresh) {
      localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refresh)
    }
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

  delete api.defaults.headers.common.Authorization

  // Notify React components in the current tab.
  window.dispatchEvent(
    new CustomEvent(AUTH_CLEARED_EVENT)
  )
}

const api = axios.create({
  baseURL: getApiBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
})

// Attach the latest access token to every request.
api.interceptors.request.use(
  (config) => {
    config.baseURL = getApiBaseUrl()

    const { access } = getTokens()

    if (access) {
      config.headers.Authorization = `Bearer ${access}`
    } else {
      delete config.headers.Authorization
    }

    return config
  },
  (error) => Promise.reject(error)
)

let isRefreshing = false
let failedQueue = []

function processQueue(error, newAccessToken = null) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error)
    } else {
      resolve(newAccessToken)
    }
  })

  failedQueue = []
}

api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config
    const status = error.response?.status

    if (!originalRequest || status !== 401) {
      return Promise.reject(error)
    }

    const requestUrl = originalRequest.url || ''

    const isAuthEndpoint =
      requestUrl.includes('/api/auth/token/')

    if (isAuthEndpoint || originalRequest._retry) {
      return Promise.reject(error)
    }

    const { refresh } = getTokens()

    if (!refresh) {
      clearTokens()
      return Promise.reject(error)
    }

    // Wait for the ongoing refresh request instead of
    // starting another one.
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject })
      }).then((newAccessToken) => {
        originalRequest.headers.Authorization =
          `Bearer ${newAccessToken}`

        return api(originalRequest)
      })
    }

    originalRequest._retry = true
    isRefreshing = true

    try {
      const { data } = await axios.post(
        `${getApiBaseUrl()}/api/auth/token/refresh/`,
        { refresh },
        {
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 15000,
        }
      )

      if (!data.access) {
        throw new Error(
          'Refresh response did not contain an access token.'
        )
      }

      // Save both tokens because refresh rotation is enabled.
      setTokens({
        access: data.access,
        refresh: data.refresh || refresh,
      })

      delete api.defaults.headers.common.Authorization

      processQueue(null, data.access)

      originalRequest.headers.Authorization =
        `Bearer ${data.access}`

      return api(originalRequest)

    } catch (refreshError) {
      processQueue(refreshError, null)
      clearTokens()

      return Promise.reject(refreshError)

    } finally {
      isRefreshing = false
    }
  }
)

export default api
