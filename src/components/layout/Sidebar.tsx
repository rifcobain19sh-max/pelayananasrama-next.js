'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export default function Sidebar() {
  const pathname = usePathname()

  const menus = [
    {
      section: 'MENU UTAMA',
      items: [{ href: '/', label: 'Dashboard', icon: '⌂' }],
    },
    {
      section: 'PELANGGARAN',
      items: [
        { href: '/pelanggaran/input', label: 'Input Pelanggaran', icon: '+' },
        { href: '/pelanggaran', label: 'Daftar Pelanggaran', icon: '▦' },
      ],
    },
  ]

  return (
    <>
      <div className="brand">
        <div className="brand-badge">◈</div>
        <div>
          Pelayanan Asrama
          <small>PESANTREN • ADMIN PANEL</small>
        </div>
      </div>

      {menus.map((group) => (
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
      ))}

      <div className="sidebar-footer">
        Tema: Navy + Teal
        <br />
        AdminLTE Style • Next.js
      </div>
    </>
  )
}