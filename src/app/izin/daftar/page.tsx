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
  const [levelAdmin, setLevelAdmin] = useState('')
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
  const [pesanSukses, setPesanSukses] = useState('')
  const [detailId, setDetailId] = useState<number | null>(null)
  const [hapusTarget, setHapusTarget] = useState<Izin | null>(null)
  const [menghapus, setMenghapus] = useState(false)
  const [errorHapus, setErrorHapus] = useState('')

  const totalHalaman = Math.max(1, Math.ceil(total / PAGE_SIZE))

  useEffect(() => {
    const admin: any = getAdmin()
    setKodeAdmin(kodeDariAdmin(admin))
    setLevelAdmin(
      String(admin?.LevelAdmin || admin?.levelAdmin || '').trim().toLowerCase()
    )
  }, [])

  useEffect(() => {
    if (kodeAdmin) muat(1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kodeAdmin])

  async function muat(halaman: number) {
    setLoading(true)
    setError('')
    setPesanSukses('')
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

  function bukaHapus(d: Izin) {
    setErrorHapus('')
    setHapusTarget(d)
  }

  async function hapusIzin() {
    if (!hapusTarget || menghapus) return
    const target = hapusTarget
    const halamanTujuan = data.length === 1 && page > 1 ? page - 1 : page
    setMenghapus(true)
    setErrorHapus('')
    try {
      const r = await fetch(`${API}/api/izin/hapus`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kodeAdmin, idIzin: target.idIzin }),
      })
      const hasil = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(hasil.message || 'Gagal menghapus izin')
      setHapusTarget(null)
      await muat(halamanTujuan)
      setPesanSukses(
        `Izin ${target.noIzin} atas nama ${target.namaGuru} berhasil dihapus permanen.`
      )
    } catch (e: any) {
      setErrorHapus(e.message || 'Gagal menghapus izin')
    } finally {
      setMenghapus(false)
    }
  }

  useEffect(() => {
    if (!hapusTarget) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !menghapus) setHapusTarget(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [hapusTarget, menghapus])

  return (
    <main style={{ maxWidth: 1180, margin: '0 auto', padding: 24, color: '#0f172a' }}>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Daftar Izin</h1>
        <p style={{ margin: 0, color: '#64748b' }}>Semua ajuan izin guru, khusus Creator, Supervisor, dan Administrator.</p>
      </div>

      <PesanError pesan={error} />

      {pesanSukses && (
        <div
          style={{
            background: '#ecfdf5',
            border: '1px solid #a7f3d0',
            color: '#065f46',
            borderRadius: 10,
            padding: '12px 14px',
            marginBottom: 16,
            fontWeight: 700,
          }}
        >
          {pesanSukses}
        </div>
      )}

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
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        style={{ ...tombolKedua, padding: '7px 14px', fontSize: 14 }}
                        onClick={() => setDetailId(d.idIzin)}
                      >
                        Detail
                      </button>
                      {levelAdmin === 'creator' && (
                        <button
                          type="button"
                          style={{
                            ...tombolKedua,
                            padding: '7px 14px',
                            fontSize: 14,
                            color: '#b91c1c',
                            background: '#fef2f2',
                            border: '1px solid #fecaca',
                          }}
                          onClick={() => bukaHapus(d)}
                          disabled={loading || menghapus}
                        >
                          Hapus
                        </button>
                      )}
                    </div>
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

      {hapusTarget && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 50,
          }}
          onClick={() => {
            if (!menghapus) setHapusTarget(null)
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 14,
              maxWidth: 520,
              width: '100%',
              padding: 22,
              boxShadow: '0 20px 50px rgba(15, 23, 42, 0.25)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ fontSize: 20, margin: '0 0 8px', color: '#0f172a' }}>
              Hapus Izin Permanen
            </h2>
            <p style={{ margin: '0 0 14px', color: '#475569', lineHeight: 1.6 }}>
              Periksa data berikut sebelum menghapus.
            </p>

            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: 14,
                display: 'grid',
                gap: 8,
                fontSize: 14,
                color: '#1e293b',
              }}
            >
              <div>
                <strong>{hapusTarget.noIzin}</strong> — {hapusTarget.namaGuru}
              </div>
              <div style={{ color: '#64748b' }}>
                {hapusTarget.kategoriGuru}, {hapusTarget.asrama} kamar {hapusTarget.kamar}
              </div>
              <div>
                Berangkat: {formatWaktu(hapusTarget.tglBerangkat, hapusTarget.jamBerangkat)}
              </div>
              <div>
                Kembali: {formatWaktu(hapusTarget.tglKembali, hapusTarget.jamKembali)}
              </div>
              <div>Tujuan: {hapusTarget.tujuan}</div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <BadgeStatus status={hapusTarget.status} />
                <span>
                  Tahap disetujui {hapusTarget.tahapDisetujui || 0}/{hapusTarget.jumlahTahap || 0}
                </span>
              </div>
            </div>

            <div
              style={{
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#991b1b',
                borderRadius: 10,
                padding: '12px 14px',
                marginTop: 14,
                lineHeight: 1.6,
                fontSize: 14,
              }}
            >
              <strong>Perhatian:</strong> penghapusan ini permanen dan tidak bisa
              dibatalkan. Riwayat tahap ikut terhapus dan pejabat terkait tidak
              diberi pemberitahuan.
              {Number(hapusTarget.tahapDisetujui || 0) > 0 && (
                <>
                  {' '}Izin ini sudah disetujui {hapusTarget.tahapDisetujui} dari{' '}
                  {hapusTarget.jumlahTahap || 0} tahap.
                </>
              )}
              {hapusTarget.status === 'Disetujui' && (
                <>
                  {' '}Angka Rekom di dashboard dan laporan akan berkurang 1.
                </>
              )}
            </div>

            {errorHapus && (
              <div
                style={{
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#b91c1c',
                  borderRadius: 10,
                  padding: '10px 12px',
                  marginTop: 12,
                  fontWeight: 700,
                  fontSize: 14,
                }}
              >
                {errorHapus}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 10,
                flexWrap: 'wrap',
                marginTop: 18,
              }}
            >
              <button
                type="button"
                style={tombolKedua}
                onClick={() => setHapusTarget(null)}
                disabled={menghapus}
              >
                Batal
              </button>
              <button
                type="button"
                style={{
                  padding: '10px 18px',
                  borderRadius: 8,
                  border: '1px solid #b91c1c',
                  background: menghapus ? '#fca5a5' : '#b91c1c',
                  color: '#fff',
                  fontWeight: 800,
                  cursor: menghapus ? 'not-allowed' : 'pointer',
                }}
                onClick={hapusIzin}
                disabled={menghapus}
              >
                {menghapus ? 'Menghapus...' : 'Hapus Permanen'}
              </button>
            </div>
          </div>
        </div>
      )}

      {detailId !== null && (
        <DetailIzinModal idIzin={detailId} kodeAdmin={kodeAdmin} onClose={() => setDetailId(null)} />
      )}
    </main>
  )
}
