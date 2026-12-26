'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { getAdmin } from '@/lib/auth'
import { useAksesMenu } from '@/lib/akses'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'
const PAGE_SIZE = 50

const LABEL_MODUL: Record<string, string> = {
  TBL_SISWA_SAKIT: 'Kesehatan Harian',
  TBL_AJUAN_BEROBAT: 'Ajuan Berobat',
  TBL_SUKET: 'Suket Berobat',
  TBL_DATA_SAKIT: 'Data Sakit',
  TBL_DATA_LOUNDRY: 'Laundry',
  TBL_DATA_BALING: 'Bakti Lingkungan',
  TBL_DAFTAR_PELANGGARAN: 'Catatan Pelajar',
  TBL_REKOM_SISWA: 'Rekom Siswa',
  TBL_REKOM_PENDIDIK: 'Rekom Pendidik',
  TBL_SARPRA_LAPORAN: 'SARPRA',
  TBL_ADMIN: 'User / Admin',
}



function labelModul(tabel: string) {
  const kunci = String(tabel || '').trim().toUpperCase()
  if (LABEL_MODUL[kunci]) return LABEL_MODUL[kunci]
  return kunci
    .replace(/^TBL_/, '')
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (h) => h.toUpperCase())
}

type Baris = {
  IdLogHapus: number
  NoRekom: string
  Id: string
  Nama: string
  TabelAsal: string
  DiHapusOleh: string
  TglHapus: string
  JamHapus: string
  TglHapusDate: string | null
}

type RekapModul = { tabel: string; jumlah: number }
type Ringkasan = { totalFilter: number; totalSemua: number; hariIni: number }

export default function LogHapusPage() {
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [namaAdmin, setNamaAdmin] = useState('')
  const [levelAdmin, setLevelAdmin] = useState('')
  const aksesHalaman = useAksesMenu('UTI_LOG_HAPUS')
  const [targetHapus, setTargetHapus] = useState<Baris | null>(null)
  const [menghapus, setMenghapus] = useState(false)

  const [dari, setDari] = useState('')
  const [sampai, setSampai] = useState('')
  const [tabel, setTabel] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const [data, setData] = useState<Baris[]>([])
  const [total, setTotal] = useState(0)
  const [ringkasan, setRingkasan] = useState<Ringkasan | null>(null)
  const [rekapModul, setRekapModul] = useState<RekapModul[]>([])
  const [daftarTabel, setDaftarTabel] = useState<RekapModul[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const totalHalaman = Math.max(1, Math.ceil(total / PAGE_SIZE))

  useEffect(() => {
    const a: any = getAdmin()
    if (a) {
      setKodeAdmin(
        String(a.KodeAdmin || a.kodeAdmin || a.Kode || a.kode || a.Username || a.username || '').trim()
      )
      setNamaAdmin(String(a.NamaAdmin || a.namaAdmin || '').trim())
      setLevelAdmin(String(a.LevelAdmin || a.levelAdmin || '').trim().toUpperCase())
    }
  }, [])

  useEffect(() => {
    if (kodeAdmin && aksesHalaman === 'boleh') muat(1, { dari: '', sampai: '', tabel: '', search: '' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kodeAdmin, aksesHalaman])

  async function muat(halaman: number, filter = { dari, sampai, tabel, search }) {
    if (!kodeAdmin || aksesHalaman !== 'boleh') return
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({
        kodeAdmin,
        page: String(halaman),
        pageSize: String(PAGE_SIZE),
      })
      if (filter.dari) params.set('dari', filter.dari)
      if (filter.sampai) params.set('sampai', filter.sampai)
      if (filter.tabel) params.set('tabel', filter.tabel)
      if (filter.search.trim()) params.set('search', filter.search.trim())

      const r = await fetch(`${API}/api/log-hapus?${params.toString()}`)
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || hasil.error || 'Gagal memuat log hapus')
      setData(Array.isArray(hasil.data) ? hasil.data : [])
      setTotal(Number(hasil.total || 0))
      setRingkasan(hasil.ringkasan || null)
      setRekapModul(Array.isArray(hasil.rekapModul) ? hasil.rekapModul : [])
      setDaftarTabel(Array.isArray(hasil.daftarTabel) ? hasil.daftarTabel : [])
      setPage(halaman)
    } catch (e: any) {
      setError(e.message || 'Gagal memuat log hapus')
    } finally {
      setLoading(false)
    }
  }

  function reset() {
    setDari('')
    setSampai('')
    setTabel('')
    setSearch('')
    muat(1, { dari: '', sampai: '', tabel: '', search: '' })
  }

  function pilihModul(nilai: string) {
    setTabel(nilai)
    muat(1, { dari, sampai, tabel: nilai, search })
  }

  async function hapusLog() {
    if (!targetHapus || menghapus) return
    setMenghapus(true)
    setError('')
    try {
      const r = await fetch(
        `${API}/api/log-hapus/${targetHapus.IdLogHapus}?kodeAdmin=${encodeURIComponent(kodeAdmin)}`,
        { method: 'DELETE' }
      )
      const hasil = await r.json().catch(() => null)
      if (!r.ok) throw new Error(hasil?.message || hasil?.error || 'Gagal menghapus log')
      setTargetHapus(null)
      // Kalau baris terakhir di halaman ini, mundur satu halaman
      muat(data.length === 1 && page > 1 ? page - 1 : page)
    } catch (e: any) {
      setError(e.message || 'Gagal menghapus log')
      setTargetHapus(null)
    } finally {
      setMenghapus(false)
    }
  }

  const inputStyle: CSSProperties = {
    width: '100%',
    padding: '11px 13px',
    border: '1px solid #cbd5e1',
    borderRadius: 10,
    fontSize: 15,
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
    padding: '11px 12px',
    background: '#0b2a4a',
    color: '#fff',
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
  }
  const tdStyle: CSSProperties = {
    padding: '10px 12px',
    borderBottom: '1px solid #e2e8f0',
    verticalAlign: 'middle',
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
    border: '1px solid #cbd5e1',
    background: '#fff',
    color: '#475569',
    fontWeight: 800,
    cursor: 'pointer',
  }

  const kartuRingkas = [
    { label: 'Total Log', nilai: ringkasan?.totalSemua || 0, warna: '#0b2a4a' },
    { label: 'Sesuai Filter', nilai: ringkasan?.totalFilter || 0, warna: '#0e7490' },
    { label: 'Dihapus Hari Ini', nilai: ringkasan?.hariIni || 0, warna: '#b91c1c' },
    { label: 'Modul Tercatat', nilai: daftarTabel.length, warna: '#a16207' },
  ]

  if (aksesHalaman === 'loading') {
    return (
      <main style={{ maxWidth: 1180, margin: '0 auto', padding: 24, color: '#0f172a' }}>
        <section style={cardStyle}>Memeriksa akses...</section>
      </main>
    )
  }

  if (aksesHalaman === 'tidak') {
    return (
      <main style={{ maxWidth: 1180, margin: '0 auto', padding: 24, color: '#0f172a' }}>
        <section style={cardStyle}>
          <h1 style={{ fontSize: 24, margin: '0 0 8px' }}>Akses Ditolak</h1>
          <p style={{ margin: 0, color: '#64748b' }}>
            Akun kamu belum diberi akses Log Hapus. Minta admin mencentang menu Log Hapus di Akses User.
          </p>
        </section>
      </main>
    )
  }

  return (
    <main style={{ maxWidth: 1180, margin: '0 auto', padding: 24, color: '#0f172a' }}>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Data Log Hapus</h1>
        <p style={{ margin: 0, color: '#64748b' }}>
          Riwayat data yang dihapus dari aplikasi desktop dan web, terbaru di atas.
          Log tidak mencatat asrama, jadi yang tampil semua asrama.
          {namaAdmin ? ` Petugas: ${namaAdmin}.` : ''}
        </p>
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
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: 14,
          }}
        >
          <div>
            <label style={labelStyle}>Dari Tanggal Hapus</label>
            <input type="date" style={inputStyle} value={dari} onChange={(e) => setDari(e.target.value)} />
          </div>
          <div>
            <label style={labelStyle}>Sampai Tanggal Hapus</label>
            <input type="date" style={inputStyle} value={sampai} onChange={(e) => setSampai(e.target.value)} />
          </div>
          <div>
            <label style={labelStyle}>Modul</label>
            <select style={inputStyle} value={tabel} onChange={(e) => setTabel(e.target.value)}>
              <option value="">Semua Modul</option>
              {daftarTabel.map((t) => (
                <option key={t.tabel} value={t.tabel}>
                  {labelModul(t.tabel)} ({t.jumlah})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Cari Nama / ID / Petugas</label>
            <input
              style={inputStyle}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') muat(1)
              }}
              placeholder="Ketik lalu Enter"
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
          <button
            type="button"
            style={{ ...tombolUtama, background: loading ? '#94a3b8' : '#0b2a4a' }}
            onClick={() => muat(1)}
            disabled={loading}
          >
            {loading ? 'Memuat...' : 'Tampilkan'}
          </button>
          <button type="button" style={tombolKedua} onClick={reset} disabled={loading}>
            Reset Filter
          </button>
        </div>
      </section>

      {ringkasan && (
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 12,
            marginBottom: 16,
          }}
        >
          {kartuRingkas.map((k) => (
            <div key={k.label} style={{ ...cardStyle, marginBottom: 0, padding: 16 }}>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 800,
                  letterSpacing: 0.4,
                  color: '#64748b',
                  textTransform: 'uppercase',
                }}
              >
                {k.label}
              </div>
              <div style={{ fontSize: 30, fontWeight: 900, color: k.warna }}>{k.nilai}</div>
            </div>
          ))}
        </section>
      )}

      {rekapModul.length > 0 && (
        <section style={cardStyle}>
          <h2 style={{ fontSize: 18, margin: '0 0 6px' }}>Rekap per Modul</h2>
          <p style={{ margin: '0 0 14px', color: '#64748b', fontSize: 14 }}>
            Sesuai tanggal dan pencarian. Klik modul untuk menyaring tabel ke modul itu,
            klik lagi untuk kembali ke semua modul.
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {rekapModul.map((m) => {
              const aktif = tabel === m.tabel
              return (
                <button
                  key={m.tabel}
                  type="button"
                  onClick={() => pilihModul(aktif ? '' : m.tabel)}
                  style={{
                    padding: '9px 14px',
                    borderRadius: 999,
                    border: aktif ? '1px solid #0b2a4a' : '1px solid #cbd5e1',
                    background: aktif ? '#0b2a4a' : '#f8fafc',
                    color: aktif ? '#fff' : '#334155',
                    fontWeight: 800,
                    cursor: 'pointer',
                    fontSize: 13,
                  }}
                >
                  {labelModul(m.tabel)} · {m.jumlah}
                </button>
              )
            })}
          </div>
        </section>
      )}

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
            <h2 style={{ fontSize: 18, margin: '0 0 4px' }}>Riwayat Hapus</h2>
            <p style={{ margin: 0, color: '#64748b', fontSize: 14 }}>
              {total} baris sesuai filter, diurutkan dari yang paling baru dihapus.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              style={tombolKedua}
              onClick={() => muat(page - 1)}
              disabled={loading || page <= 1}
            >
              Sebelumnya
            </button>
            <span style={{ fontSize: 14, color: '#475569', fontWeight: 700 }}>
              Halaman {page} dari {totalHalaman}
            </span>
            <button
              type="button"
              style={tombolKedua}
              onClick={() => muat(page + 1)}
              disabled={loading || page >= totalHalaman}
            >
              Berikutnya
            </button>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: 920, borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle}>No</th>
                <th style={thStyle}>Tanggal / Jam Hapus</th>
                <th style={thStyle}>Modul</th>
                <th style={thStyle}>Nama / Keterangan</th>
                <th style={thStyle}>No. Transaksi</th>
                <th style={thStyle}>Dihapus Oleh</th>
                {levelAdmin === 'CREATOR' && <th style={thStyle}>Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {data.map((d, i) => (
                <tr key={d.IdLogHapus} style={{ background: i % 2 ? '#f8fafc' : '#fff' }}>
                  <td style={tdStyle}>{(page - 1) * PAGE_SIZE + i + 1}</td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                    <div style={{ fontWeight: 700 }}>{d.TglHapus || '-'}</div>
                    <div style={{ color: '#64748b', fontSize: 12 }}>{d.JamHapus || ''}</div>
                  </td>
                  <td style={tdStyle}>
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '4px 10px',
                        borderRadius: 999,
                        background: '#e0f2fe',
                        color: '#075985',
                        fontSize: 12,
                        fontWeight: 800,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {labelModul(d.TabelAsal)}
                    </span>
                    <div style={{ color: '#94a3b8', fontSize: 11, marginTop: 3 }}>{d.TabelAsal}</div>
                  </td>
                  <td style={tdStyle}>
                    <div style={{ fontWeight: 700 }}>{d.Nama || '-'}</div>
                    {d.Id ? <div style={{ color: '#64748b', fontSize: 12 }}>ID {d.Id}</div> : null}
                  </td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{d.NoRekom || '-'}</td>
                  <td style={tdStyle}>{d.DiHapusOleh || '-'}</td>
                  {levelAdmin === 'CREATOR' && (
                    <td style={tdStyle}>
                      <button
                        type="button"
                        onClick={() => setTargetHapus(d)}
                        style={{
                          padding: '7px 14px',
                          borderRadius: 9,
                          border: '1px solid #fecaca',
                          background: '#fef2f2',
                          color: '#b91c1c',
                          fontWeight: 800,
                          fontSize: 13,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        Hapus
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {!loading && data.length === 0 && (
                <tr>
                  <td style={{ ...tdStyle, color: '#64748b' }} colSpan={6}>
                    Tidak ada log hapus pada filter ini.
                  </td>
                  </tr>
              )}
              {loading && (
                <tr>
                  <td style={{ ...tdStyle, color: '#64748b' }} colSpan={6}>
                    Memuat data...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {targetHapus && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
            zIndex: 60,
          }}
          onClick={() => !menghapus && setTargetHapus(null)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 460,
              background: '#fff',
              borderRadius: 18,
              padding: 24,
              boxShadow: '0 24px 60px rgba(15, 23, 42, 0.35)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ fontSize: 20, margin: '0 0 8px' }}>Hapus Data Log Ini?</h2>
            <p style={{ margin: '0 0 6px', color: '#475569', lineHeight: 1.6 }}>
              <b>{labelModul(targetHapus.TabelAsal)}</b> · {targetHapus.Nama || '-'}
              {targetHapus.Id ? ` (ID ${targetHapus.Id})` : ''}
            </p>
            <p style={{ margin: '0 0 20px', color: '#64748b', fontSize: 14, lineHeight: 1.6 }}>
              Dihapus oleh {targetHapus.DiHapusOleh || '-'} pada {targetHapus.TglHapus || '-'}
              {targetHapus.JamHapus ? ` ${targetHapus.JamHapus}` : ''}.
              Baris log ini hilang permanen dan tidak dicatat lagi.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button
                type="button"
                style={tombolKedua}
                onClick={() => setTargetHapus(null)}
                disabled={menghapus}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={hapusLog}
                disabled={menghapus}
                style={{
                  padding: '11px 18px',
                  borderRadius: 10,
                  border: 'none',
                  background: menghapus ? '#94a3b8' : '#b91c1c',
                  color: '#fff',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {menghapus ? 'Menghapus...' : 'Ya, Hapus Log'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}