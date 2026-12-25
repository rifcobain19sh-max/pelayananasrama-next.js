'use client'

import { useEffect } from 'react'

export type ToastData = {
  id: number
  tipe: 'sukses' | 'error'
  pesan: string
}

export default function Toast({
  toast,
  onTutup,
}: {
  toast: ToastData | null
  onTutup: () => void
}) {
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(onTutup, toast.tipe === 'error' ? 4000 : 2500)
    return () => clearTimeout(t)
  }, [toast, onTutup])

  if (!toast) return null
  const sukses = toast.tipe === 'sukses'

  return (
    <div
      role="status"
      style={{
        position: 'fixed',
        top: 20,
        right: 20,
        zIndex: 9999,
        display: 'flex',
        gap: 10,
        alignItems: 'flex-start',
        maxWidth: 'min(360px, calc(100vw - 40px))',
        padding: '13px 15px',
        borderRadius: 12,
        background: sukses ? '#ecfdf5' : '#fef2f2',
        border: `1px solid ${sukses ? '#a7f3d0' : '#fecaca'}`,
        boxShadow: '0 12px 32px rgba(15, 23, 42, 0.16)',
        color: '#0f172a',
      }}
    >
      <span
        style={{
          flexShrink: 0,
          width: 22,
          height: 22,
          borderRadius: 999,
          display: 'grid',
          placeItems: 'center',
          marginTop: 1,
          background: sukses ? '#16a34a' : '#dc2626',
          color: '#fff',
          fontSize: 13,
          fontWeight: 900,
        }}
      >
        {sukses ? '✓' : '!'}
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 800 }}>{sukses ? 'Berhasil' : 'Perhatian'}</div>
        <div style={{ fontSize: 13, color: '#475569', marginTop: 2, lineHeight: 1.45 }}>{toast.pesan}</div>
      </div>
      <button
        type="button"
        onClick={onTutup}
        aria-label="Tutup"
        style={{
          flexShrink: 0,
          border: 'none',
          background: 'transparent',
          color: '#64748b',
          fontSize: 18,
          lineHeight: 1,
          cursor: 'pointer',
          padding: 0,
        }}
      >
        ×
      </button>
    </div>
  )
}