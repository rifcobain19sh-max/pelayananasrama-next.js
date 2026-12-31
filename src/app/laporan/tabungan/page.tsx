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
  const angka = Number(nilai) || 0
  const adaSen = Math.abs(angka - Math.round(angka)) > 0.000001
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: adaSen ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(angka)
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
  const aksesCadangan = useAksesMenu('CADANGAN_TABUNGAN')
  const canAccess = aksesHalaman === 'boleh'
  const bolehCadangan = aksesCadangan === 'boleh'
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
    if (!kodeAdmin || !canAccess || !isCreator) return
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
  }, [kodeAdmin, canAccess, isCreator, tahunSnapshot])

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

      const ExcelJS = (await import('exceljs')).default as any
      const wb: any = new ExcelJS.Workbook()
      wb.creator = 'Aplikasi Pelayanan Asrama'
      wb.created = new Date()

      const ws: any = wb.addWorksheet('Laporan Tabungan')
      ws.properties.tabColor = { argb: 'FF0F2A44' }
      ws.pageSetup.orientation = 'landscape'
      ws.pageSetup.paperSize = 8
      ws.pageSetup.fitToPage = true
      ws.pageSetup.fitToWidth = 1
      ws.pageSetup.fitToHeight = 0
      ws.pageSetup.margins = { left: 0.25, right: 0.25, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 }
      ws.pageSetup.printTitles = '7:7'
      ws.views = [{ state: 'frozen', ySplit: 7, topLeftCell: 'A8', activeCell: 'A8' }]

      const lebarKolom = [6, 14, 38, 11, 16, 11, 11, 9, 18, 17, 17, 17, 17, 17, 17, 18, 13, 19]
      lebarKolom.forEach((width, i) => { ws.getColumn(i + 1).width = width })

      const borderTipis = {
        top: { style: 'thin', color: { argb: 'FFD9E1EC' } },
        left: { style: 'thin', color: { argb: 'FFD9E1EC' } },
        bottom: { style: 'thin', color: { argb: 'FFD9E1EC' } },
        right: { style: 'thin', color: { argb: 'FFD9E1EC' } },
      }
      const formatUang = '#,##0.00;[Red](#,##0.00);-'
      const rupiah = (n: number) =>
        `Rp${Number(n || 0).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

      const gabung = (range: string, value: any, style: any = {}) => {
        ws.mergeCells(range)
        const cell = ws.getCell(range.split(':')[0])
        cell.value = value
        Object.assign(cell, style)
        return cell
      }

      ws.getRow(1).height = 28
      gabung('A1:R1', "MA'HAD AL-ZAYTUN", {
        font: { name: 'Calibri', size: 16, bold: true, color: { argb: 'FFFFFFFF' } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F2A44' } },
        alignment: { horizontal: 'left', vertical: 'middle' },
      })

      ws.getRow(2).height = 24
      gabung('A2:R2', `LAPORAN TABUNGAN PELAJAR | ${d.tahun} SEMESTER ${d.semester}`, {
        font: { name: 'Calibri', size: 13, bold: true, color: { argb: 'FF0F2A44' } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E2F3' } },
        alignment: { horizontal: 'left', vertical: 'middle' },
      })

      ws.getRow(3).height = 18
      gabung('A3:I3', `Periode: ${formatPeriode(d.periode)}`, {
        font: { name: 'Calibri', size: 10, color: { argb: 'FF334155' } },
        alignment: { horizontal: 'left', vertical: 'middle' },
      })
      gabung('J3:R3', `Sumber saldo awal: ${d.sumberSaldoAwal}`, {
        font: { name: 'Calibri', size: 10, color: { argb: 'FF334155' } },
        alignment: { horizontal: 'right', vertical: 'middle' },
      })

      ws.getRow(4).height = 18
      gabung('A4:L4',
        `Filter asrama: ${filterAsrama || 'Semua'} | Tingkat: ${filterTingkat || 'Semua'} | Rombel: ${kelas || 'Semua'} | Status: ${STATUS_OPTIONS.find((s) => s.nilai === statusSaldo)?.label || 'Semua'}`,
        {
          font: { name: 'Calibri', size: 10, color: { argb: 'FF334155' } },
          alignment: { horizontal: 'left', vertical: 'middle' },
        })
      gabung('M4:R4', `Diexport: ${formatTanggalWaktu(new Date().toISOString())}`, {
        font: { name: 'Calibri', size: 10, color: { argb: 'FF334155' } },
        alignment: { horizontal: 'right', vertical: 'middle' },
      })

      ws.getRow(5).height = 22
      gabung('A5:R5',
        `Ringkasan: ${formatAngka(d.ringkasan.jumlahPelajar)} pelajar | Saldo Akhir ${rupiah(d.ringkasan.totalSaldoAkhir)} | Cadangan Tertahan ${rupiah(d.ringkasan.totalCadanganTertahan)} | Bisa Dipakai ${rupiah(d.ringkasan.totalBisaDipakai)}`,
        {
          font: { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F2A44' } },
          fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF2CC' } },
          alignment: { horizontal: 'left', vertical: 'middle' },
        })

      ws.getRow(6).height = 5
      for (let i = 1; i <= 18; i++) {
        ws.getCell(6, i).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2C14E' } }
      }

      const header = [
        'No', 'No Induk', 'Nama', 'Gender', 'Asrama', 'Tingkat', 'Rombel', 'Kamar', 'Asal',
        'Saldo Awal (Rp)', 'Setoran (Rp)', 'Pengambilan (Rp)', 'Saldo Akhir (Rp)',
        'Cadangan (Rp)', 'Bisa Dipakai (Rp)', 'Status', 'Jml Transaksi', 'Transaksi Terakhir',
      ]
      ws.getRow(7).height = 34
      header.forEach((judul, i) => {
        const cell = ws.getCell(7, i + 1)
        cell.value = judul
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } }
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF123B63' } }
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
        cell.border = borderTipis
      })

      const gayaStatus: Record<string, any> = {
        'Bisa Dipakai': { fill: 'FFE2EFDA', font: 'FF375623' },
        'Belum Cukup': { fill: 'FFFFF2CC', font: 'FF7F6000' },
        'Kosong': { fill: 'FFE7E6E6', font: 'FF595959' },
        'Minus': { fill: 'FFFCE4EC', font: 'FFC00000' },
      }
      const kolomTengah = new Set([0, 1, 3, 5, 6, 7, 15, 16])
      const barisAwal = 8

      d.data.forEach((row, index) => {
        const r = barisAwal + index
        const nilai = [
          index + 1, row.noinduk, row.nama, row.gender || '', row.asrama, row.tingkat,
          row.kelas || '', row.kamar || '', row.asal || '', row.saldoAwal, row.setoran,
          row.pengambilan, row.saldoAkhir, row.cadangan, row.bisaDipakai, row.statusSaldo,
          row.jumlahTransaksiPeriode,
          row.transaksiTerakhir ? formatTanggalWaktu(row.transaksiTerakhir) : '',
        ]
        ws.getRow(r).height = row.nama.length > 38 || (row.asal || '').length > 18 ? 30 : 16.5

        nilai.forEach((value, i) => {
          const cell = ws.getCell(r, i + 1)
          cell.value = value
          cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF1F2937' } }
          cell.fill = {
            type: 'pattern', pattern: 'solid',
            fgColor: { argb: index % 2 === 1 ? 'FFF2F6FB' : 'FFFFFFFF' },
          }
          cell.border = borderTipis
          cell.alignment = {
            horizontal: kolomTengah.has(i) ? 'center' : i >= 9 && i <= 14 ? 'right' : 'left',
            vertical: 'middle',
            wrapText: i === 2 || i === 8,
          }
          if (i >= 9 && i <= 14) cell.numFmt = formatUang
        })

        const bisaCell = ws.getCell(r, 15)
        bisaCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F5132' } }

        const statusCell = ws.getCell(r, 16)
        const gaya = gayaStatus[row.statusSaldo]
        if (gaya) {
          statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: gaya.fill } }
          statusCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: gaya.font } }
        }
      })

      const barisAkhir = barisAwal + d.data.length - 1
      const barisTotal = barisAwal + d.data.length
      if (d.data.length > 0) ws.autoFilter = { from: 'A7', to: `R${barisAkhir}` }

      ws.getRow(barisTotal).height = 22
      ws.mergeCells(`A${barisTotal}:I${barisTotal}`)
      const labelTotal = ws.getCell(`A${barisTotal}`)
      labelTotal.value = `TOTAL (${formatAngka(d.ringkasan.jumlahPelajar)} pelajar)`
      labelTotal.alignment = { horizontal: 'right', vertical: 'middle' }

      for (let i = 10; i <= 15; i++) {
        const huruf = ws.getColumn(i).letter
        ws.getCell(barisTotal, i).value = d.data.length > 0
          ? { formula: `SUM(${huruf}${barisAwal}:${huruf}${barisAkhir})` }
          : 0
        ws.getCell(barisTotal, i).numFmt = formatUang
        ws.getCell(barisTotal, i).alignment = { horizontal: 'right', vertical: 'middle' }
      }
      ws.getCell(barisTotal, 16).value = `${formatAngka(d.ringkasan.jumlahPelajar)} pelajar`
      ws.getCell(barisTotal, 16).alignment = { horizontal: 'center', vertical: 'middle' }
      ws.getCell(barisTotal, 17).value = d.data.length > 0
        ? { formula: `SUM(Q${barisAwal}:Q${barisAkhir})` }
        : 0
      ws.getCell(barisTotal, 17).alignment = { horizontal: 'center', vertical: 'middle' }

      for (let i = 1; i <= 18; i++) {
        const cell = ws.getCell(barisTotal, i)
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F2A44' } }
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E2F3' } }
        cell.border = {
          ...borderTipis,
          top: { style: 'double', color: { argb: 'FF0F2A44' } },
        }
      }

      const barisCatatan = barisTotal + 2
      ws.getRow(barisCatatan).height = 30
      gabung(`A${barisCatatan}:R${barisCatatan}`,
        'Catatan: Bisa Dipakai adalah Saldo Akhir setelah dikurangi Cadangan, minimal Rp0. Laporan ini hanya menampilkan batas yang dapat dipakai; penarikan tetap dilakukan oleh unit Tabungan.',
        {
          font: { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF64748B' } },
          alignment: { horizontal: 'left', vertical: 'middle', wrapText: true },
        })

      const buffer = await wb.xlsx.writeBuffer()
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const namaAsrama = filterAsrama ? `-${filterAsrama.replace(/\s+/g, '-')}` : ''
      a.href = url
      a.download = `Laporan-Tabungan-${d.tahun}-Semester-${d.semester}${namaAsrama}.xlsx`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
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
          {bolehCadangan && (
            <Link className="btn btn-outline" href="/laporan/tabungan/cadangan">Atur Cadangan</Link>
          )}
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

      {isCreator && (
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
      )}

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