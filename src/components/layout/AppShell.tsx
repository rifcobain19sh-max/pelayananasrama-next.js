'use client'

import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import { getAdmin } from '@/lib/auth'

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const router = useRouter()
  const isLogin = pathname === '/login'

  // Tiap pindah menu, tutup sidebar otomatis — cuma di HP
  useEffect(() => {
    if (window.innerWidth < 768) setOpen(false)
  }, [pathname])

  // Petugas lapangan (bukan CREATOR / SUPERVISOR / ADMINISTRATOR) dilarang ke Dashboard & Daftar
  useEffect(() => {
    if (pathname === '/login') return
    const a: any = getAdmin()
    const lvl = (a?.LevelAdmin || '').toUpperCase()
    const isFull = ['CREATOR', 'SUPERVISOR', 'ADMINISTRATOR'].includes(lvl)
    if (a?.LevelAdmin && !isFull && (pathname === '/' || pathname === '/pelanggaran')) {
      router.replace('/pelanggaran/input')
    }
  }, [pathname, router])

  // Di halaman login, jangan tampilkan Sidebar + Topbar sama sekali
  if (isLogin) {
    return <>{children}</>
  }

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