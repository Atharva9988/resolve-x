import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { HelpdeskProvider, useHelpdesk } from './context/HelpdeskContext'

import DashboardLayout from './layouts/DashboardLayout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import TicketsPage from './pages/TicketsPage'
import OrganizationsPage from './pages/OrganizationsPage'
import AnalyticsPage from './pages/AnalyticsPage'
import TeamsPage from './pages/TeamsPage'
import ApiIntegrationPage from './pages/ApiIntegrationPage'
import SettingsPage from './pages/SettingsPage'

function ProtectedRoute() {
  const { profileLoading, hasToken, authProfile } = useHelpdesk()

  if (profileLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B1016] text-slate-300">
        Restoring your session...
      </div>
    )
  }

  if (!hasToken || !authProfile) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

function PublicRoute({ children }) {
  const { profileLoading, hasToken, authProfile } = useHelpdesk()

  if (profileLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B1016] text-slate-300">
        Restoring your session...
      </div>
    )
  }

  if (hasToken && authProfile) {
    return <Navigate to="/" replace />
  }

  return children
}

export default function App() {
  return (
    <HelpdeskProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />

          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="tickets" element={<TicketsPage />} />
              <Route path="organizations" element={<OrganizationsPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="teams" element={<TeamsPage />} />
              <Route path="api-status" element={<ApiIntegrationPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </HelpdeskProvider>
  )
}