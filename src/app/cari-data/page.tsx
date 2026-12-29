'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { getAdmin } from '@/lib/auth'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'

type Orang = {
  Jenis: string
  Sumber: string
  ID: string
  Nama: string
  Gender: string | null
  Tingkat: string | null
  Kelas: string | null
  Kamar: string | null
  Asrama: string | null
  Instansi: string | null
  Asal: string | null
  UrlFoto: string | null
  KodeWaliKamar: string | null
  WaliKamar: string | null
  KodeWaliKelas: string | null
  WaliKelas: string | null
  Jabatan: string | null
  NoHP: string | null
}

type Hasil = {
  santri: Orang[]
  pendidik: Orang[]
  mudabbir: Orang[]
}

type JenisFilter = 'semua' | 'santri' | 'pendidik' | 'mudabbir'

const PILIHAN_JENIS: { nilai: JenisFilter; label: string }[] = [
  { nilai: 'semua', label: 'Semua' },
  { nilai: 'santri', label: 'Santri' },
  { nilai: 'pendidik', label: 'Pendidik' },
  { nilai: 'mudabbir', label: 'Mudabbir' },
]

function urlFoto(orang: Orang) {
  const path = String(orang.UrlFoto || '').trim()
  if (!path) return ''
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  return `${API}/${path.replace(/^\/+/, '')}`
}
function nomorWhatsApp(noHp: string | null) {
  const digit = String(noHp || '').replace(/\D/g, '')
  if (!digit) return ''
  if (digit.startsWith('62')) return digit
  if (digit.startsWith('0')) return `62${digit.slice(1)}`
  if (digit.startsWith('8')) return `62${digit}`
  return digit
}

function tampilNoHP(noHp: string | null) {
  const wa = nomorWhatsApp(noHp)
  if (!wa) return ''
  return wa.startsWith('62') ? `0${wa.slice(2)}` : wa
}

function infoRingkas(orang: Orang) {
  if (orang.Jenis === 'Mudabbir') {
    return [orang.Jabatan, orang.Asrama].filter(Boolean).join(' • ')
  }
  if (orang.Jenis === 'Pendidik') {
    const tingkatKelas = [orang.Tingkat, orang.Kelas].filter(Boolean).join(' - ')
    const kamar = orang.Kamar ? `Kamar ${orang.Kamar}` : ''
    return [tingkatKelas, kamar, orang.Asrama].filter(Boolean).join(' • ')
  }
  const kamar = orang.Kamar ? `Kamar ${orang.Kamar}` : ''
  return [orang.Tingkat, orang.Kelas, kamar, orang.Asrama].filter(Boolean).join(' • ')
}

function FotoOrang({ orang, ukuran }: { orang: Orang; ukuran: number }) {
  const [gagal, setGagal] = useState(false)
  const src = urlFoto(orang)

  useEffect(() => {
    setGagal(false)
  }, [src, orang.ID])

  if (!src || gagal) {
    return (
      <div
        style={{
          width: ukuran,
          height: ukuran,
          flex: `0 0 ${ukuran}px`,
          display: 'grid',
          placeItems: 'center',
          borderRadius: Math.round(ukuran / 4),
          background: '#e0f2fe',
          color: '#075985',
          fontSize: Math.round(ukuran / 2.4),
          fontWeight: 900,
        }}
      >
        {String(orang.Nama || '?').charAt(0).toUpperCase()}
      </div>
    )
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={orang.Nama}
      onError={() => setGagal(true)}
      style={{
        width: ukuran,
        height: ukuran,
        flex: `0 0 ${ukuran}px`,
        objectFit: 'cover',
        borderRadius: Math.round(ukuran / 4),
        background: '#e2e8f0',
      }}
    />
  )
}

export default function CariDataPage() {
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [levelAdmin, setLevelAdmin] = useState('')
  const [q, setQ] = useState('')
  const [jenis, setJenis] = useState<JenisFilter>('semua')
  const [hasil, setHasil] = useState<Hasil>({ santri: [], pendidik: [], mudabbir: [] })
  const [selected, setSelected] = useState<Orang | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const requestRef = useRef(0)

  useEffect(() => {
    const a: any = getAdmin()
    if (!a) return
    setKodeAdmin(String(a.KodeAdmin || a.kodeAdmin || ''))
    setLevelAdmin(String(a.LevelAdmin || a.levelAdmin || '').trim().toLowerCase())
  }, [])

  async function cari(kata: string, jenisDipilih: JenisFilter) {
    const bersih = kata.trim()
    if (bersih.length < 3 || !kodeAdmin) return
    const requestId = ++requestRef.current
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({
        q: bersih,
        jenis: jenisDipilih,
        kodeAdmin,
      })
      const r = await fetch(`${API}/api/cari-data?${params.toString()}`, {
        cache: 'no-store',
      })
      const data = await r.json()
      if (requestId !== requestRef.current) return
      if (!r.ok) throw new Error(data.error || 'Gagal mencari data')
      setHasil({
        santri: Array.isArray(data.santri) ? data.santri : [],
        pendidik: Array.isArray(data.pendidik) ? data.pendidik : [],
        mudabbir: Array.isArray(data.mudabbir) ? data.mudabbir : [],
      })
    } catch (e: any) {
      if (requestId !== requestRef.current) return
      setError(e.message)
      setHasil({ santri: [], pendidik: [], mudabbir: [] })
    } finally {
      if (requestId === requestRef.current) setLoading(false)
    }
  }

  useEffect(() => {
    if (!kodeAdmin) return
    if (q.trim().length < 3) {
      requestRef.current++
      setHasil({ santri: [], pendidik: [], mudabbir: [] })
      setError('')
      setLoading(false)
      return
    }
    const timer = setTimeout(() => cari(q, jenis), 400)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, jenis, kodeAdmin])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setSelected(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const total = hasil.santri.length + hasil.pendidik.length + hasil.mudabbir.length

  const cardStyle: CSSProperties = {
    background: '#fff',
    border: '1px solid #e2e8f0',
    borderRadius: 16,
    padding: 20,
    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.06)',
    marginBottom: 16,
  }

  function badgeStyle(orang: Orang): CSSProperties {
    const warna: Record<string, { bg: string; teks: string }> = {
      Santri: { bg: '#dcfce7', teks: '#166534' },
      Pendidik: { bg: '#dbeafe', teks: '#1d4ed8' },
      Mudabbir: { bg: '#fef3c7', teks: '#92400e' },
    }
    const w = warna[orang.Jenis] || { bg: '#e2e8f0', teks: '#334155' }
    return {
      display: 'inline-block',
      padding: '3px 9px',
      borderRadius: 999,
      background: w.bg,
      color: w.teks,
      fontSize: 11,
      fontWeight: 900,
      letterSpacing: 0.4,
      textTransform: 'uppercase',
      whiteSpace: 'nowrap',
    }
  }

  function renderKelompok(judul: string, data: Orang[]) {
    if (!data.length) return null
    return (
      <section style={{ marginBottom: 22 }}>
        <h2 style={{ fontSize: 15, letterSpacing: 0.6, margin: '0 0 10px', color: '#334155' }}>
          {judul} <span style={{ color: '#94a3b8' }}>({data.length})</span>
        </h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 12,
          }}
        >
          {data.map((orang) => (
            <button
              key={`${orang.Jenis}-${orang.Sumber}-${orang.ID}`}
              type="button"
              onClick={() => setSelected(orang)}
              style={{
                display: 'flex',
                gap: 14,
                alignItems: 'center',
                textAlign: 'left',
                padding: 14,
                border: '1px solid #e2e8f0',
                borderRadius: 16,
                background: '#fff',
                cursor: 'pointer',
                boxShadow: '0 6px 18px rgba(15, 23, 42, 0.05)',
              }}
            >
              <FotoOrang orang={orang} ukuran={64} />
              <span style={{ minWidth: 0, flex: 1 }}>
                <span style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 15, color: '#0f172a' }}>{orang.Nama}</strong>
                  <span style={badgeStyle(orang)}>
                    {orang.Jenis} {orang.Sumber !== orang.Jenis ? orang.Sumber : ''}
                  </span>
                </span>
                <span style={{ display: 'block', marginTop: 4, color: '#64748b', fontSize: 13 }}>
                  ID {orang.ID}
                </span>
                <span style={{ display: 'block', marginTop: 2, color: '#475569', fontSize: 13 }}>
                  {infoRingkas(orang)}
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>
    )
  }

  if (levelAdmin === 'kontributor') {
    return (
      <main style={{ maxWidth: 980, margin: '0 auto', padding: 24, color: '#0f172a' }}>
        <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Cari Data</h1>
        <div style={{ ...cardStyle, background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}>
          Halaman ini tidak untuk Kontributor.
        </div>
      </main>
    )
  }

  const detailFields: [string, string | null][] = selected
    ? [
        ['ID', selected.ID],
        ['Jenis', selected.Jenis],
        ['Sumber', selected.Sumber],
        ['Gender', selected.Gender],
        ['Tingkat', selected.Tingkat],
        ['Kelas', selected.Kelas],
        ['Kamar', selected.Kamar],
        ['Asrama', selected.Asrama],
        ['Instansi', selected.Instansi],
        ['Asal', selected.Asal],
        ['Jabatan', selected.Jabatan],
      ]
    : []

  if (selected?.Jenis === 'Pendidik') {
    detailFields.push(['No HP', tampilNoHP(selected.NoHP) || 'Belum terdata'])
  }

  return (
    <main style={{ maxWidth: 1240, margin: '0 auto', padding: 24, color: '#0f172a' }}>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Cari Data</h1>
        <p style={{ margin: 0, color: '#64748b' }}>
          Cari Santri, Pendidik, dan Mudabbir dari ID atau nama. Klik hasil untuk lihat detail.
        </p>
      </div>

      <section style={cardStyle}>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            cari(q, jenis)
          }}
          style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}
        >
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ketik ID atau nama, minimal 3 huruf..."
            autoFocus
            style={{
              flex: '1 1 320px',
              padding: '13px 16px',
              border: '1px solid #cbd5e1',
              borderRadius: 12,
              fontSize: 16,
              boxSizing: 'border-box',
            }}
          />
          <button
            type="submit"
            disabled={loading || q.trim().length < 3}
            style={{
              padding: '13px 24px',
              borderRadius: 12,
              border: 'none',
              background: loading || q.trim().length < 3 ? '#94a3b8' : '#0e7490',
              color: '#fff',
              fontWeight: 900,
              cursor: loading || q.trim().length < 3 ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'Mencari...' : 'Cari'}
          </button>
        </form>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
          {PILIHAN_JENIS.map((pilihan) => (
            <button
              key={pilihan.nilai}
              type="button"
              onClick={() => setJenis(pilihan.nilai)}
              style={{
                padding: '8px 16px',
                borderRadius: 999,
                border: jenis === pilihan.nilai ? '1px solid #0e7490' : '1px solid #cbd5e1',
                background: jenis === pilihan.nilai ? '#0e7490' : '#fff',
                color: jenis === pilihan.nilai ? '#fff' : '#334155',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              {pilihan.label}
            </button>
          ))}
          {q.trim().length >= 3 && !loading && (
            <span style={{ alignSelf: 'center', color: '#64748b', fontWeight: 700 }}>
              {total} hasil
            </span>
          )}
        </div>
      </section>

      {error && (
        <div style={{ ...cardStyle, background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}>
          {error}
        </div>
      )}

      {q.trim().length < 3 && (
        <div style={{ ...cardStyle, textAlign: 'center', color: '#64748b', padding: 36 }}>
          Ketik minimal 3 huruf ID atau nama untuk mulai mencari.
        </div>
      )}

      {q.trim().length >= 3 && !loading && !error && total === 0 && (
        <div style={{ ...cardStyle, textAlign: 'center', color: '#64748b', padding: 36 }}>
          Tidak ada data yang cocok dengan “{q.trim()}”.
        </div>
      )}

      {renderKelompok('SANTRI', hasil.santri)}
      {renderKelompok('PENDIDIK', hasil.pendidik)}
      {renderKelompok('MUDABBIR', hasil.mudabbir)}

      {selected && (
        <div
          onClick={() => setSelected(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 50,
            display: 'grid',
            placeItems: 'center',
            padding: 16,
            background: 'rgba(15, 23, 42, 0.55)',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 640,
              maxHeight: '90vh',
              overflowY: 'auto',
              background: '#fff',
              borderRadius: 20,
              padding: 24,
              boxShadow: '0 24px 60px rgba(15, 23, 42, 0.35)',
            }}
          >
            <div style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
              <FotoOrang orang={selected} ukuran={112} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <span style={badgeStyle(selected)}>
                  {selected.Jenis} {selected.Sumber !== selected.Jenis ? selected.Sumber : ''}
                </span>
                <h2 style={{ margin: '8px 0 4px', fontSize: 22, lineHeight: 1.25 }}>{selected.Nama}</h2>
                <div style={{ color: '#64748b' }}>ID {selected.ID}</div>
                <div style={{ marginTop: 4, color: '#475569' }}>{infoRingkas(selected)}</div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Tutup detail"
                style={{
                  alignSelf: 'flex-start',
                  width: 36,
                  height: 36,
                  borderRadius: 999,
                  border: '1px solid #cbd5e1',
                  background: '#fff',
                  fontSize: 18,
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                ×
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                gap: 12,
                marginTop: 22,
              }}
            >
              {detailFields
                .filter(([, nilai]) => nilai)
                .map(([label, nilai]) => (
                  <div
                    key={label}
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                    }}
                  >
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 900,
                        letterSpacing: 0.5,
                        color: '#64748b',
                        textTransform: 'uppercase',
                      }}
                    >
                      {label}
                    </div>
                    <div style={{ marginTop: 4, fontWeight: 800 }}>{nilai}</div>
                  </div>
                ))}
            </div>

            {selected.Jenis === 'Pendidik' && nomorWhatsApp(selected.NoHP) && (
              <a
                href={`https://wa.me/${nomorWhatsApp(selected.NoHP)}`}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  marginTop: 14,
                  padding: '12px 16px',
                  borderRadius: 12,
                  background: '#16a34a',
                  color: '#fff',
                  fontWeight: 900,
                  textDecoration: 'none',
                }}
              >
                Hubungi via WhatsApp
              </a>
            )}

            {selected.Jenis === 'Santri' && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: 12,
                  marginTop: 14,
                }}
              >
                <div
                  style={{
                    padding: 14,
                    borderRadius: 14,
                    background: '#f0fdf4',
                    border: '1px solid #bbf7d0',
                  }}
                >
                  <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: 0.5, color: '#166534' }}>
                    WALI KAMAR
                  </div>
                  <div style={{ marginTop: 5, fontWeight: 900 }}>
                    {selected.WaliKamar || 'Belum terdata'}
                  </div>
                  {selected.KodeWaliKamar && (
                    <div style={{ marginTop: 2, color: '#64748b', fontSize: 13 }}>
                      {selected.KodeWaliKamar}
                    </div>
                  )}
                </div>
                <div
                  style={{
                    padding: 14,
                    borderRadius: 14,
                    background: '#eff6ff',
                    border: '1px solid #bfdbfe',
                  }}
                >
                  <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: 0.5, color: '#1d4ed8' }}>
                    WALI KELAS
                  </div>
                  <div style={{ marginTop: 5, fontWeight: 900 }}>
                    {selected.WaliKelas || 'Belum terdata'}
                  </div>
                  {selected.KodeWaliKelas && (
                    <div style={{ marginTop: 2, color: '#64748b', fontSize: 13 }}>
                      {selected.KodeWaliKelas}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  )
}