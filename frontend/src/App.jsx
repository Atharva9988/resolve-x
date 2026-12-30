import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { HelpdeskProvider } from './context/HelpdeskContext'
import DashboardLayout from './layouts/DashboardLayout'
import Dashboard from './pages/Dashboard'
import TicketsPage from './pages/TicketsPage'
import OrganizationsPage from './pages/OrganizationsPage'
import AnalyticsPage from './pages/AnalyticsPage'
import TeamsPage from './pages/TeamsPage'
import ApiIntegrationPage from './pages/ApiIntegrationPage'
import SettingsPage from './pages/SettingsPage'

export default function App() {
  return (
    <HelpdeskProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<DashboardLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="/tickets" element={<TicketsPage />} />
            <Route path="/organizations" element={<OrganizationsPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/teams" element={<TeamsPage />} />
            <Route path="/api-status" element={<ApiIntegrationPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </HelpdeskProvider>
  )
}
