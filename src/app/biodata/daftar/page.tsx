
'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { getAdmin } from '@/lib/auth'
import {
  cetakBiodata,
  type BiodataDaftar,
  type BiodataFilterOptions,
} from '@/lib/biodata'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'
const LEVEL_BOLEH = ['creator', 'supervisor', 'administrator']

export default function DaftarBiodataPage() {
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [levelAdmin, setLevelAdmin] = useState('')
  const [asramaAdmin, setAsramaAdmin] = useState('')
  const [aksesSiap, setAksesSiap] = useState(false)

  const [options, setOptions] = useState<BiodataFilterOptions>({
    asrama: [],
    tingkat: [],
    kelas: [],
    kamar: [],
    koordinator: [],
  })
  const [asrama, setAsrama] = useState('')
  const [tingkat, setTingkat] = useState('')
  const [kelas, setKelas] = useState('')
  const [kamar, setKamar] = useState('')
  const [koordinator, setKoordinator] = useState('')
  const [search, setSearch] = useState('')

  const [data, setData] = useState<BiodataDaftar[]>([])
  const [terpilih, setTerpilih] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const boleh = LEVEL_BOLEH.includes(levelAdmin)
  const bolehSemuaAsrama =
    levelAdmin === 'creator' ||
    levelAdmin === 'supervisor' ||
    asramaAdmin === 'Semua'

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
      if (level === 'administrator' && asramaLogin && asramaLogin !== 'Semua') {
        setAsrama(asramaLogin)
      }
    }
    setAksesSiap(true)
  }, [])

  async function loadOptions() {
    const r = await fetch(
      `${API}/api/biodata/filter-options?kodeAdmin=${encodeURIComponent(kodeAdmin)}`
    )
    const hasil = await r.json()
    if (!r.ok) throw new Error(hasil.error || 'Gagal memuat filter biodata')
    setOptions({
      asrama: hasil.asrama || [],
      tingkat: hasil.tingkat || [],
      kelas: hasil.kelas || [],
      kamar: hasil.kamar || [],
      koordinator: hasil.koordinator || [],
    })
  }

  async function loadData() {
    if (!kodeAdmin) {
      setError('KodeAdmin login tidak terbaca, coba logout lalu login lagi')
      return
    }
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ kodeAdmin })
      if (asrama) params.set('asrama', asrama)
      if (tingkat) params.set('tingkat', tingkat)
      if (kelas) params.set('kelas', kelas)
      if (kamar) params.set('kamar', kamar)
      if (koordinator) params.set('koordinator', koordinator)
      if (search.trim()) params.set('q', search.trim())

      const r = await fetch(`${API}/api/biodata/daftar?${params.toString()}`)
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.error || 'Gagal memuat daftar biodata')
      setData(Array.isArray(hasil) ? hasil : [])
    } catch (e: any) {
      setError(e.message)
      setData([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!aksesSiap || !boleh || !kodeAdmin) return
    loadOptions().catch((e: any) => setError(e.message))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aksesSiap, boleh, kodeAdmin])

  useEffect(() => {
    if (!aksesSiap || !boleh) return
    loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aksesSiap, boleh, kodeAdmin, asrama, tingkat, kelas, kamar, koordinator])

  const dataTerpilih = useMemo(
    () => data.filter((r) => terpilih.includes(r.nis)),
    [data, terpilih]
  )

  const semuaTerpilih =
    data.length > 0 && data.every((r) => terpilih.includes(r.nis))

  function gantiFilter(setter: (nilai: string) => void, nilai: string) {
    setter(nilai)
    setTerpilih([])
  }

  function togglePilih(nis: string) {
    setTerpilih((lama) =>
      lama.includes(nis) ? lama.filter((x) => x !== nis) : [...lama, nis]
    )
  }

  function togglePilihSemua() {
    setTerpilih(semuaTerpilih ? [] : data.map((r) => r.nis))
  }

  function resetFilter() {
    if (bolehSemuaAsrama) setAsrama('')
    setTingkat('')
    setKelas('')
    setKamar('')
    setKoordinator('')
    setSearch('')
    setTerpilih([])
  }

  function cetak(rows: BiodataDaftar[]) {
    if (!rows.length) {
      setError('Tidak ada data yang dipilih untuk dicetak')
      return
    }
    setError('')
    if (!cetakBiodata(rows, API)) {
      setError('Gagal membuka cetak biodata')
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
  const tombolUtama: CSSProperties = {
    padding: '11px 18px',
    borderRadius: 10,
    border: 'none',
    background: '#0b2a4a',
    color: '#fff',
    fontWeight: 800,
    cursor: 'pointer',
  }
  const tombolKedua: CSSProperties = {
    padding: '11px 18px',
    borderRadius: 10,
    border: '1px solid #0e7490',
    background: '#fff',
    color: '#0e7490',
    fontWeight: 800,
    cursor: 'pointer',
  }

  if (aksesSiap && !boleh) {
    return (
      <main style={{ maxWidth: 1240, margin: '0 auto', padding: 24, color: '#0f172a' }}>
        <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Daftar Biodata</h1>
        <div style={{ ...cardStyle, background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}>
          Halaman Biodata hanya untuk Creator, Supervisor, dan Administrator.
        </div>
      </main>
    )
  }

  return (
    <main style={{ maxWidth: 1240, margin: '0 auto', padding: 24, color: '#0f172a' }}>
      <style>{`
        @media (min-width: 768px) {
          .biodata-aksi-head {
            position: sticky;
            right: 0;
            z-index: 3;
            box-shadow: -6px 0 8px rgba(15, 23, 42, 0.12);
          }
          .biodata-aksi {
            position: sticky;
            right: 0;
            z-index: 2;
            background: #fff;
            box-shadow: -6px 0 8px rgba(15, 23, 42, 0.08);
          }
        }
      `}</style>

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
          <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Daftar Biodata</h1>
          <p style={{ margin: 0, color: '#64748b' }}>
            Filter pelajar, centang yang diperlukan, lalu cetak A4 isi 4 biodata per halaman.
          </p>
        </div>
        <Link
          href="/biodata/edit"
          style={{
            padding: '10px 18px',
            borderRadius: 10,
            background: '#0e7490',
            color: '#fff',
            fontWeight: 800,
            textDecoration: 'none',
          }}
        >
          Edit Biodata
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
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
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
              onChange={(e) => gantiFilter(setAsrama, e.target.value)}
            >
              {bolehSemuaAsrama && <option value="">Semua Asrama</option>}
              {(bolehSemuaAsrama ? options.asrama : asrama ? [asrama] : []).map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={labelStyle}>Tingkat</label>
            <select
              style={inputStyle}
              value={tingkat}
              onChange={(e) => gantiFilter(setTingkat, e.target.value)}
            >
              <option value="">Semua Tingkat</option>
              {options.tingkat.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={labelStyle}>Kelas</label>
            <select
              style={inputStyle}
              value={kelas}
              onChange={(e) => gantiFilter(setKelas, e.target.value)}
            >
              <option value="">Semua Kelas</option>
              {options.kelas.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={labelStyle}>Kamar</label>
            <select
              style={inputStyle}
              value={kamar}
              onChange={(e) => gantiFilter(setKamar, e.target.value)}
            >
              <option value="">Semua Kamar</option>
              {options.kamar.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={labelStyle}>Koordinator</label>
            <select
              style={inputStyle}
              value={koordinator}
              onChange={(e) => gantiFilter(setKoordinator, e.target.value)}
            >
              <option value="">Semua Koordinator</option>
              {options.koordinator.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={labelStyle}>Cari NIS / Nama</label>
            <input
              style={inputStyle}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') loadData()
              }}
              placeholder="Contoh D20230109 atau nama pelajar"
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
          <button type="button" style={tombolUtama} onClick={loadData} disabled={loading}>
            {loading ? 'Memuat...' : 'Tampilkan'}
          </button>
          <button type="button" style={tombolKedua} onClick={resetFilter}>
            Reset Filter
          </button>
          <button
            type="button"
            style={{
              ...tombolUtama,
              background: dataTerpilih.length ? '#0e7490' : '#94a3b8',
              cursor: dataTerpilih.length ? 'pointer' : 'not-allowed',
            }}
            onClick={() => cetak(dataTerpilih)}
            disabled={!dataTerpilih.length}
          >
            Cetak Terpilih ({dataTerpilih.length})
          </button>
          <button
            type="button"
            style={{
              ...tombolKedua,
              opacity: data.length ? 1 : 0.55,
              cursor: data.length ? 'pointer' : 'not-allowed',
            }}
            onClick={() => cetak(data)}
            disabled={!data.length}
          >
            Cetak Semua Hasil Filter ({data.length})
          </button>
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
          <div style={labelStyle}>Total Tampil</div>
          <div style={{ fontSize: 28, fontWeight: 900 }}>{data.length}</div>
        </div>
        <div style={{ ...cardStyle, marginBottom: 0, padding: 16 }}>
          <div style={labelStyle}>Terpilih</div>
          <div style={{ fontSize: 28, fontWeight: 900 }}>{dataTerpilih.length}</div>
        </div>
        <div style={{ ...cardStyle, marginBottom: 0, padding: 16 }}>
          <div style={labelStyle}>Halaman Cetak Terpilih</div>
          <div style={{ fontSize: 28, fontWeight: 900 }}>
            {Math.ceil(dataTerpilih.length / 4)}
          </div>
        </div>
      </section>

      <section style={{ ...cardStyle, padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: 1180, borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle}>
                  <input
                    type="checkbox"
                    checked={semuaTerpilih}
                    onChange={togglePilihSemua}
                    aria-label="Pilih semua"
                  />
                </th>
                <th style={thStyle}>No</th>
                <th style={thStyle}>Foto</th>
                <th style={thStyle}>Nama / NIS</th>
                <th style={thStyle}>Tingkat / Kelas</th>
                <th style={thStyle}>Kamar / Asrama</th>
                <th style={thStyle}>Koordinator</th>
                <th style={thStyle}>Ayah / Ibu</th>
                <th style={thStyle}>No. HP</th>
                <th style={thStyle} className="biodata-aksi-head">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((r, i) => (
                <tr key={r.nis}>
                  <td style={tdStyle}>
                    <input
                      type="checkbox"
                      checked={terpilih.includes(r.nis)}
                      onChange={() => togglePilih(r.nis)}
                      aria-label={`Pilih ${r.nama || r.nis}`}
                    />
                  </td>
                  <td style={tdStyle}>{i + 1}</td>
                  <td style={tdStyle}>
                    <div
                      style={{
                        width: 42,
                        height: 54,
                        borderRadius: 8,
                        background: '#f1f5f9',
                        overflow: 'hidden',
                      }}
                    >
                      <img
                        src={`${API}/reload/${encodeURIComponent(r.nis)}.jpg`}
                        alt=""
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none'
                        }}
                      />
                    </div>
                  </td>
                  <td style={tdStyle}>
                    <div style={{ fontWeight: 750 }}>{r.nama || '-'}</div>
                    <div style={{ color: '#64748b', fontSize: 12 }}>{r.nis}</div>
                  </td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                    {r.tingkat || '-'} / {r.kelas || '-'}
                  </td>
                  <td style={tdStyle}>
                    <div>{r.asrama || '-'}</div>
                    <div style={{ color: '#64748b', fontSize: 12 }}>Kamar {r.kamar || '-'}</div>
                  </td>
                  <td style={tdStyle}>{r.koordinator || '-'}</td>
                  <td style={tdStyle}>
                    <div>{r.ayahNama || '-'}</div>
                    <div style={{ color: '#64748b', fontSize: 12 }}>{r.ibuNama || '-'}</div>
                  </td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{r.noHpCetak || '-'}</td>
                  <td style={tdStyle} className="biodata-aksi">
                    <Link
                      href={`/biodata/edit?nis=${encodeURIComponent(r.nis)}`}
                      style={{
                        display: 'inline-block',
                        padding: '8px 14px',
                        borderRadius: 9,
                        border: '1px solid #0e7490',
                        background: '#fff',
                        color: '#0e7490',
                        fontWeight: 800,
                        textDecoration: 'none',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}

              {!loading && data.length === 0 && (
                <tr>
                  <td style={{ ...tdStyle, textAlign: 'center', color: '#64748b' }} colSpan={10}>
                    Tidak ada biodata pada filter ini.
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td style={{ ...tdStyle, textAlign: 'center', color: '#64748b' }} colSpan={10}>
                    Memuat daftar biodata...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}

