
'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState, type CSSProperties } from 'react'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'

type JenisFilter = 'semua' | 'pendidik' | 'siswa' | 'mudabbir'

type Rekom = {
  Jenis: string
  IdRekom: number
  TglRekomDate: string | null
  NoRekom: string
  Id: string | null
  Nama: string | null
  Gender: string | null
  Tingkat: string | null
  Kelas: string | null
  Asal: string | null
  Kamar: string | null
  Asrama: string | null
  Instansi: string | null
  Tujuan: string | null
  Berangkat: string | null
  Kembali: string | null
  TglRekom: string | null
  JamRekom: string | null
  KetRekom: string | null
  Jabatan: string | null
  Pejabat: string | null
  Validasi: string | null
  Validator: string | null
  PetugasRekom: string | null
}

const ASRAMA = ['Persahabatan', 'Al Madani', 'Al Musthafa', 'Al Fajr', 'Al Nur']

function pad(n: number) {
  return String(n).padStart(2, '0')
}

function hariIni() {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

function formatRekom(r: Rekom) {
  if (r.Jenis === 'siswa') return 'Rekom Siswa'
  if (r.Jenis === 'mudabbir') return 'Rekom Mudabbir'
  const kelas = (r.Kelas || '').toUpperCase()
  if (kelas === 'ANDALAN') return 'Rekom Guru Andalan'
  const tipe = (r.Id || '').startsWith('GS')
    ? 'ID_GS'
    : (r.Id || '').startsWith('GR')
      ? 'ID_GR'
      : ''
  return tipe ? `Rekom Guru ${r.Kelas}-${tipe}` : `Rekom Guru ${r.Kelas || ''}`
}

function labelJenis(jenis: string) {
  if (jenis === 'pendidik') return 'Pendidik'
  if (jenis === 'siswa') return 'Siswa'
  if (jenis === 'mudabbir') return 'Mudabbir'
  return jenis
}

export default function DaftarRekomPage() {
  const [jenis, setJenis] = useState<JenisFilter>('semua')
  const [dari, setDari] = useState('')
  const [sampai, setSampai] = useState('')
  const [search, setSearch] = useState('')
  const [asrama, setAsrama] = useState('')
  const [data, setData] = useState<Rekom[]>([])
  const [detail, setDetail] = useState<Rekom | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function loadData() {
    if (!dari || !sampai) return
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({
        jenis,
        dari,
        sampai,
        search: search.trim(),
      })
      const r = await fetch(`${API}/api/rekom/daftar?${params.toString()}`)
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.error || 'Gagal ambil daftar rekom')
      setData(Array.isArray(hasil) ? hasil : [])
    } catch (e: any) {
      setError(e.message)
      setData([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const t = hariIni()
    setDari(t)
    setSampai(t)
  }, [])

  useEffect(() => {
    if (dari && sampai) loadData()
    // Search dijalankan lewat tombol Tampilkan atau Enter
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jenis, dari, sampai])

  const tampil = useMemo(() => {
    if (!asrama) return data
    return data.filter((r) => r.Asrama === asrama)
  }, [data, asrama])

  const ringkasan = useMemo(
    () => ({
      total: tampil.length,
      pendidik: tampil.filter((r) => r.Jenis === 'pendidik').length,
      siswa: tampil.filter((r) => r.Jenis === 'siswa').length,
      mudabbir: tampil.filter((r) => r.Jenis === 'mudabbir').length,
    }),
    [tampil]
  )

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
          <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Daftar Rekom</h1>
          <p style={{ margin: 0, color: '#64748b' }}>
            Rekom Pendidik, Siswa, dan Mudabbir dalam satu daftar.
          </p>
        </div>
        <Link
          href="/rekom/input"
          style={{
            padding: '10px 18px',
            borderRadius: 10,
            background: '#0e7490',
            color: '#fff',
            fontWeight: 800,
            textDecoration: 'none',
          }}
        >
          + Input Rekom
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
            <label style={labelStyle}>Jenis</label>
            <select
              style={inputStyle}
              value={jenis}
              onChange={(e) => setJenis(e.target.value as JenisFilter)}
            >
              <option value="semua">Semua</option>
              <option value="pendidik">Pendidik</option>
              <option value="siswa">Siswa</option>
              <option value="mudabbir">Mudabbir</option>
            </select>
          </div>
          <div>
            <label style={labelStyle}>Asrama</label>
            <select style={inputStyle} value={asrama} onChange={(e) => setAsrama(e.target.value)}>
              <option value="">Semua Asrama</option>
              {ASRAMA.map((a) => (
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
            <label style={labelStyle}>Cari NoRekom / ID / Nama</label>
            <input
              style={inputStyle}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') loadData()
              }}
              placeholder="Contoh 356/Guru atau nama"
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
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: 14,
          marginBottom: 16,
        }}
      >
        {[
          ['Total Tampil', ringkasan.total],
          ['Pendidik', ringkasan.pendidik],
          ['Siswa', ringkasan.siswa],
          ['Mudabbir', ringkasan.mudabbir],
        ].map(([label, nilai]) => (
          <div key={label} style={{ ...cardStyle, marginBottom: 0, padding: 16 }}>
            <div style={labelStyle}>{label}</div>
            <div style={{ fontSize: 28, fontWeight: 900 }}>{nilai}</div>
          </div>
        ))}
      </section>

      <section style={{ ...cardStyle, padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: 1120, borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle}>No</th>
                <th style={thStyle}>NoRekom</th>
                <th style={thStyle}>Tanggal</th>
                <th style={thStyle}>Nama</th>
                <th style={thStyle}>Format</th>
                <th style={thStyle}>Tingkat / Kelas</th>
                <th style={thStyle}>Asrama</th>
                <th style={thStyle}>Keterangan</th>
                <th style={thStyle}>Petugas</th>
                <th style={thStyle}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {tampil.map((r, i) => (
                <tr key={`${r.Jenis}-${r.IdRekom}`}>
                  <td style={tdStyle}>{i + 1}</td>
                  <td style={{ ...tdStyle, fontWeight: 800, whiteSpace: 'nowrap' }}>{r.NoRekom}</td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                    <div>{r.TglRekom || '-'}</div>
                    <div style={{ color: '#64748b', fontSize: 12 }}>{r.JamRekom || ''}</div>
                  </td>
                  <td style={tdStyle}>
                    <div style={{ fontWeight: 750 }}>{r.Nama || '-'}</div>
                    <div style={{ color: '#64748b', fontSize: 12 }}>
                      {r.Id || '-'} · {labelJenis(r.Jenis)}
                    </div>
                  </td>
                  <td style={tdStyle}>
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '5px 10px',
                        borderRadius: 999,
                        background: '#ecfeff',
                        color: '#155e75',
                        fontSize: 12,
                        fontWeight: 800,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {formatRekom(r)}
                    </span>
                  </td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                    {r.Tingkat || '-'} / {r.Kelas || '-'}
                  </td>
                  <td style={tdStyle}>
                    <div>{r.Asrama || '-'}</div>
                    <div style={{ color: '#64748b', fontSize: 12 }}>Kamar {r.Kamar || '-'}</div>
                  </td>
                  <td style={{ ...tdStyle, minWidth: 220 }}>{r.KetRekom || '-'}</td>
                  <td style={tdStyle}>{r.PetugasRekom || '-'}</td>
                  <td style={tdStyle}>
                    <button
                      type="button"
                      onClick={() => setDetail(r)}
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
              {!loading && tampil.length === 0 && (
                <tr>
                  <td style={{ ...tdStyle, textAlign: 'center', color: '#64748b' }} colSpan={10}>
                    Tidak ada rekom pada filter ini.
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td style={{ ...tdStyle, textAlign: 'center', color: '#64748b' }} colSpan={10}>
                    Memuat daftar rekom...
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
                <div style={{ fontSize: 22, fontWeight: 900 }}>{detail.NoRekom}</div>
                <div style={{ color: '#155e75', fontWeight: 800 }}>{formatRekom(detail)}</div>
              </div>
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

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 16,
              }}
            >
              {[
                ['Nama', detail.Nama],
                ['ID', detail.Id],
                ['Jenis', labelJenis(detail.Jenis)],
                ['Tanggal Rekom', `${detail.TglRekom || '-'} ${detail.JamRekom || ''}`],
                ['Tingkat / Kelas', `${detail.Tingkat || '-'} / ${detail.Kelas || '-'}`],
                ['Asrama / Kamar', `${detail.Asrama || '-'} / ${detail.Kamar || '-'}`],
                ['Instansi / Gender', `${detail.Instansi || '-'} / ${detail.Gender || '-'}`],
                ['Asal', detail.Asal],
                ['Tujuan', detail.Tujuan],
                ['Berangkat', detail.Berangkat],
                ['Kembali', detail.Kembali],
                ['Keterangan', detail.KetRekom],
                [
                  'Penanda Tangan 1',
                  detail.Pejabat ? `${detail.Jabatan || ''} : ${detail.Pejabat}` : null,
                ],
                [
                  'Penanda Tangan 2',
                  detail.Validator ? `${detail.Validasi || ''} : ${detail.Validator}` : null,
                ],
                ['Petugas Rekom', detail.PetugasRekom],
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

