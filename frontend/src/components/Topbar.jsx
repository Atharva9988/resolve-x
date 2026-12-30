import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bell,
  Building2,
  CheckCheck,
  ChevronDown,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react'
import { useHelpdesk } from '../context/HelpdeskContext'
import Avatar from './Avatar'

export default function Topbar({ onOpenMobileMenu }) {
  const navigate = useNavigate()
  const {
    currentUser,
    organizations,
    selectedOrgId,
    setSelectedOrgId,
    globalSearch,
    setGlobalSearch,
    notifications,
    unreadCount,
    markAllNotificationsRead,
    markNotificationRead,
    setActiveTicketId,
    setIsAuthModalOpen,
    apiMode,
    hasToken,
    signOut,
  } = useHelpdesk()

  const searchInputRef = useRef(null)
  const notifRef = useRef(null)
  const profileRef = useRef(null)

  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    function handleOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false)
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#090D12]/88 backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: mobile menu + global search */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#0F141C] text-slate-300 transition hover:border-white/[0.15] hover:text-white lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="relative w-full max-w-[400px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              ref={searchInputRef}
              id="global-search-input"
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search tickets, orgs, IDs..."
              aria-label="Search tickets, organizations, or IDs"
              className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#0F141C] pl-9 pr-14 text-[13px] text-slate-100 placeholder:text-slate-500 outline-none transition focus:border-[#D2F836]/45 focus:ring-2 focus:ring-[#D2F836]/12"
            />
            {globalSearch ? (
              <button
                type="button"
                onClick={() => setGlobalSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-500 hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="rx-mono pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-white/[0.1] bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-slate-500 sm:inline-block">
                ⌘K
              </kbd>
            )}
          </div>
        </div>

        {/* Right: JWT pill, org selector, notifications, profile */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          {/* JWT / Auth status chip */}
          <button
            type="button"
            onClick={() => setIsAuthModalOpen(true)}
            className={`hidden items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium transition md:inline-flex ${
              apiMode === 'live' && hasToken
                ? 'border-[#10B981]/30 bg-[#10B981]/10 text-[#34D399] hover:bg-[#10B981]/15'
                : 'border-white/[0.08] bg-[#0F141C] text-slate-300 hover:border-white/[0.16] hover:text-white'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{apiMode === 'live' && hasToken ? 'JWT: Live' : 'JWT: Demo'}</span>
          </button>

          {/* Organization selector */}
          <div className="relative hidden sm:block">
            <Building2 className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <select
              id="topbar-org-select"
              value={selectedOrgId}
              onChange={(e) => setSelectedOrgId(e.target.value)}
              aria-label="Filter by organization"
              className="h-8.5 appearance-none rounded-lg border border-white/[0.08] bg-[#0F141C] pl-8 pr-7 text-[12px] font-medium text-slate-200 outline-none transition hover:border-white/[0.16] focus:border-[#D2F836]/45"
            >
              <option value="all" className="bg-[#0F141C]">
                All Orgs (Multi-tenant)
              </option>
              {organizations.map((org) => (
                <option key={org.id} value={String(org.id)} className="bg-[#0F141C]">
                  {org.fullName}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          </div>

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              id="notifications-btn"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="Notifications"
              aria-expanded={notifOpen}
              className="relative inline-flex h-8.5 w-8.5 items-center justify-center rounded-lg border border-white/[0.08] bg-[#0F141C] text-slate-300 transition hover:border-white/[0.16] hover:text-white"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#D2F836] opacity-70" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#D2F836]" />
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="rx-animate-scale absolute right-0 top-full z-40 mt-2 w-[320px] max-w-[90vw] overflow-hidden rounded-xl border border-white/[0.1] bg-[#0F141C] shadow-2xl shadow-black/75">
                <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
                  <div>
                    <p className="text-[13px] font-semibold text-white">Notifications</p>
                    <p className="text-[11px] text-slate-400">
                      {unreadCount > 0 ? `${unreadCount} unread updates` : 'All caught up'}
                    </p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[#D2F836] hover:bg-[#D2F836]/10"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Mark read
                    </button>
                  )}
                </div>
                <div className="max-h-72 divide-y divide-white/[0.05] overflow-y-auto">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id)
                        if (n.ticketId) setActiveTicketId(n.ticketId)
                        setNotifOpen(false)
                      }}
                      className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-white/[0.03] ${
                        n.read ? 'opacity-65' : ''
                      }`}
                    >
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          n.type === 'urgent'
                            ? 'bg-[#F95738]'
                            : n.type === 'warning'
                              ? 'bg-[#F59E0B]'
                              : n.type === 'success'
                                ? 'bg-[#10B981]'
                                : 'bg-[#22D3EE]'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="truncate text-[12px] font-medium text-slate-100">
                            {n.title}
                          </p>
                          <span className="shrink-0 text-[10px] text-slate-500">{n.time}</span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-400">{n.body}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Profile dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              aria-expanded={profileOpen}
              className="flex items-center gap-2.5 rounded-lg py-1 pl-1 pr-2 transition hover:bg-white/[0.05]"
            >
              <Avatar person={currentUser} size="sm" />
              <div className="hidden text-left sm:block">
                <p className="text-[12px] font-semibold leading-tight text-white">
                  {currentUser.name}
                </p>
                <p className="text-[10px] leading-tight text-slate-400">{currentUser.title}</p>
              </div>
              <ChevronDown className="hidden h-3.5 w-3.5 text-slate-500 sm:block" />
            </button>

            {profileOpen && (
              <div className="rx-animate-scale absolute right-0 top-full z-40 mt-2 w-56 overflow-hidden rounded-xl border border-white/[0.1] bg-[#0F141C] p-1.5 shadow-2xl shadow-black/75">
                <div className="border-b border-white/[0.06] px-3 py-2.5">
                  <p className="text-[12px] font-semibold text-white">{currentUser.name}</p>
                  <p className="truncate text-[11px] text-slate-400">{currentUser.email}</p>
                  <span className="rx-mono mt-1.5 inline-block rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-slate-300">
                    {currentUser.role}
                  </span>
                </div>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAuthModalOpen(true)
                      setProfileOpen(false)
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-slate-300 hover:bg-white/[0.05] hover:text-white"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-[#D2F836]" />
                    <span>{hasToken ? 'Manage JWT Session' : 'Connect Django JWT'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('/settings')
                      setProfileOpen(false)
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-slate-300 hover:bg-white/[0.05] hover:text-white"
                  >
                    <Settings className="h-3.5 w-3.5 text-slate-400" />
                    <span>Settings</span>
                  </button>
                  {hasToken && (
                    <button
                      type="button"
                      onClick={() => {
                        signOut()
                        setProfileOpen(false)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-[#FF7A61] hover:bg-[#F95738]/10"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Sign out JWT</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
