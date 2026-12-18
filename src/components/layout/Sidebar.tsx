'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { getAdmin } from '@/lib/auth'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'

type Menu = {
  IDMenu: number
  KodeMenu: string
  NamaMenu: string
  Kategori: string
  Route: string
  Urutan: number
}

const URUTAN_KATEGORI = ['Menu Utama', 'Master', 'Transaksi', 'Rekomendasi', 'Laporan', 'Utility']
const LABEL_KATEGORI: Record<string, string> = {
  'Menu Utama': 'MENU UTAMA',
  'Master': 'PENGATURAN',
  'Transaksi': 'CATATAN PELAJAR',
  'Rekomendasi': 'REKOMENDASI',
  'Laporan': 'LAPORAN',
  'Utility': 'UTILITY',
}

function ikonMenu(m: Menu) {
  if (m.KodeMenu === 'WEB_DASHBOARD') return '⌂'
  if (m.KodeMenu === 'MASTER_ADMIN') return '◉'
  if (m.KodeMenu.includes('DAFTAR')) return '▦'
  if (m.Route.includes('/input')) return '+'
  return '•'
}

export default function Sidebar() {
  const pathname = usePathname()
  const [apiMenus, setApiMenus] = useState<Menu[]>([])

  useEffect(() => {
    const load = () => {
      const a: any = getAdmin()
      if (!a) {
        setApiMenus([])
        return
      }
      const kodeAdmin = a.KodeAdmin || a.kodeAdmin || ''
      if (!kodeAdmin) return
      // no-store = jangan pakai hasil API lama yang cuma 7 item
      fetch(`${API}/api/menu?kodeAdmin=${encodeURIComponent(kodeAdmin)}`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((data) => { if (Array.isArray(data)) setApiMenus(data) })
        .catch(() => {})
    }
    load()
    window.addEventListener('admin-changed', load)
    window.addEventListener('focus', load)
    window.addEventListener('storage', load)
    return () => {
      window.removeEventListener('admin-changed', load)
      window.removeEventListener('focus', load)
      window.removeEventListener('storage', load)
    }
  }, [pathname])

  // JANGAN digate pakai levelAdmin lagi. Selama apiMenus ada, tampilkan.
  // Menu sekarang 100% dari backend, bukan dari cek LevelAdmin di frontend.
  const menus = URUTAN_KATEGORI
    .map((kat) => ({
      section: LABEL_KATEGORI[kat] || kat,
      items: apiMenus
        .filter((m) => m.Kategori === kat)
        .sort((a, b) => (a.Urutan || 0) - (b.Urutan || 0)),
    }))
    .filter((group) => group.items.length > 0)

  return (
    <>
      <div className="brand">
        <div className="brand-badge">◈</div>
        <div>
          Aplikasi Pelayanan Asrama
        </div>
      </div>

      {menus.length === 0 ? null : (
        menus.map((group) => (
          <div key={group.section}>
            <div className="nav-section">{group.section}</div>
            {group.items.map((m) => (
              <Link
                key={m.IDMenu}
                href={m.Route}
                className={`nav-link ${pathname === m.Route ? 'active' : ''}`}
              >
                <span className="nav-icon">{ikonMenu(m)}</span>
                {m.NamaMenu}
              </Link>
            ))}
          </div>
        ))
      )}

      <div className="sidebar-footer">
        Tema: Navy + Teal
        <br />
        AdminLTE Style • Next.js
      </div>
    </>
  )
}