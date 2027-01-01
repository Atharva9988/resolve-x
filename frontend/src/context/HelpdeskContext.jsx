
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import {
  CURRENT_USER,
  INITIAL_MOCK_TICKETS,
  INITIAL_NOTIFICATIONS,
  MOCK_AGENTS,
  MOCK_ORGANIZATIONS,
} from '../data/mockTickets'

import {
  getApiBaseUrl,
  getTokens,
  setApiBaseUrl,
  STORAGE_KEYS,
  AUTH_CLEARED_EVENT,
} from '../services/api'

import {
  getStoredProfile,
  fetchCurrentUser,
  loginWithJwt,
  logoutJwt,
} from '../services/authService'

import {
  createTicket as apiCreateTicket,
  fetchTicketAttachments,
  fetchTickets as apiFetchTickets,
  updateTicket as apiUpdateTicket,
  uploadTicketAttachment as apiUploadAttachment,
} from '../services/ticketService'

import {
  fetchOrganizations as apiFetchOrganizations,
} from '../services/organizationService'

import {
  fetchAgents as apiFetchAgents,
} from '../services/agentService'

import {
  extractApiError,
  formatTicketCode,
} from '../utils/formatters'


const HelpdeskContext = createContext(null)


export function HelpdeskProvider({ children }) {

  // API mode
  const [apiMode, setApiModeState] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.API_MODE) === 'live'
        ? 'live'
        : 'mock'
    } catch {
      return 'mock'
    }
  })

  const [apiUrl, setApiUrlState] = useState(() => getApiBaseUrl())


  // Authentication
  const [authProfile, setAuthProfile] = useState(() => getStoredProfile())

  const [hasToken, setHasToken] = useState(
    () => Boolean(getTokens().access)
  )

  const [profileLoading, setProfileLoading] = useState(
    () => Boolean(getTokens().access)
  )

  // Invalidates outdated session restoration requests.
  const authSessionVersion = useRef(0)


  // Application data
  const [tickets, setTickets] = useState(INITIAL_MOCK_TICKETS)
  const [organizations, setOrganizations] = useState(MOCK_ORGANIZATIONS)
  const [agents, setAgents] = useState(MOCK_AGENTS)

  const [loadingTickets, setLoadingTickets] = useState(false)
  const [apiError, setApiError] = useState(null)


  // Filters and notifications
  const [selectedOrgId, setSelectedOrgId] = useState('all')
  const [globalSearch, setGlobalSearch] = useState('')
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS)


  // Modals and active ticket
  const [isNewTicketOpen, setIsNewTicketOpen] = useState(false)
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false)
  const [activeTicketId, setActiveTicketId] = useState(null)


  // Toast notifications
  const [toasts, setToasts] = useState([])


  // Workspace preferences
  const [slaAlerts, setSlaAlerts] = useState(() => {
    try {
      return localStorage.getItem('resolvex_sla_alerts') !== 'false'
    } catch {
      return true
    }
  })

  const [soundAlerts, setSoundAlerts] = useState(() => {
    try {
      return localStorage.getItem('resolvex_sound_alerts') === 'true'
    } catch {
      return false
    }
  })


  // Prevent repeated SLA warnings
  const notifiedSlaTickets = useRef(new Set())


  // Toast management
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


  // Workspace preference updates
  const updateSlaAlerts = useCallback((enabled) => {
    setSlaAlerts(enabled)

    try {
      localStorage.setItem('resolvex_sla_alerts', String(enabled))
    } catch {
      // Ignore storage errors
    }
  }, [])

  const updateSoundAlerts = useCallback((enabled) => {
    setSoundAlerts(enabled)

    try {
      localStorage.setItem('resolvex_sound_alerts', String(enabled))
    } catch {
      // Ignore storage errors
    }
  }, [])


  // Audio notification
  const playUrgentTicketSound = useCallback(() => {
    if (!soundAlerts) return

    try {
      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext

      if (!AudioContextClass) return

      const audioContext = new AudioContextClass()
      const oscillator = audioContext.createOscillator()
      const gainNode = audioContext.createGain()

      oscillator.type = 'sine'
      oscillator.frequency.value = 880

      gainNode.gain.setValueAtTime(0.15, audioContext.currentTime)

      gainNode.gain.exponentialRampToValueAtTime(
        0.001,
        audioContext.currentTime + 0.3
      )

      oscillator.connect(gainNode)
      gainNode.connect(audioContext.destination)

      oscillator.start()
      oscillator.stop(audioContext.currentTime + 0.3)

      oscillator.onended = () => {
        audioContext.close()
      }
    } catch {
      // Browser may block audio playback.
    }
  }, [soundAlerts])


  // Restore and verify authenticated profile on application startup.
  useEffect(() => {
    if (!getTokens().access) {
      setProfileLoading(false)
      setAuthProfile(null)
      setHasToken(false)

      setApiModeState('mock')

      try {
        localStorage.setItem(STORAGE_KEYS.API_MODE, 'mock')
      } catch {
        // Ignore storage errors
      }

      return
    }

    let cancelled = false

    const restoreProfile = async () => {
      const sessionVersion = authSessionVersion.current

      try {
        const profile = await fetchCurrentUser()

        if (
          cancelled ||
          authSessionVersion.current !== sessionVersion
        ) {
          return
        }

        setAuthProfile(profile)
        setHasToken(true)

      } catch {
        if (
          cancelled ||
          authSessionVersion.current !== sessionVersion
        ) {
          return
        }

        await logoutJwt()

        setAuthProfile(null)
        setHasToken(false)
        setApiModeState('mock')

        try {
          localStorage.setItem(STORAGE_KEYS.API_MODE, 'mock')
        } catch {
          // Ignore storage errors
        }

        setApiError(
          'Your session could not be restored. Please sign in again.'
        )

      } finally {
        if (
          !cancelled &&
          authSessionVersion.current === sessionVersion
        ) {
          setProfileLoading(false)
        }
      }
    }

    restoreProfile()

    return () => {
      cancelled = true
    }
  }, [])


  // Synchronise authentication changes across browser tabs.
  useEffect(() => {
    const handleAuthCleared = () => {
      authSessionVersion.current += 1

      setAuthProfile(null)
      setHasToken(false)
      setProfileLoading(false)

      setApiModeState('mock')
      setApiError(null)

      setTickets(INITIAL_MOCK_TICKETS)
      setOrganizations(MOCK_ORGANIZATIONS)
      setAgents(MOCK_AGENTS)

      setActiveTicketId(null)
      setIsNewTicketOpen(false)
      setIsAuthModalOpen(false)

      try {
        localStorage.setItem(STORAGE_KEYS.API_MODE, 'mock')
      } catch {
        // Ignore storage errors
      }
    }

    const handleStorageChange = (event) => {
      const authKeys = [
        STORAGE_KEYS.ACCESS_TOKEN,
        STORAGE_KEYS.REFRESH_TOKEN,
        STORAGE_KEYS.USER_PROFILE,
      ]

      if (
        authKeys.includes(event.key) &&
        event.newValue === null
      ) {
        handleAuthCleared()
      }
    }

    window.addEventListener(
      AUTH_CLEARED_EVENT,
      handleAuthCleared
    )

    window.addEventListener(
      'storage',
      handleStorageChange
    )

    return () => {
      window.removeEventListener(
        AUTH_CLEARED_EVENT,
        handleAuthCleared
      )

      window.removeEventListener(
        'storage',
        handleStorageChange
      )
    }
  }, [])


  // SLA risk notifications
  useEffect(() => {
    // Live SLA values are not currently provided by the backend.
    if (!slaAlerts || apiMode === 'live') return

    tickets.forEach((ticket) => {
      const isActive =
        ticket.status !== 'resolved' &&
        ticket.status !== 'closed'

      const isAtRisk =
        Number(ticket.slaMinutes) > 0 &&
        Number(ticket.slaMinutes) <= 30

      if (
        isActive &&
        isAtRisk &&
        !notifiedSlaTickets.current.has(ticket.id)
      ) {
        notifiedSlaTickets.current.add(ticket.id)

        pushToast(
          `SLA breach risk: ${ticket.code || formatTicketCode(ticket.id)}`,
          'info'
        )
      }
    })
  }, [tickets, slaAlerts, apiMode, pushToast])


  // API mode
  const setApiMode = useCallback(
    (mode) => {
      const next = mode === 'live' ? 'live' : 'mock'

      if (next === 'live' && !getTokens().access) {
        setApiError('Sign in with a JWT token before enabling Live API mode.')
        setIsAuthModalOpen(true)
        return
      }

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


  // API URL
  const updateApiUrl = useCallback(
    (nextUrl) => {
      const normalized = setApiBaseUrl(nextUrl)

      setApiUrlState(normalized)

      pushToast(`API base URL set to ${normalized}`, 'success')
    },
    [pushToast]
  )


  // Fetch live tickets manually
  const loadLiveTickets = useCallback(async () => {
    if (!getTokens().access) {
      setApiError(
        'Authenticate with a JWT token to load tickets from the Django backend.'
      )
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
          slaMinutes:
            t.status === 'resolved' || t.status === 'closed' ? 0 : 120,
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


  // Automatic live ticket fetching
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
            slaMinutes:
              t.status === 'resolved' || t.status === 'closed' ? 0 : 120,
            activityCount: 1,
            attachments: [],
          }))
        )

        setApiError(null)
      })
      .catch((error) => {
        if (!cancelled) {
          setApiError(extractApiError(error))
        }
      })

    return () => {
      cancelled = true
    }
  }, [apiMode, hasToken])


  // Fetch organizations
  useEffect(() => {
    if (apiMode !== 'live' || !hasToken || !getTokens().access) return

    let cancelled = false

    apiFetchOrganizations()
      .then((data) => {
        if (cancelled) return

        const list = Array.isArray(data) ? data : data?.results || []

        const normalizedOrganizations = list.map((org) => ({
          ...org,
          fullName: org.name,
        }))

        setOrganizations(normalizedOrganizations)
      })
      .catch((error) => {
        if (!cancelled) {
          setApiError(extractApiError(error))
        }
      })

    return () => {
      cancelled = true
    }
  }, [apiMode, hasToken])


  // Sign in
  const signIn = useCallback(
    async ({ username, password }) => {
      const { profile } = await loginWithJwt({ username, password })

      // A successful login begins a new local session generation.
      authSessionVersion.current += 1

      setAuthProfile(profile)
      setHasToken(true)
      setProfileLoading(false)
      setApiModeState('live')
      setApiError(null)

      try {
        localStorage.setItem(STORAGE_KEYS.API_MODE, 'live')
      } catch {
        // Ignore storage errors
      }

      pushToast(`Signed in as ${profile.username} via SimpleJWT.`, 'success')

      setIsAuthModalOpen(false)
    },
    [pushToast]
  )


  // Sign out
  const signOut = useCallback(async () => {
    let serverLogoutSucceeded = false

    try {
      await logoutJwt()
      serverLogoutSucceeded = true
    } catch (error) {
      console.error('Backend logout failed:', error)
    } finally {
      // Clear application authentication state.
      setAuthProfile(null)
      setHasToken(false)
      setProfileLoading(false)
      setApiModeState('mock')
      setApiError(null)

      try {
        localStorage.setItem(STORAGE_KEYS.API_MODE, 'mock')
      } catch {
        // Ignore storage errors
      }

      setTickets(INITIAL_MOCK_TICKETS)
      setOrganizations(MOCK_ORGANIZATIONS)
      setAgents(MOCK_AGENTS)

      setActiveTicketId(null)
      setIsNewTicketOpen(false)
      setIsAuthModalOpen(false)

      pushToast(
        serverLogoutSucceeded
          ? 'Signed out successfully.'
          : 'Local session cleared. Backend logout could not be confirmed.',
        serverLogoutSucceeded ? 'success' : 'info'
      )
    }
  }, [pushToast])


  // Organization lookup
  const orgMap = useMemo(() => {
    const map = {}

    organizations.forEach((o) => {
      map[o.id] = o
    })

    return map
  }, [organizations])


  // Agent lookup
  const agentMap = useMemo(() => {
    const map = {}

    agents.forEach((a) => {
      map[a.id] = a
    })

    return map
  }, [agents])


  // Authenticated user identity
  const currentUser = useMemo(() => {
    if (apiMode === 'live') {
      if (!authProfile) return null

      return {
        ...authProfile,
        name: authProfile.username,
      }
    }

    return CURRENT_USER
  }, [apiMode, authProfile])


  // Authenticated role and permissions
  const userRole = currentUser?.role || null

  const isCustomer = userRole === 'CUSTOMER'
  const isAgent = userRole === 'AGENT'
  const isManager = userRole === 'MANAGER'
  const isOrgAdmin = userRole === 'ORG_ADMIN'

  const canCreateTicket =
    isCustomer || isManager || isOrgAdmin

  const canUpdateTicketStatus =
    isAgent || isManager || isOrgAdmin

  const canEditTicket =
    isManager || isOrgAdmin

  const canAssignTickets =
    isManager || isOrgAdmin

  const canUploadAttachments =
    isCustomer || isAgent || isManager || isOrgAdmin

  const canViewAgentDirectory =
    isAgent || isManager || isOrgAdmin


  // Fetch agents only for roles allowed by the backend
  useEffect(() => {
    if (
      apiMode !== 'live' ||
      !hasToken ||
      !getTokens().access ||
      !canViewAgentDirectory
    ) {
      if (apiMode === 'live') {
        setAgents([])
      }

      return
    }

    let cancelled = false

    apiFetchAgents()
      .then((data) => {
        if (cancelled) return

        const list = Array.isArray(data)
          ? data
          : data?.results || []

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
        if (!cancelled) {
          setApiError(extractApiError(error))
        }
      })

    return () => {
      cancelled = true
    }
  }, [apiMode, hasToken, canViewAgentDirectory])


  // Organization-scoped tickets
  const orgScopedTickets = useMemo(() => {
    if (selectedOrgId === 'all') return tickets

    return tickets.filter(
      (t) => String(t.organization) === String(selectedOrgId)
    )
  }, [tickets, selectedOrgId])


  // Active ticket
  const activeTicket = useMemo(
    () => tickets.find((t) => t.id === activeTicketId) || null,
    [tickets, activeTicketId]
  )


  // Unread notifications
  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  )


  // Dashboard KPI statistics
  const kpiStats = useMemo(() => {
    const base = orgScopedTickets

    const openCount = base.filter(
      (t) => t.status === 'open' || t.status === 'in_progress'
    ).length

    const urgentCount = base.filter(
      (t) =>
        t.priority === 'urgent' &&
        t.status !== 'closed' &&
        t.status !== 'resolved'
    ).length

    const resolvedCount = base.filter(
      (t) =>
        t.status === 'resolved' || t.status === 'closed'
    ).length

    const unassignedCount = base.filter(
      (t) =>
        !t.assigned_to &&
        t.status !== 'closed' &&
        t.status !== 'resolved'
    ).length

    const selectedOrg =
      selectedOrgId === 'all'
        ? null
        : orgMap[Number(selectedOrgId)]

    const activeOrgsCount = selectedOrg ? 1 : organizations.length

    // Live SLA metrics are not currently provided by the backend.
    const slaCompliance =
      apiMode === 'live'
        ? null
        : selectedOrg
          ? selectedOrg.slaCurrent
          : 99.1

    const breachRisk =
      apiMode === 'live'
        ? null
        : base.filter(
            (t) =>
              t.slaMinutes > 0 &&
              t.slaMinutes <= 45 &&
              t.status !== 'resolved' &&
              t.status !== 'closed'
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
  }, [
    orgScopedTickets,
    selectedOrgId,
    orgMap,
    apiMode,
    organizations,
  ])


  // Create ticket
  const createTicket = useCallback(
    async ({
      title,
      description,
      priority,
      organizationId,
      assignedTo,
      file,
    }) => {

      if (apiMode === 'live') {
        if (!hasToken || !getTokens().access) {
          throw new Error('Your session has expired. Please sign in again.')
        }

        if (!canCreateTicket) {
          throw new Error(
            'Your role does not have permission to create tickets.'
          )
        }

        if (assignedTo && !canAssignTickets) {
          throw new Error(
            'Your role does not have permission to assign tickets.'
          )
        }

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
          slaMinutes:
            priority === 'urgent' ? 45 : priority === 'high' ? 120 : 240,
          activityCount: 1,
          attachments,
        }

        setTickets((prev) => [normalized, ...prev])

        if (priority === 'urgent') {
          playUrgentTicketSound()
        }

        pushToast(
          `Created ${normalized.code} on DRF backend.`,
          'success'
        )

        return normalized
      }


      // Mock mode
      const nextId =
        tickets.reduce(
          (max, t) => Math.max(max, Number(t.id) || 0),
          92
        ) + 1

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
          priority === 'urgent'
            ? 45
            : priority === 'high'
              ? 120
              : priority === 'medium'
                ? 240
                : 360,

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

      if (priority === 'urgent') {
        playUrgentTicketSound()
      }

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
    [
      apiMode,
      hasToken,
      canCreateTicket,
      canAssignTickets,
      tickets,
      pushToast,
      playUrgentTicketSound,
    ]
  )


  // Update ticket
  const updateTicket = useCallback(
    async (ticketId, patch) => {

      if (apiMode === 'live') {
        if (!hasToken || !getTokens().access) {
          throw new Error('Your session has expired. Please sign in again.')
        }

        if (!canUpdateTicketStatus) {
          throw new Error(
            'Your role does not have permission to update tickets.'
          )
        }

        if (
          isAgent &&
          Object.keys(patch).some((key) => key !== 'status')
        ) {
          throw new Error('Agents can only update ticket status.')
        }

        if (
          Object.prototype.hasOwnProperty.call(patch, 'assigned_to') &&
          !canAssignTickets
        ) {
          throw new Error(
            'Your role does not have permission to assign tickets.'
          )
        }

        const updated = await apiUpdateTicket(ticketId, patch)

        setTickets((prev) =>
          prev.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  ...updated,
                  updated_at:
                    updated.updated_at || new Date().toISOString(),
                }
              : t
          )
        )

        pushToast(
          `Updated ${formatTicketCode(ticketId)}.`,
          'success'
        )

        return updated
      }

      // Mock mode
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
                  patch.status === 'resolved' || patch.status === 'closed'
                    ? 0
                    : t.slaMinutes,
              }
            : t
        )
      )

      pushToast(
        `Ticket ${formatTicketCode(ticketId)} updated.`,
        'success'
      )

      return patch
    },
    [
      apiMode,
      hasToken,
      canUpdateTicketStatus,
      canAssignTickets,
      isAgent,
      pushToast,
    ]
  )


  // Load ticket attachments
  const loadAttachmentsForTicket = useCallback(
    async (ticketId) => {
      if (apiMode !== 'live' || !hasToken) return

      try {
        const data = await fetchTicketAttachments(ticketId)

        setTickets((prev) =>
          prev.map((t) =>
            t.id === ticketId
              ? { ...t, attachments: data }
              : t
          )
        )
      } catch {
        // Ignore silent fetch error in drawer
      }
    },
    [apiMode, hasToken]
  )


  // Add attachment
  const addAttachmentToTicket = useCallback(
    async (ticketId, file) => {

      if (apiMode === 'live') {
        if (!hasToken || !getTokens().access) {
          throw new Error('Your session has expired. Please sign in again.')
        }

        if (!canUploadAttachments) {
          throw new Error(
            'Your role does not have permission to upload attachments.'
          )
        }

        const created = await apiUploadAttachment(ticketId, file)

        setTickets((prev) =>
          prev.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  attachments: [...(t.attachments || []), created],
                }
              : t
          )
        )

        pushToast(`Uploaded ${file.name} via Cloudinary.`, 'success')

        return created
      }

      // Mock mode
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
                attachments: [
                  ...(t.attachments || []),
                  mockAttachment,
                ],
              }
            : t
        )
      )

      pushToast(`Attached ${file.name} (mock mode).`, 'success')

      return mockAttachment
    },
    [apiMode, hasToken, canUploadAttachments, pushToast]
  )


  // Notification actions
  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, read: true }))
    )
  }, [])

  const markNotificationRead = useCallback((id) => {
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, read: true } : n
      )
    )
  }, [])


  // Context value
  const value = useMemo(
    () => ({
      currentUser,
      authProfile,
      profileLoading,

      // Role and permissions
      userRole,
      isCustomer,
      isAgent,
      isManager,
      isOrgAdmin,
      canCreateTicket,
      canUpdateTicketStatus,
      canEditTicket,
      canAssignTickets,
      canUploadAttachments,
      canViewAgentDirectory,

      // Organizations and agents
      organizations,
      agents,
      orgMap,
      agentMap,

      // Tickets
      tickets,
      orgScopedTickets,
      loadingTickets,
      apiError,

      // API configuration
      apiMode,
      apiUrl,
      hasToken,

      setApiMode,
      updateApiUrl,
      loadLiveTickets,

      // Authentication
      signIn,
      signOut,

      // Filters
      selectedOrgId,
      setSelectedOrgId,

      globalSearch,
      setGlobalSearch,

      // Notifications
      notifications,
      unreadCount,
      markAllNotificationsRead,
      markNotificationRead,

      // Modals
      isNewTicketOpen,
      setIsNewTicketOpen,

      isAuthModalOpen,
      setIsAuthModalOpen,

      // Active ticket
      activeTicket,
      activeTicketId,
      setActiveTicketId,

      // Ticket operations
      createTicket,
      updateTicket,
      loadAttachmentsForTicket,
      addAttachmentToTicket,

      // Dashboard statistics
      kpiStats,

      // Toast notifications
      toasts,
      pushToast,
      dismissToast,

      // Workspace preferences
      slaAlerts,
      soundAlerts,
      updateSlaAlerts,
      updateSoundAlerts,
    }),
    [
      currentUser,
      authProfile,
      profileLoading,

      userRole,
      isCustomer,
      isAgent,
      isManager,
      isOrgAdmin,
      canCreateTicket,
      canUpdateTicketStatus,
      canEditTicket,
      canAssignTickets,
      canUploadAttachments,
      canViewAgentDirectory,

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

      slaAlerts,
      soundAlerts,
      updateSlaAlerts,
      updateSoundAlerts,
    ]
  )


  return (
    <HelpdeskContext.Provider value={value}>
      {children}
    </HelpdeskContext.Provider>
  )
}


// Custom hook
// eslint-disable-next-line react-refresh/only-export-components
export function useHelpdesk() {
  const ctx = useContext(HelpdeskContext)

  if (!ctx) {
    throw new Error('useHelpdesk must be used within HelpdeskProvider')
  }

  return ctx
}
