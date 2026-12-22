
'use client'

import Link from 'next/link'
import { useEffect, useState, type CSSProperties } from 'react'
import { getAdmin } from '@/lib/auth'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'
const STATUS_LIST = ['-', 'Hadir', 'Izin', 'Sakit']

type Santri = {
  id: string
  nama: string
  gender: string
  kamar: string
  asrama: string
  instansi: string
  tingkat: string
  kelas: string
  asal: string
  status: string
  keterangan: string
}

type Kamar = { kamar: string; jumlah: number }

function hariIni() {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export default function InputBaktiLingkunganPage() {
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [namaAdmin, setNamaAdmin] = useState('')
  const [asramaAdmin, setAsramaAdmin] = useState('')

  const [asrama, setAsrama] = useState('')
  const [daftarAsrama, setDaftarAsrama] = useState<string[]>([])
  const [tingkatList, setTingkatList] = useState<string[]>([])
  const [tugasList, setTugasList] = useState<string[]>([])
  const [kamarList, setKamarList] = useState<Kamar[]>([])

  const [tingkat, setTingkat] = useState('')
  const [kamar, setKamar] = useState('')
  const [tugas, setTugas] = useState('')
  const [tanggal, setTanggal] = useState(hariIni())
  const [detail, setDetail] = useState<Santri[]>([])
  const [sudahAda, setSudahAda] = useState(false)

  const [loadingOpsi, setLoadingOpsi] = useState(false)
  const [loadingKamar, setLoadingKamar] = useState(false)
  const [loadingLoad, setLoadingLoad] = useState(false)
  const [loadingSimpan, setLoadingSimpan] = useState(false)
  const [tampilKonfirmasi, setTampilKonfirmasi] = useState(false)
  const [error, setError] = useState('')
  const [sukses, setSukses] = useState('')

  const jumlahKamar = kamarList.find((k) => k.kamar === kamar)?.jumlah || 0
  const hitung = {
    hadir: detail.filter((d) => d.status === 'Hadir').length,
    izin: detail.filter((d) => d.status === 'Izin').length,
    sakit: detail.filter((d) => d.status === 'Sakit').length,
    belum: detail.filter((d) => d.status === '-').length,
  }

  useEffect(() => {
    const a: any = getAdmin()
    if (a) {
      setKodeAdmin(
        String(a.KodeAdmin || a.kodeAdmin || a.Kode || a.kode || a.Username || a.username || '').trim()
      )
      setNamaAdmin(String(a.NamaAdmin || a.namaAdmin || '').trim())
      setAsramaAdmin(String(a.AsramaAdmin || a.asramaAdmin || '').trim())
    }
  }, [])

  useEffect(() => {
    if (kodeAdmin) muatOpsi(asrama)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kodeAdmin])

  async function muatOpsi(asramaPilihan: string) {
    setLoadingOpsi(true)
    setError('')
    try {
      const params = new URLSearchParams({ kodeAdmin })
      if (asramaPilihan) params.set('asrama', asramaPilihan)
      const r = await fetch(`${API}/api/baling/filter-options?${params.toString()}`)
      const data = await r.json()
      if (!r.ok) throw new Error(data.message || data.error || 'Gagal memuat pilihan bakti lingkungan')
      setDaftarAsrama(Array.isArray(data.daftarAsrama) ? data.daftarAsrama : [])
      setAsrama(data.asrama || '')
      setTingkatList(Array.isArray(data.tingkat) ? data.tingkat : [])
      setTugasList(Array.isArray(data.tugas) ? data.tugas : [])
    } catch (e: any) {
      setError(e.message || 'Gagal memuat pilihan bakti lingkungan')
    } finally {
      setLoadingOpsi(false)
    }
  }

  function gantiAsrama(nilai: string) {
    setAsrama(nilai)
    setTingkat('')
    setKamar('')
    setTugas('')
    setKamarList([])
    setDetail([])
    setSudahAda(false)
    setSukses('')
    if (nilai) muatOpsi(nilai)
  }

  async function gantiTingkat(nilai: string) {
    setTingkat(nilai)
    setKamar('')
    setKamarList([])
    setDetail([])
    setSudahAda(false)
    setSukses('')
    if (!nilai || !asrama) return
    setLoadingKamar(true)
    setError('')
    try {
      const params = new URLSearchParams({ kodeAdmin, asrama, tingkat: nilai })
      const r = await fetch(`${API}/api/baling/kamar?${params.toString()}`)
      const data = await r.json()
      if (!r.ok) throw new Error(data.message || data.error || 'Gagal memuat kamar')
      setKamarList(Array.isArray(data.data) ? data.data : [])
    } catch (e: any) {
      setError(e.message || 'Gagal memuat kamar')
    } finally {
      setLoadingKamar(false)
    }
  }

  async function loadSantri() {
    if (!tingkat || !kamar || !tugas || !tanggal) {
      setError('Pilih Tingkat, Kamar, Tugas, dan Tanggal dulu.')
      return
    }
    setLoadingLoad(true)
    setError('')
    setSukses('')
    try {
      const params = new URLSearchParams({ kodeAdmin, asrama, tingkat, kamar, tugas, tanggal })
      const r = await fetch(`${API}/api/baling/load?${params.toString()}`)
      const data = await r.json()
      if (!r.ok) throw new Error(data.message || data.error || 'Gagal memuat santri')
      const list: Santri[] = Array.isArray(data.data) ? data.data : []
      setDetail(list)
      setSudahAda(!!data.sudahAda)
      if (!list.length) {
        setError(`Tidak ada santri ${tingkat} kamar ${kamar} di ${asrama}.`)
      } else if (data.sudahAda) {
        setSukses(
          `Presensi ${tugas} tanggal ini sudah pernah disimpan. Status lama dimuat, tinggal dikoreksi lalu Simpan lagi.`
        )
      }
    } catch (e: any) {
      setError(e.message || 'Gagal memuat santri')
    } finally {
      setLoadingLoad(false)
    }
  }

  function ubahBaris(index: number, field: 'status' | 'keterangan', nilai: string) {
    setDetail((lama) => lama.map((d, i) => (i === index ? { ...d, [field]: nilai } : d)))
  }

  function semuaStatus(status: string) {
    setDetail((lama) => lama.map((d) => ({ ...d, status })))
  }

  function bukaKonfirmasi() {
    if (!detail.length) {
      setError('Data santri masih kosong. Klik Load dulu.')
      return
    }
    setError('')
    setSukses('')
    setTampilKonfirmasi(true)
  }

  async function simpanFinal() {
    setLoadingSimpan(true)
    setError('')
    setSukses('')
    try {
      const r = await fetch(`${API}/api/baling/simpan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kodeAdmin, asrama, tanggal, tingkat, kamar, tugas, detail }),
      })
      const data = await r.json()
      if (!r.ok) throw new Error(data.message || data.error || 'Gagal menyimpan presensi')
      setSudahAda(true)
      setTampilKonfirmasi(false)
      setSukses(
        `Presensi bakti lingkungan tersimpan ${data.jumlah || detail.length} santri. ` +
          `Hadir ${hitung.hadir}, Izin ${hitung.izin}, Sakit ${hitung.sakit}, Belum ${hitung.belum}.`
      )
    } catch (e: any) {
      setTampilKonfirmasi(false)
      setError(e.message || 'Gagal menyimpan presensi')
    } finally {
      setLoadingSimpan(false)
    }
  }

  function batal() {
    setDetail([])
    setSudahAda(false)
    setError('')
    setSukses('')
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
    padding: '10px 14px',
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
  const tombolSimpan: CSSProperties = {
    ...tombolUtama,
    background: '#15803d',
  }
  const tombolKedua: CSSProperties = {
    padding: '12px 20px',
    borderRadius: 10,
    border: '1px solid #cbd5e1',
    background: '#fff',
    color: '#475569',
    fontWeight: 800,
    cursor: 'pointer',
  }
  const gridFilter: CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: 14,
  }

  function warnaStatus(status: string) {
    if (status === 'Hadir') return { background: '#dcfce7', color: '#166534', borderColor: '#86efac' }
    if (status === 'Izin') return { background: '#fef9c3', color: '#854d0e', borderColor: '#fde047' }
    if (status === 'Sakit') return { background: '#fee2e2', color: '#991b1b', borderColor: '#fca5a5' }
    return { background: '#f1f5f9', color: '#475569', borderColor: '#cbd5e1' }
  }

  return (
    <main style={{ maxWidth: 1100, margin: '0 auto', padding: 24, color: '#0f172a' }}>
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
          <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Input Presensi Bakti Lingkungan</h1>
          <p style={{ margin: 0, color: '#64748b' }}>
            Pilih tingkat, kamar, dan tugas, klik Load, isi status tiap santri, lalu Simpan.
            {namaAdmin ? ` Petugas: ${namaAdmin}.` : ''}
            {asramaAdmin && asramaAdmin !== 'Semua' ? ` Asrama: ${asramaAdmin}.` : ''}
          </p>
        </div>
        <Link
          href="/bakti-lingkungan/daftar"
          style={{
            padding: '10px 18px',
            borderRadius: 10,
            background: '#0e7490',
            color: '#fff',
            fontWeight: 800,
            textDecoration: 'none',
          }}
        >
          Daftar Bakti Lingkungan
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
        <div style={gridFilter}>
          {daftarAsrama.length > 0 && (
            <div>
              <label style={labelStyle}>Asrama</label>
              <select
                style={inputStyle}
                value={asrama}
                onChange={(e) => gantiAsrama(e.target.value)}
                disabled={loadingOpsi}
              >
                <option value="">-- Pilih Asrama --</option>
                {daftarAsrama.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label style={labelStyle}>Tingkat</label>
            <select
              style={inputStyle}
              value={tingkat}
              onChange={(e) => gantiTingkat(e.target.value)}
              disabled={!asrama || loadingOpsi}
            >
              <option value="">-- Pilih Tingkat --</option>
              {tingkatList.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={labelStyle}>No. Kamar</label>
            <select
              style={inputStyle}
              value={kamar}
              onChange={(e) => {
                setKamar(e.target.value)
                setDetail([])
                setSudahAda(false)
              }}
              disabled={!tingkat || loadingKamar}
            >
              <option value="">{loadingKamar ? 'Memuat kamar...' : '-- Pilih no Kamar --'}</option>
              {kamarList.map((k) => (
                <option key={k.kamar} value={k.kamar}>
                  {k.kamar} ({k.jumlah} santri)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={labelStyle}>Jumlah</label>
            <input style={{ ...inputStyle, background: '#f8fafc' }} value={kamar ? jumlahKamar : ''} readOnly />
          </div>

          <div>
            <label style={labelStyle}>Tugas</label>
            <select
              style={inputStyle}
              value={tugas}
              onChange={(e) => {
                setTugas(e.target.value)
                setDetail([])
                setSudahAda(false)
              }}
              disabled={!asrama || loadingOpsi}
            >
              <option value="">-- Pilih Tugas --</option>
              {tugasList.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={labelStyle}>Tgl Transaksi</label>
            <input
              type="date"
              style={inputStyle}
              value={tanggal}
              onChange={(e) => {
                setTanggal(e.target.value)
                setDetail([])
                setSudahAda(false)
              }}
            />
          </div>
        </div>

        {asrama && !loadingOpsi && tugasList.length === 0 && (
          <p style={{ margin: '14px 0 0', color: '#991b1b' }}>
            Daftar tugas untuk {asrama} masih kosong di TBL_BALING. Isi dulu tugasnya, baru presensi bisa diinput.
          </p>
        )}

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
          <button
            type="button"
            style={{ ...tombolUtama, background: loadingLoad ? '#94a3b8' : '#0b2a4a' }}
            onClick={loadSantri}
            disabled={loadingLoad || !tingkat || !kamar || !tugas}
          >
            {loadingLoad ? 'Memuat...' : 'Load'}
          </button>
          <button type="button" style={tombolKedua} onClick={batal} disabled={!detail.length}>
            Batal
          </button>
        </div>
      </section>

      {detail.length > 0 && (
        <section style={cardStyle}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
              marginBottom: 14,
            }}
          >
            <div>
              <h2 style={{ fontSize: 18, margin: '0 0 4px' }}>
                {tingkat} Kamar {kamar}, {tugas}
              </h2>
              <p style={{ margin: 0, color: '#64748b', fontSize: 14 }}>
                {detail.length} santri. Hadir {hitung.hadir}, Izin {hitung.izin}, Sakit {hitung.sakit},
                Belum {hitung.belum}.{sudahAda ? ' Data lama dimuat untuk dikoreksi.' : ''}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" style={tombolKedua} onClick={() => semuaStatus('Hadir')}>
                Semua Hadir
              </button>
              <button type="button" style={tombolKedua} onClick={() => semuaStatus('-')}>
                Semua Belum
              </button>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', minWidth: 760, borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={thStyle}>No</th>
                  <th style={thStyle}>No. Induk</th>
                  <th style={thStyle}>Nama</th>
                  <th style={thStyle}>Kelas</th>
                  <th style={thStyle}>Status</th>
                  <th style={thStyle}>Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {detail.map((d, i) => (
                  <tr key={`${d.id}-${i}`} style={{ background: i % 2 ? '#f8fafc' : '#fff' }}>
                    <td style={tdStyle}>{i + 1}</td>
                    <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{d.id}</td>
                    <td style={{ ...tdStyle, fontWeight: 700 }}>{d.nama}</td>
                    <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{d.kelas || '-'}</td>
                    <td style={tdStyle}>
                      <select
                        style={{
                          padding: '9px 10px',
                          borderRadius: 8,
                          border: '1px solid',
                          fontWeight: 800,
                          ...warnaStatus(d.status),
                        }}
                        value={d.status}
                        onChange={(e) => ubahBaris(i, 'status', e.target.value)}
                      >
                        {STATUS_LIST.map((s) => (
                          <option key={s} value={s}>
                            {s === '-' ? '- Belum' : s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td style={tdStyle}>
                      <input
                        style={{
                          width: '100%',
                          minWidth: 180,
                          padding: '9px 10px',
                          border: '1px solid #cbd5e1',
                          borderRadius: 8,
                          boxSizing: 'border-box',
                        }}
                        value={d.keterangan}
                        onChange={(e) => ubahBaris(i, 'keterangan', e.target.value)}
                        placeholder="Keterangan"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
            <button
              type="button"
              style={{ ...tombolSimpan, background: loadingSimpan ? '#94a3b8' : '#15803d' }}
              onClick={bukaKonfirmasi}
              disabled={loadingSimpan}
            >
              {loadingSimpan ? 'Menyimpan...' : 'Simpan'}
            </button>
            <button type="button" style={tombolKedua} onClick={batal} disabled={loadingSimpan}>
              Batal
            </button>
          </div>
        </section>
      )}
      {tampilKonfirmasi && (
        <div
          onClick={() => {
            if (!loadingSimpan) setTampilKonfirmasi(false)
          }}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(2, 20, 38, 0.62)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 18,
            zIndex: 9999,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 460,
              background: '#fff',
              borderRadius: 18,
              overflow: 'hidden',
              boxShadow: '0 24px 60px rgba(2, 20, 38, 0.35)',
            }}
          >
            <div style={{ background: '#0b2a4a', color: '#fff', padding: '18px 22px' }}>
              <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 0.6, color: '#f5c451', textTransform: 'uppercase' }}>
                Konfirmasi Simpan
              </div>
              <div style={{ fontSize: 20, fontWeight: 900, marginTop: 4 }}>Simpan presensi ini?</div>
            </div>

            <div style={{ padding: 22 }}>
              <div style={{ fontWeight: 800, fontSize: 16 }}>{tugas}</div>
              <div style={{ color: '#64748b', marginTop: 4 }}>
                {tingkat} Kamar {kamar}, {asrama}
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: 8,
                  marginTop: 18,
                  textAlign: 'center',
                }}
              >
                <div style={{ background: '#dcfce7', borderRadius: 12, padding: '10px 4px' }}>
                  <div style={{ fontSize: 22, fontWeight: 900, color: '#166534' }}>{hitung.hadir}</div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#166534' }}>Hadir</div>
                </div>
                <div style={{ background: '#fef9c3', borderRadius: 12, padding: '10px 4px' }}>
                  <div style={{ fontSize: 22, fontWeight: 900, color: '#854d0e' }}>{hitung.izin}</div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#854d0e' }}>Izin</div>
                </div>
                <div style={{ background: '#fee2e2', borderRadius: 12, padding: '10px 4px' }}>
                  <div style={{ fontSize: 22, fontWeight: 900, color: '#991b1b' }}>{hitung.sakit}</div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#991b1b' }}>Sakit</div>
                </div>
                <div style={{ background: '#f1f5f9', borderRadius: 12, padding: '10px 4px' }}>
                  <div style={{ fontSize: 22, fontWeight: 900, color: '#475569' }}>{hitung.belum}</div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#475569' }}>Belum</div>
                </div>
              </div>

              <p style={{ margin: '16px 0 0', color: '#64748b', fontSize: 14 }}>
                Total {detail.length} santri akan disimpan ke presensi bakti lingkungan.
              </p>

              <div style={{ display: 'flex', gap: 10, marginTop: 22 }}>
                <button
                  type="button"
                  style={{ ...tombolKedua, flex: 1 }}
                  onClick={() => setTampilKonfirmasi(false)}
                  disabled={loadingSimpan}
                >
                  Batal
                </button>
                <button
                  type="button"
                  style={{ ...tombolSimpan, flex: 1, background: loadingSimpan ? '#94a3b8' : '#15803d' }}
                  onClick={simpanFinal}
                  disabled={loadingSimpan}
                >
                  {loadingSimpan ? 'Menyimpan...' : 'Ya, Simpan'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

