'use client'

import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { getAdmin } from '@/lib/auth'
import { useAksesMenu } from '@/lib/akses'
import Toast, { type ToastData } from '@/components/Toast'

const API = process.env.NEXT_PUBLIC_API_URL || ''

const ASRAMA_OPTIONS = ['Persahabatan', 'Al Madani', 'Al Musthafa', 'Al Fajr', 'Al Nur']
const TINGKAT_OPTIONS = Array.from({ length: 12 }, (_, i) => `Kelas ${String(i + 1).padStart(2, '0')}`)
const TAHUN_OPTIONS = Array.from({ length: 8 }, (_, i) => 2024 + i)

const STATUS_OPTIONS = [
  { nilai: '', label: 'Semua Status' },
  { nilai: 'bisa-dipakai', label: 'Bisa Dipakai' },
  { nilai: 'tepat-cadangan', label: 'Tepat Cadangan' },
  { nilai: 'belum-cukup', label: 'Belum Cukup' },
  { nilai: 'kosong-minus', label: 'Kosong / Minus' },
  { nilai: 'cadangan-belum-diatur', label: 'Cadangan Belum Diatur' },
]

const SORT_OPTIONS = [
  { nilai: 'bisaDipakai', label: 'Bisa Dipakai Terbesar' },
  { nilai: 'saldoAkhir', label: 'Saldo Akhir Terbesar' },
  { nilai: 'saldoAwal', label: 'Saldo Awal Terbesar' },
  { nilai: 'setoran', label: 'Setoran Terbesar' },
  { nilai: 'pengambilan', label: 'Pengambilan Terbesar' },
  { nilai: 'nama', label: 'Nama A-Z' },
  { nilai: 'asrama', label: 'Asrama / Tingkat / Rombel' },
]

type PelajarRow = {
  noinduk: string
  nama: string
  gender: string | null
  asrama: string
  tingkat: string
  kelas: string | null
  kamar: string | null
  asal: string | null
  urlFoto: string | null
  sumber: string
  saldoAwal: number
  setoran: number
  pengambilan: number
  saldoAkhir: number
  cadangan: number | null
  bisaDipakai: number | null
  statusKode: string
  statusSaldo: string
  jumlahTransaksiPeriode: number
  transaksiTerakhir: string | null
}

type Ringkasan = {
  jumlahPelajar: number
  totalSaldoAwal: number
  totalSetoran: number
  totalPengambilan: number
  totalSaldoAkhir: number
  totalCadanganTertahan: number
  totalBisaDipakai: number
  jumlahBisaDipakai: number
  jumlahTepatCadangan: number
  jumlahBelumCukup: number
  jumlahKosongMinus: number
  jumlahCadanganBelumDiatur: number
}

type LaporanResponse = {
  tahun: number
  semester: number
  periode: { mulai: string; selesai: string }
  sumberSaldoAwal: string
  ringkasan: Ringkasan
  pagination: { page: number; pageSize: number; totalData: number; totalHalaman: number }
  data: PelajarRow[]
}

type SnapshotStatus = {
  tahun: number
  cutoff: string
  status: string
  jumlah: number
  jumlahDraft: number
  jumlahFinal: number
  totalSetoran: number
  totalPengambilan: number
  totalSaldoAkhir: number
  dibuatPada: string | null
  dikunciPada: string | null
}

type MutasiRow = {
  id: string
  jenis: string
  tanggal: string
  nominal: number
  keterangan: string | null
  petugas: string | null
}

type Konfirmasi = {
  judul: string
  pesan: string
  labelTombol: string
  warnaTombol: string
  aksi: () => Promise<void>
}

function formatRupiah(nilai: number | null | undefined) {
  if (nilai === null || nilai === undefined) return '-'
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(nilai) || 0)
}

function formatAngka(nilai: number | null | undefined) {
  return new Intl.NumberFormat('id-ID').format(Number(nilai) || 0)
}

function formatTanggal(iso: string | null | undefined) {
  if (!iso) return '-'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

function formatTanggalWaktu(iso: string | null | undefined) {
  if (!iso) return '-'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

function formatPeriode(periode?: { mulai: string; selesai: string }) {
  if (!periode) return '-'
  const mulai = new Date(`${periode.mulai}T00:00:00`)
  const selesai = new Date(`${periode.selesai}T00:00:00`)
  selesai.setDate(selesai.getDate() - 1)
  const opsi: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }
  return `${mulai.toLocaleDateString('id-ID', opsi)} - ${selesai.toLocaleDateString('id-ID', opsi)}`
}

function gayaStatus(kode: string): CSSProperties {
  if (kode === 'bisa-dipakai') return { background: '#DCFCE7', color: '#166534' }
  if (kode === 'tepat-cadangan') return { background: '#FEF3C7', color: '#92400E' }
  if (kode === 'belum-cukup') return { background: '#FFEDD5', color: '#9A3412' }
  if (kode === 'kosong-minus') return { background: '#FEE2E2', color: '#991B1B' }
  return { background: '#E2E8F0', color: '#475569' }
}

function FotoPelajar({ row }: { row: PelajarRow }) {
  const [gagal, setGagal] = useState(false)
  const path = String(row.urlFoto || '').trim()
  const src = !path
    ? ''
    : path.startsWith('http://') || path.startsWith('https://')
      ? path
      : `${API}/${path.replace(/^\/+/, '')}`

  useEffect(() => { setGagal(false) }, [src])

  if (!src || gagal) {
    const inisial = row.nama.split(/\s+/).filter(Boolean).slice(0, 2).map((k) => k[0]).join('').toUpperCase()
    return (
      <div style={{
        width: 42, height: 42, flex: '0 0 42px', display: 'grid', placeItems: 'center',
        borderRadius: 10, background: '#E0F2F2', color: '#0B6B6B', fontWeight: 800, fontSize: 13,
      }}>
        {inisial || '?'}
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={row.nama}
      onError={() => setGagal(true)}
      style={{ width: 42, height: 42, flex: '0 0 42px', objectFit: 'cover', borderRadius: 10, background: '#F1F5F9' }}
    />
  )
}

export default function LaporanTabungan() {
  const sekarang = new Date()
  const [tahun, setTahun] = useState(sekarang.getFullYear())
  const [semester, setSemester] = useState(sekarang.getMonth() < 6 ? 1 : 2)
  const [tahunSnapshot, setTahunSnapshot] = useState(
    sekarang.getMonth() < 6 ? sekarang.getFullYear() - 1 : sekarang.getFullYear()
  )

  const [kodeAdmin, setKodeAdmin] = useState('')
  const [levelLogin, setLevelLogin] = useState('')
  const [asramaLogin, setAsramaLogin] = useState('')
  const [adminSiap, setAdminSiap] = useState(false)

  const [filterAsrama, setFilterAsrama] = useState('')
  const [filterTingkat, setFilterTingkat] = useState('')
  const [kelasInput, setKelasInput] = useState('')
  const [kelas, setKelas] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusSaldo, setStatusSaldo] = useState('')
  const [sort, setSort] = useState('bisaDipakai')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)

  const [data, setData] = useState<LaporanResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState<ToastData | null>(null)
  const [exporting, setExporting] = useState(false)

  const [snapshot, setSnapshot] = useState<SnapshotStatus | null>(null)
  const [loadingSnapshot, setLoadingSnapshot] = useState(false)
  const [prosesSnapshot, setProsesSnapshot] = useState(false)
  const [konfirmasi, setKonfirmasi] = useState<Konfirmasi | null>(null)

  const [mutasiRow, setMutasiRow] = useState<PelajarRow | null>(null)
  const [mutasi, setMutasi] = useState<MutasiRow[]>([])
  const [loadingMutasi, setLoadingMutasi] = useState(false)
  const [errorMutasi, setErrorMutasi] = useState('')

  const aksesHalaman = useAksesMenu('LAPORAN_TABUNGAN')
  const canAccess = aksesHalaman === 'boleh'
  const isCreator = levelLogin.toUpperCase() === 'CREATOR'
  const asramaTerkunci = !isCreator && !!asramaLogin && asramaLogin !== 'Semua'

  function tampilToast(tipe: 'sukses' | 'error', pesan: string) {
    setToast({ id: Date.now(), tipe, pesan })
  }

  useEffect(() => {
    const a: any = getAdmin()
    if (a) {
      setKodeAdmin(a.KodeAdmin || a.Username || '')
      setLevelLogin(a.LevelAdmin || '')
      const asrama = String(a.AsramaAdmin || '').replace(/-/g, ' ')
      setAsramaLogin(asrama)
      if (String(a.LevelAdmin || '').toUpperCase() !== 'CREATOR' && asrama && asrama !== 'Semua') {
        setFilterAsrama(asrama)
      }
    }
    setAdminSiap(true)
  }, [])

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim())
      setKelas(kelasInput.trim())
      setPage(1)
    }, 400)
    return () => clearTimeout(t)
  }, [searchInput, kelasInput])

  const buatParams = useCallback((halaman: number, ukuran: number) => {
    const params = new URLSearchParams({
      kodeAdmin,
      tahun: String(tahun),
      semester: String(semester),
      sort,
      page: String(halaman),
      pageSize: String(ukuran),
    })
    if (filterAsrama) params.set('asrama', filterAsrama)
    if (filterTingkat) params.set('tingkat', filterTingkat)
    if (kelas) params.set('kelas', kelas)
    if (search) params.set('search', search)
    if (statusSaldo) params.set('statusSaldo', statusSaldo)
    return params
  }, [kodeAdmin, tahun, semester, sort, filterAsrama, filterTingkat, kelas, search, statusSaldo])

  const loadLaporan = useCallback(async () => {
    if (!kodeAdmin || !canAccess) return
    setLoading(true)
    setError('')
    try {
      const r = await fetch(`${API}/api/tabungan/laporan?${buatParams(page, pageSize).toString()}`)
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error || d.message || 'Gagal memuat laporan tabungan')
      setData(d)
      if (d.pagination && page > d.pagination.totalHalaman) setPage(d.pagination.totalHalaman)
    } catch (e: any) {
      setData(null)
      setError(e.message || 'Gagal memuat laporan tabungan')
    }
    setLoading(false)
  }, [kodeAdmin, canAccess, buatParams, page, pageSize])

  useEffect(() => { loadLaporan() }, [loadLaporan])

  const loadSnapshot = useCallback(async () => {
    if (!kodeAdmin || !canAccess) return
    setLoadingSnapshot(true)
    try {
      const params = new URLSearchParams({ kodeAdmin, tahun: String(tahunSnapshot) })
      const r = await fetch(`${API}/api/tabungan/snapshot?${params.toString()}`)
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error || d.message || 'Gagal memuat status snapshot')
      setSnapshot(d)
    } catch {
      setSnapshot(null)
    }
    setLoadingSnapshot(false)
  }, [kodeAdmin, canAccess, tahunSnapshot])

  useEffect(() => { loadSnapshot() }, [loadSnapshot])

  async function jalankanSnapshot(jenis: 'generate' | 'kunci') {
    setProsesSnapshot(true)
    try {
      const r = await fetch(`${API}/api/tabungan/snapshot/${jenis}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kodeAdmin, tahun: tahunSnapshot }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error || d.message || 'Gagal memproses snapshot')
      tampilToast('sukses', d.message || (jenis === 'generate'
        ? `Draft snapshot ${tahunSnapshot} berhasil dibuat.`
        : `Snapshot ${tahunSnapshot} berhasil dikunci Final.`))
      setKonfirmasi(null)
      await loadSnapshot()
      await loadLaporan()
    } catch (e: any) {
      tampilToast('error', e.message || 'Gagal memproses snapshot')
    }
    setProsesSnapshot(false)
  }

  async function bukaMutasi(row: PelajarRow) {
    setMutasiRow(row)
    setMutasi([])
    setErrorMutasi('')
    setLoadingMutasi(true)
    try {
      const params = new URLSearchParams({ kodeAdmin, limit: '50' })
      const r = await fetch(`${API}/api/tabungan/mutasi/${encodeURIComponent(row.noinduk)}?${params.toString()}`)
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error || d.message || 'Gagal memuat mutasi')
      setMutasi(Array.isArray(d.data) ? d.data : [])
    } catch (e: any) {
      setErrorMutasi(e.message || 'Gagal memuat mutasi')
    }
    setLoadingMutasi(false)
  }

  async function exportExcel() {
    if (!kodeAdmin || exporting) return
    setExporting(true)
    try {
      const r = await fetch(`${API}/api/tabungan/laporan?${buatParams(1, 5000).toString()}`)
      const d: LaporanResponse = await r.json().catch(() => ({} as LaporanResponse))
      if (!r.ok) throw new Error((d as any).error || 'Gagal mengambil data ekspor')

      const XLSX = await import('xlsx')
      const baris: any[][] = [
        [`Laporan Tabungan ${d.tahun} Semester ${d.semester}`],
        [`Periode: ${formatPeriode(d.periode)}`],
        [`Sumber saldo awal: ${d.sumberSaldoAwal}`],
        [`Filter asrama: ${filterAsrama || 'Semua'} | Tingkat: ${filterTingkat || 'Semua'} | Rombel: ${kelas || 'Semua'} | Status: ${STATUS_OPTIONS.find((s) => s.nilai === statusSaldo)?.label || 'Semua'}`],
        [],
        ['No Induk', 'Nama', 'Gender', 'Asrama', 'Tingkat', 'Rombel', 'Kamar', 'Asal',
          'Saldo Awal', 'Setoran', 'Pengambilan', 'Saldo Akhir', 'Cadangan', 'Bisa Dipakai',
          'Status', 'Jumlah Transaksi Periode', 'Transaksi Terakhir'],
        ...d.data.map((row) => [
          row.noinduk, row.nama, row.gender || '', row.asrama, row.tingkat, row.kelas || '',
          row.kamar || '', row.asal || '', row.saldoAwal, row.setoran, row.pengambilan,
          row.saldoAkhir, row.cadangan, row.bisaDipakai, row.statusSaldo,
          row.jumlahTransaksiPeriode, row.transaksiTerakhir ? formatTanggalWaktu(row.transaksiTerakhir) : '',
        ]),
        [],
        ['TOTAL', '', '', '', '', '', '', '', d.ringkasan.totalSaldoAwal, d.ringkasan.totalSetoran,
          d.ringkasan.totalPengambilan, d.ringkasan.totalSaldoAkhir, d.ringkasan.totalCadanganTertahan,
          d.ringkasan.totalBisaDipakai, `${formatAngka(d.ringkasan.jumlahPelajar)} pelajar`, '', ''],
      ]

      const ws = XLSX.utils.aoa_to_sheet(baris)
      ws['!cols'] = [
        { wch: 14 }, { wch: 30 }, { wch: 12 }, { wch: 16 }, { wch: 11 }, { wch: 11 },
        { wch: 9 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 16 },
        { wch: 16 }, { wch: 16 }, { wch: 20 }, { wch: 14 }, { wch: 20 },
      ]
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, 'Laporan Tabungan')
      const namaAsrama = filterAsrama ? `-${filterAsrama.replace(/\s+/g, '-')}` : ''
      XLSX.writeFile(wb, `Laporan-Tabungan-${d.tahun}-Semester-${d.semester}${namaAsrama}.xlsx`)
      tampilToast('sukses', `Excel dibuat dari ${formatAngka(d.data.length)} data pelajar.`)
    } catch (e: any) {
      tampilToast('error', e.message || 'Gagal membuat Excel')
    }
    setExporting(false)
  }

  if (!adminSiap || aksesHalaman === 'loading') {
    return (
      <div>
        <h1 className="page-title">Laporan Tabungan</h1>
        <div className="card"><div className="empty">Memuat akses...</div></div>
      </div>
    )
  }

  if (!canAccess) {
    return (
      <div>
        <h1 className="page-title">Laporan Tabungan</h1>
        <div className="card">
          <p style={{ color: '#B91C1C', fontWeight: 700, margin: 0 }}>
            Akses ditolak. Akun kamu belum diberi akses Laporan Tabungan. Minta admin mencentang menu Laporan Tabungan di Akses User.
          </p>
        </div>
      </div>
    )
  }

  const r = data?.ringkasan
  const pagination = data?.pagination
  const chipsStatus = r ? [
    { nilai: 'bisa-dipakai', label: 'Bisa Dipakai', jumlah: r.jumlahBisaDipakai },
    { nilai: 'tepat-cadangan', label: 'Tepat Cadangan', jumlah: r.jumlahTepatCadangan },
    { nilai: 'belum-cukup', label: 'Belum Cukup', jumlah: r.jumlahBelumCukup },
    { nilai: 'kosong-minus', label: 'Kosong / Minus', jumlah: r.jumlahKosongMinus },
    { nilai: 'cadangan-belum-diatur', label: 'Cadangan Belum Diatur', jumlah: r.jumlahCadanganBelumDiatur },
  ] : []

  const uangStyle: CSSProperties = { textAlign: 'right', whiteSpace: 'nowrap' }

  return (
    <div>
      <Toast toast={toast} onTutup={() => setToast(null)} />
      <h1 className="page-title">Laporan Tabungan</h1>
      <p style={{ color: '#6B7280', fontSize: 13.5, margin: '0 0 16px' }}>
        Saldo tabungan pelajar aktif dan batas yang bisa dipakai pelayanan umum setelah cadangan tertahan.
        Pemotongan saldo tetap dieksekusi unit Tabungan.
        {asramaTerkunci ? ` Kamu hanya melihat asrama ${asramaLogin}.` : ''}
      </p>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))', gap: 10 }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Tahun</label>
            <select className="form-select" value={tahun} onChange={(e) => { setTahun(Number(e.target.value)); setPage(1) }}>
              {TAHUN_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Semester</label>
            <select className="form-select" value={semester} onChange={(e) => { setSemester(Number(e.target.value)); setPage(1) }}>
              <option value={1}>Semester 1 (Jan-Jun)</option>
              <option value={2}>Semester 2 (Jul-Des)</option>
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Asrama</label>
            <select
              className="form-select"
              value={filterAsrama}
              disabled={asramaTerkunci}
              onChange={(e) => { setFilterAsrama(e.target.value); setPage(1) }}
            >
              <option value="">Semua Asrama</option>
              {ASRAMA_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Tingkat</label>
            <select className="form-select" value={filterTingkat} onChange={(e) => { setFilterTingkat(e.target.value); setPage(1) }}>
              <option value="">Semua Tingkat</option>
              {TINGKAT_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Rombel</label>
            <input className="form-input" placeholder="Contoh: 1-B03" value={kelasInput} onChange={(e) => setKelasInput(e.target.value)} />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Status Saldo</label>
            <select className="form-select" value={statusSaldo} onChange={(e) => { setStatusSaldo(e.target.value); setPage(1) }}>
              {STATUS_OPTIONS.map((s) => <option key={s.nilai} value={s.nilai}>{s.label}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Urutkan</label>
            <select className="form-select" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1) }}>
              {SORT_OPTIONS.map((s) => <option key={s.nilai} value={s.nilai}>{s.label}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Cari No Induk / Nama</label>
            <input className="form-input" placeholder="Contoh: D20260058" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14, alignItems: 'center' }}>
          <button className="btn btn-teal" onClick={loadLaporan} disabled={loading}>
            {loading ? 'Memuat...' : 'Muat Ulang'}
          </button>
          <button className="btn btn-navy" onClick={exportExcel} disabled={exporting || loading}>
            {exporting ? 'Membuat Excel...' : 'Export Excel'}
          </button>
          <Link className="btn btn-outline" href="/laporan/tabungan/cadangan">Atur Cadangan</Link>
          <span style={{ color: '#6B7280', fontSize: 12.5 }}>
            Periode {formatPeriode(data?.periode)} | Sumber saldo awal: {data?.sumberSaldoAwal || '-'}
          </span>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {r && (
        <>
          <div className="stat-mini">
            <div className="card card-navy">
              <div className="card-label">JUMLAH PELAJAR</div>
              <div className="card-value">{formatAngka(r.jumlahPelajar)}</div>
              <div className="card-desc">Sesuai filter yang dipilih</div>
            </div>
            <div className="card card-navy">
              <div className="card-label">TOTAL SALDO AKHIR</div>
              <div className="card-value" style={{ fontSize: 22 }}>{formatRupiah(r.totalSaldoAkhir)}</div>
              <div className="card-desc">Saldo awal {formatRupiah(r.totalSaldoAwal)}</div>
            </div>
            <div className="card card-teal">
              <div className="card-label">TOTAL BISA DIPAKAI</div>
              <div className="card-value" style={{ fontSize: 22 }}>{formatRupiah(r.totalBisaDipakai)}</div>
              <div className="card-desc">{formatAngka(r.jumlahBisaDipakai)} pelajar di atas cadangan</div>
            </div>
            <div className="card card-teal">
              <div className="card-label">CADANGAN TERTAHAN</div>
              <div className="card-value" style={{ fontSize: 22 }}>{formatRupiah(r.totalCadanganTertahan)}</div>
              <div className="card-desc">Setoran {formatRupiah(r.totalSetoran)} | Pengambilan {formatRupiah(r.totalPengambilan)}</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
            {chipsStatus.map((chip) => (
              <button
                key={chip.nilai}
                type="button"
                onClick={() => { setStatusSaldo(statusSaldo === chip.nilai ? '' : chip.nilai); setPage(1) }}
                style={{
                  ...gayaStatus(chip.nilai),
                  border: statusSaldo === chip.nilai ? '2px solid #0F172A' : '1px solid transparent',
                  borderRadius: 999, padding: '6px 12px', fontSize: 12.5, fontWeight: 700, cursor: 'pointer',
                }}
              >
                {chip.label}: {formatAngka(chip.jumlah)}
              </button>
            ))}
          </div>
        </>
      )}

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <b>Snapshot Saldo Akhir {tahunSnapshot}</b>
            <div style={{ color: '#6B7280', fontSize: 12.5, marginTop: 3 }}>
              {loadingSnapshot
                ? 'Memuat status snapshot...'
                : snapshot
                  ? `Status ${snapshot.status} | ${formatAngka(snapshot.jumlah)} pelajar | Total ${formatRupiah(snapshot.totalSaldoAkhir)} | Cutoff ${formatTanggal(snapshot.cutoff)}${snapshot.dikunciPada ? ` | Dikunci ${formatTanggalWaktu(snapshot.dikunciPada)}` : snapshot.dibuatPada ? ` | Draft dibuat ${formatTanggalWaktu(snapshot.dibuatPada)}` : ''}`
                  : 'Status snapshot belum terbaca.'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              className="form-select"
              style={{ width: 110 }}
              value={tahunSnapshot}
              onChange={(e) => setTahunSnapshot(Number(e.target.value))}
            >
              {TAHUN_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            {isCreator && (
              <>
                <button
                  className="btn btn-outline"
                  disabled={prosesSnapshot || snapshot?.status === 'Final'}
                  onClick={() => setKonfirmasi({
                    judul: `Generate Draft Snapshot ${tahunSnapshot}?`,
                    pesan: 'Draft lama tahun ini akan diganti dengan hitungan transaksi terbaru sampai cutoff 1 Januari tahun berikutnya. Lakukan setelah transaksi akhir tahun selesai.',
                    labelTombol: 'Generate Draft',
                    warnaTombol: '#0F766E',
                    aksi: () => jalankanSnapshot('generate'),
                  })}
                >
                  Generate Draft
                </button>
                <button
                  className="btn"
                  style={{ background: '#8B0000', color: '#fff' }}
                  disabled={prosesSnapshot || !snapshot || snapshot.jumlahDraft === 0 || snapshot.status === 'Final'}
                  onClick={() => setKonfirmasi({
                    judul: `Kunci Snapshot ${tahunSnapshot} Final?`,
                    pesan: 'Setelah Final, snapshot tidak bisa dibuat ulang dan menjadi saldo awal tahun berikutnya. Pastikan transaksi 31 Desember sudah selesai semua dan totalnya sudah dicocokkan.',
                    labelTombol: 'Kunci Final',
                    warnaTombol: '#8B0000',
                    aksi: () => jalankanSnapshot('kunci'),
                  })}
                >
                  Kunci Final
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        {loading && !data ? (
          <div className="empty">Memuat laporan tabungan...</div>
        ) : !data || data.data.length === 0 ? (
          <div className="empty">Tidak ada pelajar yang cocok dengan filter.</div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table-admin" style={{ minWidth: 1220 }}>
                <thead>
                  <tr>
                    <th>PELAJAR</th>
                    <th>ASRAMA / TINGKAT</th>
                    <th style={uangStyle}>SALDO AWAL</th>
                    <th style={uangStyle}>SETORAN</th>
                    <th style={uangStyle}>PENGAMBILAN</th>
                    <th style={uangStyle}>SALDO AKHIR</th>
                    <th style={uangStyle}>CADANGAN</th>
                    <th style={uangStyle}>BISA DIPAKAI</th>
                    <th>STATUS</th>
                    <th>TRANSAKSI</th>
                    <th>AKSI</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((row) => (
                    <tr key={`${row.sumber}-${row.noinduk}`}>
                      <td>
                        <div style={{ display: 'flex', gap: 10, alignItems: 'center', minWidth: 210 }}>
                          <FotoPelajar row={row} />
                          <div>
                            <b>{row.nama}</b>
                            <div style={{ color: '#6B7280', fontSize: 12 }}>{row.noinduk}{row.gender ? ` | ${row.gender}` : ''}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <b>{row.asrama}</b>
                        <div style={{ color: '#6B7280', fontSize: 12 }}>
                          {row.tingkat}{row.kelas ? ` | ${row.kelas}` : ''}{row.kamar ? ` | Kamar ${row.kamar}` : ''}
                        </div>
                        {row.asal && <div style={{ color: '#6B7280', fontSize: 12 }}>{row.asal}</div>}
                      </td>
                      <td style={uangStyle}>{formatRupiah(row.saldoAwal)}</td>
                      <td style={{ ...uangStyle, color: '#166534' }}>{formatRupiah(row.setoran)}</td>
                      <td style={{ ...uangStyle, color: '#991B1B' }}>{formatRupiah(row.pengambilan)}</td>
                      <td style={{ ...uangStyle, fontWeight: 800 }}>{formatRupiah(row.saldoAkhir)}</td>
                      <td style={uangStyle}>{row.cadangan === null ? 'Belum diatur' : formatRupiah(row.cadangan)}</td>
                      <td style={{ ...uangStyle, fontWeight: 800, color: row.bisaDipakai && row.bisaDipakai > 0 ? '#166534' : '#475569' }}>
                        {formatRupiah(row.bisaDipakai)}
                      </td>
                      <td><span className="badge" style={gayaStatus(row.statusKode)}>{row.statusSaldo}</span></td>
                      <td>
                        <b>{formatAngka(row.jumlahTransaksiPeriode)}x</b>
                        <div style={{ color: '#6B7280', fontSize: 12 }}>{formatTanggal(row.transaksiTerakhir)}</div>
                      </td>
                      <td>
                        <button className="btn btn-navy" style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => bukaMutasi(row)}>
                          Mutasi
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pagination && (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 }}>
                <span style={{ color: '#6B7280', fontSize: 12.5 }}>
                  Halaman {formatAngka(pagination.page)} dari {formatAngka(pagination.totalHalaman)} | Total {formatAngka(pagination.totalData)} pelajar
                </span>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <select
                    className="form-select"
                    style={{ width: 130 }}
                    value={pageSize}
                    onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1) }}
                  >
                    {[25, 50, 100, 200].map((n) => <option key={n} value={n}>{n} / halaman</option>)}
                  </select>
                  <button className="btn btn-outline" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>Sebelumnya</button>
                  <button className="btn btn-outline" disabled={page >= pagination.totalHalaman || loading} onClick={() => setPage(page + 1)}>Berikutnya</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {mutasiRow && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 110, padding: 16 }}
          onClick={() => setMutasiRow(null)}
        >
          <div
            className="card"
            style={{ width: '100%', maxWidth: 760, margin: 0, maxHeight: '90vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <FotoPelajar row={mutasiRow} />
                <div>
                  <h3 style={{ margin: 0 }}>{mutasiRow.nama}</h3>
                  <div style={{ color: '#6B7280', fontSize: 12.5 }}>
                    {mutasiRow.noinduk} | {mutasiRow.asrama} | {mutasiRow.tingkat}{mutasiRow.kelas ? ` | ${mutasiRow.kelas}` : ''}
                  </div>
                </div>
              </div>
              <button className="btn btn-outline" onClick={() => setMutasiRow(null)}>Tutup</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: '16px 0' }}>
              <div className="card" style={{ padding: 12 }}>
                <div className="card-label">SALDO AKHIR</div>
                <b>{formatRupiah(mutasiRow.saldoAkhir)}</b>
              </div>
              <div className="card" style={{ padding: 12 }}>
                <div className="card-label">CADANGAN</div>
                <b>{mutasiRow.cadangan === null ? 'Belum diatur' : formatRupiah(mutasiRow.cadangan)}</b>
              </div>
              <div className="card" style={{ padding: 12 }}>
                <div className="card-label">BISA DIPAKAI</div>
                <b>{formatRupiah(mutasiRow.bisaDipakai)}</b>
              </div>
            </div>

            <p style={{ color: '#6B7280', fontSize: 12.5, margin: '0 0 10px' }}>
              Menampilkan maksimal 50 mutasi terealisasi terakhir.
            </p>
            {loadingMutasi ? (
              <div className="empty">Memuat mutasi...</div>
            ) : errorMutasi ? (
              <div className="alert alert-error">{errorMutasi}</div>
            ) : mutasi.length === 0 ? (
              <div className="empty">Belum ada mutasi terealisasi.</div>
            ) : (
              <div className="table-wrap">
                <table className="table-admin" style={{ minWidth: 620 }}>
                  <thead>
                    <tr>
                      <th>TANGGAL</th><th>JENIS</th><th style={uangStyle}>NOMINAL</th><th>KETERANGAN</th><th>PETUGAS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mutasi.map((m) => {
                      const setoran = m.jenis.toLowerCase().includes('setor')
                      return (
                        <tr key={`${m.jenis}-${m.id}`}>
                          <td style={{ whiteSpace: 'nowrap' }}>{formatTanggalWaktu(m.tanggal)}</td>
                          <td>
                            <span className="badge" style={setoran ? { background: '#DCFCE7', color: '#166534' } : { background: '#FEE2E2', color: '#991B1B' }}>
                              {m.jenis}
                            </span>
                          </td>
                          <td style={{ ...uangStyle, fontWeight: 700, color: setoran ? '#166534' : '#991B1B' }}>
                            {setoran ? '+' : '-'}{formatRupiah(m.nominal)}
                          </td>
                          <td>{m.keterangan || '-'}</td>
                          <td>{m.petugas || '-'}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {konfirmasi && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 120, padding: 16 }}
          onClick={() => { if (!prosesSnapshot) setKonfirmasi(null) }}
        >
          <div
            className="card"
            style={{ width: '100%', maxWidth: 480, margin: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 10px' }}>{konfirmasi.judul}</h3>
            <p style={{ color: '#475569', fontSize: 13.5, lineHeight: 1.55, margin: '0 0 18px' }}>{konfirmasi.pesan}</p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button className="btn btn-outline" disabled={prosesSnapshot} onClick={() => setKonfirmasi(null)}>Batal</button>
              <button
                className="btn"
                style={{ background: konfirmasi.warnaTombol, color: '#fff' }}
                disabled={prosesSnapshot}
                onClick={() => konfirmasi.aksi()}
              >
                {prosesSnapshot ? 'Memproses...' : konfirmasi.labelTombol}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}