'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { getAdmin } from '@/lib/auth'

export default function Sidebar() {
  const pathname = usePathname()
  const [levelAdmin, setLevelAdmin] = useState<string | null>(null)

  useEffect(() => {
    const load = () => {
      const a: any = getAdmin()
      if (a) setLevelAdmin(a.LevelAdmin || '')
      else setLevelAdmin('')
    }
    load()
    window.addEventListener('admin-changed', load)
    window.addEventListener('storage', load)
    return () => {
      window.removeEventListener('admin-changed', load)
      window.removeEventListener('storage', load)
    }
  }, [pathname])

  // Kalau null = belum ketahuan levelnya, tampilkan semua dulu biar nggak kedip hilang
  const isFull = levelAdmin === null ? true : ['CREATOR', 'SUPERVISOR', 'ADMINISTRATOR'].includes((levelAdmin || '').toUpperCase())

  const allMenus = [
    {
      section: 'MENU UTAMA',
      items: [{ href: '/', label: 'Dashboard', icon: '⌂' }],
    },
    {
      section: 'PELANGGARAN',
      items: [
        { href: '/pelanggaran/input', label: 'Input Catatan Pelajar', icon: '+' },
        { href: '/pelanggaran', label: 'Daftar Catatan Pelajar', icon: '▦' },
      ],
    },
    {
      section: 'PENGATURAN',
      items: [{ href: '/akses-user', label: 'Akses User', icon: '◉' }],
    },
  ]

  // Belum login -> jangan tampilkan menu sama sekali
  // Sembunyikan Dashboard & Daftar untuk petugas lapangan
  const menus = !levelAdmin ? [] : allMenus
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        if (item.href === '/' || item.href === '/pelanggaran') return isFull
               if (item.href === '/akses-user') return ['CREATOR', 'SUPERVISOR', 'ADMINISTRATOR'].includes((levelAdmin || '').toUpperCase())
        return true
      }),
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