'use client'

import { useEffect, useState } from 'react'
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
<header style={{ background: 'linear-gradient(90deg, #081A3A 0%, #16265C 55%, #0F3B57 100%)', borderBottom: '2px solid #C9A227', boxShadow: '0 8px 24px rgba(8, 26, 58, 0.25)', padding: '10px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, position: 'sticky', top: 0, zIndex: 20, minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
<button onClick={handleMenu} style={{ border: '1px solid rgba(255,255,255,0.28)', background: 'rgba(255,255,255,0.08)', color: '#fff', borderRadius: 8, width: 36, height: 36, cursor: 'pointer', flexShrink: 0 }}>☰</button>
<span
  className="topbar-logo"
  style={{
    display: 'block',
    width: 34,
    height: 34,
    borderRadius: 10,
    overflow: 'hidden',
    flexShrink: 0,
    marginLeft: -4,
  }}
>
  <Image
    src="/icons/logo-asrama.png"
    alt="Al-Zaytun Dormitory"
    width={34}
    height={34}
    priority
    style={{ width: 34, height: 34, objectFit: 'cover', display: 'block' }}
  />
</span>
<div style={{ minWidth: 0 }}>
  <div
    className="topbar-title"
    style={{ fontSize: 13.5, letterSpacing: -0.2, lineHeight: 1.1, fontWeight: 800, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
  >
    Aplikasi Pelayanan Asrama{' '}
    <span style={{ color: '#E7C873' }}>2027</span>
  </div>
  <div style={{ marginTop: 2, fontSize: 10, fontWeight: 700, letterSpacing: 0.8, color: '#E7C873', whiteSpace: 'nowrap' }}>
    MA&apos;HAD AL-ZAYTUN
  </div>
</div>
      </div>

      {admin ? (
        <>
          {/* DESKTOP: tetap kayak sekarang */}
          <div className="topbar-desktop" style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
<div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(212,175,55,0.65)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13 }}>{initials}</div>
<div style={{ lineHeight: 1.2 }}>
  <div style={{ fontWeight: 700, fontSize: 14, color: '#fff' }}>{admin.NamaAdmin}</div>
  <div style={{ fontSize: 12, color: '#CBD5E1' }}>{admin.LevelAdmin} • {admin.AsramaAdmin}</div>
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

{/* HP: tombol Logout langsung di pojok kanan */}
<div className="topbar-mobile" style={{ display: 'none', flexShrink: 0 }}>
  <button
    onClick={logoutAdmin}
    title="Logout"
    aria-label="Logout"
    style={{
      width: 38,
      height: 38,
      border: 'none',
      background: '#8B0000',
      borderRadius: 10,
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 0,
    }}
  >
    <span
      style={{
        width: 26,
        height: 26,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(255,255,255,0.94)',
        borderRadius: 8,
        flexShrink: 0,
      }}
    >
      <Image
        src="/icons/log-out.png"
        alt=""
        width={20}
        height={20}
        style={{ width: 20, height: 20, objectFit: 'contain', display: 'block' }}
      />
    </span>
  </button>
</div>

<style jsx>{`
  @media (max-width: 768px) {
    .topbar-desktop { display: none !important; }
    .topbar-mobile { display: block !important; }
    .topbar-logo { display: block !important; }
    .topbar-title { font-size: 13px; letter-spacing: -0.2px; }
  }
`}</style>
        </>
      ) : (
        <div style={{ fontSize: 13, color: '#6B7280' }}>Belum login</div>
      )}
    </header>
  )
}