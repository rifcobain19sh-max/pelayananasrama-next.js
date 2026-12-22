'use client'

import Link from 'next/link'
import { useEffect, useState, type CSSProperties } from 'react'
import { getAdmin } from '@/lib/auth'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'
const LEVEL_BOLEH_STATUS = ['creator', 'supervisor', 'administrator']
const PAGE_SIZE = 50

type Jenis = { idSarpra: number; jenis: string; jumlahStandar: number | null }
type Kategori = { kategori: string; jenis: Jenis[] }
type Kamar = { kamar: string; jumlah: number }

type Baris = {
  IdLaporan: number
  NoLaporan: string
  TanggalLaporan: string
  Asrama: string
  Tingkat: string
  Kamar: string
  IdSarpra: number
  Kategori: string
  Jenis: string
  Kondisi: string
  Jumlah: number
  Catatan: string | null
  Foto: string | null
  Status: string
  NamaAdminInput: string
  TanggalInput: string
  NamaAdminStatus: string | null
  CatatanStatus: string | null
  TanggalStatus: string | null
}

type Ringkasan = {
  total: number; baru: number; diproses: number; selesai: number
  baik: number; rusakRingan: number; rusakBerat: number; mati: number; hilang: number
}
type RekapKategori = { kategori: string; jumlah: number; belumSelesai: number }

type Filter = {
  dari: string; sampai: string; tingkat: string; kamar: string
  kategori: string; idSarpra: string; kondisi: string; status: string; search: string
}
const FILTER_KOSONG: Filter = {
  dari: '', sampai: '', tingkat: '', kamar: '',
  kategori: '', idSarpra: '', kondisi: '', status: '', search: '',
}

const WARNA_KONDISI: Record<string, { bg: string; teks: string }> = {
  Baik: { bg: '#dcfce7', teks: '#166534' },
  'Rusak Ringan': { bg: '#fef9c3', teks: '#854d0e' },
  'Rusak Berat': { bg: '#ffedd5', teks: '#9a3412' },
  'Mati/Tidak Berfungsi': { bg: '#fee2e2', teks: '#991b1b' },
  Hilang: { bg: '#e0e7ff', teks: '#3730a3' },
}
const WARNA_STATUS: Record<string, { bg: string; teks: string }> = {
  Baru: { bg: '#fee2e2', teks: '#991b1b' },
  Diproses: { bg: '#fef9c3', teks: '#854d0e' },
  Selesai: { bg: '#dcfce7', teks: '#166534' },
}

const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]
function formatTanggal(iso: string) {
  const bagian = String(iso || '').slice(0, 10).split('-')
  if (bagian.length !== 3) return iso || '-'
  return `${Number(bagian[2])} ${NAMA_BULAN[Number(bagian[1]) - 1] || bagian[1]} ${bagian[0]}`
}

export default function DaftarSarpraPage() {
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [namaAdmin, setNamaAdmin] = useState('')
  const [levelAdmin, setLevelAdmin] = useState('')

  const [asrama, setAsrama] = useState('')
  const [daftarAsrama, setDaftarAsrama] = useState<string[]>([])
  const [tingkatList, setTingkatList] = useState<string[]>([])
  const [kategoriList, setKategoriList] = useState<Kategori[]>([])
  const [kondisiList, setKondisiList] = useState<string[]>([])
  const [statusList, setStatusList] = useState<string[]>([])
  const [kamarList, setKamarList] = useState<Kamar[]>([])

  const [filter, setFilter] = useState<Filter>(FILTER_KOSONG)
  const [page, setPage] = useState(1)
  const [data, setData] = useState<Baris[]>([])
  const [total, setTotal] = useState(0)
  const [ringkasan, setRingkasan] = useState<Ringkasan | null>(null)
  const [rekapKategori, setRekapKategori] = useState<RekapKategori[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sukses, setSukses] = useState('')

  const [targetStatus, setTargetStatus] = useState<Baris | null>(null)
  const [statusBaru, setStatusBaru] = useState('')
  const [catatanStatus, setCatatanStatus] = useState('')
  const [targetHapus, setTargetHapus] = useState<Baris | null>(null)
  const [alasanHapus, setAlasanHapus] = useState('')
  const [prosesModal, setProsesModal] = useState(false)

  const bolehStatus = LEVEL_BOLEH_STATUS.includes(levelAdmin)
  const totalHalaman = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const jenisList = kategoriList.find((k) => k.kategori === filter.kategori)?.jenis || []

  useEffect(() => {
    const a: any = getAdmin()
    if (a) {
      setKodeAdmin(
        String(a.KodeAdmin || a.kodeAdmin || a.Kode || a.kode || a.Username || a.username || '').trim()
      )
      setNamaAdmin(String(a.NamaAdmin || a.namaAdmin || '').trim())
      setLevelAdmin(String(a.LevelAdmin || a.levelAdmin || '').trim().toLowerCase())
    }
  }, [])

  useEffect(() => {
    if (kodeAdmin) muatOpsi('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kodeAdmin])

  async function muatOpsi(asramaPilihan: string) {
    setError('')
    try {
      const params = new URLSearchParams({ kodeAdmin })
      if (asramaPilihan) params.set('asrama', asramaPilihan)
      const r = await fetch(`${API}/api/sarpra/filter-options?${params.toString()}`)
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || hasil.error || 'Gagal memuat pilihan filter')
      setDaftarAsrama(Array.isArray(hasil.daftarAsrama) ? hasil.daftarAsrama : [])
      setTingkatList(Array.isArray(hasil.tingkat) ? hasil.tingkat : [])
      setKategoriList(Array.isArray(hasil.kategori) ? hasil.kategori : [])
      setKondisiList(Array.isArray(hasil.kondisi) ? hasil.kondisi : [])
      setStatusList(Array.isArray(hasil.status) ? hasil.status : [])
      const asramaAktif = hasil.asrama || ''
      setAsrama(asramaAktif)
      setFilter(FILTER_KOSONG)
      if (asramaAktif) {
        muatKamar('', asramaAktif)
        muatDaftar(1, asramaAktif, FILTER_KOSONG)
      } else {
        setData([])
        setTotal(0)
        setRingkasan(null)
        setRekapKategori([])
      }
    } catch (e: any) {
      setError(e.message || 'Gagal memuat pilihan filter')
    }
  }

  async function muatKamar(tingkatAktif: string, asramaAktif = asrama) {
    if (!asramaAktif) {
      setKamarList([])
      return
    }
    try {
      const params = new URLSearchParams({ kodeAdmin, asrama: asramaAktif })
      if (tingkatAktif) params.set('tingkat', tingkatAktif)
      const r = await fetch(`${API}/api/sarpra/kamar?${params.toString()}`)
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || hasil.error || 'Gagal memuat kamar')
      setKamarList(Array.isArray(hasil.data) ? hasil.data : [])
    } catch (e: any) {
      setKamarList([])
      setError(e.message || 'Gagal memuat kamar')
    }
  }

  async function muatDaftar(halaman: number, asramaAktif = asrama, filterAktif: Filter = filter) {
    if (!asramaAktif) return
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({
        kodeAdmin,
        asrama: asramaAktif,
        page: String(halaman),
        pageSize: String(PAGE_SIZE),
      })
      if (filterAktif.dari) params.set('dari', filterAktif.dari)
      if (filterAktif.sampai) params.set('sampai', filterAktif.sampai)
      if (filterAktif.tingkat) params.set('tingkat', filterAktif.tingkat)
      if (filterAktif.kamar) params.set('kamar', filterAktif.kamar)
      if (filterAktif.kategori) params.set('kategori', filterAktif.kategori)
      if (filterAktif.idSarpra) params.set('idSarpra', filterAktif.idSarpra)
      if (filterAktif.kondisi) params.set('kondisi', filterAktif.kondisi)
      if (filterAktif.status) params.set('status', filterAktif.status)
      if (filterAktif.search.trim()) params.set('search', filterAktif.search.trim())

      const r = await fetch(`${API}/api/sarpra/laporan?${params.toString()}`)
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || hasil.error || 'Gagal memuat daftar laporan')
      setData(Array.isArray(hasil.data) ? hasil.data : [])
      setTotal(Number(hasil.total || 0))
      setRingkasan(hasil.ringkasan || null)
      setRekapKategori(Array.isArray(hasil.rekapKategori) ? hasil.rekapKategori : [])
      setPage(halaman)
    } catch (e: any) {
      setError(e.message || 'Gagal memuat daftar laporan')
    } finally {
      setLoading(false)
    }
  }

  function ubahFilter(ubah: Partial<Filter>, langsungMuat = false) {
    const baru = { ...filter, ...ubah }
    setFilter(baru)
    if (langsungMuat) muatDaftar(1, asrama, baru)
  }

  function gantiTingkat(nilai: string) {
    ubahFilter({ tingkat: nilai, kamar: '' })
    muatKamar(nilai)
  }

  function resetFilter() {
    setFilter(FILTER_KOSONG)
    muatKamar('')
    muatDaftar(1, asrama, FILTER_KOSONG)
  }

  async function simpanStatus() {
    if (!targetStatus || prosesModal) return
    setProsesModal(true)
    setError('')
    setSukses('')
    try {
      const r = await fetch(`${API}/api/sarpra/laporan/${targetStatus.IdLaporan}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kodeAdmin, status: statusBaru, catatanStatus: catatanStatus.trim() }),
      })
      const hasil = await r.json().catch(() => null)
      if (!r.ok) throw new Error(hasil?.message || hasil?.error || 'Gagal mengubah status')
      setSukses(`Status ${targetStatus.NoLaporan} diubah menjadi ${statusBaru}.`)
      setTargetStatus(null)
      muatDaftar(page)
    } catch (e: any) {
      setError(e.message || 'Gagal mengubah status')
      setTargetStatus(null)
    } finally {
      setProsesModal(false)
    }
  }

  async function hapusLaporan() {
    if (!targetHapus || prosesModal) return
    if (!alasanHapus.trim()) {
      setError('Alasan hapus wajib diisi.')
      return
    }
    setProsesModal(true)
    setError('')
    setSukses('')
    try {
      const r = await fetch(`${API}/api/sarpra/laporan/${targetHapus.IdLaporan}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kodeAdmin, alasan: alasanHapus.trim() }),
      })
      const hasil = await r.json().catch(() => null)
      if (!r.ok) throw new Error(hasil?.message || hasil?.error || 'Gagal menghapus laporan')
      setSukses(`Laporan ${targetHapus.NoLaporan} terhapus dan tercatat di Log Hapus.`)
      setTargetHapus(null)
      setAlasanHapus('')
      muatDaftar(data.length === 1 && page > 1 ? page - 1 : page)
    } catch (e: any) {
      setError(e.message || 'Gagal menghapus laporan')
      setTargetHapus(null)
    } finally {
      setProsesModal(false)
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
    border: '1px solid #cbd5e1',
    background: '#fff',
    color: '#475569',
    fontWeight: 800,
    cursor: 'pointer',
  }

  function badge(teks: string, warna?: { bg: string; teks: string }) {
    const w = warna || { bg: '#f1f5f9', teks: '#334155' }
    return (
      <span
        style={{
          display: 'inline-block',
          padding: '4px 10px',
          borderRadius: 999,
          background: w.bg,
          color: w.teks,
          fontSize: 12,
          fontWeight: 800,
          whiteSpace: 'nowrap',
        }}
      >
        {teks}
      </span>
    )
  }

  const kartuStatus = ringkasan
    ? [
        { label: 'Total Laporan', nilai: ringkasan.total, status: '', warna: '#0b2a4a' },
        { label: 'Baru', nilai: ringkasan.baru, status: 'Baru', warna: '#b91c1c' },
        { label: 'Diproses', nilai: ringkasan.diproses, status: 'Diproses', warna: '#a16207' },
        { label: 'Selesai', nilai: ringkasan.selesai, status: 'Selesai', warna: '#166534' },
      ]
    : []
  const chipKondisi = ringkasan
    ? [
        { label: 'Baik', nilai: ringkasan.baik },
        { label: 'Rusak Ringan', nilai: ringkasan.rusakRingan },
        { label: 'Rusak Berat', nilai: ringkasan.rusakBerat },
        { label: 'Mati/Tidak Berfungsi', nilai: ringkasan.mati },
        { label: 'Hilang', nilai: ringkasan.hilang },
      ]
    : []

  function modalShell(isi: React.ReactNode, tutup: () => void) {
    return (
      <div
        style={{
          position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.55)',
          display: 'grid', placeItems: 'center', padding: 20, zIndex: 60,
        }}
        onClick={() => !prosesModal && tutup()}
      >
        <div
          style={{
            width: '100%', maxWidth: 480, background: '#fff', borderRadius: 18,
            padding: 24, boxShadow: '0 24px 60px rgba(15, 23, 42, 0.35)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {isi}
        </div>
      </div>
    )
  }

  return (
    <main style={{ maxWidth: 1180, margin: '0 auto', padding: 24, color: '#0f172a' }}>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Daftar Laporan SARPRA</h1>
        <p style={{ margin: 0, color: '#64748b' }}>
          Laporan sarana prasarana kamar, terbaru di atas. Tanggal kosong artinya semua tanggal,
          supaya laporan lama yang belum selesai tetap kelihatan.
          {namaAdmin ? ` Petugas: ${namaAdmin}.` : ''}
        </p>
      </div>

      {error && (
        <div style={{ ...cardStyle, background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}>
          {error}
        </div>
      )}
      {sukses && (
        <div style={{ ...cardStyle, background: '#f0fdf4', borderColor: '#bbf7d0', color: '#166534', fontWeight: 700 }}>
          {sukses}
        </div>
      )}

      <section style={cardStyle}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14 }}>
          <div>
            <label style={labelStyle}>Asrama</label>
            {daftarAsrama.length > 0 ? (
              <select style={inputStyle} value={asrama} onChange={(e) => muatOpsi(e.target.value)}>
                <option value="">Pilih Asrama</option>
                {daftarAsrama.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            ) : (
              <input style={{ ...inputStyle, background: '#f1f5f9', fontWeight: 800 }} value={asrama} readOnly />
            )}
          </div>
          <div>
            <label style={labelStyle}>Dari Tanggal</label>
            <input type="date" style={inputStyle} value={filter.dari} onChange={(e) => ubahFilter({ dari: e.target.value })} />
          </div>
          <div>
            <label style={labelStyle}>Sampai Tanggal</label>
            <input type="date" style={inputStyle} value={filter.sampai} onChange={(e) => ubahFilter({ sampai: e.target.value })} />
          </div>
          <div>
            <label style={labelStyle}>Tingkat</label>
            <select style={inputStyle} value={filter.tingkat} onChange={(e) => gantiTingkat(e.target.value)}>
              <option value="">Semua Tingkat</option>
              {tingkatList.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Kamar</label>
            <select style={inputStyle} value={filter.kamar} onChange={(e) => ubahFilter({ kamar: e.target.value })}>
              <option value="">Semua Kamar</option>
              {kamarList.map((k) => (
                <option key={k.kamar} value={k.kamar}>Kamar {k.kamar}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Kategori</label>
            <select
              style={inputStyle}
              value={filter.kategori}
              onChange={(e) => ubahFilter({ kategori: e.target.value, idSarpra: '' })}
            >
              <option value="">Semua Kategori</option>
              {kategoriList.map((k) => (
                <option key={k.kategori} value={k.kategori}>{k.kategori}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Jenis Barang</label>
            <select
              style={inputStyle}
              value={filter.idSarpra}
              onChange={(e) => ubahFilter({ idSarpra: e.target.value })}
              disabled={!filter.kategori}
            >
              <option value="">{filter.kategori ? 'Semua Jenis' : 'Pilih kategori dulu'}</option>
              {jenisList.map((j) => (
                <option key={j.idSarpra} value={j.idSarpra}>{j.jenis}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Kondisi</label>
            <select style={inputStyle} value={filter.kondisi} onChange={(e) => ubahFilter({ kondisi: e.target.value })}>
              <option value="">Semua Kondisi</option>
              {kondisiList.map((k) => (
                <option key={k} value={k}>{k}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Status</label>
            <select style={inputStyle} value={filter.status} onChange={(e) => ubahFilter({ status: e.target.value })}>
              <option value="">Semua Status</option>
              {statusList.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Cari Jenis / Catatan / Petugas</label>
            <input
              style={inputStyle}
              value={filter.search}
              onChange={(e) => ubahFilter({ search: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') muatDaftar(1)
              }}
              placeholder="Ketik lalu Enter"
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
          <button
            type="button"
            style={{ ...tombolUtama, background: loading ? '#94a3b8' : '#0b2a4a' }}
            onClick={() => muatDaftar(1)}
            disabled={loading || !asrama}
          >
            {loading ? 'Memuat...' : 'Tampilkan'}
          </button>
          <button type="button" style={tombolKedua} onClick={resetFilter} disabled={loading}>
            Reset Filter
          </button>
          <Link
            href="/sarpra/input"
            style={{
              padding: '11px 18px', borderRadius: 10, border: '1px solid #0b2a4a',
              background: '#fff', color: '#0b2a4a', fontWeight: 800, textDecoration: 'none',
            }}
          >
            + Input Laporan
          </Link>
        </div>
      </section>

      {ringkasan && (
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 16 }}>
          {kartuStatus.map((k) => {
            const aktif = filter.status === k.status
            return (
              <button
                key={k.label}
                type="button"
                onClick={() => ubahFilter({ status: aktif ? '' : k.status }, true)}
                style={{
                  ...cardStyle, marginBottom: 0, padding: 16, textAlign: 'left', cursor: 'pointer',
                  borderColor: aktif ? k.warna : '#e2e8f0', borderWidth: aktif ? 2 : 1,
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 0.4, color: '#64748b', textTransform: 'uppercase' }}>
                  {k.label}
                </div>
                <div style={{ fontSize: 30, fontWeight: 900, color: k.warna }}>{k.nilai}</div>
              </button>
            )
          })}
        </section>
      )}

      {ringkasan && (
        <section style={cardStyle}>
          <h2 style={{ fontSize: 18, margin: '0 0 6px' }}>Rekap Kondisi dan Kategori</h2>
          <p style={{ margin: '0 0 14px', color: '#64748b', fontSize: 14 }}>
            Sesuai filter selain kondisi dan status. Klik untuk menyaring, klik lagi untuk melepas.
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
            {chipKondisi.map((c) => {
              const aktif = filter.kondisi === c.label
              const warna = WARNA_KONDISI[c.label]
              return (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => ubahFilter({ kondisi: aktif ? '' : c.label }, true)}
                  style={{
                    padding: '9px 14px', borderRadius: 999,
                    border: `2px solid ${aktif ? warna.teks : 'transparent'}`,
                    background: warna.bg, color: warna.teks,
                    fontWeight: 800, cursor: 'pointer', fontSize: 13,
                  }}
                >
                  {c.label} · {c.nilai}
                </button>
              )
            })}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {rekapKategori.map((r) => {
              const aktif = filter.kategori === r.kategori
              return (
                <button
                  key={r.kategori}
                  type="button"
                  onClick={() => ubahFilter({ kategori: aktif ? '' : r.kategori, idSarpra: '' }, true)}
                  style={{
                    padding: '9px 14px', borderRadius: 999,
                    border: aktif ? '1px solid #0b2a4a' : '1px solid #cbd5e1',
                    background: aktif ? '#0b2a4a' : '#f8fafc',
                    color: aktif ? '#fff' : '#334155',
                    fontWeight: 800, cursor: 'pointer', fontSize: 13,
                  }}
                >
                  {r.kategori} · {r.jumlah} laporan, {r.belumSelesai} belum selesai
                </button>
              )
            })}
          </div>
        </section>
      )}

      <section style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
          <div>
            <h2 style={{ fontSize: 18, margin: '0 0 4px' }}>Data Laporan</h2>
            <p style={{ margin: 0, color: '#64748b', fontSize: 14 }}>
              {asrama ? `${total} laporan sesuai filter di ${asrama}.` : 'Pilih asrama dulu untuk menampilkan data.'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button type="button" style={tombolKedua} onClick={() => muatDaftar(page - 1)} disabled={loading || page <= 1}>
              Sebelumnya
            </button>
            <span style={{ fontSize: 14, color: '#475569', fontWeight: 700 }}>
              Halaman {page} dari {totalHalaman}
            </span>
            <button type="button" style={tombolKedua} onClick={() => muatDaftar(page + 1)} disabled={loading || page >= totalHalaman}>
              Berikutnya
            </button>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: 1020, borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle}>No</th>
                <th style={thStyle}>Tanggal / No. Laporan</th>
                <th style={thStyle}>Lokasi</th>
                <th style={thStyle}>Kategori / Jenis</th>
                <th style={thStyle}>Kondisi</th>
                <th style={thStyle}>Catatan / Foto</th>
                <th style={thStyle}>Pelapor</th>
                <th style={thStyle}>Status</th>
                {bolehStatus && <th style={thStyle}>Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {data.map((d, i) => (
                <tr key={d.IdLaporan} style={{ background: i % 2 ? '#f8fafc' : '#fff' }}>
                  <td style={tdStyle}>{(page - 1) * PAGE_SIZE + i + 1}</td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                    <div style={{ fontWeight: 700 }}>{formatTanggal(d.TanggalLaporan)}</div>
                    <div style={{ color: '#64748b', fontSize: 12 }}>{d.NoLaporan || '-'}</div>
                  </td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                    <div style={{ fontWeight: 700 }}>Kamar {d.Kamar}</div>
                    <div style={{ color: '#64748b', fontSize: 12 }}>{d.Tingkat}</div>
                  </td>
                  <td style={tdStyle}>
                    <div style={{ fontWeight: 700 }}>{d.Jenis} <span style={{ color: '#64748b' }}>x{d.Jumlah}</span></div>
                    <div style={{ color: '#64748b', fontSize: 12 }}>{d.Kategori}</div>
                  </td>
                  <td style={tdStyle}>{badge(d.Kondisi, WARNA_KONDISI[d.Kondisi])}</td>
                  <td style={{ ...tdStyle, minWidth: 180 }}>
                    <div>{d.Catatan || '-'}</div>
                    {d.Foto && (
                      <a href={`${API}/${d.Foto}`} target="_blank" rel="noreferrer">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`${API}/${d.Foto}`}
                          alt={`Foto ${d.Jenis}`}
                          style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 9, marginTop: 7, border: '1px solid #e2e8f0' }}
                        />
                      </a>
                    )}
                  </td>
                  <td style={tdStyle}>
                    <div style={{ fontWeight: 700 }}>{d.NamaAdminInput || '-'}</div>
                    <div style={{ color: '#64748b', fontSize: 12 }}>{d.TanggalInput || ''}</div>
                  </td>
                  <td style={tdStyle}>
                    {badge(d.Status, WARNA_STATUS[d.Status])}
                    {d.NamaAdminStatus && (
                      <div style={{ color: '#64748b', fontSize: 12, marginTop: 5 }}>
                        {d.NamaAdminStatus}
                        {d.TanggalStatus ? ` · ${d.TanggalStatus}` : ''}
                        {d.CatatanStatus ? <div>{d.CatatanStatus}</div> : null}
                      </div>
                    )}
                  </td>
                  {bolehStatus && (
                    <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        onClick={() => {
                          setTargetStatus(d)
                          setStatusBaru(d.Status)
                          setCatatanStatus(d.CatatanStatus || '')
                        }}
                        style={{
                          padding: '8px 12px', borderRadius: 8, border: '1px solid #bfdbfe',
                          background: '#eff6ff', color: '#1d4ed8', fontWeight: 800,
                          cursor: 'pointer', marginRight: 7,
                        }}
                      >
                        Ubah Status
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTargetHapus(d)
                          setAlasanHapus('')
                        }}
                        style={{
                          padding: '8px 12px', borderRadius: 8, border: '1px solid #fecaca',
                          background: '#fef2f2', color: '#991b1b', fontWeight: 800, cursor: 'pointer',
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
                  <td style={{ ...tdStyle, color: '#64748b' }} colSpan={bolehStatus ? 9 : 8}>
                    {asrama ? 'Tidak ada laporan SARPRA pada filter ini.' : 'Pilih asrama dulu untuk menampilkan data.'}
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td style={{ ...tdStyle, color: '#64748b' }} colSpan={bolehStatus ? 9 : 8}>
                    Memuat data...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {targetStatus && modalShell(
        <>
          <h2 style={{ fontSize: 20, margin: '0 0 8px' }}>Ubah Status Laporan</h2>
          <p style={{ margin: '0 0 16px', color: '#475569', lineHeight: 1.6 }}>
            <b>{targetStatus.NoLaporan}</b> · {targetStatus.Kategori} - {targetStatus.Jenis} x{targetStatus.Jumlah}
            <br />
            {targetStatus.Asrama} {targetStatus.Tingkat} Kamar {targetStatus.Kamar}, kondisi {targetStatus.Kondisi}.
          </p>
          <label style={labelStyle}>Status Baru</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
            {statusList.map((s) => {
              const warna = WARNA_STATUS[s]
              const aktif = statusBaru === s
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatusBaru(s)}
                  style={{
                    padding: '10px 16px', borderRadius: 999,
                    border: `2px solid ${aktif ? warna.teks : 'transparent'}`,
                    background: warna.bg, color: warna.teks,
                    fontWeight: 800, cursor: 'pointer',
                    opacity: statusBaru && !aktif ? 0.55 : 1,
                  }}
                >
                  {s}
                </button>
              )
            })}
          </div>
          <label style={labelStyle}>Catatan Tindak Lanjut</label>
          <textarea
            style={{ ...inputStyle, minHeight: 80, resize: 'vertical' }}
            value={catatanStatus}
            onChange={(e) => setCatatanStatus(e.target.value)}
            placeholder="Misal: sudah diteruskan ke bagian sarana, menunggu lampu pengganti"
            maxLength={500}
          />
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap', marginTop: 20 }}>
            <button type="button" style={tombolKedua} onClick={() => setTargetStatus(null)} disabled={prosesModal}>
              Batal
            </button>
            <button
              type="button"
              style={{ ...tombolUtama, background: prosesModal ? '#94a3b8' : '#0b2a4a' }}
              onClick={simpanStatus}
              disabled={prosesModal}
            >
              {prosesModal ? 'Menyimpan...' : 'Simpan Status'}
            </button>
          </div>
        </>,
        () => setTargetStatus(null)
      )}

      {targetHapus && modalShell(
        <>
          <h2 style={{ fontSize: 20, margin: '0 0 8px' }}>Hapus Laporan Ini?</h2>
          <p style={{ margin: '0 0 16px', color: '#475569', lineHeight: 1.6 }}>
            <b>{targetHapus.NoLaporan}</b> · {targetHapus.Kategori} - {targetHapus.Jenis} x{targetHapus.Jumlah}
            <br />
            {targetHapus.Asrama} {targetHapus.Tingkat} Kamar {targetHapus.Kamar}, kondisi {targetHapus.Kondisi}.
            Laporan hilang permanen dan tercatat di Log Hapus.
          </p>
          <label style={labelStyle}>Alasan Hapus</label>
          <textarea
            style={{ ...inputStyle, minHeight: 80, resize: 'vertical' }}
            value={alasanHapus}
            onChange={(e) => setAlasanHapus(e.target.value)}
            placeholder="Misal: laporan dobel dengan SRP-000123"
            maxLength={300}
          />
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap', marginTop: 20 }}>
            <button type="button" style={tombolKedua} onClick={() => setTargetHapus(null)} disabled={prosesModal}>
              Batal
            </button>
            <button
              type="button"
              onClick={hapusLaporan}
              disabled={prosesModal}
              style={{
                padding: '11px 18px', borderRadius: 10, border: 'none',
                background: prosesModal ? '#94a3b8' : '#b91c1c',
                color: '#fff', fontWeight: 800, cursor: 'pointer',
              }}
            >
              {prosesModal ? 'Menghapus...' : 'Ya, Hapus Laporan'}
            </button>
          </div>
        </>,
        () => setTargetHapus(null)
      )}
    </main>
  )
}
