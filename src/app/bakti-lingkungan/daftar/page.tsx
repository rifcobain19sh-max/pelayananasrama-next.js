
'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { getAdmin } from '@/lib/auth'
import Toast, { type ToastData } from '@/components/Toast'
import KonfirmasiHapus from '@/components/KonfirmasiHapus'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'
const LEVEL_BOLEH_HAPUS = ['creator', 'supervisor', 'administrator']
const PAGE_SIZE = 50

type Baris = {
  Tanggal: string
  TglBalingDate: string
  Id: string
  Nama: string
  Gender: string
  Tingkat: string
  Kelas: string
  Asal: string
  Kamar: string
  Asrama: string
  Instansi: string
  Tugas: string
  Status: string
  Petugas: string
  Keterangan: string
}

type Ringkasan = { total: number; hadir: number; izin: number; sakit: number; belum: number }
type RekapKamar = { kamar: string; sudah: number; belum: number }
type Kamar = { kamar: string; jumlah: number }

function hariIni() {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

function formatTanggal(iso: string) {
  const bagian = String(iso || '').slice(0, 10).split('-')
  if (bagian.length !== 3) return iso || '-'
  const bulan = NAMA_BULAN[Number(bagian[1]) - 1] || bagian[1]
  return `${Number(bagian[2])} ${bulan} ${bagian[0]}`
}

function formatWaktuSekarang() {
  return new Date().toLocaleString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function persen(bagian: number, total: number) {
  if (!total) return '0%'
  return `${((bagian / total) * 100).toFixed(1).replace('.', ',')}%`
}

function labelStatus(nilai: string) {
  return nilai === '-' ? 'Belum' : nilai || '-'
}

function escapeHtml(nilai: unknown) {
  return String(nilai ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export default function DaftarBaktiLingkunganPage() {
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [namaAdmin, setNamaAdmin] = useState('')
  const [levelAdmin, setLevelAdmin] = useState('')
  const [asramaAdmin, setAsramaAdmin] = useState('')

  const [asrama, setAsrama] = useState('')
  const [daftarAsrama, setDaftarAsrama] = useState<string[]>([])
  const [tingkatList, setTingkatList] = useState<string[]>([])
  const [tugasList, setTugasList] = useState<string[]>([])
  const [kamarList, setKamarList] = useState<Kamar[]>([])
  const [loadingKamar, setLoadingKamar] = useState(false)

  const [dari, setDari] = useState(hariIni())
  const [sampai, setSampai] = useState(hariIni())
  const [tingkat, setTingkat] = useState('')
  const [kamar, setKamar] = useState('')
  const [tugas, setTugas] = useState('')
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const [data, setData] = useState<Baris[]>([])
  const [total, setTotal] = useState(0)
  const [ringkasan, setRingkasan] = useState<Ringkasan | null>(null)
  const [rekapKamar, setRekapKamar] = useState<RekapKamar[]>([])
  const [loading, setLoading] = useState(false)
  const [loadingLaporan, setLoadingLaporan] = useState('')
  const [error, setError] = useState('')
  const [sukses, setSukses] = useState('')
  const [toast, setToast] = useState<ToastData | null>(null)
  const [targetHapus, setTargetHapus] = useState<Baris | null>(null)
  const [alasanHapus, setAlasanHapus] = useState('')
  const [menghapus, setMenghapus] = useState(false)
  const tutupToast = useCallback(() => setToast(null), [])
  function tampilToast(pesan: string, tipe: 'sukses' | 'error' = 'sukses') {
    setToast({ id: Date.now(), tipe, pesan })
  }

  const bolehHapus = LEVEL_BOLEH_HAPUS.includes(levelAdmin)
  const totalHalaman = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const belumDiHalaman = data.filter((d) => d.Status !== 'Hadir')

  useEffect(() => {
    const a: any = getAdmin()
    if (a) {
      setKodeAdmin(
        String(a.KodeAdmin || a.kodeAdmin || a.Kode || a.kode || a.Username || a.username || '').trim()
      )
      setNamaAdmin(String(a.NamaAdmin || a.namaAdmin || '').trim())
      setLevelAdmin(String(a.LevelAdmin || a.levelAdmin || '').trim().toLowerCase())
      setAsramaAdmin(String(a.AsramaAdmin || a.asramaAdmin || '').trim())
    }
  }, [])

  useEffect(() => {
    if (kodeAdmin) muatOpsi('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kodeAdmin])

  async function muatOpsi(asramaPilihan: string) {
    try {
      const params = new URLSearchParams({ kodeAdmin })
      if (asramaPilihan) params.set('asrama', asramaPilihan)
      const r = await fetch(`${API}/api/baling/filter-options?${params.toString()}`)
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || hasil.error || 'Gagal memuat pilihan filter')
      setDaftarAsrama(Array.isArray(hasil.daftarAsrama) ? hasil.daftarAsrama : [])
      setTingkatList(Array.isArray(hasil.tingkat) ? hasil.tingkat : [])
      setTugasList(Array.isArray(hasil.tugas) ? hasil.tugas : [])
      const asramaAktif = hasil.asrama || ''
      setAsrama(asramaAktif)
      setKamar('')
      if (asramaAktif) {
        muatKamar('', asramaAktif)
        muatDaftar(1, asramaAktif, '')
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
    setLoadingKamar(true)
    try {
      const params = new URLSearchParams({ kodeAdmin, asrama: asramaAktif })
      if (tingkatAktif) params.set('tingkat', tingkatAktif)
      const r = await fetch(`${API}/api/baling/kamar?${params.toString()}`)
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || hasil.error || 'Gagal memuat kamar')
      setKamarList(Array.isArray(hasil.data) ? hasil.data : [])
    } catch (e: any) {
      setKamarList([])
      setError(e.message || 'Gagal memuat kamar')
    } finally {
      setLoadingKamar(false)
    }
  }

  function gantiTingkat(nilai: string) {
    setTingkat(nilai)
    setKamar('')
    muatKamar(nilai)
  }

  async function muatDaftar(halaman: number, asramaAktif = asrama, kamarAktif = kamar) {
    if (!asramaAktif) return
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({
        kodeAdmin,
        asrama: asramaAktif,
        dari,
        sampai,
        page: String(halaman),
        pageSize: String(PAGE_SIZE),
      })
      if (tingkat) params.set('tingkat', tingkat)
      if (kamarAktif.trim()) params.set('kamar', kamarAktif.trim())
      if (tugas) params.set('tugas', tugas)
      if (status) params.set('status', status)
      if (search.trim()) params.set('search', search.trim())

      const r = await fetch(`${API}/api/baling/daftar?${params.toString()}`)
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || hasil.error || 'Gagal memuat daftar bakti lingkungan')
      setData(Array.isArray(hasil.data) ? hasil.data : [])
      setTotal(Number(hasil.total || 0))
      setRingkasan(hasil.ringkasan || null)
      setRekapKamar(Array.isArray(hasil.rekapKamar) ? hasil.rekapKamar : [])
      setPage(halaman)
    } catch (e: any) {
      setError(e.message || 'Gagal memuat daftar bakti lingkungan')
    } finally {
      setLoading(false)
    }
  }

  function gantiAsrama(nilai: string) {
    setAsrama(nilai)
    setTingkat('')
    setKamar('')
    setKamarList([])
    setTugas('')
    setData([])
    setTotal(0)
    setRingkasan(null)
    setRekapKamar([])
    setSukses('')
    if (nilai) muatOpsi(nilai)
  }

  function mintaHapus(baris: Baris) {
    setTargetHapus(baris)
    setAlasanHapus('')
  }

  async function handleHapus() {
    if (!targetHapus || menghapus || !alasanHapus.trim()) return
    const baris = targetHapus
    setMenghapus(true)
    setError('')
    setSukses('')
    try {
      const r = await fetch(`${API}/api/baling/hapus`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kodeAdmin,
          asrama: baris.Asrama || asrama,
          tanggal: String(baris.TglBalingDate || '').slice(0, 10),
          id: baris.Id,
          tugas: baris.Tugas,
          alasan: alasanHapus.trim(),
        }),
      })
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || hasil.error || 'Gagal menghapus presensi')
      setTargetHapus(null)
      setAlasanHapus('')
      tampilToast(`Presensi ${baris.Nama} terhapus.`)
      muatDaftar(page)
    } catch (e: any) {
      tampilToast(e.message || 'Gagal menghapus presensi', 'error')
    } finally {
      setMenghapus(false)
    }
  }

  async function ambilDataLaporan() {
    // Laporan selalu selain Hadir. Filter status Izin/Sakit/Belum tetap dihormati,
    // filter Hadir di halaman diabaikan karena laporan ini khusus selain Hadir.
    const statusLaporan = status && status !== 'Hadir' ? status : 'selain-hadir'
    const semua: Baris[] = []
    let ringkasanLaporan: Ringkasan | null = null
    let totalSelainHadir = 0
    let halaman = 1

    while (true) {
      const params = new URLSearchParams({
        kodeAdmin,
        asrama,
        dari,
        sampai,
        status: statusLaporan,
        page: String(halaman),
        pageSize: '200',
      })
      if (tingkat) params.set('tingkat', tingkat)
      if (kamar.trim()) params.set('kamar', kamar.trim())
      if (tugas) params.set('tugas', tugas)
      if (search.trim()) params.set('search', search.trim())

      const r = await fetch(`${API}/api/baling/daftar?${params.toString()}`)
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || hasil.error || 'Gagal mengambil data laporan')
      if (halaman === 1) {
        ringkasanLaporan = hasil.ringkasan || null
        totalSelainHadir = Number(hasil.total || 0)
        if (totalSelainHadir > 10000) {
          throw new Error(
            `Data selain Hadir ada ${totalSelainHadir} baris, terlalu banyak untuk satu laporan. Persempit periode atau filternya dulu.`
          )
        }
      }
      const isi: Baris[] = Array.isArray(hasil.data) ? hasil.data : []
      semua.push(...isi)
      if (semua.length >= totalSelainHadir || isi.length === 0) break
      halaman += 1
    }

    return { rows: semua, ringkasanLaporan, totalSelainHadir }
  }

  function infoLaporan() {
    return [
      ['Asrama', asrama || '-'],
      ['Periode', `${formatTanggal(dari)} s.d. ${formatTanggal(sampai)}`],
      ['Tingkat', tingkat || 'Semua Tingkat'],
      ['Kamar', kamar.trim() || 'Semua Kamar'],
      ['Tugas', tugas || 'Semua Tugas'],
      [
        'Status Ditampilkan',
        status && status !== 'Hadir'
          ? labelStatus(status)
          : 'Selain Hadir (Izin, Sakit, Belum)',
      ],
      ...(search.trim() ? [['Pencarian', search.trim()]] : []),
    ]
  }

  async function exportExcel() {
    if (!asrama || loadingLaporan) return
    setLoadingLaporan('excel')
    setError('')
    setSukses('')
    try {
      const { rows, ringkasanLaporan } = await ambilDataLaporan()
      const r = ringkasanLaporan || { total: 0, hadir: 0, izin: 0, sakit: 0, belum: 0 }

      const ExcelJS = (await import('exceljs')).default
      const wb: any = new ExcelJS.Workbook()
      wb.creator = 'Aplikasi Pelayanan Asrama'
      wb.title = `Laporan Bakti Lingkungan Asrama ${asrama}`
      const ws: any = wb.addWorksheet('Selain Hadir', {
        properties: { tabColor: { argb: 'FF0B2A4A' } },
      })

      const NAVY = 'FF0B2A4A'
      const EMAS = 'FFB8860B'
      const EMAS_TERANG = 'FFF5C451'
      const ABU = 'FF64748B'
      const GARIS = 'FFCBD5E1'
      const tipis = { style: 'thin', color: { argb: GARIS } }
      const borderSemua = { top: tipis, left: tipis, bottom: tipis, right: tipis }
      const isi = (argb: string) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } })

      const kolom = [
        ['No', 6], ['Tanggal', 17], ['No. Induk', 14], ['Nama', 30], ['Gender', 10],
        ['Tingkat', 14], ['Kelas', 10], ['Kamar', 10], ['Asrama', 16], ['Instansi', 14],
        ['Tugas', 20], ['Status', 12], ['Keterangan', 26], ['Petugas', 20], ['Asal', 18],
      ] as const
      kolom.forEach(([, lebar], i) => {
        ws.getColumn(i + 1).width = lebar
      })
      const hurufTerakhir = 'O'

      function gabung(range: string, nilai: string, gaya: any) {
        ws.mergeCells(range)
        const [awal, akhir] = range.split(':')
        const kolomKeAngka = (huruf: string) => huruf.charCodeAt(0) - 64
        const kolomAwal = kolomKeAngka(awal.replace(/[0-9]/g, ''))
        const kolomAkhir = kolomKeAngka(akhir.replace(/[0-9]/g, ''))
        const barisAwal = Number(awal.replace(/[^0-9]/g, ''))
        const barisAkhir = Number(akhir.replace(/[^0-9]/g, ''))
        for (let b = barisAwal; b <= barisAkhir; b++) {
          for (let k = kolomAwal; k <= kolomAkhir; k++) {
            Object.assign(ws.getCell(b, k), gaya)
          }
        }
        const sel = ws.getCell(awal)
        sel.value = nilai
        return sel
      }

      // Kop laporan
      gabung(`A1:${hurufTerakhir}1`, 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', {
        font: { size: 14 },
        alignment: { horizontal: 'center', vertical: 'middle' },
      })
      ws.getRow(1).height = 24
      gabung(`A2:${hurufTerakhir}2`, "MA'HAD AL-ZAYTUN", {
        font: { size: 17, bold: true, color: { argb: NAVY } },
        alignment: { horizontal: 'center', vertical: 'middle' },
      })
      ws.getRow(2).height = 26
      gabung(`A3:${hurufTerakhir}3`, `ASRAMA ${asrama.toUpperCase()}`, {
        font: { size: 13, bold: true, color: { argb: EMAS } },
        alignment: { horizontal: 'center', vertical: 'middle' },
      })
      gabung(`A4:${hurufTerakhir}4`, 'Pelayanan Asrama · Aplikasi Pelayanan Asrama', {
        font: { size: 10, color: { argb: ABU } },
        alignment: { horizontal: 'center', vertical: 'middle' },
      })
      gabung(`A5:${hurufTerakhir}5`, '', { fill: isi(NAVY) })
      ws.getRow(5).height = 5
      gabung(`A6:${hurufTerakhir}6`, '', { fill: isi('FFC9A227') })
      ws.getRow(6).height = 2.5

      gabung(`A8:${hurufTerakhir}8`, 'LAPORAN BAKTI LINGKUNGAN', {
        font: { size: 15, bold: true, color: { argb: NAVY } },
        alignment: { horizontal: 'center', vertical: 'middle' },
      })
      ws.getRow(8).height = 24
      gabung(`A9:${hurufTerakhir}9`, 'Daftar Santri Selain Hadir (Izin, Sakit, Belum)', {
        font: { size: 11, color: { argb: ABU } },
        alignment: { horizontal: 'center', vertical: 'middle' },
      })

      // Informasi data (kiri) dan ringkasan (kanan)
      const info = [
        ...infoLaporan(),
        ['Tanggal Export', formatWaktuSekarang()],
        ['Diexport Oleh', namaAdmin || kodeAdmin || '-'],
      ]
      const ringkas: Array<[string, number, number | null, string]> = [
        ['Total Presensi', r.total, null, NAVY],
        ['Hadir', r.hadir, r.total ? r.hadir / r.total : 0, 'FF15803D'],
        ['Izin', r.izin, r.total ? r.izin / r.total : 0, 'FFA16207'],
        ['Sakit', r.sakit, r.total ? r.sakit / r.total : 0, 'FFB91C1C'],
        ['Belum', r.belum, r.total ? r.belum / r.total : 0, ABU],
        ['Selain Hadir Ditampilkan', rows.length, null, 'FF0E7490'],
      ]

      const barisBlok = 11
      gabung(`A${barisBlok}:G${barisBlok}`, 'INFORMASI DATA', {
        font: { size: 11, bold: true, color: { argb: EMAS_TERANG } },
        fill: isi(NAVY),
        alignment: { vertical: 'middle' },
      })
      gabung(`I${barisBlok}:${hurufTerakhir}${barisBlok}`, 'RINGKASAN', {
        font: { size: 11, bold: true, color: { argb: EMAS_TERANG } },
        fill: isi(NAVY),
        alignment: { vertical: 'middle' },
      })
      ws.getRow(barisBlok).height = 21

      const jumlahBarisBlok = Math.max(info.length, ringkas.length)
      for (let i = 0; i < jumlahBarisBlok; i++) {
        const baris = barisBlok + 1 + i
        const latar = i % 2 ? 'FFF8FAFC' : 'FFFFFFFF'
        if (info[i]) {
          gabung(`A${baris}:B${baris}`, info[i][0], {
            font: { size: 11, bold: true, color: { argb: ABU } },
            fill: isi(latar),
            border: borderSemua,
            alignment: { vertical: 'middle' },
          })
          gabung(`C${baris}:G${baris}`, info[i][1], {
            font: { size: 11, bold: true },
            fill: isi(latar),
            border: borderSemua,
            alignment: { vertical: 'middle', wrapText: true },
          })
        }
        if (ringkas[i]) {
          const [label, jumlah, bagian, warna] = ringkas[i]
          gabung(`I${baris}:L${baris}`, label, {
            font: { size: 11, bold: true, color: { argb: ABU } },
            fill: isi(latar),
            border: borderSemua,
            alignment: { vertical: 'middle' },
          })
          const selJumlah = ws.getCell(`M${baris}`)
          selJumlah.value = jumlah
          selJumlah.font = { size: 12, bold: true, color: { argb: warna } }
          selJumlah.fill = isi(latar)
          selJumlah.border = borderSemua
          selJumlah.alignment = { horizontal: 'center', vertical: 'middle' }
          selJumlah.numFmt = '#,##0'
          gabung(`N${baris}:${hurufTerakhir}${baris}`, '', {
            fill: isi(latar),
            border: borderSemua,
          })
          if (bagian !== null) {
            const selPersen = ws.getCell(`N${baris}`)
            selPersen.value = bagian
            selPersen.numFmt = '0.0%'
            selPersen.font = { size: 11, color: { argb: ABU } }
            selPersen.alignment = { horizontal: 'center', vertical: 'middle' }
          }
        }
      }

      // Tabel data selain Hadir
      const barisJudulTabel = barisBlok + jumlahBarisBlok + 2
      gabung(`A${barisJudulTabel}:${hurufTerakhir}${barisJudulTabel}`, 'DATA SELAIN HADIR', {
        font: { size: 11, bold: true, color: { argb: EMAS_TERANG } },
        fill: isi(NAVY),
        alignment: { vertical: 'middle' },
      })
      ws.getRow(barisJudulTabel).height = 21

      const barisHeader = barisJudulTabel + 1
      kolom.forEach(([judul], i) => {
        const sel = ws.getCell(barisHeader, i + 1)
        sel.value = judul
        sel.font = { size: 11, bold: true, color: { argb: 'FFFFFFFF' } }
        sel.fill = isi('FF123A5F')
        sel.border = borderSemua
        sel.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
      })
      ws.getRow(barisHeader).height = 30

      const gayaStatus = (nilai: string) =>
        nilai === 'Izin'
          ? { fill: isi('FFFEF9C3'), font: { size: 11, bold: true, color: { argb: 'FF854D0E' } } }
          : nilai === 'Sakit'
            ? { fill: isi('FFFEE2E2'), font: { size: 11, bold: true, color: { argb: 'FF991B1B' } } }
            : { fill: isi('FFE2E8F0'), font: { size: 11, bold: true, color: { argb: 'FF334155' } } }

      rows.forEach((d, i) => {
        const baris = barisHeader + 1 + i
        const latar = i % 2 ? 'FFF8FAFC' : 'FFFFFFFF'
        const tanggalIso = String(d.TglBalingDate || '').slice(0, 10)
        const nilai: any[] = [
          i + 1,
          tanggalIso ? new Date(`${tanggalIso}T00:00:00`) : d.Tanggal,
          String(d.Id || ''),
          d.Nama,
          d.Gender,
          d.Tingkat,
          d.Kelas,
          d.Kamar,
          d.Asrama,
          d.Instansi,
          d.Tugas,
          labelStatus(d.Status),
          d.Keterangan && d.Keterangan !== '-' ? d.Keterangan : '',
          d.Petugas,
          d.Asal,
        ]
        const rataTengah = [0, 1, 2, 4, 6, 7, 9, 11]
        nilai.forEach((isiSel, j) => {
          const sel = ws.getCell(baris, j + 1)
          sel.value = isiSel
          sel.font = { size: 11, bold: j === 3 }
          sel.fill = isi(latar)
          sel.border = borderSemua
          sel.alignment = {
            horizontal: rataTengah.includes(j) ? 'center' : 'left',
            vertical: 'middle',
            wrapText: j === 3 || j === 10 || j === 12 || j === 13,
          }
          if (j === 1 && isiSel instanceof Date) sel.numFmt = 'dd mmmm yyyy'
          if (j === 2) sel.numFmt = '@'
          if (j === 11) Object.assign(sel, gayaStatus(d.Status))
        })
      })

      let barisAkhir = barisHeader + rows.length
      if (!rows.length) {
        barisAkhir = barisHeader + 1
        gabung(
          `A${barisAkhir}:${hurufTerakhir}${barisAkhir}`,
          'Tidak ada santri selain Hadir pada periode dan filter ini.',
          {
            font: { size: 11, italic: true, color: { argb: ABU } },
            alignment: { horizontal: 'center', vertical: 'middle' },
            border: borderSemua,
          }
        )
        ws.getRow(barisAkhir).height = 26
      } else {
        ws.autoFilter = {
          from: { row: barisHeader, column: 1 },
          to: { row: barisAkhir, column: kolom.length },
        }
      }
      ws.views = [{ state: 'frozen', ySplit: barisHeader }]

      const barisCatatan = barisAkhir + 2
      gabung(
        `A${barisCatatan}:${hurufTerakhir}${barisCatatan}`,
        'Catatan: data berstatus Hadir tidak ditampilkan di tabel ini. Ringkasan di atas adalah ringkasan seluruh presensi sesuai periode dan filter utama.',
        {
          font: { size: 10, italic: true, color: { argb: ABU } },
          alignment: { vertical: 'middle', wrapText: true },
        }
      )
      ws.getRow(barisCatatan).height = 28

      const barisTtd = barisCatatan + 2
      gabung(`K${barisTtd}:M${barisTtd}`, 'Petugas,', {
        font: { size: 11, color: { argb: 'FF475569' } },
        alignment: { horizontal: 'center' },
      })
      gabung(`N${barisTtd}:${hurufTerakhir}${barisTtd}`, 'Mengetahui,', {
        font: { size: 11, color: { argb: 'FF475569' } },
        alignment: { horizontal: 'center' },
      })
      gabung(`N${barisTtd + 1}:${hurufTerakhir}${barisTtd + 1}`, `Mudabbir Asrama ${asrama}`, {
        font: { size: 11, color: { argb: 'FF475569' } },
        alignment: { horizontal: 'center' },
      })
      gabung(`K${barisTtd + 5}:M${barisTtd + 5}`, namaAdmin || '................................', {
        font: { size: 11, bold: true, underline: true },
        alignment: { horizontal: 'center' },
      })
      gabung(`N${barisTtd + 5}:${hurufTerakhir}${barisTtd + 5}`, '................................', {
        font: { size: 11, bold: true, underline: true },
        alignment: { horizontal: 'center' },
      })

      ws.pageSetup = {
        paperSize: 9,
        orientation: 'landscape',
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
      }
      ws.pageMargins = { left: 0.3, right: 0.3, top: 0.45, bottom: 0.45, header: 0.25, footer: 0.25 }
      ws.printTitleRows = `${barisHeader}:${barisHeader}`
      ws.oddFooter = {
        center: 'Laporan Bakti Lingkungan · Halaman &P dari &N',
        right: '&D',
      }

      const buffer = await wb.xlsx.writeBuffer()
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `laporan-bakti-lingkungan-selain-hadir-${asrama.replace(/\s+/g, '-').toLowerCase()}-${dari}-sd-${sampai}.xlsx`
      a.click()
      URL.revokeObjectURL(url)
      setSukses(`Excel terdownload, ${rows.length} baris selain Hadir.`)
    } catch (e: any) {
      setError(e.message || 'Gagal export Excel')
    } finally {
      setLoadingLaporan('')
    }
  }

  async function cetak() {
    if (!asrama || loadingLaporan) return
    setLoadingLaporan('cetak')
    setError('')
    setSukses('')
    try {
      const { rows, ringkasanLaporan } = await ambilDataLaporan()
      const r = ringkasanLaporan || { total: 0, hadir: 0, izin: 0, sakit: 0, belum: 0 }

      const warnaBadge = (nilai: string) =>
        nilai === 'Izin'
          ? 'background:#fef9c3;color:#854d0e'
          : nilai === 'Sakit'
            ? 'background:#fee2e2;color:#991b1b'
            : 'background:#e2e8f0;color:#334155'

      const barisInfo = infoLaporan()
        .map(
          ([label, nilai]) =>
            `<tr><td class="info-label">${escapeHtml(label)}</td><td class="info-nilai">${escapeHtml(nilai)}</td></tr>`
        )
        .join('')

      const kartu = [
        ['Total Presensi', r.total, '#0b2a4a', ''],
        ['Hadir', r.hadir, '#15803d', persen(r.hadir, r.total)],
        ['Izin', r.izin, '#a16207', persen(r.izin, r.total)],
        ['Sakit', r.sakit, '#b91c1c', persen(r.sakit, r.total)],
        ['Belum', r.belum, '#64748b', persen(r.belum, r.total)],
        ['Ditampilkan', rows.length, '#0e7490', 'selain Hadir'],
      ]
        .map(
          ([label, nilai, warna, kecil]) =>
            `<div class="kartu"><div class="kartu-label">${label}</div><div class="kartu-angka" style="color:${warna}">${nilai}</div><div class="kartu-kecil">${kecil || '&nbsp;'}</div></div>`
        )
        .join('')

      const barisData = rows.length
        ? rows
            .map(
              (d, i) => `<tr>
                <td class="tengah">${i + 1}</td>
                <td class="nowrap">${escapeHtml(formatTanggal(d.TglBalingDate || d.Tanggal))}</td>
                <td class="nowrap">${escapeHtml(d.Id)}</td>
                <td><strong>${escapeHtml(d.Nama)}</strong></td>
                <td class="nowrap">${escapeHtml(d.Tingkat)}${d.Kelas ? ` / ${escapeHtml(d.Kelas)}` : ''}</td>
                <td class="tengah">${escapeHtml(d.Kamar)}</td>
                <td>${escapeHtml(d.Tugas)}</td>
                <td class="tengah"><span class="badge" style="${warnaBadge(d.Status)}">${escapeHtml(labelStatus(d.Status))}</span></td>
                <td>${escapeHtml(d.Keterangan && d.Keterangan !== '-' ? d.Keterangan : '-')}</td>
                <td>${escapeHtml(d.Petugas || '-')}</td>
              </tr>`
            )
            .join('')
        : `<tr><td colspan="10" class="kosong">Tidak ada santri selain Hadir pada periode dan filter ini. Semua presensi berstatus Hadir, atau datanya memang belum ada.</td></tr>`

      const html = `<!doctype html>
<html lang="id"><head><meta charset="utf-8">
<title>Laporan Bakti Lingkungan ${escapeHtml(asrama)}</title>
<style>
  @page { size: A4 landscape; margin: 11mm 12mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; font-size: 12px; }
  .bismillah { text-align: center; font-size: 19px; margin-bottom: 8px; }
  .kop { display: flex; align-items: center; gap: 16px; }
  .kop img { width: 74px; height: 74px; object-fit: contain; }
  .kop-teks { flex: 1; text-align: center; }
  .kop-lembaga { font-size: 21px; font-weight: 900; letter-spacing: 1.2px; color: #0b2a4a; }
  .kop-asrama { font-size: 16px; font-weight: 800; letter-spacing: 2.4px; color: #b8860b; margin-top: 2px; }
  .kop-sub { font-size: 11.5px; color: #475569; margin-top: 3px; letter-spacing: 0.4px; }
  .garis { border-bottom: 3px solid #0b2a4a; margin-top: 10px; }
  .garis-emas { border-bottom: 1.2px solid #c9a227; margin-top: 2.5px; }
  h1 { text-align: center; font-size: 18px; letter-spacing: 1px; margin: 16px 0 3px; color: #0b2a4a; }
  .judul-sub { text-align: center; color: #475569; font-size: 12.5px; margin-bottom: 16px; }
  .info-wrap { display: flex; gap: 18px; align-items: flex-start; margin-bottom: 16px; }
  .info { border: 1px solid #cbd5e1; border-radius: 10px; overflow: hidden; min-width: 380px; }
  .info-judul { background: #0b2a4a; color: #f5c451; font-weight: 800; letter-spacing: 0.8px; font-size: 11px; padding: 8px 12px; }
  .info table { width: 100%; border-collapse: collapse; }
  .info td { padding: 5.5px 12px; border-top: 1px solid #e2e8f0; vertical-align: top; }
  .info-label { width: 150px; color: #64748b; font-weight: 700; }
  .info-nilai { font-weight: 700; }
  .kartu-wrap { flex: 1; display: grid; grid-template-columns: repeat(3, 1fr); gap: 9px; }
  .kartu { border: 1px solid #e2e8f0; border-top: 3px solid #c9a227; border-radius: 10px; padding: 9px 12px; }
  .kartu-label { font-size: 10.5px; font-weight: 800; letter-spacing: 0.6px; color: #64748b; text-transform: uppercase; }
  .kartu-angka { font-size: 24px; font-weight: 900; line-height: 1.15; }
  .kartu-kecil { font-size: 11px; color: #64748b; }
  .catatan { color: #64748b; font-size: 11.5px; margin: -6px 0 12px; }
  table.data { width: 100%; border-collapse: collapse; font-size: 11.5px; }
  table.data thead { display: table-header-group; }
  table.data th { background: #0b2a4a; color: #fff; text-align: left; padding: 8px 9px; font-size: 10.5px; letter-spacing: 0.5px; text-transform: uppercase; }
  table.data td { padding: 6.5px 9px; border-bottom: 1px solid #e2e8f0; vertical-align: middle; }
  table.data tbody tr:nth-child(even) td { background: #f8fafc; }
  table.data tr { page-break-inside: avoid; }
  .tengah { text-align: center; }
  .nowrap { white-space: nowrap; }
  .badge { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 800; white-space: nowrap; }
  .kosong { text-align: center; color: #64748b; padding: 22px 12px !important; }
  .kaki { display: flex; justify-content: space-between; gap: 24px; margin-top: 26px; page-break-inside: avoid; }
  .cetak-info { color: #64748b; font-size: 11.5px; line-height: 1.7; }
  .ttd-wrap { display: flex; gap: 70px; text-align: center; }
  .ttd-label { color: #475569; }
  .ttd-ruang { height: 62px; }
  .ttd-nama { font-weight: 800; text-decoration: underline; }
</style></head><body>
  <div class="bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
  <div class="kop">
    <img src="/logo-asrama.png" alt="" onerror="this.style.display='none'">
    <div class="kop-teks">
      <div class="kop-lembaga">MA'HAD AL-ZAYTUN</div>
      <div class="kop-asrama">ASRAMA ${escapeHtml(asrama.toUpperCase())}</div>
      <div class="kop-sub">Pelayanan Asrama &middot; Aplikasi Pelayanan Asrama</div>
    </div>
    <div style="width:74px"></div>
  </div>
  <div class="garis"></div><div class="garis-emas"></div>

  <h1>LAPORAN BAKTI LINGKUNGAN</h1>
  <div class="judul-sub">Daftar Santri Selain Hadir (Izin, Sakit, Belum)</div>

  <div class="info-wrap">
    <div class="info">
      <div class="info-judul">INFORMASI DATA</div>
      <table>${barisInfo}</table>
    </div>
    <div class="kartu-wrap">${kartu}</div>
  </div>
  ${status === 'Hadir' ? '<div class="catatan">Catatan: filter status Hadir di halaman tidak dipakai, karena laporan ini khusus menampilkan data selain Hadir.</div>' : ''}

  <table class="data">
    <thead><tr>
      <th style="width:4%">No</th><th style="width:11%">Tanggal</th><th style="width:10%">No. Induk</th>
      <th style="width:18%">Nama</th><th style="width:11%">Tingkat / Kelas</th><th style="width:7%">Kamar</th>
      <th style="width:12%">Tugas</th><th style="width:8%">Status</th><th style="width:13%">Keterangan</th><th style="width:10%">Petugas</th>
    </tr></thead>
    <tbody>${barisData}</tbody>
  </table>

  <div class="kaki">
    <div class="cetak-info">
      Dicetak ${escapeHtml(formatWaktuSekarang())}<br>
      Oleh ${escapeHtml(namaAdmin || kodeAdmin || '-')}<br>
      Total ditampilkan ${rows.length} baris selain Hadir
    </div>
    <div class="ttd-wrap">
      <div>
        <div class="ttd-label">Petugas,</div>
        <div class="ttd-ruang"></div>
        <div class="ttd-nama">${escapeHtml(namaAdmin || '................................')}</div>
      </div>
      <div>
        <div class="ttd-label">Mengetahui,<br>Mudabbir Asrama ${escapeHtml(asrama)}</div>
        <div class="ttd-ruang"></div>
        <div class="ttd-nama">................................</div>
      </div>
    </div>
  </div>
</body></html>`

      const iframe = document.createElement('iframe')
      iframe.style.position = 'fixed'
      iframe.style.right = '0'
      iframe.style.bottom = '0'
      iframe.style.width = '0'
      iframe.style.height = '0'
      iframe.style.border = '0'
      document.body.appendChild(iframe)
      iframe.onload = () => {
        iframe.contentWindow?.focus()
        iframe.contentWindow?.print()
        setTimeout(() => iframe.remove(), 1000)
      }
      iframe.srcdoc = html
      setSukses(`Laporan cetak disiapkan, ${rows.length} baris selain Hadir.`)
    } catch (e: any) {
      setError(e.message || 'Gagal menyiapkan cetakan')
    } finally {
      setLoadingLaporan('')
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

  function badgeStatus(nilai: string) {
    const warna =
      nilai === 'Hadir'
        ? { background: '#dcfce7', color: '#166534' }
        : nilai === 'Izin'
          ? { background: '#fef9c3', color: '#854d0e' }
          : nilai === 'Sakit'
            ? { background: '#fee2e2', color: '#991b1b' }
            : { background: '#f1f5f9', color: '#475569' }
    return (
      <span
        style={{
          display: 'inline-block',
          padding: '4px 10px',
          borderRadius: 999,
          fontSize: 12,
          fontWeight: 800,
          whiteSpace: 'nowrap',
          ...warna,
        }}
      >
        {nilai === '-' ? '- Belum' : nilai}
      </span>
    )
  }

  const kartuRingkas = [
    { label: 'Total', nilai: ringkasan?.total || 0, warna: '#0b2a4a' },
    { label: 'Hadir', nilai: ringkasan?.hadir || 0, warna: '#15803d' },
    { label: 'Izin', nilai: ringkasan?.izin || 0, warna: '#a16207' },
    { label: 'Sakit', nilai: ringkasan?.sakit || 0, warna: '#b91c1c' },
    { label: 'Belum', nilai: ringkasan?.belum || 0, warna: '#64748b' },
  ]

  return (
    <main style={{ maxWidth: 1180, margin: '0 auto', padding: 24, color: '#0f172a' }}>
      <Toast toast={toast} onTutup={tutupToast} />
      <KonfirmasiHapus
        terbuka={!!targetHapus}
        judul="Hapus presensi?"
        pesan={<>Presensi <b>{targetHapus?.Nama}</b> ({targetHapus?.Tugas}, {targetHapus?.Tanggal}) akan dihapus permanen. Alasan penghapusan wajib diisi.</>}
        teksKonfirmasi="Ya, Hapus"
        memproses={menghapus}
        alasanLabel="Alasan penghapusan"
        alasanPlaceholder="Contoh: salah input status, seharusnya Hadir"
        alasan={alasanHapus}
        onAlasanChange={setAlasanHapus}
        alasanWajib
        onBatal={() => setTargetHapus(null)}
        onKonfirmasi={handleHapus}
      />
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
          <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Daftar Bakti Lingkungan</h1>
          <p style={{ margin: 0, color: '#64748b' }}>
            Presensi bakti lingkungan{asrama ? ` ${asrama}` : ''}, rekap per kamar, dan yang belum tugas.
            {asramaAdmin && asramaAdmin !== 'Semua' ? ` Asrama login: ${asramaAdmin}.` : ''}
          </p>
        </div>
        <Link
          href="/bakti-lingkungan/input"
          style={{
            padding: '10px 18px',
            borderRadius: 10,
            background: '#15803d',
            color: '#fff',
            fontWeight: 800,
            textDecoration: 'none',
          }}
        >
          Input Bakti Lingkungan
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
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 14,
          }}
        >
          {daftarAsrama.length > 0 && (
            <div>
              <label style={labelStyle}>Asrama</label>
              <select style={inputStyle} value={asrama} onChange={(e) => gantiAsrama(e.target.value)}>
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
            <label style={labelStyle}>Dari Tanggal</label>
            <input type="date" style={inputStyle} value={dari} onChange={(e) => setDari(e.target.value)} />
          </div>
          <div>
            <label style={labelStyle}>Sampai Tanggal</label>
            <input type="date" style={inputStyle} value={sampai} onChange={(e) => setSampai(e.target.value)} />
          </div>
          <div>
            <label style={labelStyle}>Tingkat</label>
            <select style={inputStyle} value={tingkat} onChange={(e) => gantiTingkat(e.target.value)}>
              <option value="">Semua Tingkat</option>
              {tingkatList.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Kamar</label>
            <select
              style={inputStyle}
              value={kamar}
              onChange={(e) => setKamar(e.target.value)}
              disabled={!asrama || loadingKamar}
            >
              <option value="">{loadingKamar ? 'Memuat kamar...' : 'Semua Kamar'}</option>
              {kamarList.map((k) => (
                <option key={k.kamar} value={k.kamar}>
                  {k.kamar} ({k.jumlah} santri)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Tugas</label>
            <select style={inputStyle} value={tugas} onChange={(e) => setTugas(e.target.value)}>
              <option value="">Semua Tugas</option>
              {tugasList.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Status</label>
            <select style={inputStyle} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Semua Status</option>
              <option value="Hadir">Hadir</option>
              <option value="Izin">Izin</option>
              <option value="Sakit">Sakit</option>
              <option value="-">- Belum</option>
            </select>
          </div>
          <div>
            <label style={labelStyle}>Cari Nama / No. Induk</label>
            <input
              style={inputStyle}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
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
          <button
            type="button"
            style={tombolKedua}
            onClick={cetak}
            disabled={!asrama || !!loadingLaporan}
          >
            {loadingLaporan === 'cetak' ? 'Menyiapkan Cetak...' : 'Cetak'}
          </button>
          <button
            type="button"
            style={tombolKedua}
            onClick={exportExcel}
            disabled={!asrama || !!loadingLaporan}
          >
            {loadingLaporan === 'excel' ? 'Menyiapkan Excel...' : 'Export Excel'}
          </button>
        </div>
      </section>

      {ringkasan && (
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
            gap: 12,
            marginBottom: 16,
          }}
        >
          {kartuRingkas.map((k) => (
            <div key={k.label} style={{ ...cardStyle, marginBottom: 0, padding: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 0.4, color: '#64748b', textTransform: 'uppercase' }}>
                {k.label}
              </div>
              <div style={{ fontSize: 30, fontWeight: 900, color: k.warna }}>{k.nilai}</div>
            </div>
          ))}
        </section>
      )}

      {rekapKamar.length > 0 && (
        <section style={cardStyle}>
          <h2 style={{ fontSize: 18, margin: '0 0 6px' }}>Rekap per Kamar</h2>
          <p style={{ margin: '0 0 14px', color: '#64748b', fontSize: 14 }}>
            Sudah Tugas yang Hadir, Belum Tugas yang Sakit, Izin, atau masih kosong.
            Klik nomor kamar untuk menyaring daftar ke kamar itu.
          </p>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', minWidth: 420, borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={thStyle}>Kamar</th>
                  <th style={thStyle}>Sudah Tugas</th>
                  <th style={thStyle}>Belum Tugas</th>
                </tr>
              </thead>
              <tbody>
                {rekapKamar.map((r) => (
                  <tr key={r.kamar}>
                    <td style={tdStyle}>
                      <button
                        type="button"
                        onClick={() => {
                          setKamar(r.kamar)
                          muatDaftar(1, asrama, r.kamar)
                        }}
                        style={{
                          border: 'none',
                          background: 'none',
                          padding: 0,
                          fontWeight: 800,
                          color: '#0e7490',
                          cursor: 'pointer',
                          fontSize: 14,
                        }}
                      >
                        {r.kamar}
                      </button>
                    </td>
                    <td style={{ ...tdStyle, color: '#166534', fontWeight: 800 }}>{r.sudah}</td>
                    <td style={{ ...tdStyle, color: r.belum ? '#991b1b' : '#475569', fontWeight: 800 }}>{r.belum}</td>
                  </tr>
                ))}
              </tbody>
            </table>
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
            <h2 style={{ fontSize: 18, margin: '0 0 4px' }}>Data Presensi</h2>
            <p style={{ margin: 0, color: '#64748b', fontSize: 14 }}>
              {total} baris sesuai filter. Di halaman ini {belumDiHalaman.length} belum Hadir.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              style={tombolKedua}
              onClick={() => muatDaftar(page - 1)}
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
              onClick={() => muatDaftar(page + 1)}
              disabled={loading || page >= totalHalaman}
            >
              Berikutnya
            </button>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: 980, borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle}>No</th>
                <th style={thStyle}>Tanggal</th>
                <th style={thStyle}>Nama</th>
                <th style={thStyle}>Tingkat / Kamar</th>
                <th style={thStyle}>Tugas</th>
                <th style={thStyle}>Status</th>
                <th style={thStyle}>Keterangan</th>
                <th style={thStyle}>Petugas</th>
                {bolehHapus && <th style={thStyle}>Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {data.map((d, i) => (
                <tr key={`${d.TglBalingDate}-${d.Id}-${d.Tugas}-${i}`} style={{ background: i % 2 ? '#f8fafc' : '#fff' }}>
                  <td style={tdStyle}>{(page - 1) * PAGE_SIZE + i + 1}</td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{d.Tanggal}</td>
                  <td style={tdStyle}>
                    <div style={{ fontWeight: 800 }}>{d.Nama}</div>
                    <div style={{ color: '#64748b', fontSize: 12 }}>{d.Id}</div>
                  </td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                    {d.Tingkat} / {d.Kamar}
                  </td>
                  <td style={tdStyle}>{d.Tugas}</td>
                  <td style={tdStyle}>{badgeStatus(d.Status)}</td>
                  <td style={tdStyle}>{d.Keterangan && d.Keterangan !== '-' ? d.Keterangan : '-'}</td>
                  <td style={tdStyle}>{d.Petugas || '-'}</td>
                  {bolehHapus && (
                    <td style={tdStyle}>
                      <button
                        type="button"
                        onClick={() => mintaHapus(d)}
                        style={{
                          padding: '8px 12px',
                          borderRadius: 8,
                          border: '1px solid #fecaca',
                          background: '#fef2f2',
                          color: '#991b1b',
                          fontWeight: 800,
                          cursor: 'pointer',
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
                  <td style={{ ...tdStyle, color: '#64748b' }} colSpan={bolehHapus ? 9 : 8}>
                    {asrama
                      ? 'Tidak ada presensi bakti lingkungan pada filter ini.'
                      : 'Pilih asrama dulu untuk menampilkan data.'}
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td style={{ ...tdStyle, color: '#64748b' }} colSpan={bolehHapus ? 9 : 8}>
                    Memuat data...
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

