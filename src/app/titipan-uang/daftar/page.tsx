
'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { getAdmin } from '@/lib/auth'
import {
  cetakBuktiTitipan,
  formatRibuan,
  nominalDariTeks,
  type Titipan,
} from '@/lib/titipan-uang'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'
const ASRAMA = ['Persahabatan', 'Al Madani', 'Al Musthafa', 'Al Fajr', 'Al Nur']

function pad(n: number) {
  return String(n).padStart(2, '0')
}

function hariIni() {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export default function DaftarTitipanUangPage() {
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [levelAdmin, setLevelAdmin] = useState('')
  const [asramaAdmin, setAsramaAdmin] = useState('')
  const [aksesSiap, setAksesSiap] = useState(false)

  const [asrama, setAsrama] = useState('')
  const [dari, setDari] = useState('')
  const [sampai, setSampai] = useState('')
  const [search, setSearch] = useState('')
  const [data, setData] = useState<Titipan[]>([])
  const [detail, setDetail] = useState<Titipan | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const bolehSemuaAsrama = levelAdmin === 'creator' || asramaAdmin === 'Semua'

  useEffect(() => {
    const a: any = getAdmin()
    if (a) {
      setKodeAdmin(
        String(a.KodeAdmin || a.kodeAdmin || a.Kode || a.kode || a.Username || a.username || '').trim()
      )
      const level = String(a.LevelAdmin || a.levelAdmin || '').trim().toLowerCase()
      const asramaLogin = String(a.AsramaAdmin || a.asramaAdmin || '').trim()
      setLevelAdmin(level)
      setAsramaAdmin(asramaLogin)
      if (level !== 'creator' && asramaLogin && asramaLogin !== 'Semua') {
        setAsrama(asramaLogin)
      }
    }
    const t = hariIni()
    setDari(t)
    setSampai(t)
    setAksesSiap(true)
  }, [])

  async function loadData() {
    if (!kodeAdmin) {
      setError('KodeAdmin login tidak terbaca, coba logout lalu login lagi')
      return
    }
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({
        kodeAdmin,
        dari,
        sampai,
        asrama,
        q: search.trim(),
      })
      const r = await fetch(`${API}/api/titipan-uang/daftar?${params.toString()}`)
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.error || 'Gagal ambil daftar titipan')
      setData(Array.isArray(hasil) ? hasil : [])
    } catch (e: any) {
      setError(e.message)
      setData([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (aksesSiap && dari && sampai) loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aksesSiap, dari, sampai, asrama])

  const ringkasan = useMemo(
    () => ({
      total: data.length,
      nominal: data.reduce((jumlah, t) => jumlah + nominalDariTeks(t.NominalTitipan), 0),
    }),
    [data]
  )

  function cetak(t: Titipan) {
    if (!cetakBuktiTitipan(t)) {
      setError('Popup cetak diblokir browser. Izinkan popup untuk halaman ini lalu coba lagi.')
    }
  }

  const inputStyle: CSSProperties = {
    width: '100%',
    padding: '10px 12px',
    border: '1px solid #cbd5e1',
    borderRadius: 10,
    fontSize: 14,
    background: '#fff',
    boxSizing: 'border-box',
  }
  const labelStyle: CSSProperties = {
    display: 'block',
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 0.4,
    color: '#475569',
    marginBottom: 6,
    textTransform: 'uppercase',
  }
  const cardStyle: CSSProperties = {
    background: '#fff',
    border: '1px solid #e2e8f0',
    borderRadius: 16,
    padding: 20,
    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.06)',
    marginBottom: 16,
  }
  const thStyle: CSSProperties = {
    textAlign: 'left',
    padding: '12px 14px',
    background: '#0b2a4a',
    color: '#fff',
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
  }
  const tdStyle: CSSProperties = {
    padding: '12px 14px',
    borderBottom: '1px solid #e2e8f0',
    verticalAlign: 'top',
    fontSize: 14,
  }

  return (
    <main style={{ maxWidth: 1240, margin: '0 auto', padding: 24, color: '#0f172a' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 16,
          flexWrap: 'wrap',
          marginBottom: 20,
        }}
      >
        <div>
          <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Daftar Titipan Uang</h1>
          <p style={{ margin: 0, color: '#64748b' }}>
            Riwayat titipan uang santri. Klik Detail untuk cetak ulang bukti.
          </p>
        </div>
        <Link
          href="/titipan-uang/input"
          style={{
            padding: '10px 18px',
            borderRadius: 10,
            background: '#0e7490',
            color: '#fff',
            fontWeight: 800,
            textDecoration: 'none',
          }}
        >
          + Input Titipan Uang
        </Link>
      </div>

      {error && (
        <div style={{ ...cardStyle, background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}>
          {error}
        </div>
      )}

      <section style={cardStyle}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: 14,
          }}
        >
          <div>
            <label style={labelStyle}>Asrama</label>
            <select
              style={{
                ...inputStyle,
                background: bolehSemuaAsrama ? '#fff' : '#f1f5f9',
                color: bolehSemuaAsrama ? '#0f172a' : '#475569',
              }}
              value={asrama}
              disabled={!bolehSemuaAsrama}
              onChange={(e) => setAsrama(e.target.value)}
            >
              {bolehSemuaAsrama && <option value="">Semua Asrama</option>}
              {!bolehSemuaAsrama && !asramaAdmin && (
                <option value="">AsramaAdmin belum diatur</option>
              )}
              {(bolehSemuaAsrama ? ASRAMA : asramaAdmin ? [asramaAdmin] : []).map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Dari Tanggal</label>
            <input
              style={inputStyle}
              type="date"
              value={dari}
              onChange={(e) => setDari(e.target.value)}
            />
          </div>
          <div>
            <label style={labelStyle}>Sampai Tanggal</label>
            <input
              style={inputStyle}
              type="date"
              value={sampai}
              onChange={(e) => setSampai(e.target.value)}
            />
          </div>
          <div>
            <label style={labelStyle}>Cari NoTitipan / ID / Nama / Petugas</label>
            <input
              style={inputStyle}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') loadData()
              }}
              placeholder="Contoh 163/TIP atau Yumna"
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              style={{
                width: '100%',
                padding: '11px 18px',
                borderRadius: 10,
                border: 'none',
                background: loading ? '#94a3b8' : '#0b2a4a',
                color: '#fff',
                fontWeight: 800,
                cursor: loading ? 'not-allowed' : 'pointer',
              }}
            >
              {loading ? 'Memuat...' : 'Tampilkan'}
            </button>
          </div>
        </div>
      </section>

      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 14,
          marginBottom: 16,
        }}
      >
        <div style={{ ...cardStyle, marginBottom: 0, padding: 16 }}>
          <div style={labelStyle}>Total Transaksi</div>
          <div style={{ fontSize: 28, fontWeight: 900 }}>{ringkasan.total}</div>
        </div>
        <div style={{ ...cardStyle, marginBottom: 0, padding: 16 }}>
          <div style={labelStyle}>Total Nominal</div>
          <div style={{ fontSize: 28, fontWeight: 900 }}>
            Rp. {formatRibuan(ringkasan.nominal) || '0'},-
          </div>
        </div>
      </section>

      <section style={{ ...cardStyle, padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: 1080, borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle}>No</th>
                <th style={thStyle}>NoTitipan</th>
                <th style={thStyle}>Tanggal</th>
                <th style={thStyle}>Nama</th>
                <th style={thStyle}>Tingkat / Kelas</th>
                <th style={thStyle}>Kamar / Asrama</th>
                <th style={thStyle}>Koordinator</th>
                <th style={thStyle}>Nominal</th>
                <th style={thStyle}>Petugas</th>
                <th style={thStyle} className="md:sticky md:right-0 md:z-[3] md:shadow-[-8px_0_12px_-8px_rgba(15,23,42,0.35)]">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {data.map((t, i) => (
                <tr key={t.IdTitipan}>
                  <td style={tdStyle}>{i + 1}</td>
                  <td style={{ ...tdStyle, fontWeight: 800, whiteSpace: 'nowrap' }}>{t.NoTitipan}</td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                    <div>{t.TglTitipan || '-'}</div>
                    <div style={{ color: '#64748b', fontSize: 12 }}>{t.JamTitipan || ''}</div>
                  </td>
                  <td style={tdStyle}>
                    <div style={{ fontWeight: 750 }}>{t.Nama || '-'}</div>
                    <div style={{ color: '#64748b', fontSize: 12 }}>{t.Id || '-'}</div>
                  </td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                    {t.Tingkat || '-'} / {t.Kelas || '-'}
                  </td>
                  <td style={tdStyle}>
                    <div>{t.Asrama || '-'}</div>
                    <div style={{ color: '#64748b', fontSize: 12 }}>Kamar {t.Kamar || '-'}</div>
                  </td>
                  <td style={tdStyle}>{t.Asal || '-'}</td>
                  <td style={{ ...tdStyle, fontWeight: 800, whiteSpace: 'nowrap' }}>
                    {t.NominalTitipan || '-'}
                  </td>
                  <td style={tdStyle}>{t.PetugasTitipan || '-'}</td>
                  <td style={tdStyle} className="md:sticky md:right-0 md:z-[2] md:bg-white md:shadow-[-8px_0_12px_-8px_rgba(15,23,42,0.25)]">
                    <button
                      type="button"
                      onClick={() => setDetail(t)}
                      style={{
                        padding: '8px 14px',
                        borderRadius: 9,
                        border: '1px solid #0e7490',
                        background: '#fff',
                        color: '#0e7490',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      Detail
                    </button>
                  </td>
                </tr>
              ))}
              {!loading && data.length === 0 && (
                <tr>
                  <td style={{ ...tdStyle, textAlign: 'center', color: '#64748b' }} colSpan={10}>
                    Tidak ada titipan pada filter ini.
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td style={{ ...tdStyle, textAlign: 'center', color: '#64748b' }} colSpan={10}>
                    Memuat daftar titipan...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {detail && (
        <div
          onClick={() => setDetail(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 18,
            zIndex: 50,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 760,
              maxHeight: '90vh',
              overflowY: 'auto',
              background: '#fff',
              borderRadius: 18,
              padding: 24,
              boxSizing: 'border-box',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 16,
                alignItems: 'flex-start',
                marginBottom: 18,
              }}
            >
              <div>
                <div style={{ fontSize: 22, fontWeight: 900 }}>{detail.NoTitipan}</div>
                <div style={{ color: '#155e75', fontWeight: 800 }}>
                  {detail.NominalTitipan} · {detail.TerbilangTitipan}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => cetak(detail)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 9,
                    border: 'none',
                    background: '#0e7490',
                    color: '#fff',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Cetak Bukti
                </button>
                <button
                  type="button"
                  onClick={() => setDetail(null)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 9,
                    border: '1px solid #cbd5e1',
                    background: '#fff',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Tutup
                </button>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 16,
              }}
            >
              {[
                ['Nama', detail.Nama],
                ['No. Induk', detail.Id],
                ['L/P', detail.Gender],
                ['Kelas', `${detail.Tingkat || '-'} ( ${detail.Kelas || '-'} )`],
                ['Kamar / Asrama', `${detail.Kamar || '-'} ${detail.Asrama || ''}`],
                ['Koordinator', detail.Asal],
                ['Nominal', detail.NominalTitipan],
                ['Terbilang', detail.TerbilangTitipan],
                ['Waktu Terima', `${detail.TglTitipan || '-'} ${detail.JamTitipan || ''}`],
                ['Nama Petugas', detail.PetugasTitipan],
              ].map(([label, nilai]) => (
                <div key={label}>
                  <div style={labelStyle}>{label}</div>
                  <div style={{ fontWeight: 650, overflowWrap: 'anywhere' }}>{nilai || '-'}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

