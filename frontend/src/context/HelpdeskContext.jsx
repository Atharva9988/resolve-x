import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  CURRENT_USER,
  INITIAL_MOCK_TICKETS,
  INITIAL_NOTIFICATIONS,
  MOCK_AGENTS,
  MOCK_ORGANIZATIONS,
} from '../data/mockTickets'
import { getApiBaseUrl, getTokens, setApiBaseUrl, STORAGE_KEYS } from '../services/api'
import { getStoredProfile, loginWithJwt, logoutJwt } from '../services/authService'
import {
  createTicket as apiCreateTicket,
  fetchTicketAttachments,
  fetchTickets as apiFetchTickets,
  updateTicket as apiUpdateTicket,
  uploadTicketAttachment as apiUploadAttachment,
} from '../services/ticketService'
import { fetchOrganizations as apiFetchOrganizations } from '../services/organizationService'
import { fetchAgents as apiFetchAgents } from '../services/agentService'
import { extractApiError, formatTicketCode } from '../utils/formatters'

const HelpdeskContext = createContext(null)

export function HelpdeskProvider({ children }) {
  const [apiMode, setApiModeState] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.API_MODE) === 'live' ? 'live' : 'mock'
    } catch {
      return 'mock'
    }
  })

  const [apiUrl, setApiUrlState] = useState(() => getApiBaseUrl())
  const [authProfile, setAuthProfile] = useState(() => getStoredProfile())
  const [hasToken, setHasToken] = useState(() => Boolean(getTokens().access))

  const [tickets, setTickets] = useState(INITIAL_MOCK_TICKETS)
  const [organizations, setOrganizations] = useState(MOCK_ORGANIZATIONS)
  const [agents, setAgents] = useState(MOCK_AGENTS)
  const [loadingTickets, setLoadingTickets] = useState(false)
  const [apiError, setApiError] = useState(null)

  const [selectedOrgId, setSelectedOrgId] = useState('all')
  const [globalSearch, setGlobalSearch] = useState('')
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS)

  const [isNewTicketOpen, setIsNewTicketOpen] = useState(false)
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false)
  const [activeTicketId, setActiveTicketId] = useState(null)

  const [toasts, setToasts] = useState([])

  const pushToast = useCallback((message, tone = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2, 6)}`
    setToasts((prev) => [...prev, { id, message, tone }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id))
    }, 3600)
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const setApiMode = useCallback(
    (mode) => {
      const next = mode === 'live' ? 'live' : 'mock'
      setApiModeState(next)
      setApiError(null)
      try {
        localStorage.setItem(STORAGE_KEYS.API_MODE, next)
      } catch {
        // Ignore storage errors
      }
      if (next === 'mock') {
        setTickets(INITIAL_MOCK_TICKETS)
        setOrganizations(MOCK_ORGANIZATIONS)
        setAgents(MOCK_AGENTS)
        pushToast('Switched to Mock Data mode.', 'info')
      } else {
        pushToast('Live DRF API mode enabled.', 'info')
      }
    },
    [pushToast]
  )

  const updateApiUrl = useCallback(
    (nextUrl) => {
      const normalized = setApiBaseUrl(nextUrl)
      setApiUrlState(normalized)
      pushToast(`API base URL set to ${normalized}`, 'success')
    },
    [pushToast]
  )

  const loadLiveTickets = useCallback(async () => {
    if (!getTokens().access) {
      setApiError('Authenticate with a JWT token to load tickets from the Django backend.')
      return
    }
    setLoadingTickets(true)
    setApiError(null)
    try {
      const data = await apiFetchTickets({ page_size: 50 })
      const list = Array.isArray(data) ? data : data?.results || []
      setTickets(
        list.map((t) => ({
          ...t,
          code: formatTicketCode(t.id),
          slaMinutes: t.status === 'resolved' || t.status === 'closed' ? 0 : 120,
          activityCount: 1,
          attachments: [],
        }))
      )
    } catch (error) {
      setApiError(extractApiError(error))
    } finally {
      setLoadingTickets(false)
    }
  }, [])

  useEffect(() => {
    if (apiMode !== 'live' || !hasToken || !getTokens().access) return
    let cancelled = false
    apiFetchTickets({ page_size: 50 })
      .then((data) => {
        if (cancelled) return
        const list = Array.isArray(data) ? data : data?.results || []
        setTickets(
          list.map((t) => ({
            ...t,
            code: formatTicketCode(t.id),
            slaMinutes: t.status === 'resolved' || t.status === 'closed' ? 0 : 120,
            activityCount: 1,
            attachments: [],
          }))
        )
        setApiError(null)
      })
      .catch((error) => {
        if (!cancelled) setApiError(extractApiError(error))
      })
    return () => {
      cancelled = true
    }
  }, [apiMode, hasToken])

  useEffect(() => {
    if (apiMode !== 'live' || !hasToken || !getTokens().access) return

    let cancelled = false

    apiFetchOrganizations()
      .then((data) => {
        if (cancelled) return
        const list = Array.isArray(data) ? data : data?.results || []
        setOrganizations(list)
      })
      .catch((error) => {
        if (!cancelled) setApiError(extractApiError(error))
      })

    return () => {
      cancelled = true
    }
  }, [apiMode, hasToken])

  useEffect(() => {
    if (apiMode !== 'live' || !hasToken || !getTokens().access) return

    let cancelled = false

    apiFetchAgents()
      .then((data) => {
        if (cancelled) return
        const list = Array.isArray(data) ? data : data?.results || []
        setAgents(
          list.map((agent) => ({
            ...agent,
            name: agent.username,
            team: agent.role.replaceAll('_', ' '),
            capacity: null,
            resolvedToday: null,
            avgResponseMin: null,
          }))
        )
      })
      .catch((error) => {
        if (!cancelled) setApiError(extractApiError(error))
      })

    return () => {
      cancelled = true
    }
  }, [apiMode, hasToken])

  const signIn = useCallback(
    async ({ username, password }) => {
      const { profile } = await loginWithJwt({ username, password })
      setAuthProfile(profile)
      setHasToken(true)
      setApiModeState('live')
      try {
        localStorage.setItem(STORAGE_KEYS.API_MODE, 'live')
      } catch {
        // Ignore storage errors
      }
      pushToast(`Signed in as ${username} via SimpleJWT.`, 'success')
      setIsAuthModalOpen(false)
    },
    [pushToast]
  )

  const signOut = useCallback(() => {
    logoutJwt()
    setAuthProfile(null)
    setHasToken(false)
    setApiModeState('mock')
    try {
      localStorage.setItem(STORAGE_KEYS.API_MODE, 'mock')
    } catch {
      // Ignore storage errors
    }
    setTickets(INITIAL_MOCK_TICKETS)
    setOrganizations(MOCK_ORGANIZATIONS)
    setAgents(MOCK_AGENTS)
    pushToast('Signed out and returned to Mock Data mode.', 'info')
  }, [pushToast])

  const createTicket = useCallback(
    async ({ title, description, priority, organizationId, assignedTo, file }) => {
      if (apiMode === 'live' && hasToken) {
        const created = await apiCreateTicket({
          title,
          description,
          priority,
          ...(assignedTo ? { assigned_to: Number(assignedTo) } : {}),
        })
        let attachments = []
        if (file) {
          const uploaded = await apiUploadAttachment(created.id, file)
          attachments = [uploaded]
        }
        const normalized = {
          ...created,
          code: formatTicketCode(created.id),
          slaMinutes: priority === 'urgent' ? 45 : priority === 'high' ? 120 : 240,
          activityCount: 1,
          attachments,
        }
        setTickets((prev) => [normalized, ...prev])
        pushToast(`Created ${normalized.code} on DRF backend.`, 'success')
        return normalized
      }

      const nextId = tickets.reduce((max, t) => Math.max(max, Number(t.id) || 0), 92) + 1
      const nowIso = new Date().toISOString()
      const newTicket = {
        id: nextId,
        code: formatTicketCode(nextId),
        title: title.trim(),
        description: description.trim(),
        organization: Number(organizationId) || 1,
        priority,
        status: 'open',
        created_by: CURRENT_USER.id,
        assigned_to: assignedTo ? Number(assignedTo) : null,
        created_at: nowIso,
        updated_at: nowIso,
        slaMinutes:
          priority === 'urgent' ? 45 : priority === 'high' ? 120 : priority === 'medium' ? 240 : 360,
        activityCount: 1,
        attachments: file
          ? [
              {
                id: Date.now(),
                original_filename: file.name,
                file_size: file.size,
                uploaded_at: nowIso,
                uploaded_by: CURRENT_USER.name,
              },
            ]
          : [],
      }

      setTickets((prev) => [newTicket, ...prev])
      setNotifications((prev) => [
        {
          id: `n-${Date.now()}`,
          title: `New ${priority} ticket ${newTicket.code}`,
          body: newTicket.title,
          time: 'Just now',
          type: priority === 'urgent' ? 'urgent' : 'info',
          read: false,
          ticketId: newTicket.id,
        },
        ...prev,
      ])
      pushToast(`Ticket ${newTicket.code} created.`, 'success')
      return newTicket
    },
    [apiMode, hasToken, tickets, pushToast]
  )

  const updateTicket = useCallback(
    async (ticketId, patch) => {
      if (apiMode === 'live' && hasToken) {
        const updated = await apiUpdateTicket(ticketId, patch)
        setTickets((prev) =>
          prev.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  ...updated,
                  updated_at: updated.updated_at || new Date().toISOString(),
                }
              : t
          )
        )
        pushToast(`Updated ${formatTicketCode(ticketId)}.`, 'success')
        return updated
      }

      const nowIso = new Date().toISOString()
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                ...patch,
                updated_at: nowIso,
                activityCount: (t.activityCount || 1) + 1,
                slaMinutes:
                  patch.status === 'resolved' || patch.status === 'closed' ? 0 : t.slaMinutes,
              }
            : t
        )
      )
      pushToast(`Ticket ${formatTicketCode(ticketId)} updated.`, 'success')
      return patch
    },
    [apiMode, hasToken, pushToast]
  )

  const loadAttachmentsForTicket = useCallback(
    async (ticketId) => {
      if (apiMode !== 'live' || !hasToken) return
      try {
        const data = await fetchTicketAttachments(ticketId)
        setTickets((prev) =>
          prev.map((t) => (t.id === ticketId ? { ...t, attachments: data } : t))
        )
      } catch {
        // Ignore silent fetch error in drawer
      }
    },
    [apiMode, hasToken]
  )

  const addAttachmentToTicket = useCallback(
    async (ticketId, file) => {
      if (apiMode === 'live' && hasToken) {
        const created = await apiUploadAttachment(ticketId, file)
        setTickets((prev) =>
          prev.map((t) =>
            t.id === ticketId
              ? { ...t, attachments: [...(t.attachments || []), created] }
              : t
          )
        )
        pushToast(`Uploaded ${file.name} via Cloudinary.`, 'success')
        return created
      }

      const mockAttachment = {
        id: Date.now(),
        original_filename: file.name,
        file_size: file.size,
        uploaded_at: new Date().toISOString(),
        uploaded_by: CURRENT_USER.name,
      }
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                activityCount: (t.activityCount || 1) + 1,
                attachments: [...(t.attachments || []), mockAttachment],
              }
            : t
        )
      )
      pushToast(`Attached ${file.name} (mock mode).`, 'success')
      return mockAttachment
    },
    [apiMode, hasToken, pushToast]
  )

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }, [])

  const markNotificationRead = useCallback((id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
  }, [])

  const orgMap = useMemo(() => {
    const map = {}
    organizations.forEach((o) => {
      map[o.id] = o
    })
    return map
  }, [organizations])

  const agentMap = useMemo(() => {
    const map = {}
    agents.forEach((a) => {
      map[a.id] = a
    })
    return map
  }, [agents])

  const orgScopedTickets = useMemo(() => {
    if (selectedOrgId === 'all') return tickets
    return tickets.filter((t) => String(t.organization) === String(selectedOrgId))
  }, [tickets, selectedOrgId])

  const activeTicket = useMemo(
    () => tickets.find((t) => t.id === activeTicketId) || null,
    [tickets, activeTicketId]
  )

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  )

  const kpiStats = useMemo(() => {
    const base = orgScopedTickets
    const openCount = base.filter((t) => t.status === 'open' || t.status === 'in_progress').length
    const urgentCount = base.filter(
      (t) => t.priority === 'urgent' && t.status !== 'closed' && t.status !== 'resolved'
    ).length
    const resolvedCount = base.filter(
      (t) => t.status === 'resolved' || t.status === 'closed'
    ).length
    const unassignedCount = base.filter(
      (t) => !t.assigned_to && t.status !== 'closed' && t.status !== 'resolved'
    ).length

    const selectedOrg = selectedOrgId === 'all' ? null : orgMap[Number(selectedOrgId)]
    const activeOrgsCount = selectedOrg ? 1 : organizations.length
    const slaCompliance = selectedOrg ? selectedOrg.slaCurrent : 99.1
    const breachRisk = base.filter(
      (t) => t.slaMinutes > 0 && t.slaMinutes <= 45 && t.status !== 'resolved' && t.status !== 'closed'
    ).length

    return {
      activeOrgsCount,
      openCount,
      urgentCount,
      resolvedCount,
      unassignedCount,
      totalCount: base.length,
      slaCompliance,
      breachRisk,
      avgResolutionText: apiMode === 'live' ? '—' : '14m 22s',
    }
  }, [orgScopedTickets, selectedOrgId, orgMap, apiMode, organizations])

  const value = useMemo(
    () => ({
      currentUser: authProfile
        ? { ...CURRENT_USER, username: authProfile.username, name: authProfile.username }
        : CURRENT_USER,
      organizations,
      agents,
      orgMap,
      agentMap,
      tickets,
      orgScopedTickets,
      loadingTickets,
      apiError,
      apiMode,
      apiUrl,
      hasToken,
      setApiMode,
      updateApiUrl,
      loadLiveTickets,
      signIn,
      signOut,
      selectedOrgId,
      setSelectedOrgId,
      globalSearch,
      setGlobalSearch,
      notifications,
      unreadCount,
      markAllNotificationsRead,
      markNotificationRead,
      isNewTicketOpen,
      setIsNewTicketOpen,
      isAuthModalOpen,
      setIsAuthModalOpen,
      activeTicket,
      activeTicketId,
      setActiveTicketId,
      createTicket,
      updateTicket,
      loadAttachmentsForTicket,
      addAttachmentToTicket,
      kpiStats,
      toasts,
      pushToast,
      dismissToast,
    }),
    [
      authProfile,
      organizations,
      agents,
      orgMap,
      agentMap,
      tickets,
      orgScopedTickets,
      loadingTickets,
      apiError,
      apiMode,
      apiUrl,
      hasToken,
      setApiMode,
      updateApiUrl,
      loadLiveTickets,
      signIn,
      signOut,
      selectedOrgId,
      globalSearch,
      notifications,
      unreadCount,
      markAllNotificationsRead,
      markNotificationRead,
      isNewTicketOpen,
      isAuthModalOpen,
      activeTicket,
      activeTicketId,
      createTicket,
      updateTicket,
      loadAttachmentsForTicket,
      addAttachmentToTicket,
      kpiStats,
      toasts,
      pushToast,
      dismissToast,
    ]
  )

  return <HelpdeskContext.Provider value={value}>{children}</HelpdeskContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useHelpdesk() {
  const ctx = useContext(HelpdeskContext)
  if (!ctx) {
    throw new Error('useHelpdesk must be used within HelpdeskProvider')
  }
  return ctx
}
