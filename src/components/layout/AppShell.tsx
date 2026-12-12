'use client'

import { useState } from 'react'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="app-shell">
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