'use client'

import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { getAdmin } from '@/lib/auth'
import { useAksesMenu } from '@/lib/akses'
import Toast, { type ToastData } from '@/components/Toast'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'
const ASRAMA_OPTIONS = ['Persahabatan', 'Al Madani', 'Al Musthafa', 'Al Fajr', 'Al Nur']
const UNIT_OPTIONS = [
  { nilai: 'TOKO', label: 'Toko' },
  { nilai: 'KANTIN', label: 'Kantin' },
  { nilai: 'CAFE_KITA', label: 'Cafe Kita' },
  { nilai: 'BARBERSHOP', label: 'Barbershop' },
  { nilai: 'KITCHEN', label: 'Kitchen' },
  { nilai: 'GARMENT', label: 'Garment' },
]

type Header = {
  idBelanja: string
  noDaftar: string
  tanggal: string
  jenisUnit: string
  labelUnit: string
  asrama: string
  kamar: string
  kodeWaliKamar: string | null
  namaWaliKamar: string | null
  status: string
  catatan: string | null
  jumlahSantri: number
  jumlahTerealisasi: number
  jumlahTidakJadi: number
  totalMaksimal: number
  totalRealisasi: number
  dibuatOleh: string
  dibuatNama: string | null
  dibuatPada: string | null
  direalisasiOleh: string | null
  direalisasiNama: string | null
  direalisasiPada: string | null
  dibatalkanOleh: string | null
  dibatalkanNama: string | null
  dibatalkanPada: string | null
  alasanBatal: string | null
}

type DetailItem = {
  idDetail: string
  noinduk: string
  nama: string
  tingkat: string
  kelas: string
  saldoSaatInput: number
  cadanganSaatInput: number
  bisaDipakaiSaatInput: number
  terpakaiHariIni: number
  maksimalBelanja: number
  jumlahRealisasi: number | null
  statusDetail: string
  keterangan: string | null
}

type LogItem = {
  idLog: string
  aksi: string
  keterangan: string | null
  olehKode: string | null
  olehNama: string | null
  pada: string | null
}

type DetailBelanja = Header & {
  detail: DetailItem[]
  log: LogItem[]
  mudabbir: { kode: string; nama: string; jabatan: string; fileTTD: string | null } | null
}

type Ringkasan = {
  totalDaftar: number
  jumlahAjuan: number
  jumlahTerealisasi: number
  jumlahBatal: number
  totalMaksimal: number
  totalRealisasi: number
}
type ExportRow = {
  idBelanja: string
  noDaftar: string
  tanggal: string
  jenisUnit: string
  labelUnit: string
  asrama: string
  kamar: string
  namaWaliKamar: string | null
  statusDaftar: string
  idDetail: string
  noinduk: string
  nama: string
  tingkat: string
  kelas: string
  maksimalBelanja: number
  jumlahRealisasi: number | null
  statusDetail: string
  keterangan: string | null
}

type FormRealisasi = Record<string, { statusDetail: string; jumlah: string; keterangan: string }>

function tanggalHariIni() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function formatTanggal(tanggal: string | null | undefined) {
  if (!tanggal) return '-'
  const [y, m, d] = String(tanggal).slice(0, 10).split('-')
  if (!y || !m || !d) return String(tanggal)
  return `${d}/${m}/${y}`
}

function formatTanggalJam(nilai: string | null | undefined) {
  if (!nilai) return '-'
  const teks = String(nilai)
  const jam = teks.slice(11, 16)
  return jam ? `${formatTanggal(teks)} ${jam}` : formatTanggal(teks)
}

function formatUang(nilai: number | null | undefined) {
  const n = Number(nilai || 0)
  return `Rp ${n.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
}

function formatAngkaInput(nilai: string) {
  return nilai ? Number(nilai).toLocaleString('id-ID') : ''
}

function gayaStatus(status: string): CSSProperties {
  if (status === 'Terealisasi') return { background: '#DCFCE7', color: '#166534' }
  if (status === 'Batal' || status === 'Tidak Jadi') return { background: '#FEE2E2', color: '#991B1B' }
  return { background: '#FEF3C7', color: '#92400E' }
}

function gayaUnit(jenisUnit: string): CSSProperties {
  if (jenisUnit === 'KANTIN') return { background: '#FFEDD5', color: '#9A3412' }
  if (jenisUnit === 'CAFE_KITA') return { background: '#EDE9FE', color: '#5B21B6' }
  if (jenisUnit === 'BARBERSHOP') return { background: '#E0F2FE', color: '#075985' }
  if (jenisUnit === 'KITCHEN') return { background: '#FEF3C7', color: '#92400E' }
  if (jenisUnit === 'GARMENT') return { background: '#FCE7F3', color: '#9D174D' }
  return { background: '#DBEAFE', color: '#1E40AF' }
}

function Badge({ teks, gaya }: { teks: string; gaya: CSSProperties }) {
  return (
    <span style={{
      ...gaya, display: 'inline-block', padding: '3px 8px', borderRadius: 999,
      fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap',
    }}>
      {teks}
    </span>
  )
}

function Info({ label, nilai }: { label: string; nilai: string }) {
  return (
    <div>
      <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>{label}</div>
      <div style={{ marginTop: 2, fontSize: 13.5, fontWeight: 600, color: '#0F172A' }}>{nilai || '-'}</div>
    </div>
  )
}
function ukuranFontNama(nama: any) {
  const panjang = String(nama || '').trim().length
  if (!panjang) return 9
  return Math.max(5.5, Math.min(9, 210 / panjang))
}
export default function DaftarBelanjaPU() {
  const aksesHalaman = useAksesMenu('TRX_BELANJA_PU_DAFTAR')
  const aksesInput = useAksesMenu('TRX_BELANJA_PU')
  const [admin, setAdmin] = useState<any>(null)
  const [adminSiap, setAdminSiap] = useState(false)
  const [tanggalDari, setTanggalDari] = useState(tanggalHariIni)
  const [tanggalSampai, setTanggalSampai] = useState(tanggalHariIni)
  const [jenisUnit, setJenisUnit] = useState('')
  const [asrama, setAsrama] = useState('')
  const [status, setStatus] = useState('')
  const [filterKamar, setFilterKamar] = useState('')
  const [filterSearch, setFilterSearch] = useState('')
  const [appliedKamar, setAppliedKamar] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [reloadKey, setReloadKey] = useState(0)
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<Header[]>([])
  const [totalData, setTotalData] = useState(0)
  const [ringkasan, setRingkasan] = useState<Ringkasan>({
    totalDaftar: 0, jumlahAjuan: 0, jumlahTerealisasi: 0, jumlahBatal: 0,
    totalMaksimal: 0, totalRealisasi: 0,
  })
  const [selectedId, setSelectedId] = useState('')
  const [detail, setDetail] = useState<DetailBelanja | null>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [formRealisasi, setFormRealisasi] = useState<FormRealisasi>({})
  const [alasanBatal, setAlasanBatal] = useState('')
  const [konfirmasiBatal, setKonfirmasiBatal] = useState(false)
  const [savingRealisasi, setSavingRealisasi] = useState(false)
  const [savingBatal, setSavingBatal] = useState(false)
    const [exporting, setExporting] = useState(false)
  const [toast, setToast] = useState<ToastData | null>(null)

  const kodeAdmin = admin?.KodeAdmin || admin?.Username || ''
  const level = String(admin?.LevelAdmin || admin?.levelAdmin || '').trim().toLowerCase()
  const asramaLogin = admin?.AsramaAdmin || admin?.asramaAdmin || ''
  const asramaTerkunci = ASRAMA_OPTIONS.includes(asramaLogin)
  const bolehInput = ['creator', 'supervisor', 'administrator', 'operator', 'piket'].includes(level)
  const bolehKoreksi = ['creator', 'supervisor', 'administrator'].includes(level)
  const totalPages = Math.max(1, Math.ceil(totalData / pageSize))

  function tampilToast(tipe: 'sukses' | 'error', pesan: string) {
    setToast({ id: Date.now(), tipe, pesan })
  }

  useEffect(() => {
    setAdmin(getAdmin())
    setAdminSiap(true)
  }, [])

  useEffect(() => {
    if (adminSiap && asramaTerkunci) setAsrama(asramaLogin)
  }, [adminSiap, asramaTerkunci, asramaLogin])

  useEffect(() => {
    if (aksesHalaman !== 'boleh' || !kodeAdmin) return
    if (tanggalDari && tanggalSampai && tanggalDari > tanggalSampai) {
      tampilToast('error', 'Tanggal dari tidak boleh lewat tanggal sampai.')
      return
    }
    let aktif = true
    setLoading(true)
    const params = new URLSearchParams({
      kodeAdmin,
      tanggalDari,
      tanggalSampai,
      page: String(page),
      pageSize: String(pageSize),
    })
    if (jenisUnit) params.set('jenisUnit', jenisUnit)
    if (asrama) params.set('asrama', asrama)
    if (status) params.set('status', status)
    if (appliedKamar) params.set('kamar', appliedKamar)
    if (appliedSearch) params.set('search', appliedSearch)

    fetch(`${API}/api/belanja-pu/daftar?${params.toString()}`)
      .then(async (r) => {
        const d = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error(d.error || 'Gagal mengambil daftar belanja')
        return d
      })
      .then((d) => {
        if (!aktif) return
        setData(d.data || [])
        setTotalData(Number(d.totalData || 0))
        if (d.ringkasan) setRingkasan(d.ringkasan)
      })
      .catch((e: any) => {
        if (aktif) tampilToast('error', e.message || 'Gagal mengambil daftar belanja')
      })
      .finally(() => { if (aktif) setLoading(false) })
    return () => { aktif = false }
  }, [aksesHalaman, kodeAdmin, tanggalDari, tanggalSampai, jenisUnit, asrama, status, appliedKamar, appliedSearch, page, pageSize, reloadKey])

  useEffect(() => {
    if (!selectedId) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !savingRealisasi && !savingBatal) tutupDetail()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [selectedId, savingRealisasi, savingBatal])

  function terapkanFilter() {
    setAppliedKamar(filterKamar.trim())
    setAppliedSearch(filterSearch.trim())
    setPage(1)
    setReloadKey((k) => k + 1)
  }

  function resetFilter() {
    const hariIni = tanggalHariIni()
    setTanggalDari(hariIni)
    setTanggalSampai(hariIni)
    setJenisUnit('')
    setAsrama(asramaTerkunci ? asramaLogin : '')
    setStatus('')
    setFilterKamar('')
    setFilterSearch('')
    setAppliedKamar('')
    setAppliedSearch('')
    setPage(1)
    setReloadKey((k) => k + 1)
  }
  async function exportExcel() {
    if (!kodeAdmin || exporting) return
    if (tanggalDari && tanggalSampai && tanggalDari > tanggalSampai) {
      tampilToast('error', 'Tanggal dari tidak boleh lewat tanggal sampai.')
      return
    }
    setExporting(true)
    try {
      const params = new URLSearchParams({ kodeAdmin, tanggalDari, tanggalSampai })
      if (jenisUnit) params.set('jenisUnit', jenisUnit)
      if (asrama) params.set('asrama', asrama)
      if (status) params.set('status', status)
      if (appliedKamar) params.set('kamar', appliedKamar)
      if (appliedSearch) params.set('search', appliedSearch)

      const r = await fetch(`${API}/api/belanja-pu/export?${params.toString()}`)
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error || 'Gagal mengambil data export belanja')
      const rows: ExportRow[] = d.data || []
      if (rows.length === 0) {
        tampilToast('error', 'Tidak ada data belanja pada filter ini untuk diexport.')
        return
      }

      const ExcelJS = (await import('exceljs')).default
      const workbook = new ExcelJS.Workbook()
      workbook.creator = 'Pelayanan Asrama'
      const ws = workbook.addWorksheet('Belanja PU')
      ws.pageSetup = {
        orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0,
      }
      ws.pageSetup.margins = { left: 0.25, right: 0.25, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 }
      ws.pageSetup.printTitlesRow = '1:6'
      ws.headerFooter.oddFooter = '&C&9Halaman &P dari &N'
      ws.columns = [6, 12, 24, 12, 15, 9, 24, 15, 38, 10, 12, 16, 16, 13, 13, 28]
        .map((width) => ({ width }))

      const labelUnit = UNIT_OPTIONS.find((u) => u.nilai === jenisUnit)?.label || 'Semua Unit'
      const periode = tanggalDari === tanggalSampai
        ? formatTanggal(tanggalDari)
        : `${formatTanggal(tanggalDari)} s.d. ${formatTanggal(tanggalSampai)}`
      const infoFilter = [
        `Periode ${periode}`,
        labelUnit,
        asrama || 'Semua Asrama',
        status || 'Semua Status',
        ...(appliedKamar ? [`Kamar ${appliedKamar}`] : []),
        ...(appliedSearch ? [`Cari "${appliedSearch}"`] : []),
      ].join(' • ')

      const kop: Array<[number, string, number, boolean, string]> = [
        [1, "MA'HAD AL-ZAYTUN", 14, true, 'FF0F172A'],
        [2, 'PELAYANAN ASRAMA', 10, true, 'FF475569'],
        [3, 'Rekap Belanja Pelayanan Umum', 12, true, 'FF0F172A'],
        [4, infoFilter, 10, false, 'FF64748B'],
      ]
      kop.forEach(([nomorBaris, teks, ukuran, tebal, warna]) => {
        ws.mergeCells(`A${nomorBaris}:P${nomorBaris}`)
        const sel = ws.getCell(`A${nomorBaris}`)
        sel.value = teks
        sel.font = { name: 'Calibri', size: ukuran, bold: tebal, color: { argb: warna } }
        sel.alignment = { horizontal: 'center', vertical: 'middle' }
        ws.getRow(nomorBaris).height = nomorBaris === 1 ? 22 : 17
      })
      ws.getRow(5).height = 6

      const garis = { style: 'thin', color: { argb: 'FFBFC9D9' } } as const
      const border = { top: garis, left: garis, bottom: garis, right: garis }
      const judulKolom = [
        'No', 'Tanggal', 'No Daftar', 'Unit', 'Asrama', 'Kamar', 'Wali Kamar', 'No Induk',
        'Nama Pelajar', 'Tingkat', 'Kelas', 'Maksimal Belanja', 'Jumlah Realisasi',
        'Status Daftar', 'Status Pelajar', 'Keterangan',
      ]
      const barisHeader = ws.getRow(6)
      barisHeader.values = judulKolom
      barisHeader.height = 32
      barisHeader.eachCell((sel) => {
        sel.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } }
        sel.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F3864' } }
        sel.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
        sel.border = border
      })

      const kolomTengah = [1, 2, 4, 6, 8, 10, 11, 14, 15]
      const kolomAngka = [12, 13]
      const kolomBungkus = [7, 9, 16]
      rows.forEach((row, i) => {
        const batal = row.statusDaftar === 'Batal'
        const baris = ws.getRow(7 + i)
        baris.values = [
          i + 1, formatTanggal(row.tanggal), row.noDaftar, row.labelUnit, row.asrama,
          row.kamar, row.namaWaliKamar || '-', row.noinduk, row.nama, row.tingkat,
          row.kelas, row.maksimalBelanja, row.jumlahRealisasi, row.statusDaftar,
          row.statusDetail, row.keterangan || '',
        ]
        baris.height = 18
        baris.eachCell({ includeEmpty: true }, (sel, kolom) => {
          sel.font = {
            name: 'Calibri', size: 10, italic: batal,
            strike: batal && kolomAngka.includes(kolom),
            color: { argb: batal ? 'FF94A3B8' : 'FF0F172A' },
          }
          if (i % 2 === 1) {
            sel.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } }
          }
          sel.alignment = {
            horizontal: kolomAngka.includes(kolom)
              ? 'right'
              : kolomTengah.includes(kolom) ? 'center' : 'left',
            vertical: 'middle',
            wrapText: kolomBungkus.includes(kolom),
          }
          sel.border = border
          if (kolomAngka.includes(kolom)) sel.numFmt = '#,##0'
          if (kolom === 8) sel.numFmt = '@'
        })
      })

      const barisAkhirData = 6 + rows.length
      const barisTotal = barisAkhirData + 1
      ws.mergeCells(`A${barisTotal}:K${barisTotal}`)
      ws.getCell(`A${barisTotal}`).value = 'TOTAL (tanpa Batal)'
      ws.getCell(`L${barisTotal}`).value = {
        formula: `SUMIF($N$7:$N$${barisAkhirData},"<>Batal",$L$7:$L$${barisAkhirData})`,
      }
      ws.getCell(`M${barisTotal}`).value = {
        formula: `SUMIF($N$7:$N$${barisAkhirData},"<>Batal",$M$7:$M$${barisAkhirData})`,
      }
      ws.getRow(barisTotal).height = 20
      for (let kolom = 1; kolom <= 16; kolom++) {
        const sel = ws.getCell(barisTotal, kolom)
        sel.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } }
        sel.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8EDF3' } }
        sel.alignment = {
          horizontal: kolom === 1 ? 'right' : kolomAngka.includes(kolom) ? 'right' : 'left',
          vertical: 'middle',
        }
        sel.border = border
        if (kolomAngka.includes(kolom)) sel.numFmt = '#,##0'
      }

      ws.autoFilter = `A6:P${barisAkhirData}`
      ws.views = [{ state: 'frozen', ySplit: 6 }]
      ws.pageSetup.printArea = `A1:P${barisTotal}`

      const namaFile = [
        'Rekap Belanja PU',
        tanggalDari === tanggalSampai ? tanggalDari : `${tanggalDari} sd ${tanggalSampai}`,
        ...(jenisUnit ? [labelUnit] : []),
        ...(asrama ? [asrama] : []),
        ...(status ? [status] : []),
      ].join(' ').replace(/[/\\:*?"<>|]/g, '-')

      const buffer = await workbook.xlsx.writeBuffer()
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${namaFile}.xlsx`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)

      if (d.terpotong) {
        tampilToast('error', 'Data terpotong di 10.000 baris. Persempit periode atau filter, lalu export lagi.')
      } else {
        tampilToast('sukses', `Export Excel selesai: ${rows.length.toLocaleString('id-ID')} baris pelajar.`)
      }
    } catch (e: any) {
      tampilToast('error', e.message || 'Gagal membuat file Excel')
    } finally {
      setExporting(false)
    }
  }

  function siapkanForm(d: DetailBelanja) {
    const form: FormRealisasi = {}
    d.detail.forEach((item) => {
      const statusDetail = item.statusDetail === 'Tidak Jadi' ? 'Tidak Jadi' : 'Terealisasi'
      const jumlah = statusDetail === 'Tidak Jadi'
        ? '0'
        : String(Math.round(item.jumlahRealisasi ?? item.maksimalBelanja))
      form[String(item.idDetail)] = {
        statusDetail,
        jumlah,
        keterangan: item.keterangan || '',
      }
    })
    setFormRealisasi(form)
  }

  async function muatDetail(id: string) {
    setLoadingDetail(true)
    try {
      const params = new URLSearchParams({ kodeAdmin })
      const r = await fetch(`${API}/api/belanja-pu/detail/${encodeURIComponent(id)}?${params.toString()}`)
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error || 'Gagal mengambil detail belanja')
      setDetail(d)
      siapkanForm(d)
    } catch (e: any) {
      tampilToast('error', e.message || 'Gagal mengambil detail belanja')
      setSelectedId('')
      setDetail(null)
    } finally {
      setLoadingDetail(false)
    }
  }

  function bukaDetail(id: string) {
    setSelectedId(String(id))
    setDetail(null)
    setAlasanBatal('')
    setKonfirmasiBatal(false)
    muatDetail(String(id))
  }

  function tutupDetail() {
    setSelectedId('')
    setDetail(null)
    setAlasanBatal('')
    setKonfirmasiBatal(false)
  }

  const canEditRealisasi = !!detail && (
    (detail.status === 'Ajuan' && bolehInput) ||
    (detail.status === 'Terealisasi' && bolehKoreksi)
  )
  const canBatal = !!detail && (
    (detail.status === 'Ajuan' && bolehInput &&
      (String(detail.dibuatOleh).toLowerCase() === String(kodeAdmin).toLowerCase() || bolehKoreksi)) ||
    (detail.status === 'Terealisasi' && bolehKoreksi)
  )

  const formItems = useMemo(() => {
    if (!detail) return []
    return detail.detail.map((item) => {
      const form = formRealisasi[String(item.idDetail)] || {
        statusDetail: item.statusDetail,
        jumlah: '0',
        keterangan: item.keterangan || '',
      }
      return { item, form, jumlah: Number(form.jumlah || 0) }
    })
  }, [detail, formRealisasi])

  const totalFormRealisasi = formItems.reduce(
    (s, x) => s + (x.form.statusDetail === 'Terealisasi' ? x.jumlah : 0), 0
  )
  const adaErrorRealisasi = formItems.some((x) =>
    x.form.statusDetail === 'Terealisasi' &&
    (x.jumlah <= 0 || x.jumlah > Number(x.item.maksimalBelanja || 0))
  )

  function ubahForm(idDetail: string, patch: Partial<{ statusDetail: string; jumlah: string; keterangan: string }>) {
    setFormRealisasi((prev) => ({
      ...prev,
      [idDetail]: { ...(prev[idDetail] || { statusDetail: 'Terealisasi', jumlah: '0', keterangan: '' }), ...patch },
    }))
  }

  function semuaPenuh() {
    if (!detail) return
    const form: FormRealisasi = {}
    detail.detail.forEach((item) => {
      form[String(item.idDetail)] = {
        statusDetail: 'Terealisasi',
        jumlah: String(Math.round(item.maksimalBelanja)),
        keterangan: formRealisasi[String(item.idDetail)]?.keterangan || item.keterangan || '',
      }
    })
    setFormRealisasi(form)
  }

  function semuaTidakJadi() {
    if (!detail) return
    const form: FormRealisasi = {}
    detail.detail.forEach((item) => {
      form[String(item.idDetail)] = {
        statusDetail: 'Tidak Jadi',
        jumlah: '0',
        keterangan: formRealisasi[String(item.idDetail)]?.keterangan || item.keterangan || '',
      }
    })
    setFormRealisasi(form)
  }

  async function simpanRealisasi() {
    if (!detail || !canEditRealisasi) return
    if (adaErrorRealisasi) {
      tampilToast('error', 'Periksa jumlah realisasi: harus lebih dari 0 dan tidak melebihi maksimal belanja.')
      return
    }
    setSavingRealisasi(true)
    try {
      const r = await fetch(`${API}/api/belanja-pu/realisasi`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kodeAdmin,
          idBelanja: Number(detail.idBelanja),
          items: formItems.map(({ item, form, jumlah }) => ({
            idDetail: Number(item.idDetail),
            statusDetail: form.statusDetail,
            jumlahRealisasi: form.statusDetail === 'Terealisasi' ? jumlah : 0,
            keterangan: form.keterangan.trim(),
          })),
        }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error || 'Gagal menyimpan realisasi belanja')
      tampilToast('sukses', d.koreksi
        ? `Koreksi realisasi ${d.noDaftar} tersimpan, total ${formatUang(d.totalRealisasi)}.`
        : `Realisasi ${d.noDaftar} tersimpan, total ${formatUang(d.totalRealisasi)}.`)
      setReloadKey((k) => k + 1)
      await muatDetail(String(detail.idBelanja))
    } catch (e: any) {
      tampilToast('error', e.message || 'Gagal menyimpan realisasi belanja')
    } finally {
      setSavingRealisasi(false)
    }
  }

  async function batalkan() {
    if (!detail || !canBatal) return
    if (!alasanBatal.trim()) {
      tampilToast('error', 'Alasan batal wajib diisi.')
      return
    }
    if (!konfirmasiBatal) {
      setKonfirmasiBatal(true)
      return
    }
    setSavingBatal(true)
    try {
      const r = await fetch(`${API}/api/belanja-pu/batal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kodeAdmin,
          idBelanja: Number(detail.idBelanja),
          alasan: alasanBatal.trim(),
        }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error || 'Gagal membatalkan daftar belanja')
      tampilToast('sukses', `Daftar ${d.noDaftar} sudah dibatalkan.`)
      setKonfirmasiBatal(false)
      setReloadKey((k) => k + 1)
      await muatDetail(String(detail.idBelanja))
    } catch (e: any) {
      tampilToast('error', e.message || 'Gagal membatalkan daftar belanja')
    } finally {
      setSavingBatal(false)
    }
  }
  function escapeHtml(teks: string | null | undefined) {
    return String(teks || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
  }

  function formatAngkaCetak(nilai: number | null | undefined) {
    return Number(nilai || 0).toLocaleString('id-ID')
  }

  function tanggalPanjang(tanggal: string) {
    const bulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli',
      'Agustus', 'September', 'Oktober', 'November', 'Desember']
    const [y, m, d] = String(tanggal).slice(0, 10).split('-').map(Number)
    if (!y || !m || !d) return tanggal
    return `${d} ${bulan[m - 1]} ${y}`
  }

  function cetakDetail() {
    if (!detail) return
    const baris = detail.detail.map((item, index) => {
      const jumlahCetak = detail.status === 'Ajuan'
        ? ''
        : item.statusDetail === 'Tidak Jadi'
          ? '<i>Tidak jadi</i>'
          : item.jumlahRealisasi == null ? '' : formatAngkaCetak(item.jumlahRealisasi)
      const kelasJumlah = detail.status !== 'Ajuan' && item.statusDetail === 'Tidak Jadi' ? 'tengah' : 'angka'
      const keteranganCetak = detail.status === 'Ajuan' ? '' : escapeHtml(item.keterangan)
      return `<tr>
        <td class="tengah">${index + 1}</td>
        <td>
          <div class="nama">${escapeHtml(item.nama)}</div>
          <div class="sub">${escapeHtml(item.noinduk)} • ${escapeHtml(item.tingkat)} • ${escapeHtml(item.kelas)}</div>
        </td>
        <td class="angka">${formatAngkaCetak(item.maksimalBelanja)}</td>
        <td class="${kelasJumlah}">${jumlahCetak}</td>
        <td>${keteranganCetak}</td>
      </tr>`
    }).join('')
    const namaPencetak = admin?.NamaAdmin || admin?.namaAdmin || kodeAdmin
    const labelMudabbir = detail.mudabbir?.jabatan || 'Mudabbir'
    const namaMudabbir = detail.mudabbir?.nama
      ? `(${escapeHtml(detail.mudabbir.nama)})`
      : '(....................................)'
    const ukuranNamaMudabbir = ukuranFontNama(detail.mudabbir?.nama ? `(${detail.mudabbir.nama})` : '')
    const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>${escapeHtml(detail.noDaftar)}</title>
<style>
  @page { size: A5 portrait; margin: 8mm; }
    * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #111; margin: 0; font-size: 9.5pt; }
  .kop { text-align: center; border-bottom: 3px double #111; padding-bottom: 2mm; }
  .bismillah { font-style: italic; font-size: 9pt; margin-bottom: 1mm; }
  .kop h1 { font-size: 14pt; margin: 0; letter-spacing: 0.5px; }
  .kop .sub-kop { font-size: 9pt; letter-spacing: 2px; text-transform: uppercase; margin-top: 0.5mm; }
  .judul { text-align: center; font-size: 12pt; font-weight: 700; margin: 3mm 0 2mm; text-transform: uppercase; }
  .info { width: 100%; border-collapse: collapse; margin-bottom: 2.5mm; font-size: 9pt; }
  .info td { padding: 0.6mm 1mm; vertical-align: top; }
  .info .label { width: 22mm; color: #444; }
  .info .titik { width: 3mm; }
  table.daftar { width: 100%; border-collapse: collapse; }
  table.daftar th, table.daftar td { border: 0.4pt solid #333; padding: 1.4mm 1.2mm; vertical-align: top; }
  table.daftar th { background: #e8edf3; font-size: 8.5pt; text-transform: uppercase; }
  thead { display: table-header-group; }
  tr { page-break-inside: avoid; }
  .angka { text-align: right; white-space: nowrap; }
  .tengah { text-align: center; }
  .nama { font-weight: 700; }
  .sub { font-size: 7.5pt; color: #555; margin-top: 0.4mm; }
  tfoot td { font-weight: 700; background: #f3f5f8; }
  .catatan { margin-top: 2mm; font-size: 8.5pt; }
  .alasan { margin-top: 2mm; border: 0.6pt solid #b91c1c; color: #991b1b; padding: 1.5mm 2mm; font-size: 8.5pt; }
  .ttd-tanggal { text-align: right; margin-top: 5mm; font-size: 9pt; }
  .ttd { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4mm; margin-top: 2mm; text-align: center; font-size: 9pt; page-break-inside: avoid; }
  .ruang { height: 16mm; }
  .nama-ttd { font-weight: 700; }
  .footer { margin-top: 4mm; font-size: 7pt; color: #777; text-align: center; }
  .cap { position: fixed; top: 42%; left: 50%; transform: translate(-50%, -50%) rotate(-18deg); border: 2.5pt solid #dc2626; color: #dc2626; font-size: 28pt; font-weight: 800; letter-spacing: 4px; padding: 2mm 6mm; opacity: 0.35; }
  @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
</style>
</head>
<body>
  ${detail.status === 'Batal' ? '<div class="cap">BATAL</div>' : ''}
  <div class="kop">
    <div class="bismillah">Bismillahirrahmanirrahim</div>
    <h1>MA'HAD AL-ZAYTUN</h1>
    <div class="sub-kop">Pelayanan Asrama</div>
  </div>
  <div class="judul">Daftar Belanja ${escapeHtml(detail.labelUnit)}</div>
  <table class="info">
    <tr>
      <td class="label">No Daftar</td><td class="titik">:</td><td><b>${escapeHtml(detail.noDaftar)}</b></td>
      <td class="label">Tanggal</td><td class="titik">:</td><td>${tanggalPanjang(detail.tanggal)}</td>
    </tr>
    <tr>
      <td class="label">Asrama</td><td class="titik">:</td><td>${escapeHtml(detail.asrama)}</td>
      <td class="label">Kamar</td><td class="titik">:</td><td>${escapeHtml(detail.kamar)}</td>
    </tr>
    <tr>
      <td class="label">Wali Kamar</td><td class="titik">:</td><td>${escapeHtml(detail.namaWaliKamar || '-')}</td>
      <td class="label">Status</td><td class="titik">:</td><td>${escapeHtml(detail.status)}</td>
    </tr>
  </table>
  <table class="daftar">
    <thead>
      <tr>
        <th style="width:7%">No</th>
        <th style="width:41%">Pelajar</th>
        <th style="width:17%">Maksimal Belanja</th>
        <th style="width:17%">Jumlah</th>
        <th style="width:18%">Keterangan</th>
      </tr>
    </thead>
    <tbody>${baris}</tbody>
    <tfoot>
      <tr>
        <td colspan="2" style="text-align:right">Total</td>
        <td class="angka">${formatAngkaCetak(detail.totalMaksimal)}</td>
        <td class="angka">${detail.status === 'Ajuan' ? '' : formatAngkaCetak(detail.totalRealisasi)}</td>
        <td></td>
      </tr>
    </tfoot>
  </table>
  ${detail.catatan ? `<div class="catatan">Catatan: ${escapeHtml(detail.catatan)}</div>` : ''}
  ${detail.status === 'Batal' && detail.alasanBatal ? `<div class="alasan">Alasan batal: ${escapeHtml(detail.alasanBatal)}</div>` : ''}
  <div class="ttd-tanggal">Al-Zaytun, ${tanggalPanjang(detail.tanggal)}</div>
  <div class="ttd">
    <div>
      <div>Pembimbing</div>
      <div class="ruang"></div>
      <div>(....................................)</div>
    </div>
    <div>
      <div>Petugas ${escapeHtml(detail.labelUnit)}</div>
      <div class="ruang"></div>
      <div>(....................................)</div>
    </div>
    <div>
      <div>${escapeHtml(labelMudabbir)}</div>
      <div class="ruang"></div>
      <div class="nama-ttd" style="white-space:nowrap;overflow:hidden;font-size:${ukuranNamaMudabbir}pt">${namaMudabbir}</div>
    </div>
  </div>
  <div class="footer">Dicetak dari Pelayanan Asrama oleh ${escapeHtml(namaPencetak)} • ${escapeHtml(detail.noDaftar)}</div>
</body>
</html>`
    const iframe = document.createElement('iframe')
    iframe.style.position = 'fixed'
    iframe.style.right = '0'
    iframe.style.bottom = '0'
    iframe.style.width = '0'
    iframe.style.height = '0'
    iframe.style.border = '0'
    document.body.appendChild(iframe)
    const doc = iframe.contentWindow?.document
    if (!doc) {
      iframe.remove()
      return
    }
    doc.open()
    doc.write(html)
    doc.close()
    setTimeout(() => {
      iframe.contentWindow?.focus()
      iframe.contentWindow?.print()
      setTimeout(() => iframe.remove(), 1000)
    }, 300)
  }

  if (!adminSiap || aksesHalaman === 'loading') {
    return (
      <div>
        <h1 className="page-title">Daftar Belanja Pelayanan Umum</h1>
        <div className="card"><div className="empty">Memuat akses...</div></div>
      </div>
    )
  }

  if (aksesHalaman !== 'boleh') {
    return (
      <div>
        <h1 className="page-title">Daftar Belanja Pelayanan Umum</h1>
        <div className="card">
          <p style={{ color: '#B91C1C', fontWeight: 700, margin: 0 }}>
            Akses ditolak. Akun kamu belum diberi akses Daftar Belanja PU. Minta admin mencentang menu Daftar Belanja PU di Akses User.
          </p>
        </div>
      </div>
    )
  }

  const uangStyle: CSSProperties = { textAlign: 'right', whiteSpace: 'nowrap' }
  const kartuRingkasan = [
    { label: 'Total Daftar', nilai: ringkasan.totalDaftar.toLocaleString('id-ID') },
    { label: 'Ajuan', nilai: ringkasan.jumlahAjuan.toLocaleString('id-ID') },
    { label: 'Terealisasi', nilai: ringkasan.jumlahTerealisasi.toLocaleString('id-ID') },
    { label: 'Batal', nilai: ringkasan.jumlahBatal.toLocaleString('id-ID') },
    { label: 'Total Maksimal', nilai: formatUang(ringkasan.totalMaksimal) },
    { label: 'Total Realisasi', nilai: formatUang(ringkasan.totalRealisasi) },
  ]

  return (
    <div>
      <Toast toast={toast} onTutup={() => setToast(null)} />
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <h1 className="page-title" style={{ marginBottom: 0 }}>Daftar Belanja Pelayanan Umum</h1>
        {aksesInput === 'boleh' && (
          <a href="/pelayanan-umum/belanja/input" className="btn btn-teal" style={{ textDecoration: 'none' }}>
            Input Belanja
          </a>
        )}
      </div>
      <p style={{ color: '#6B7280', fontSize: 13.5, margin: '8px 0 16px' }}>
        Daftar belanja Toko, Kantin, Cafe Kita, Barbershop, Kitchen, dan Garment per kamar. Buka Detail untuk mengisi realisasi,
        koreksi, atau membatalkan daftar.
        {asramaTerkunci ? ` Kamu hanya melihat asrama ${asramaLogin}.` : ''}
      </p>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Tanggal Dari</label>
            <input type="date" className="form-input" value={tanggalDari}
              onChange={(e) => { setTanggalDari(e.target.value); setPage(1) }} />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Tanggal Sampai</label>
            <input type="date" className="form-input" value={tanggalSampai}
              onChange={(e) => { setTanggalSampai(e.target.value); setPage(1) }} />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Unit</label>
            <select className="form-select" value={jenisUnit}
              onChange={(e) => { setJenisUnit(e.target.value); setPage(1) }}>
              <option value="">Semua Unit</option>
              {UNIT_OPTIONS.map((u) => <option key={u.nilai} value={u.nilai}>{u.label}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Asrama</label>
            <select className="form-select" value={asrama} disabled={asramaTerkunci}
              onChange={(e) => { setAsrama(e.target.value); setPage(1) }}>
              <option value="">Semua Asrama</option>
              {ASRAMA_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Kamar</label>
            <input className="form-input" value={filterKamar} placeholder="Contoh: 209"
              onChange={(e) => setFilterKamar(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') terapkanFilter() }} />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Status</label>
            <select className="form-select" value={status}
              onChange={(e) => { setStatus(e.target.value); setPage(1) }}>
              <option value="">Semua Status</option>
              <option value="Ajuan">Ajuan</option>
              <option value="Terealisasi">Terealisasi</option>
              <option value="Batal">Batal</option>
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Cari</label>
            <input className="form-input" value={filterSearch}
              placeholder="No daftar, wali, petugas, nama, no induk"
              onChange={(e) => setFilterSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') terapkanFilter() }} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14, alignItems: 'center' }}>
          <button className="btn btn-navy" onClick={terapkanFilter} disabled={loading}>
            {loading ? 'Memuat...' : 'Terapkan'}
          </button>
          <button className="btn" onClick={resetFilter} disabled={loading}
            style={{ background: '#fff', border: '1px solid #CBD5E1', color: '#334155' }}>
            Reset Hari Ini
          </button>
                    <button className="btn" onClick={exportExcel} disabled={loading || exporting}
            style={{ background: '#15803D', border: '1px solid #15803D', color: '#fff' }}>
            {exporting ? 'Membuat Excel...' : 'Export Excel'}
          </button>
          <span style={{ fontSize: 12.5, color: '#64748B' }}>
            Periode {formatTanggal(tanggalDari)} sampai {formatTanggal(tanggalSampai)}
          </span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginBottom: 16 }}>
        {kartuRingkasan.map((k) => (
          <div key={k.label} className="card" style={{ marginBottom: 0, padding: 14 }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>{k.label}</div>
            <div style={{ marginTop: 4, fontSize: 19, fontWeight: 800, color: '#0F172A', whiteSpace: 'nowrap' }}>{k.nilai}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: 16 }}>Daftar Belanja</h2>
          <span style={{ fontSize: 13, color: '#64748B' }}>{totalData.toLocaleString('id-ID')} daftar ditemukan</span>
        </div>

        <div className="table-wrap" style={{ marginTop: 14 }}>
<table className="table-admin" style={{ minWidth: 980 }}>
            <thead>
              <tr>
                <th>No Daftar</th>
                <th>Unit</th>
                <th>Asrama / Kamar</th>
                <th>Status</th>
                <th style={{ textAlign: 'center' }}>Pelajar</th>
                <th style={uangStyle}>Total Maksimal</th>
                <th style={uangStyle}>Total Realisasi</th>
                <th>Petugas Input</th>
                <th style={{ width: 110 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading && data.length === 0 && (
                <tr><td colSpan={9}><div className="empty">Memuat daftar belanja...</div></td></tr>
              )}
              {!loading && data.length === 0 && (
                <tr><td colSpan={9}><div className="empty">Tidak ada daftar belanja pada filter ini.</div></td></tr>
              )}
              {data.map((row) => (
                <tr key={row.idBelanja}>
                  <td>
                    <div style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{row.noDaftar}</div>
                    <div style={{ fontSize: 12, color: '#64748B' }}>{formatTanggal(row.tanggal)}</div>
                  </td>
                  <td><Badge teks={row.labelUnit} gaya={gayaUnit(row.jenisUnit)} /></td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{row.asrama} - Kamar {row.kamar}</div>
                    <div style={{ fontSize: 12, color: '#64748B' }}>Wali: {row.namaWaliKamar || '-'}</div>
                  </td>
                  <td><Badge teks={row.status} gaya={gayaStatus(row.status)} /></td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ fontWeight: 700 }}>{row.jumlahSantri}</div>
                    {row.status !== 'Ajuan' && (
                      <div style={{ fontSize: 11.5, color: '#64748B', whiteSpace: 'nowrap' }}>
                        {row.jumlahTerealisasi} terealisasi, {row.jumlahTidakJadi} tidak jadi
                      </div>
                    )}
                  </td>
                  <td style={uangStyle}>{formatUang(row.totalMaksimal)}</td>
                  <td style={{
                    ...uangStyle,
                    color: row.status === 'Batal' ? '#94A3B8' : undefined,
                    textDecoration: row.status === 'Batal' ? 'line-through' : undefined,
                  }}>
                    {formatUang(row.totalRealisasi)}
                  </td>
                  <td>
                    <div>{row.dibuatNama || row.dibuatOleh || '-'}</div>
                    <div style={{ fontSize: 12, color: '#64748B' }}>{formatTanggalJam(row.dibuatPada)}</div>
                  </td>
                  <td>
                    <button className="btn btn-navy" onClick={() => bukaDetail(row.idBelanja)}
                      style={{ padding: '7px 12px', fontSize: 12.5 }}>
                      Detail
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{
          display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap',
          alignItems: 'center', marginTop: 14,
        }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, color: '#475569' }}>
            <span>Per halaman</span>
            <select className="form-select" value={pageSize} style={{ width: 84 }}
              onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1) }}>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, color: '#475569' }}>
            <button className="btn" disabled={loading || page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              style={{ background: '#fff', border: '1px solid #CBD5E1', color: '#334155' }}>
              Sebelumnya
            </button>
            <span>Halaman <b>{page}</b> dari <b>{totalPages}</b></span>
            <button className="btn" disabled={loading || page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              style={{ background: '#fff', border: '1px solid #CBD5E1', color: '#334155' }}>
              Berikutnya
            </button>
          </div>
        </div>
      </div>

      {selectedId && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingRealisasi && !savingBatal) tutupDetail()
          }}
          style={{
            position: 'fixed', inset: 0, zIndex: 9998, background: 'rgba(15, 23, 42, 0.55)',
            overflowY: 'auto', padding: 16,
          }}
        >
          <div style={{
            maxWidth: 1150, margin: '24px auto', background: '#fff', borderRadius: 16,
            padding: 20, boxShadow: '0 24px 60px rgba(15, 23, 42, 0.28)',
          }}>
            {loadingDetail || !detail ? (
              <div className="empty">Memuat detail belanja...</div>
            ) : (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      <h2 style={{ margin: 0, fontSize: 19 }}>{detail.noDaftar}</h2>
                      <Badge teks={detail.labelUnit} gaya={gayaUnit(detail.jenisUnit)} />
                      <Badge teks={detail.status} gaya={gayaStatus(detail.status)} />
                    </div>
                    <p style={{ margin: '6px 0 0', fontSize: 13, color: '#64748B' }}>
                      {formatTanggal(detail.tanggal)} - {detail.asrama} - Kamar {detail.kamar}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flex: '0 0 auto' }}>
                    <button type="button" className="btn btn-teal" onClick={cetakDetail}
                      disabled={loadingDetail || savingRealisasi || savingBatal}
                      style={{ padding: '8px 14px', fontSize: 13 }}>
                      Cetak Form
                    </button>
                    <button type="button" aria-label="Tutup" onClick={tutupDetail}
                      disabled={savingRealisasi || savingBatal}
                      style={{
                        border: 'none', background: '#F1F5F9', width: 34, height: 34, borderRadius: 999,
                        fontSize: 19, cursor: 'pointer', color: '#334155', flex: '0 0 34px',
                      }}>
                      ×
                    </button>
                  </div>
                </div>

                <div style={{
                  display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))',
                  gap: 14, marginTop: 18, padding: 14, borderRadius: 12, background: '#F8FAFC',
                }}>
                  <Info label="Wali Kamar" nilai={detail.namaWaliKamar || '-'} />
                  <Info label="Mudabbir" nilai={detail.mudabbir ? `${detail.mudabbir.nama} (${detail.mudabbir.jabatan})` : '-'} />
                  <Info label="Petugas Input" nilai={`${detail.dibuatNama || detail.dibuatOleh || '-'} - ${formatTanggalJam(detail.dibuatPada)}`} />
                  <Info label="Direalisasi" nilai={detail.direalisasiNama ? `${detail.direalisasiNama} - ${formatTanggalJam(detail.direalisasiPada)}` : '-'} />
                  <Info label="Dibatalkan" nilai={detail.dibatalkanNama ? `${detail.dibatalkanNama} - ${formatTanggalJam(detail.dibatalkanPada)}` : '-'} />
                  <Info label="Total" nilai={`${detail.jumlahSantri} pelajar - Maksimal ${formatUang(detail.totalMaksimal)} - Realisasi ${formatUang(detail.totalRealisasi)}`} />
                </div>

                {detail.catatan && (
                  <div style={{
                    marginTop: 12, borderRadius: 10, border: '1px solid #FDE68A', background: '#FFFBEB',
                    padding: '10px 12px', fontSize: 13, color: '#92400E',
                  }}>
                    Catatan: {detail.catatan}
                  </div>
                )}
                {detail.status === 'Batal' && detail.alasanBatal && (
                  <div style={{
                    marginTop: 12, borderRadius: 10, border: '1px solid #FECACA', background: '#FEF2F2',
                    padding: '10px 12px', fontSize: 13, color: '#991B1B',
                  }}>
                    Alasan batal: {detail.alasanBatal}
                  </div>
                )}

                <div style={{
                  display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap',
                  alignItems: 'center', marginTop: 20,
                }}>
                  <h3 style={{ margin: 0, fontSize: 15 }}>
                    {detail.status === 'Ajuan' ? 'Isi Realisasi' : detail.status === 'Terealisasi' ? 'Realisasi / Koreksi' : 'Detail Pelajar'}
                  </h3>
                  {canEditRealisasi && (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button className="btn" onClick={semuaPenuh}
                        style={{ background: '#fff', border: '1px solid #CBD5E1', color: '#334155', padding: '7px 12px', fontSize: 12.5 }}>
                        Semua Penuh
                      </button>
                      <button className="btn" onClick={semuaTidakJadi}
                        style={{ background: '#fff', border: '1px solid #CBD5E1', color: '#334155', padding: '7px 12px', fontSize: 12.5 }}>
                        Semua Tidak Jadi
                      </button>
                    </div>
                  )}
                </div>
                {canEditRealisasi && (
                  <p style={{ margin: '10px 0 0', fontSize: 12.5, color: '#64748B' }}>
                    Isi <b>Jumlah Realisasi</b> dengan angka belanja sebenarnya.
                    Kolom <b>Keterangan</b> hanya untuk catatan, bukan angka.
                  </p>
                )}
                <div className="table-wrap" style={{ marginTop: 12 }}>
                  <table className="table-admin" style={{ minWidth: 1050 }}>
                    <thead>
                      <tr>
                        <th style={{ width: 44 }}>No</th>
                        <th>Pelajar</th>
                        <th style={uangStyle}>Saldo Saat Input</th>
                        <th style={uangStyle}>Bisa Dipakai</th>
                        <th style={uangStyle}>Terpakai Hari Itu</th>
                        <th style={uangStyle}>Maksimal</th>
                        <th style={{ width: 175 }}>Status</th>
                        <th style={{ width: 170 }}>Jumlah Realisasi</th>
                        <th style={{ width: 200 }}>Keterangan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {formItems.map(({ item, form, jumlah }, index) => {
                        const melebihi = form.statusDetail === 'Terealisasi' &&
                          (jumlah <= 0 || jumlah > Number(item.maksimalBelanja || 0))
                        return (
                          <tr key={item.idDetail}>
                            <td>{index + 1}</td>
                            <td>
                              <div style={{ fontWeight: 700, minWidth: 180 }}>{item.nama}</div>
                              <div style={{ fontSize: 12, color: '#64748B' }}>
                                {item.noinduk} - {item.tingkat} - {item.kelas}
                              </div>
                            </td>
                            <td style={uangStyle}>{formatUang(item.saldoSaatInput)}</td>
                            <td style={uangStyle}>{formatUang(item.bisaDipakaiSaatInput)}</td>
                            <td style={uangStyle}>{formatUang(item.terpakaiHariIni)}</td>
                            <td style={{ ...uangStyle, fontWeight: 800 }}>{formatUang(item.maksimalBelanja)}</td>
                            <td>
                              {canEditRealisasi ? (
<select className="form-select" value={form.statusDetail} style={{ minWidth: 132, fontSize: 13 }}
                                  onChange={(e) => {
                                    const statusDetail = e.target.value
                                    ubahForm(String(item.idDetail), {
                                      statusDetail,
                                      jumlah: statusDetail === 'Tidak Jadi'
                                        ? '0'
                                        : (Number(form.jumlah || 0) > 0 ? form.jumlah : String(Math.round(item.maksimalBelanja))),
                                    })
                                  }}>
                                  <option value="Terealisasi">Terealisasi</option>
                                  <option value="Tidak Jadi">Tidak Jadi</option>
                                </select>
                              ) : (
                                <Badge teks={item.statusDetail} gaya={gayaStatus(item.statusDetail)} />
                              )}
                            </td>
                            <td>
                              <input
                                type="text" inputMode="numeric" autoComplete="off" className="form-input"
                                value={formatAngkaInput(form.jumlah)}
                                disabled={!canEditRealisasi || form.statusDetail === 'Tidak Jadi'}
                                placeholder="0"
                                onChange={(e) => ubahForm(String(item.idDetail), {
                                  jumlah: e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, ''),
                                })}
                                onFocus={(e) => e.currentTarget.select()}
                                style={{ textAlign: 'right', borderColor: melebihi ? '#DC2626' : undefined }}
                              />
                              {melebihi && (
                                <span style={{ display: 'block', marginTop: 4, fontSize: 11.5, color: '#B91C1C' }}>
                                  Harus 1 sampai {formatUang(item.maksimalBelanja)}
                                </span>
                              )}
                            </td>
                            <td>
                              <input
                                type="text" className="form-input" value={form.keterangan}
                                disabled={!canEditRealisasi} maxLength={255} placeholder="Opsional"
                                onChange={(e) => ubahForm(String(item.idDetail), { keterangan: e.target.value })}
                              />
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'right', fontWeight: 800 }}>Total</td>
                        <td style={{ ...uangStyle, fontWeight: 800 }}>{formatUang(detail.totalMaksimal)}</td>
                        <td></td>
                        <td style={{ ...uangStyle, fontWeight: 800 }}>
                          {formatUang(canEditRealisasi ? totalFormRealisasi : detail.totalRealisasi)}
                        </td>
                        <td></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {canEditRealisasi ? (
                  <div style={{
                    display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap',
                    alignItems: 'center', marginTop: 14,
                  }}>
                    <div style={{ fontSize: 13.5, color: '#334155' }}>
                      {adaErrorRealisasi
                        ? <span style={{ color: '#B91C1C', fontWeight: 700 }}>Perbaiki jumlah realisasi yang ditandai merah.</span>
                        : <>Total realisasi: <b>{formatUang(totalFormRealisasi)}</b></>}
                    </div>
                    <button className="btn btn-teal" onClick={simpanRealisasi}
                      disabled={savingRealisasi || savingBatal || adaErrorRealisasi}>
                      {savingRealisasi ? 'Menyimpan...' : detail.status === 'Terealisasi' ? 'Simpan Koreksi' : 'Simpan Realisasi'}
                    </button>
                  </div>
                ) : detail.status !== 'Batal' && (
                  <p style={{ margin: '12px 0 0', fontSize: 12.5, color: '#64748B' }}>
                    {detail.status === 'Terealisasi'
                      ? 'Koreksi realisasi hanya boleh Supervisor, Administrator, atau Creator.'
                      : 'Realisasi hanya boleh diisi Creator, Supervisor, Administrator, Operator, atau Piket.'}
                  </p>
                )}

                {detail.status !== 'Batal' && (
                  <div style={{
                    marginTop: 20, borderRadius: 12, border: '1px solid #FECACA',
                    background: '#FFF7F7', padding: 14,
                  }}>
                    <h3 style={{ margin: 0, fontSize: 14, color: '#991B1B' }}>Batalkan Daftar</h3>
                    {canBatal ? (
                      <>
                        <div className="form-group" style={{ marginTop: 10, marginBottom: 0 }}>
                          <label>Alasan Batal</label>
                          <textarea
                            className="form-input" rows={2} value={alasanBatal} maxLength={500}
                            placeholder="Contoh: daftar dobel, sudah dibuatkan daftar baru"
                            onChange={(e) => { setAlasanBatal(e.target.value); setKonfirmasiBatal(false) }}
                            style={{ resize: 'vertical' }}
                          />
                        </div>
                        <div style={{
                          display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap',
                          alignItems: 'center', marginTop: 12,
                        }}>
                          <span style={{ fontSize: 12.5, color: '#991B1B' }}>
                            {konfirmasiBatal ? 'Yakin? Klik tombol sekali lagi untuk membatalkan.' : 'Daftar yang dibatalkan tidak dihitung di ringkasan.'}
                          </span>
                          <button className="btn" onClick={batalkan}
                            disabled={savingBatal || savingRealisasi || !alasanBatal.trim()}
                            style={{ background: '#DC2626', color: '#fff', border: '1px solid #DC2626' }}>
                            {savingBatal ? 'Membatalkan...' : konfirmasiBatal ? 'Klik Lagi untuk Membatalkan' : 'Batalkan Daftar'}
                          </button>
                        </div>
                      </>
                    ) : (
                      <p style={{ margin: '8px 0 0', fontSize: 12.5, color: '#7F1D1D' }}>
                        {detail.status === 'Terealisasi'
                          ? 'Membatalkan yang sudah terealisasi hanya boleh Supervisor, Administrator, atau Creator.'
                          : 'Hanya pembuat daftar, Supervisor, Administrator, atau Creator yang boleh membatalkan.'}
                      </p>
                    )}
                  </div>
                )}

                <h3 style={{ margin: '20px 0 10px', fontSize: 15 }}>Riwayat</h3>
                {detail.log.length === 0 ? (
                  <div className="empty">Belum ada riwayat.</div>
                ) : (
                  <div style={{ display: 'grid', gap: 8 }}>
                    {detail.log.map((log) => (
                      <div key={log.idLog} style={{
                        display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap',
                        border: '1px solid #E2E8F0', borderRadius: 10, padding: '10px 12px', fontSize: 13,
                      }}>
                        <div>
                          <b>{log.aksi}</b>
                          {log.keterangan ? <span style={{ color: '#475569' }}> - {log.keterangan}</span> : null}
                          <div style={{ marginTop: 2, fontSize: 12, color: '#64748B' }}>
                            Oleh {log.olehNama || log.olehKode || '-'}
                          </div>
                        </div>
                        <div style={{ fontSize: 12.5, color: '#64748B', whiteSpace: 'nowrap' }}>
                          {formatTanggalJam(log.pada)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}