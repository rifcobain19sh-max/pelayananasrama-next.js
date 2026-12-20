'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import Image from 'next/image'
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
<Image
  className="topbar-logo"
  src="/icons/logo-asrama.png"
  alt="Al-Zaytun Dormitory"
  width={36}
  height={36}
  priority
  style={{
    width: 36,
    height: 36,
    borderRadius: 10,
    objectFit: 'cover',
    display: 'none',
    flexShrink: 0,
  }}
/>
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
            <button onClick={logoutAdmin} style={{ border: 'none', background: '#8B0000', color: '#FFFFFF', borderRadius: 10, padding: '8px 14px 8px 10px', cursor: 'pointer', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap' }}>
              <span style={{ width: 26, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.94)', borderRadius: 8, flexShrink: 0 }}>
                <Image
                  src="/icons/log-out.png"
                  alt=""
                  width={20}
                  height={20}
                  style={{ width: 20, height: 20, objectFit: 'contain', display: 'block' }}
                />
              </span>
              Logout
            </button>
          </div>

          {/* HP: cuma avatar, diklik muncul dropdown full */}
          <div ref={dropRef} className="topbar-mobile" style={{ display: 'none', position: 'relative', flexShrink: 0 }}>
            <button onClick={() => setOpen(!open)} style={{ width: 38, height: 38, borderRadius: '50%', background: '#0F2A4A', color: '#fff', fontWeight: 700, fontSize: 13, border: 'none', cursor: 'pointer' }}>{initials}</button>
            {open && (
              <div style={{ position: 'absolute', right: 0, top: 46, width: 220, background: '#fff', border: '1px solid #E5E7EB', borderRadius: 10, boxShadow: '0 10px 30px rgba(0,0,0,0.15)', padding: 12, zIndex: 99 }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{admin.NamaAdmin}</div>
                <div style={{ fontSize: 12, color: '#6B7280', marginBottom: 12 }}>{admin.LevelAdmin} • {admin.AsramaAdmin}</div>
                <button onClick={logoutAdmin} style={{ width: '100%', border: 'none', background: '#8B0000', color: '#fff', borderRadius: 10, padding: '8px 12px', cursor: 'pointer', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <span style={{ width: 26, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.94)', borderRadius: 8, flexShrink: 0 }}>
                    <Image
                      src="/icons/log-out.png"
                      alt=""
                      width={20}
                      height={20}
                      style={{ width: 20, height: 20, objectFit: 'contain', display: 'block' }}
                    />
                  </span>
                  Logout
                </button>
              </div>
            )}
          </div>

<style jsx>{`
  @media (max-width: 768px) {
    .topbar-desktop { display: none !important; }
    .topbar-mobile { display: block !important; }
    .topbar-logo { display: block !important; }
  }
`}</style>
        </>
      ) : (
        <div style={{ fontSize: 13, color: '#6B7280' }}>Belum login</div>
      )}
    </header>
  )
}