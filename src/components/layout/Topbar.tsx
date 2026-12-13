'use client'

import { useEffect, useRef, useState } from 'react'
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
  const [open, setOpen] = useState(false)
  const dropRef = useRef<HTMLDivElement>(null)
  const pathname = usePathname()

  useEffect(() => {
    setAdmin(getAdmin())
  }, [pathname])

  useEffect(() => {
    function h(e: MouseEvent) { if (dropRef.current && !dropRef.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])
  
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
    <header style={{ background: '#fff', borderBottom: '1px solid #E5E7EB', padding: '10px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, position: 'sticky', top: 0, zIndex: 20, minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
        <button onClick={handleMenu} style={{ border: '1px solid #E5E7EB', background: '#fff', borderRadius: 8, width: 36, height: 36, cursor: 'pointer', flexShrink: 0 }}>☰</button>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 700, color: '#0F2A4A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Aplikasi Pelayanan Asrama</div>
          <div style={{ fontSize: 12, color: '#6B7280' }}></div>
        </div>
      </div>

      {admin ? (
        <>
          {/* DESKTOP: tetap kayak sekarang */}
          <div className="topbar-desktop" style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
            <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#0F2A4A', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13 }}>{initials}</div>
            <div style={{ lineHeight: 1.2 }}>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{admin.NamaAdmin}</div>
              <div style={{ fontSize: 12, color: '#6B7280' }}>{admin.LevelAdmin} • {admin.AsramaAdmin}</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <Link href="/ganti-password" style={{ border: 'none', background: '#0F766E', color: '#fff', borderRadius: 8, padding: '7px 14px', cursor: 'pointer', textDecoration: 'none', fontSize: 14, fontWeight: 700, textAlign: 'center', whiteSpace: 'nowrap' }}>Ganti Password</Link>
              <button onClick={logoutAdmin} style={{ border: 'none', background: '#8B0000', color: '#FFFFFF', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontWeight: 700 }}>Logout</button>
            </div>
          </div>

          {/* HP: cuma avatar, diklik muncul dropdown full */}
          <div ref={dropRef} className="topbar-mobile" style={{ display: 'none', position: 'relative', flexShrink: 0 }}>
            <button onClick={() => setOpen(!open)} style={{ width: 38, height: 38, borderRadius: '50%', background: '#0F2A4A', color: '#fff', fontWeight: 700, fontSize: 13, border: 'none', cursor: 'pointer' }}>{initials}</button>
            {open && (
              <div style={{ position: 'absolute', right: 0, top: 46, width: 220, background: '#fff', border: '1px solid #E5E7EB', borderRadius: 10, boxShadow: '0 10px 30px rgba(0,0,0,0.15)', padding: 12, zIndex: 99 }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{admin.NamaAdmin}</div>
                <div style={{ fontSize: 12, color: '#6B7280', marginBottom: 12 }}>{admin.LevelAdmin} • {admin.AsramaAdmin}</div>
                <Link href="/ganti-password" onClick={() => setOpen(false)} style={{ display: 'block', background: '#0F766E', color: '#fff', borderRadius: 8, padding: '8px 12px', textDecoration: 'none', fontSize: 14, fontWeight: 700, textAlign: 'center', marginBottom: 8 }}>Ganti Password</Link>
                <button onClick={logoutAdmin} style={{ width: '100%', border: 'none', background: '#8B0000', color: '#fff', borderRadius: 8, padding: '8px 12px', cursor: 'pointer', fontWeight: 700 }}>Logout</button>
              </div>
            )}
          </div>

          <style jsx>{`
            @media (max-width: 768px) {
              .topbar-desktop { display: none !important; }
              .topbar-mobile { display: block !important; }
            }
          `}</style>
        </>
      ) : (
        <div style={{ fontSize: 13, color: '#6B7280' }}>Belum login</div>
      )}
    </header>
  )
}