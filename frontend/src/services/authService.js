
import api, {
  clearTokens,
  getTokens,
  setTokens,
  STORAGE_KEYS,
} from './api'

function saveProfile(profile) {
  try {
    localStorage.setItem(
      STORAGE_KEYS.USER_PROFILE,
      JSON.stringify(profile)
    )
  } catch {
    // Ignore storage errors
  }
}

export async function fetchCurrentUser() {
  const { data } = await api.get('/api/auth/me/')

  const profile = {
    ...data,
    source: 'jwt',
  }

  saveProfile(profile)

  return profile
}

export async function loginWithJwt({ username, password }) {
  const { data } = await api.post('/api/auth/token/', {
    username,
    password,
  })

  setTokens({
    access: data.access,
    refresh: data.refresh,
  })

  try {
    const profile = await fetchCurrentUser()

    return {
      tokens: data,
      profile,
    }
  } catch (error) {
    clearTokens()

    try {
      localStorage.removeItem(STORAGE_KEYS.USER_PROFILE)
    } catch {
      // Ignore storage errors
    }

    throw error
  }
}

export async function refreshJwtToken(refresh) {
  const { data } = await api.post('/api/auth/token/refresh/', {
    refresh,
  })

  setTokens({
    access: data.access,
    refresh: data.refresh || refresh,
  })

  return data
}

export async function logoutJwt() {
  const { refresh } = getTokens()

  try {
    if (refresh) {
      await api.post('/api/auth/logout/', {
        refresh,
      })
    }
  } finally {
    // Always clear local credentials, even if the API request fails.
    clearTokens()

    try {
      localStorage.removeItem(STORAGE_KEYS.USER_PROFILE)
    } catch {
      // Ignore storage errors
    }
  }
}

export function getStoredProfile() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER_PROFILE)

    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}
