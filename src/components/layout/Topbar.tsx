'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { getAdmin, logoutAdmin } from '@/lib/auth'
import type { AdminSession } from '@/lib/auth'

type TopbarProps = {
  onMenuClick?: () => void
  onToggle?: () => void
  open?: boolean
  setOpen?: (v: boolean) => void
}

export default function Topbar(props: TopbarProps) {
  const [admin, setAdmin] = useState<AdminSession | null>(null)
  const pathname = usePathname()

  useEffect(() => {
    setAdmin(getAdmin())
  }, [pathname])
  
  function handleMenu() {
    if (props.onMenuClick) return props.onMenuClick()
    if (props.onToggle) return props.onToggle()
    if (props.setOpen) return props.setOpen(!props.open)
  }

  const initials = (admin?.NamaAdmin || 'AD')
    .split(' ')
    .map((s) => s[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <header style={{ background: '#fff', borderBottom: '1px solid #E5E7EB', padding: '10px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, position: 'sticky', top: 0, zIndex: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button onClick={handleMenu} style={{ border: '1px solid #E5E7EB', background: '#fff', borderRadius: 8, width: 36, height: 36, cursor: 'pointer' }}>☰</button>
        <div>
          <div style={{ fontWeight: 700, color: '#0F2A4A' }}>Aplikasi Pelayanan Asrama</div>
          <div style={{ fontSize: 12, color: '#6B7280' }}>PESANTREN • ADMIN PANEL</div>
        </div>
      </div>

      {admin ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#0F2A4A', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13 }}>{initials}</div>
          <div style={{ lineHeight: 1.2 }}>
            <div style={{ fontWeight: 700, fontSize: 14 }}>{admin.NamaAdmin}</div>
            <div style={{ fontSize: 12, color: '#6B7280' }}>{admin.LevelAdmin} • {admin.AsramaAdmin}</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <Link href="/ganti-password" style={{ border: 'none', background: '#0F766E', color: '#fff', borderRadius: 8, padding: '7px 14px', cursor: 'pointer', textDecoration: 'none', fontSize: 14, fontWeight: 700, textAlign: 'center', whiteSpace: 'nowrap' }}>Ganti Password</Link>
            <button onClick={logoutAdmin} style={{ border: '1px solid #FECACA', background: '#FEF2F2', color: '#DC2626', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontWeight: 700 }}>Logout</button>
          </div>
        </div>
      ) : (
        <div style={{ fontSize: 13, color: '#6B7280' }}>Belum login</div>
      )}
    </header>
  )
}