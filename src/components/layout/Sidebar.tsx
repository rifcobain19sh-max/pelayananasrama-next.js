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

const URUTAN_KATEGORI = ['Menu Utama', 'Master', 'Transaksi', 'Laporan', 'Utility']
const LABEL_KATEGORI: Record<string, string> = {
  'Menu Utama': 'MENU UTAMA',
  'Master': 'PENGATURAN',
  'Transaksi': 'CATATAN PELAJAR',
  'Laporan': 'LAPORAN',
  'Utility': 'UTILITY',
}

function ikonMenu(kode: string) {
  if (kode === 'WEB_DASHBOARD') return '⌂'
  if (kode === 'MASTER_ADMIN') return '◉'
  if (kode.includes('INPUT')) return '+'
  if (kode.includes('DAFTAR')) return '▦'
  return '•'
}

export default function Sidebar() {
  const pathname = usePathname()
  const [levelAdmin, setLevelAdmin] = useState<string | null>(null)
  const [apiMenus, setApiMenus] = useState<Menu[]>([])

  useEffect(() => {
    const load = () => {
      const a: any = getAdmin()
      if (a) {
        setLevelAdmin(a.LevelAdmin || '')
        const kodeAdmin = a.KodeAdmin || a.kodeAdmin || ''
        if (kodeAdmin) {
          fetch(`${API}/api/menu?kodeAdmin=${encodeURIComponent(kodeAdmin)}`)
            .then((r) => r.json())
            .then((data) => { if (Array.isArray(data)) setApiMenus(data) })
            .catch(() => {})
        }
      } else {
        setLevelAdmin('')
        setApiMenus([])
      }
    }
    load()
    window.addEventListener('admin-changed', load)
    window.addEventListener('storage', load)
    return () => {
      window.removeEventListener('admin-changed', load)
      window.removeEventListener('storage', load)
    }
  }, [pathname])

  // Belum login -> jangan tampilkan menu sama sekali
  // Menu sekarang dari backend, bukan dari cek LevelAdmin di frontend
  const menus = !levelAdmin ? [] : URUTAN_KATEGORI
    .map((kat) => ({
      section: LABEL_KATEGORI[kat] || kat,
      items: apiMenus
        .filter((m) => m.Kategori === kat)
        .sort((a, b) => (a.Urutan || 0) - (b.Urutan || 0))
        .map((m) => ({ href: m.Route, label: m.NamaMenu, icon: ikonMenu(m.KodeMenu) })),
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
            {group.items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-link ${pathname === item.href ? 'active' : ''}`}
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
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