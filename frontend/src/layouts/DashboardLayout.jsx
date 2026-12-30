import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import Topbar from '../components/Topbar'
import NewTicketModal from '../components/NewTicketModal'
import TicketDetailDrawer from '../components/TicketDetailDrawer'
import AuthModal from '../components/AuthModal'
import ToastContainer from '../components/ToastContainer'

export default function DashboardLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <div className="rx-shell-bg flex min-h-screen w-full text-[#F8FAFC]">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6 sm:py-6">
          <Outlet />
        </main>
      </div>

      <NewTicketModal />
      <TicketDetailDrawer />
      <AuthModal />
      <ToastContainer />
    </div>
  )
}
