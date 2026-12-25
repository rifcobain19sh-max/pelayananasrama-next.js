'use client'

import { useEffect, type ReactNode } from 'react'

export default function KonfirmasiHapus({
  terbuka,
  judul,
  pesan,
  teksKonfirmasi = 'Ya, Hapus',
  memproses = false,
  alasanLabel,
  alasanPlaceholder,
  alasan,
  onAlasanChange,
  alasanWajib = false,
  onBatal,
  onKonfirmasi,
}: {
  terbuka: boolean
  judul: string
  pesan: ReactNode
  teksKonfirmasi?: string
  memproses?: boolean
  alasanLabel?: string
  alasanPlaceholder?: string
  alasan?: string
  onAlasanChange?: (nilai: string) => void
  alasanWajib?: boolean
  onBatal: () => void
  onKonfirmasi: () => void
}) {

  useEffect(() => {
    if (!terbuka) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !memproses) onBatal()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [terbuka, memproses, onBatal])

  if (!terbuka) return null
  const alasanKosong = alasanWajib && !(alasan || '').trim()

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(2px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 120,
        padding: 16,
      }}
      onClick={() => { if (!memproses) onBatal() }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={judul}
        style={{
          width: '100%',
          maxWidth: 420,
          background: '#fff',
          borderRadius: 16,
          padding: 22,
          boxShadow: '0 24px 60px rgba(15, 23, 42, 0.28)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 999,
            display: 'grid',
            placeItems: 'center',
            marginBottom: 14,
            background: '#fef2f2',
            color: '#dc2626',
            fontSize: 22,
            fontWeight: 900,
          }}
        >
          !
        </div>
        <h3 style={{ margin: 0, fontSize: 18, color: '#0f172a' }}>{judul}</h3>
        <p style={{ color: '#475569', fontSize: 14, lineHeight: 1.55, margin: onAlasanChange ? '8px 0 14px' : '8px 0 20px' }}>{pesan}</p>
        {onAlasanChange && (
          <>
            <label style={{ fontSize: 13, fontWeight: 700, color: '#334155' }}>
              {alasanLabel || 'Alasan'} {alasanWajib && <span style={{ color: '#dc2626' }}>*</span>}
            </label>
            <textarea
              autoFocus
              rows={3}
              value={alasan || ''}
              onChange={(e) => onAlasanChange(e.target.value)}
              placeholder={alasanPlaceholder || 'Tulis alasannya'}
              disabled={memproses}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                margin: '6px 0 20px',
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid #cbd5e1',
                font: 'inherit',
                fontSize: 14,
                resize: 'vertical',
              }}
            />
          </>
        )}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button
            className="btn"
            style={{ background: '#fff', border: '1px solid #cbd5e1', color: '#334155' }}
            onClick={onBatal}
            disabled={memproses}
          >
            Batal
          </button>
          <button
            className="btn"
            style={{ background: '#dc2626', color: '#fff', minWidth: 112, opacity: alasanKosong ? 0.55 : 1 }}
            onClick={onKonfirmasi}
            disabled={memproses || alasanKosong}
          >
            {memproses ? 'Menghapus...' : teksKonfirmasi}
          </button>
        </div>
      </div>
    </div>
  )
}