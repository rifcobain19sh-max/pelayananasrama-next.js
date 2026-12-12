'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  // Tiap pindah menu, tutup sidebar otomatis — cuma di HP
  useEffect(() => {
    if (window.innerWidth < 768) setOpen(false)
  }, [pathname])

  return (
    <div className="app-shell">
      {open && (
        <div
          className="sidebar-overlay"
          onClick={() => setOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', zIndex: 15 }}
        />
      )}
      <aside className={`app-sidebar ${open ? 'open' : ''}`}>
        <Sidebar />
      </aside>
      <div className="app-main">
        <Topbar onMenuClick={() => setOpen(!open)} />
        <main className="app-content">{children}</main>
      </div>
    </div>
  )
}