
import { useState, useRef, useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  Building2,
  Check,
  ChevronsUpDown,
  Code2,
  LayoutGrid,
  Settings,
  Ticket,
  Users,
  X,
} from 'lucide-react'
import { useHelpdesk } from '../context/HelpdeskContext'
import OrgBadge from './OrgBadge'
import Avatar from './Avatar'

export default function Sidebar({ mobileOpen, onCloseMobile }) {
  const {
    organizations,
    selectedOrgId,
    setSelectedOrgId,
    kpiStats,
    agents,
    apiMode,
    hasToken,
    currentUser,
  } = useHelpdesk()

  const [orgMenuOpen, setOrgMenuOpen] = useState(false)
  const menuRef = useRef(null)

  const isLive = apiMode === 'live' && hasToken
  const role = currentUser?.role

  const isManager = role === 'MANAGER'
  const isOrgAdmin = role === 'ORG_ADMIN'
  const isAgent = role === 'AGENT'
  const isCustomer = role === 'CUSTOMER'

  const canManageWorkspace = isManager || isOrgAdmin
  const canViewTeams = isAgent || canManageWorkspace

  // Customers and agents belong to one organization in Live mode.
  const canSwitchOrganizations = !isLive || canManageWorkspace

  useEffect(() => {
    function handleOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOrgMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const activeOrg =
    selectedOrgId === 'all'
      ? null
      : organizations.find(
          (o) => String(o.id) === String(selectedOrgId)
        )

  const organizationName =
    currentUser?.organization_name ||
    organizations[0]?.name ||
    organizations[0]?.fullName ||
    'Your Organization'

  const navItems = [
    { to: '/', label: 'Overview', icon: LayoutGrid, end: true },
    {
      to: '/tickets',
      label: 'Tickets',
      icon: Ticket,
      badge: kpiStats.openCount,
    },
    ...(canManageWorkspace || !isLive
      ? [{ to: '/organizations', label: 'Organizations', icon: Building2 }]
      : []),
    ...(canManageWorkspace || !isLive
      ? [{ to: '/analytics', label: 'Analytics', icon: BarChart3 }]
      : []),
    ...(canViewTeams || !isLive
      ? [{ to: '/teams', label: 'Teams & Workload', icon: Users }]
      : []),
    { to: '/api-status', label: 'API & Integration', icon: Code2 },
    { to: '/settings', label: 'Settings', icon: Settings },
  ]

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0B1016] text-slate-300">
      {/* Brand header */}
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-center justify-between gap-2">
          <NavLink
            to="/"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 focus:outline-none"
          >
            <span className="rx-brand-font text-[22px] font-bold leading-none text-[#F8FAFC]">
              ResolveX
            </span>
          </NavLink>

          <div className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full bg-[#D2F836] shadow-[0_0_10px_rgba(210,248,54,0.85)]"
              title={isLive ? 'Live DRF Backend' : 'Mock Data Mode'}
            />

            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.06] hover:text-white lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-2.5 flex items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-[#D2F836]/22 bg-[#D2F836]/[0.08] px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-[#D2F836]">
            Enterprise Suite
          </span>
        </div>
      </div>

      {/* Organization switcher */}
      <div className="relative px-3.5 pb-4" ref={menuRef}>
        {canSwitchOrganizations ? (
          <>
            <button
              type="button"
              onClick={() => setOrgMenuOpen((prev) => !prev)}
              aria-expanded={orgMenuOpen}
              className="flex w-full items-center justify-between gap-2.5 rounded-xl border border-white/[0.075] bg-[#10161F] px-3 py-2.5 text-left transition hover:border-white/[0.14] hover:bg-[#131B26]"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                {activeOrg ? (
                  <OrgBadge org={activeOrg} size="md" />
                ) : (
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#22D3EE]/25 to-[#D2F836]/20 text-[#D2F836] ring-1 ring-white/15">
                    <Activity className="h-3.5 w-3.5" />
                  </span>
                )}

                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-white">
                    {activeOrg
                      ? activeOrg.fullName || activeOrg.name
                      : 'All Organizations'}
                  </p>
                  <p className="truncate text-[11px] text-slate-400">
                    {activeOrg
                      ? activeOrg.tier || 'Organization'
                      : `${organizations.length} active tenants`}
                  </p>
                </div>
              </div>

              <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            </button>

            {orgMenuOpen && (
              <div className="rx-animate-scale absolute left-3.5 right-3.5 top-full z-40 mt-1.5 overflow-hidden rounded-xl border border-white/[0.1] bg-[#10161F] p-1.5 shadow-2xl shadow-black/70">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOrgId('all')
                    setOrgMenuOpen(false)
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition ${
                    selectedOrgId === 'all'
                      ? 'bg-white/[0.08] text-white'
                      : 'text-slate-300 hover:bg-white/[0.05]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-white/[0.08] text-[#D2F836]">
                      <Building2 className="h-3 w-3" />
                    </span>
                    All Organizations
                  </span>

                  {selectedOrgId === 'all' && (
                    <Check className="h-3.5 w-3.5 text-[#D2F836]" />
                  )}
                </button>

                <div className="my-1 border-t border-white/[0.06]" />

                <div className="max-h-56 space-y-0.5 overflow-y-auto">
                  {organizations.map((org) => {
                    const isActive =
                      String(selectedOrgId) === String(org.id)

                    return (
                      <button
                        key={org.id}
                        type="button"
                        onClick={() => {
                          setSelectedOrgId(String(org.id))
                          setOrgMenuOpen(false)
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition ${
                          isActive
                            ? 'bg-white/[0.08] text-white'
                            : 'text-slate-300 hover:bg-white/[0.05]'
                        }`}
                      >
                        <OrgBadge org={org} size="sm" showName />

                        {isActive && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#D2F836]" />
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.075] bg-[#10161F] px-3 py-2.5">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#22D3EE]/25 to-[#D2F836]/20 text-[#D2F836] ring-1 ring-white/15">
              <Building2 className="h-3.5 w-3.5" />
            </span>

            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-white">
                {organizationName}
              </p>
              <p className="text-[11px] text-slate-400">
                Your workspace
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Primary navigation */}
      <nav
        aria-label="Primary navigation"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-1"
      >
        {navItems.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `group flex items-center justify-between rounded-lg px-3 py-2.5 text-[13px] font-medium transition ${
                  isActive
                    ? 'bg-white/[0.07] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ring-1 ring-white/[0.07]'
                    : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-3">
                    <Icon
                      className={`h-[17px] w-[17px] transition ${
                        isActive
                          ? 'text-white'
                          : 'text-slate-500 group-hover:text-slate-300'
                      }`}
                    />
                    <span>{item.label}</span>
                  </span>

                  {typeof item.badge === 'number' && (
                    <span className="rx-mono rounded-md bg-[#D2F836] px-1.5 py-0.5 text-[10px] font-bold leading-none text-[#090D12]">
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      {/* Footer status & team stack */}
      <div className="border-t border-white/[0.06] px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex -space-x-2">
            {agents.slice(0, 4).map((agent) => (
              <Avatar
                key={agent.id}
                person={agent}
                size="xs"
                className="rounded-full ring-2 ring-[#0B1016]"
              />
            ))}

            {agents.length > 4 && (
              <span className="relative z-10 inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#151C27] px-1 text-[9px] font-semibold text-slate-300 ring-2 ring-[#0B1016]">
                +{agents.length - 4}
              </span>
            )}
          </div>

          <div className="text-right">
            <div className="flex items-center justify-end gap-1.5 text-[11px] font-medium text-slate-200">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isLive ? 'bg-[#10B981]' : 'bg-[#22D3EE]'
                }`}
              />
              <span>{isLive ? 'Live Sync' : 'Mock Mode'}</span>
            </div>

            <p className="rx-mono text-[10px] text-slate-500">
              v2.4.1-rx
            </p>
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <>
      <aside className="hidden w-[224px] shrink-0 border-r border-white/[0.06] lg:block">
        <div className="sticky top-0 h-screen">
          {sidebarContent}
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="rx-animate-fade fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobile}
          />

          <aside className="relative z-10 h-full w-[264px] max-w-[85vw] border-r border-white/[0.08] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  )
}
