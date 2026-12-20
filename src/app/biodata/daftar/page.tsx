'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { getAdmin } from '@/lib/auth'
import { cetakBiodata, type BiodataDaftar } from '@/lib/biodata'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'
const LEVEL_BOLEH = ['creator', 'supervisor', 'administrator']

function FotoBiodata({
  r,
  lebar,
  tinggi,
}: {
  r: BiodataDaftar
  lebar: number
  tinggi: number
}) {
  return (
    <div
      style={{
        width: lebar,
        height: tinggi,
        borderRadius: 10,
        background: '#f1f5f9',
        border: '1px solid #e2e8f0',
        overflow: 'hidden',
        flex: '0 0 auto',
      }}
    >
      <img
        key={r.nis}
        src={`${API}/reload/${encodeURIComponent(r.nis)}.jpg`}
        alt=""
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        onError={(e) => {
          const img = e.currentTarget
          if (!img.dataset.coba) {
            img.dataset.coba = '1'
            img.src = `${API}/reload/${encodeURIComponent(
              r.idSantri || (/^D/i.test(r.nis) ? r.nis : `D${r.nis}`)
            )}.jpg`
          } else {
            img.style.display = 'none'
          }
        }}
      />
    </div>
  )
}

export default function InputCetakBiodataPage() {
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [levelAdmin, setLevelAdmin] = useState('')
  const [aksesSiap, setAksesSiap] = useState(false)

  const [nisInput, setNisInput] = useState('')
  const [hasil, setHasil] = useState<BiodataDaftar | null>(null)
  const [daftarCetak, setDaftarCetak] = useState<BiodataDaftar[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sukses, setSukses] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const boleh = LEVEL_BOLEH.includes(levelAdmin)
  const jumlahHalaman = Math.ceil(daftarCetak.length / 4)
  const hasilSudahDipilih = hasil
    ? daftarCetak.some((r) => r.nis === hasil.nis)
    : false

  useEffect(() => {
    const a: any = getAdmin()
    if (a) {
      setKodeAdmin(
        String(a.KodeAdmin || a.kodeAdmin || a.Kode || a.kode || a.Username || a.username || '').trim()
      )
      setLevelAdmin(String(a.LevelAdmin || a.levelAdmin || '').trim().toLowerCase())
    }
    setAksesSiap(true)
  }, [])

  useEffect(() => {
    if (aksesSiap && boleh) inputRef.current?.focus()
  }, [aksesSiap, boleh])

  function fokusInput() {
    window.setTimeout(() => inputRef.current?.focus(), 50)
  }

  async function cari() {
    const nis = nisInput.trim().toUpperCase().replace(/^D(?=\d)/, '')
    if (!nis) {
      setError('Ketik NIS dulu')
      fokusInput()
      return
    }
    if (!kodeAdmin) {
      setError('KodeAdmin login tidak terbaca, coba logout lalu login lagi')
      return
    }
    if (loading) return

    setLoading(true)
    setError('')
    setSukses('')
    setHasil(null)
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 15000)
    try {
      const params = new URLSearchParams({ kodeAdmin, q: nis })
      const r = await fetch(`${API}/api/biodata/daftar?${params.toString()}`, {
        signal: controller.signal,
      })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || 'Gagal mencari biodata')
      const list: BiodataDaftar[] = Array.isArray(data) ? data : []
      const cocok =
        list.find((x) => String(x.nis).trim().toUpperCase() === nis) || null
      if (!cocok) {
        throw new Error(`NIS ${nis} tidak ditemukan di biodata`)
      }
      setHasil(cocok)
    } catch (e: any) {
      setError(
        e?.name === 'AbortError'
          ? 'Server terlalu lama menjawab (lebih dari 15 detik) saat mencari NIS ini.'
          : e.message
      )
    } finally {
      window.clearTimeout(timer)
      setLoading(false)
    }
  }

  function pilih() {
    if (!hasil) return
    if (hasilSudahDipilih) {
      setError(`${hasil.nama || hasil.nis} sudah ada di daftar cetak`)
      return
    }
    const baru = [...daftarCetak, hasil]
    setDaftarCetak(baru)
    setSukses(
      `${hasil.nama || hasil.nis} masuk daftar cetak. Sekarang ${baru.length} biodata, ${Math.ceil(baru.length / 4)} halaman A4.`
    )
    setError('')
    setHasil(null)
    setNisInput('')
    fokusInput()
  }

  function batal() {
    setHasil(null)
    setNisInput('')
    setError('')
    setSukses('')
    fokusInput()
  }

  function hapus(nis: string) {
    setDaftarCetak((lama) => lama.filter((r) => r.nis !== nis))
    setSukses('')
    fokusInput()
  }

  function kosongkan() {
    setDaftarCetak([])
    setSukses('')
    fokusInput()
  }

  function cetak() {
    if (!daftarCetak.length) {
      setError('Daftar cetak masih kosong. Cari NIS lalu klik Pilih dulu.')
      fokusInput()
      return
    }
    setError('')
    if (!cetakBiodata(daftarCetak, API)) {
      setError('Gagal membuka cetak biodata')
    }
  }

  const inputStyle: CSSProperties = {
    width: '100%',
    padding: '12px 14px',
    border: '1px solid #cbd5e1',
    borderRadius: 10,
    fontSize: 16,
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
    verticalAlign: 'middle',
    fontSize: 14,
  }
  const tombolUtama: CSSProperties = {
    padding: '12px 20px',
    borderRadius: 10,
    border: 'none',
    background: '#0b2a4a',
    color: '#fff',
    fontWeight: 800,
    cursor: 'pointer',
  }
  const tombolPilih: CSSProperties = {
    padding: '12px 22px',
    borderRadius: 10,
    border: 'none',
    background: '#0e7490',
    color: '#fff',
    fontWeight: 800,
    cursor: 'pointer',
  }
  const tombolBatal: CSSProperties = {
    padding: '12px 22px',
    borderRadius: 10,
    border: '1px solid #cbd5e1',
    background: '#fff',
    color: '#475569',
    fontWeight: 800,
    cursor: 'pointer',
  }

  if (aksesSiap && !boleh) {
    return (
      <main style={{ maxWidth: 980, margin: '0 auto', padding: 24, color: '#0f172a' }}>
        <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Input Cetak Biodata</h1>
        <div style={{ ...cardStyle, background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}>
          Halaman Biodata hanya untuk Creator, Supervisor, dan Administrator.
        </div>
      </main>
    )
  }

  return (
    <main style={{ maxWidth: 980, margin: '0 auto', padding: 24, color: '#0f172a' }}>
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
          <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Input Cetak Biodata</h1>
          <p style={{ margin: 0, color: '#64748b' }}>
            Ketik NIS, periksa biodatanya. Cocok klik Pilih, tidak cocok klik Batal.
            Ulangi sampai daftar cetak cukup, lalu klik Cetak.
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
      {sukses && (
        <div style={{ ...cardStyle, background: '#f0fdf4', borderColor: '#bbf7d0', color: '#166534' }}>
          {sukses}
        </div>
      )}

      <section style={cardStyle}>
        <label style={labelStyle}>NIS</label>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            ref={inputRef}
            style={{ ...inputStyle, flex: '1 1 280px' }}
            value={nisInput}
            onChange={(e) => setNisInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') cari()
            }}
            placeholder="Contoh 20240002"
            inputMode="numeric"
          />
          <button
            type="button"
            style={{ ...tombolUtama, background: loading ? '#94a3b8' : '#0b2a4a' }}
            onClick={cari}
            disabled={loading}
          >
            {loading ? 'Mencari...' : 'Cari NIS'}
          </button>
        </div>

        {hasil && (
          <div style={{ marginTop: 20 }}>
            <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
              <FotoBiodata r={hasil} lebar={120} tinggi={160} />
              <div
                style={{
                  flex: '1 1 420px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: 14,
                }}
              >
                {[
                  ['No. Induk', hasil.nis],
                  ['Nama', hasil.nama],
                  ['Kelas', `${hasil.tingkat || '-'} / ${hasil.kelas || '-'}`],
                  ['Kamar / Asrama', `${hasil.kamar || '-'} ${hasil.asrama || ''}`.trim()],
                  ['Koordinator', hasil.koordinator],
                  ['Ayah', hasil.ayahNama],
                  ['Ibu', hasil.ibuNama],
                  ['Alamat', hasil.alamatCetak],
                  ['No. HP', hasil.noHpCetak],
                ].map(([label, nilai]) => (
                  <div key={label}>
                    <div style={labelStyle}>{label}</div>
                    <div style={{ fontWeight: 650, overflowWrap: 'anywhere' }}>
                      {nilai || '-'}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {hasilSudahDipilih && (
              <div
                style={{
                  marginTop: 16,
                  padding: '12px 14px',
                  borderRadius: 10,
                  background: '#fffbeb',
                  border: '1px solid #fde68a',
                  color: '#92400e',
                  fontWeight: 700,
                }}
              >
                Biodata ini sudah ada di daftar cetak.
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
              <button
                type="button"
                style={{
                  ...tombolPilih,
                  background: hasilSudahDipilih ? '#94a3b8' : '#0e7490',
                  cursor: hasilSudahDipilih ? 'not-allowed' : 'pointer',
                }}
                onClick={pilih}
                disabled={hasilSudahDipilih}
              >
                Pilih untuk Cetak
              </button>
              <button type="button" style={tombolBatal} onClick={batal}>
                Batal
              </button>
              <Link
                href={`/biodata/edit?nis=${encodeURIComponent(hasil.nis)}`}
                style={{
                  padding: '12px 22px',
                  borderRadius: 10,
                  border: '1px solid #0e7490',
                  color: '#0e7490',
                  fontWeight: 800,
                  textDecoration: 'none',
                }}
              >
                Edit
              </Link>
            </div>
          </div>
        )}
      </section>

      <section style={cardStyle}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 16,
            flexWrap: 'wrap',
            marginBottom: 16,
          }}
        >
          <div>
            <h2 style={{ fontSize: 20, margin: '0 0 4px' }}>Daftar Cetak</h2>
            <div style={{ color: '#64748b' }}>
              {daftarCetak.length} biodata dipilih, {jumlahHalaman} halaman A4.
              Isi 4 biodata per halaman, jadi 4 = 1 halaman, 6 = 2 halaman.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              style={{
                ...tombolPilih,
                background: daftarCetak.length ? '#0e7490' : '#94a3b8',
                cursor: daftarCetak.length ? 'pointer' : 'not-allowed',
              }}
              onClick={cetak}
              disabled={!daftarCetak.length}
            >
              Cetak ({daftarCetak.length} biodata, {jumlahHalaman} halaman)
            </button>
            <button
              type="button"
              style={tombolBatal}
              onClick={kosongkan}
              disabled={!daftarCetak.length}
            >
              Kosongkan
            </button>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: 760, borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle}>No</th>
                <th style={thStyle}>Foto</th>
                <th style={thStyle}>Nama / NIS</th>
                <th style={thStyle}>Kelas</th>
                <th style={thStyle}>Kamar / Asrama</th>
                <th style={thStyle}>Halaman</th>
                <th style={thStyle}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {daftarCetak.map((r, i) => (
                <tr key={r.nis}>
                  <td style={tdStyle}>{i + 1}</td>
                  <td style={tdStyle}>
                    <FotoBiodata r={r} lebar={42} tinggi={54} />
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
                  <td style={tdStyle}>{Math.floor(i / 4) + 1}</td>
                  <td style={tdStyle}>
                    <button
                      type="button"
                      onClick={() => hapus(r.nis)}
                      style={{
                        padding: '8px 14px',
                        borderRadius: 9,
                        border: '1px solid #fecaca',
                        background: '#fff',
                        color: '#b91c1c',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
              {daftarCetak.length === 0 && (
                <tr>
                  <td style={{ ...tdStyle, textAlign: 'center', color: '#64748b' }} colSpan={7}>
                    Daftar cetak masih kosong. Cari NIS di atas, lalu klik Pilih untuk Cetak.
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
