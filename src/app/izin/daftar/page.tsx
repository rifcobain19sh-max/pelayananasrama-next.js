'use client'

import { useEffect, useState } from 'react'
import { getAdmin } from '@/lib/auth'
import {
  API,
  ASRAMA_LIST,
  BadgeStatus,
  DetailIzinModal,
  KATEGORI_LIST,
  PesanError,
  STATUS_IZIN_LIST,
  cardStyle,
  formatWaktu,
  hariIni,
  inputStyle,
  kodeDariAdmin,
  labelStyle,
  tanggalLalu,
  tdStyle,
  thStyle,
  tombolKedua,
  tombolUtama,
  type Izin,
} from '@/lib/izin'

const PAGE_SIZE = 50

export default function DaftarIzinPage() {
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [status, setStatus] = useState('')
  const [asrama, setAsrama] = useState('')
  const [kategori, setKategori] = useState('')
  const [dari, setDari] = useState(tanggalLalu(30))
  const [sampai, setSampai] = useState(hariIni())
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const [data, setData] = useState<Izin[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [detailId, setDetailId] = useState<number | null>(null)

  const totalHalaman = Math.max(1, Math.ceil(total / PAGE_SIZE))

  useEffect(() => {
    setKodeAdmin(kodeDariAdmin(getAdmin()))
  }, [])

  useEffect(() => {
    if (kodeAdmin) muat(1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kodeAdmin])

  async function muat(halaman: number) {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({
        kodeAdmin,
        dari,
        sampai,
        page: String(halaman),
        pageSize: String(PAGE_SIZE),
      })
      if (status) params.set('status', status)
      if (asrama) params.set('asrama', asrama)
      if (kategori) params.set('kategori', kategori)
      if (search.trim()) params.set('search', search.trim())
      const r = await fetch(`${API}/api/izin/daftar?${params.toString()}`)
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || 'Gagal memuat daftar izin')
      setData(Array.isArray(hasil.data) ? hasil.data : [])
      setTotal(Number(hasil.total || 0))
      setPage(halaman)
    } catch (e: any) {
      setError(e.message || 'Gagal memuat daftar izin')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main style={{ maxWidth: 1180, margin: '0 auto', padding: 24, color: '#0f172a' }}>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Daftar Izin</h1>
        <p style={{ margin: 0, color: '#64748b' }}>Semua ajuan izin guru, khusus Creator, Supervisor, dan Administrator.</p>
      </div>

      <PesanError pesan={error} />

      <section style={cardStyle}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 14,
          }}
        >
          <div>
            <label style={labelStyle}>Dari Tanggal Ajuan</label>
            <input type="date" style={inputStyle} value={dari} onChange={(e) => setDari(e.target.value)} />
          </div>
          <div>
            <label style={labelStyle}>Sampai Tanggal Ajuan</label>
            <input type="date" style={inputStyle} value={sampai} onChange={(e) => setSampai(e.target.value)} />
          </div>
          <div>
            <label style={labelStyle}>Status</label>
            <select style={inputStyle} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Semua Status</option>
              {STATUS_IZIN_LIST.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Asrama</label>
            <select style={inputStyle} value={asrama} onChange={(e) => setAsrama(e.target.value)}>
              <option value="">Semua Asrama</option>
              {ASRAMA_LIST.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Kategori Guru</label>
            <select style={inputStyle} value={kategori} onChange={(e) => setKategori(e.target.value)}>
              <option value="">Semua Kategori</option>
              {KATEGORI_LIST.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Cari Nama / No Izin / ID</label>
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
        </div>
      </section>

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
          <h2 style={{ fontSize: 18, margin: 0 }}>Data Izin ({total})</h2>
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
          <table style={{ width: '100%', minWidth: 1120, borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle}>No Izin</th>
                <th style={thStyle}>Nama Guru</th>
                <th style={thStyle}>Berangkat</th>
                <th style={thStyle}>Kembali</th>
                <th style={thStyle}>Tujuan</th>
                <th style={thStyle}>Status</th>
                <th style={thStyle}>Tahap</th>
                <th style={thStyle}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.idIzin}>
                  <td style={{ ...tdStyle, fontWeight: 800, whiteSpace: 'nowrap' }}>{d.noIzin}</td>
                  <td style={tdStyle}>
                    <strong>{d.namaGuru}</strong>
                    <div style={{ color: '#64748b', fontSize: 13 }}>
                      {d.kategoriGuru}, {d.asrama} kamar {d.kamar}
                    </div>
                  </td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{formatWaktu(d.tglBerangkat, d.jamBerangkat)}</td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{formatWaktu(d.tglKembali, d.jamKembali)}</td>
                  <td style={tdStyle}>{d.tujuan}</td>
                  <td style={tdStyle}>
                    <BadgeStatus status={d.status} />
                  </td>
                  <td style={tdStyle}>
                    {d.tahapDisetujui || 0}/{d.jumlahTahap || 0}
                    {d.status === 'Menunggu Persetujuan' && d.keteranganTahapAktif
                      ? `, menunggu ${d.keteranganTahapAktif}`
                      : ''}
                  </td>
                  <td style={tdStyle}>
                    <button
                      type="button"
                      style={{ ...tombolKedua, padding: '7px 14px', fontSize: 14 }}
                      onClick={() => setDetailId(d.idIzin)}
                    >
                      Detail
                    </button>
                  </td>
                </tr>
              ))}
              {!loading && data.length === 0 && (
                <tr>
                  <td style={{ ...tdStyle, color: '#64748b' }} colSpan={8}>
                    Tidak ada data izin pada filter ini.
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td style={{ ...tdStyle, color: '#64748b' }} colSpan={8}>
                    Memuat data...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {detailId !== null && (
        <DetailIzinModal idIzin={detailId} kodeAdmin={kodeAdmin} onClose={() => setDetailId(null)} />
      )}
    </main>
  )
}
