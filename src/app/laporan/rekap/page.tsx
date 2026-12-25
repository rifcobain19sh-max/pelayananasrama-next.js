'use client'

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { getAdmin } from '@/lib/auth'
import { useAksesMenu } from '@/lib/akses'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'
const DAFTAR_ASRAMA = ['Persahabatan', 'Al Madani', 'Al Musthafa', 'Al Fajr', 'Al Nur']

const angkaFmt = new Intl.NumberFormat('id-ID')
const fmt = (v: any) => angkaFmt.format(Number(v || 0))
const rupiah = (v: any) => (v === null || v === undefined ? '-' : `Rp. ${fmt(v)},-`)

function namaPakaian(nama: any) {
  return String(nama || '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()
}

function formatTanggalLocal(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function geserHari(d: Date, jumlah: number) {
  const x = new Date(d)
  x.setDate(x.getDate() + jumlah)
  return x
}

function hitungPreset(preset: string) {
  const kini = new Date()
  const sampai = formatTanggalLocal(kini)
  if (preset === 'hari') return { dari: sampai, sampai }
  if (preset === '7') return { dari: formatTanggalLocal(geserHari(kini, -6)), sampai }
  if (preset === '30') return { dari: formatTanggalLocal(geserHari(kini, -29)), sampai }
  if (preset === '90') return { dari: formatTanggalLocal(geserHari(kini, -89)), sampai }
  const awalBulan = new Date(kini.getFullYear(), kini.getMonth(), 1)
  return { dari: formatTanggalLocal(awalBulan), sampai }
}

function tanggalIndo(iso: string) {
  if (!iso) return '-'
  return new Date(`${iso}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function persenTeks(r: any) {
  if (!r) return '-'
  if (r.persen === null || r.persen === undefined) return r.total > 0 ? 'baru' : '-'
  const tanda = r.persen > 0 ? '+' : ''
  return `${tanda}${String(r.persen).replace('.', ',')}%`
}

function persenNilai(v: any) {
  if (v === null || v === undefined) return '-'
  return `${String(v).replace('.', ',')}%`
}

function lengkapiAsrama(rows: any[], kolom: string[], cakupan?: string) {
  const daftar =
    !cakupan || cakupan === 'Semua Asrama' ? DAFTAR_ASRAMA : [cakupan]
  return daftar.map((asrama) => {
    const ketemu = (rows || []).find((x: any) => x.Asrama === asrama)
    const hasil: any = { Asrama: asrama }
    kolom.forEach((k) => {
      hasil[k] = Number(ketemu?.[k] || 0)
    })
    return hasil
  })
}

function jumlahKolom(rows: any[], kolom: string) {
  return (rows || []).reduce((total, x: any) => total + Number(x?.[kolom] || 0), 0)
}

function selisihTeks(r: any) {
  if (!r) return '-'
  const tanda = r.selisih > 0 ? '+' : ''
  return `${tanda}${fmt(r.selisih)}`
}

const gayaKartu: CSSProperties = {
  background: '#fff',
  border: '1px solid #e2e8f0',
  borderRadius: 12,
  padding: 16,
  boxShadow: '0 1px 2px rgba(15,23,42,0.04)',
}

function Bagian({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <section style={{ marginTop: 28 }}>
      <h2 style={{ fontSize: 20, margin: '0 0 12px', color: '#0f172a' }}>{judul}</h2>
      {children}
    </section>
  )
}

function KartuModul({ judul, data, detail }: any) {
  return (
    <div style={gayaKartu}>
      <div style={{ fontSize: 13, fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>
        {judul}
      </div>
      <div style={{ fontSize: 32, fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>
        {fmt(data?.total)}
      </div>
      <div style={{ fontSize: 13, color: '#64748b' }}>
        Sebelumnya {fmt(data?.sebelumnya)} ({selisihTeks(data)} / {persenTeks(data)})
      </div>
      {detail ? (
        <div style={{ fontSize: 13, color: '#334155', marginTop: 8 }}>{detail}</div>
      ) : null}
    </div>
  )
}

function TabelSederhana({ judul, headers, rows, kolomAngka = [], footer }: any) {
  return (
    <div style={{ ...gayaKartu, padding: 0, overflow: 'hidden' }}>
      <div style={{ padding: '12px 16px', fontWeight: 700, color: '#0f172a' }}>{judul}</div>
      {rows.length === 0 ? (
        <div style={{ padding: '0 16px 16px', color: '#64748b', fontSize: 14 }}>
          Tidak ada data pada periode ini.
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr>
                {headers.map((h: string, i: number) => (
                  <th
                    key={i}
                    style={{
                      textAlign: kolomAngka.includes(i) ? 'right' : 'left',
                      padding: '8px 12px',
                      background: '#f1f5f9',
                      color: '#334155',
                      borderTop: '1px solid #e2e8f0',
                      borderBottom: '1px solid #e2e8f0',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row: any[], ri: number) => (
                <tr key={ri}>
                  {row.map((cell: any, ci: number) => (
                    <td
                      key={ci}
                      style={{
                        textAlign: kolomAngka.includes(ci) ? 'right' : 'left',
                        padding: '7px 12px',
                        borderBottom: '1px solid #f1f5f9',
                        color: '#1e293b',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {typeof cell === 'number' ? fmt(cell) : cell}
                    </td>
                  ))}
                </tr>
              ))}
              {footer ? (
                <tr>
                  {footer.map((cell: any, ci: number) => (
                    <td
                      key={ci}
                      style={{
                        textAlign: kolomAngka.includes(ci) ? 'right' : 'left',
                        padding: '8px 12px',
                        background: '#f8fafc',
                        fontWeight: 800,
                        color: '#0f172a',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {typeof cell === 'number' ? fmt(cell) : cell}
                    </td>
                  ))}
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default function LaporanRekapPage() {
  const [adminInfoSiap, setAdminInfoSiap] = useState(false)
  const aksesHalaman = useAksesMenu('LAPORAN_REKAP')
  const adminSiap = adminInfoSiap && aksesHalaman !== 'loading'
  const bolehAkses = aksesHalaman === 'boleh'
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [namaAdmin, setNamaAdmin] = useState('')
  const [levelAdmin, setLevelAdmin] = useState('')
  const [asramaAdmin, setAsramaAdmin] = useState('')

  const [presetAktif, setPresetAktif] = useState('bulan')
  const [dari, setDari] = useState(() => hitungPreset('bulan').dari)
  const [sampai, setSampai] = useState(() => hitungPreset('bulan').sampai)
  const [asramaPilih, setAsramaPilih] = useState('')

  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [exporting, setExporting] = useState('')

  async function muat(kode: string, d: string, s: string, asrama: string) {
    if (!kode) {
      setError('Kode admin tidak ditemukan di sesi login. Silakan login ulang.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ kodeAdmin: kode, dari: d, sampai: s })
      if (asrama) params.set('asrama', asrama)
      const res = await fetch(`${API}/api/laporan/rekap?${params.toString()}`, {
        cache: 'no-store',
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error || `Gagal memuat laporan (${res.status})`)
      setData(json)
    } catch (e: any) {
      setError(e.message || 'Gagal memuat laporan')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const a: any = getAdmin()
    if (!a) {
      setAdminInfoSiap(true)
      setError('Sesi login tidak ditemukan. Silakan login ulang.')
      return
    }
    const level = String(a.LevelAdmin || a.levelAdmin || '').trim().toLowerCase()
    const kode = String(a.KodeAdmin || a.kodeAdmin || a.Username || a.Kode || '').trim()
    setNamaAdmin(a.NamaAdmin || a.namaAdmin || '')
    setLevelAdmin(level)
    setAsramaAdmin(String(a.AsramaAdmin || a.asramaAdmin || '').trim())
    setKodeAdmin(kode)
    setAdminInfoSiap(true)
  }, [])

  useEffect(() => {
    if (!adminInfoSiap || !kodeAdmin || aksesHalaman !== 'boleh') return
    const awal = hitungPreset('bulan')
    setDari(awal.dari)
    setSampai(awal.sampai)
    muat(kodeAdmin, awal.dari, awal.sampai, '')
  }, [adminInfoSiap, kodeAdmin, aksesHalaman])

  function pilihPreset(preset: string) {
    const p = hitungPreset(preset)
    setPresetAktif(preset)
    setDari(p.dari)
    setSampai(p.sampai)
    muat(kodeAdmin, p.dari, p.sampai, asramaPilih)
  }

  function tampilkanCustom() {
    setPresetAktif('custom')
    muat(kodeAdmin, dari, sampai, asramaPilih)
  }

  function gantiAsrama(v: string) {
    setAsramaPilih(v)
    muat(kodeAdmin, dari, sampai, v)
  }
  function namaFileExport(ext: string) {
    const cakupan = String(data?.scope?.asrama || 'Semua Asrama').replace(/\s+/g, '-')
    return `Laporan-Rekap_${data.periode.dari}_${data.periode.sampai}_${cakupan}.${ext}`
  }

  function buatDaftarTabelExport(): any[] {
    if (!data) return []
    const r = data.ringkasan
    const p = data.penghuni
    const d = data.detail

    const asramaRekom: string[] =
      !data.scope.asrama || data.scope.asrama === 'Semua Asrama'
        ? DAFTAR_ASRAMA
        : [data.scope.asrama]
    const rowsRekomPerAsrama = asramaRekom.map((asrama) => {
      const ambil = (jenis: string) =>
        Number(
          d.rekom.perAsrama.find((x: any) => x.Asrama === asrama && x.Jenis === jenis)?.Total || 0
        )
      const siswa = ambil('Siswa')
      const pendidik = ambil('Pendidik')
      const khusus = ambil('Khusus')
      const mudabbir = ambil('Mudabbir')
      return [asrama, siswa, pendidik, khusus, mudabbir, siswa + pendidik + khusus + mudabbir]
    })

    return [
      {
        sheet: 'Ringkasan',
        judul: 'Ringkasan Periode',
        headers: ['Modul', 'Periode Ini', 'Periode Sebelumnya', 'Selisih', 'Perubahan', 'Keterangan'],
        rows: [
          ['Kesehatan Harian', r.kesehatan.total, r.kesehatan.sebelumnya, r.kesehatan.selisih, persenTeks(r.kesehatan),
            `MI ${fmt(r.kesehatan.mi)} | MTs ${fmt(r.kesehatan.mts)} | MA ${fmt(r.kesehatan.ma)}`],
          ['Ajuan Berobat', r.ajuan.total, r.ajuan.sebelumnya, r.ajuan.selisih, persenTeks(r.ajuan),
            `MI ${fmt(r.ajuan.mi)} | MTs ${fmt(r.ajuan.mts)} | MA ${fmt(r.ajuan.ma)}`],
          ['Suket Berobat', r.suket.total, r.suket.sebelumnya, r.suket.selisih, persenTeks(r.suket),
            `MI ${fmt(r.suket.mi)} | MTs ${fmt(r.suket.mts)} | MA ${fmt(r.suket.ma)}`],
          ['Catatan Pelajar', r.catatan.total, r.catatan.sebelumnya, r.catatan.selisih, persenTeks(r.catatan),
            `Ringan ${fmt(r.catatan.ringan)} | Sedang ${fmt(r.catatan.sedang)} | Berat ${fmt(r.catatan.berat)}`],
          ['Rekomendasi', r.rekom.total, r.rekom.sebelumnya, r.rekom.selisih, persenTeks(r.rekom),
            `Siswa ${fmt(r.rekom.siswa)} | Pendidik ${fmt(r.rekom.pendidik)} | Khusus ${fmt(r.rekom.khusus)} | Mudabbir ${fmt(r.rekom.mudabbir)}`],
          ['Laundry (transaksi)', r.laundry.total, r.laundry.sebelumnya, r.laundry.selisih, persenTeks(r.laundry),
            `Santri ${fmt(r.laundry.santri)} | Kamar ${fmt(r.laundry.kamar)} | Pakaian ${fmt(r.laundry.pakaian)} | Pendapatan ${rupiah(r.laundry.pendapatan)}`],
                    ['Kembali Laundry (nota)', r.kembaliLaundry?.total || 0, r.kembaliLaundry?.sebelumnya || 0, r.kembaliLaundry?.selisih || 0, persenTeks(r.kembaliLaundry),
            `Sudah ${fmt(r.kembaliLaundry?.sudah)} (${persenNilai(r.kembaliLaundry?.persenSudah)}) | Belum ${fmt(r.kembaliLaundry?.belum)} nota | Pakaian belum ${fmt(r.kembaliLaundry?.belumPakaian)} | Nominal belum ${rupiah(r.kembaliLaundry?.belumHarga)} | Konfirmasi periode ini ${fmt(r.kembaliLaundry?.konfirmasi)}`],
          ['Bakti Lingkungan (presensi)', r.bakti?.total || 0, r.bakti?.sebelumnya || 0, r.bakti?.selisih || 0, persenTeks(r.bakti),
            `Hadir ${fmt(r.bakti?.hadir)} (${persenNilai(r.bakti?.persenHadir)}) | Izin ${fmt(r.bakti?.izin)} | Sakit ${fmt(r.bakti?.sakit)} | Belum ${fmt(r.bakti?.belum)} | Santri ${fmt(r.bakti?.santri)} | Kamar ${fmt(r.bakti?.kamar)} | Tugas ${fmt(r.bakti?.tugas)}`],
          ['SARPRA (laporan)', r.sarpra?.total || 0, r.sarpra?.sebelumnya || 0, r.sarpra?.selisih || 0, persenTeks(r.sarpra),
            `Baru ${fmt(r.sarpra?.baru)} | Diproses ${fmt(r.sarpra?.diproses)} | Selesai ${fmt(r.sarpra?.selesai)} | Barang ${fmt(r.sarpra?.jumlahBarang)} | Kamar terdampak ${fmt(r.sarpra?.kamarTerdampak)} | Belum selesai semua ${fmt(r.sarpra?.belumSelesaiSemua)}`],
            ['Titipan Uang (transaksi)', r.titipanUang.total, r.titipanUang.sebelumnya, r.titipanUang.selisih, persenTeks(r.titipanUang),
            `Nominal ${rupiah(r.titipanUang.nominal)} | Sebelumnya ${rupiah(r.titipanUang.nominalSebelumnya)}`],
          ['Titipan Barang (transaksi)', r.titipanBarang.total, r.titipanBarang.sebelumnya, r.titipanBarang.selisih, persenTeks(r.titipanBarang),
            `Santri ${fmt(r.titipanBarang.santri)}`],
        ],
      },
      {
        sheet: 'Ringkasan',
        judul: 'Ringkasan Penghuni Aktif',
        headers: ['Keterangan', 'Laki-laki', 'Perempuan', 'Total'],
        rows: [
          ['Santri', p.santri.lakiLaki, p.santri.perempuan, p.santri.total],
          ['Pendidik', p.pendidik.lakiLaki, p.pendidik.perempuan, p.pendidik.total],
          ['Rasio santri : pendidik', '', '',
            p.rasioSantriPendidik === null ? '-' : `${String(p.rasioSantriPendidik).replace('.', ',')} : 1`],
        ],
      },
      {
        sheet: 'Penghuni',
        judul: 'Santri per Asrama',
        headers: ['Asrama', 'Laki-laki', 'Perempuan', 'MI', 'MTs', 'MA', 'Total'],
        rows: p.santri.perAsrama.map((x: any) => [
          x.Asrama, x.LakiLaki, x.Perempuan, x.MI, x.MTs, x.MA, x.Total,
        ]),
        footer: ['Total', p.santri.lakiLaki, p.santri.perempuan,
          p.santri.perJenjang.find((x: any) => x.Jenjang === 'MI')?.Total || 0,
          p.santri.perJenjang.find((x: any) => x.Jenjang === 'MTs')?.Total || 0,
          p.santri.perJenjang.find((x: any) => x.Jenjang === 'MA')?.Total || 0,
          p.santri.total],
      },
      {
        sheet: 'Penghuni',
        judul: 'Santri per Jenjang',
        headers: ['Jenjang', 'Laki-laki', 'Perempuan', 'Total'],
        rows: p.santri.perJenjang.map((x: any) => [x.Jenjang, x.LakiLaki, x.Perempuan, x.Total]),
        footer: ['Total', p.santri.lakiLaki, p.santri.perempuan, p.santri.total],
      },
      {
        sheet: 'Penghuni',
        judul: 'Santri per Tingkat',
        headers: ['Tingkat', 'Jenjang', 'Laki-laki', 'Perempuan', 'Total'],
        rows: p.santri.perTingkat.map((x: any) => [
          x.Tingkat, x.Jenjang, x.LakiLaki, x.Perempuan, x.Total,
        ]),
        footer: ['Total', '', p.santri.lakiLaki, p.santri.perempuan, p.santri.total],
      },
      {
        sheet: 'Penghuni',
        judul: 'Santri per Asal / Koordinator',
        headers: ['Asal', 'Laki-laki', 'Perempuan', 'Total'],
        rows: p.santri.perAsal.map((x: any) => [x.Asal, x.LakiLaki, x.Perempuan, x.Total]),
        footer: ['Total', p.santri.lakiLaki, p.santri.perempuan, p.santri.total],
      },
      {
        sheet: 'Penghuni',
        judul: 'Pendidik per Unsur',
        headers: ['Unsur', 'Laki-laki', 'Perempuan', 'Total'],
        rows: p.pendidik.perUnsur.map((x: any) => [x.Unsur, x.LakiLaki, x.Perempuan, x.Total]),
        footer: ['Total', p.pendidik.lakiLaki, p.pendidik.perempuan, p.pendidik.total],
      },
      {
        sheet: 'Penghuni',
        judul: 'Pendidik per Tingkat',
        headers: ['Tingkat', 'Laki-laki', 'Perempuan', 'Total'],
        rows: p.pendidik.perTingkat.map((x: any) => [x.Tingkat, x.LakiLaki, x.Perempuan, x.Total]),
        footer: ['Total', p.pendidik.lakiLaki, p.pendidik.perempuan, p.pendidik.total],
      },
      {
        sheet: 'Penghuni',
        judul: 'Pendidik per Asrama',
        headers: ['Asrama', 'Andalan', 'MBT', 'GSB', 'Total'],
        rows: p.pendidik.perAsrama.map((x: any) => [x.Asrama, x.Andalan, x.MBT, x.GSB, x.Total]),
        footer: ['Total',
          p.pendidik.perUnsur.find((x: any) => x.Unsur === 'Andalan')?.Total || 0,
          p.pendidik.perUnsur.find((x: any) => x.Unsur === 'MBT')?.Total || 0,
          p.pendidik.perUnsur.find((x: any) => x.Unsur === 'GSB')?.Total || 0,
          p.pendidik.total],
      },
      {
        sheet: 'Rombel',
        judul: 'Santri per Rombel',
        headers: ['Tingkat', 'Jenjang', 'Rombel', 'Laki-laki', 'Perempuan', 'Total'],
        rows: p.santri.perRombel.map((x: any) => [
          x.Tingkat, x.Jenjang, x.Kelas, x.LakiLaki, x.Perempuan, x.Total,
        ]),
        footer: ['Total', '', '', p.santri.lakiLaki, p.santri.perempuan, p.santri.total],
      },
      {
        sheet: 'Kesehatan',
        judul: 'Kesehatan Harian per Asrama',
        headers: ['Asrama', 'MI', 'MTs', 'MA', 'Total'],
        rows: lengkapiAsrama(
          d.kesehatan.perAsrama,
          ['MI', 'MTs', 'MA', 'Total'],
          data.scope.asrama
        ).map((x: any) => [x.Asrama, x.MI, x.MTs, x.MA, x.Total]),
        footer: [
          'Total',
          jumlahKolom(d.kesehatan.perAsrama, 'MI'),
          jumlahKolom(d.kesehatan.perAsrama, 'MTs'),
          jumlahKolom(d.kesehatan.perAsrama, 'MA'),
          jumlahKolom(d.kesehatan.perAsrama, 'Total'),
        ],
      },
      {
        sheet: 'Kesehatan',
        judul: 'Jenis Sakit Terbanyak',
        headers: ['No', 'Jenis Sakit', 'Total'],
        rows: d.kesehatan.jenisTerbanyak.map((x: any, i: number) => [i + 1, x.JenisSakit, x.Total]),
      },
      {
        sheet: 'Kesehatan',
        judul: 'Ajuan Berobat per Asrama',
        headers: ['Asrama', 'MI', 'MTs', 'MA', 'Total'],
        rows: lengkapiAsrama(
          d.ajuan.perAsrama,
          ['MI', 'MTs', 'MA', 'Total'],
          data.scope.asrama
        ).map((x: any) => [x.Asrama, x.MI, x.MTs, x.MA, x.Total]),
        footer: [
          'Total',
          jumlahKolom(d.ajuan.perAsrama, 'MI'),
          jumlahKolom(d.ajuan.perAsrama, 'MTs'),
          jumlahKolom(d.ajuan.perAsrama, 'MA'),
          jumlahKolom(d.ajuan.perAsrama, 'Total'),
        ],
      },
      {
        sheet: 'Kesehatan',
        judul: 'Tujuan Ajuan Terbanyak',
        headers: ['No', 'Tujuan', 'Total'],
        rows: d.ajuan.tujuanTerbanyak.map((x: any, i: number) => [i + 1, x.TujuanAjuan, x.Total]),
      },
      {
        sheet: 'Kesehatan',
        judul: 'Suket Berobat per Asrama',
        headers: ['Asrama', 'MI', 'MTs', 'MA', 'Total'],
        rows: lengkapiAsrama(
          d.suket.perAsrama,
          ['MI', 'MTs', 'MA', 'Total'],
          data.scope.asrama
        ).map((x: any) => [x.Asrama, x.MI, x.MTs, x.MA, x.Total]),
        footer: [
          'Total',
          jumlahKolom(d.suket.perAsrama, 'MI'),
          jumlahKolom(d.suket.perAsrama, 'MTs'),
          jumlahKolom(d.suket.perAsrama, 'MA'),
          jumlahKolom(d.suket.perAsrama, 'Total'),
        ],
      },
      {
        sheet: 'Catatan-Rekom',
        judul: 'Catatan Pelajar per Asrama',
        headers: ['Asrama', 'Ringan', 'Sedang', 'Berat', 'Total'],
        rows: lengkapiAsrama(
          d.catatan.perAsrama,
          ['Ringan', 'Sedang', 'Berat', 'Total'],
          data.scope.asrama
        ).map((x: any) => [x.Asrama, x.Ringan, x.Sedang, x.Berat, x.Total]),
        footer: [
          'Total',
          jumlahKolom(d.catatan.perAsrama, 'Ringan'),
          jumlahKolom(d.catatan.perAsrama, 'Sedang'),
          jumlahKolom(d.catatan.perAsrama, 'Berat'),
          jumlahKolom(d.catatan.perAsrama, 'Total'),
        ],
      },
      {
        sheet: 'Catatan-Rekom',
        judul: 'Kasus Terbanyak',
        headers: ['No', 'Kode', 'Kasus', 'Total'],
        rows: d.catatan.kasusTerbanyak.map((x: any, i: number) => [
          i + 1, x.KodeKasus, x.NamaKasus, x.Total,
        ]),
      },
      {
        sheet: 'Catatan-Rekom',
        judul: 'Rekomendasi per Asrama',
        headers: ['Asrama', 'Siswa', 'Pendidik', 'Khusus', 'Mudabbir', 'Total'],
        rows: rowsRekomPerAsrama,
        footer: [
          'Total',
          r.rekom.siswa,
          r.rekom.pendidik,
          r.rekom.khusus,
          r.rekom.mudabbir,
          r.rekom.total,
        ],
      },
      {
        sheet: 'Catatan-Rekom',
        judul: 'Tujuan Eksternal Terbanyak',
        headers: ['No', 'Tujuan', 'Total'],
        rows: d.rekom.tujuanTerbanyak.map((x: any, i: number) => [i + 1, x.Tujuan, x.Total]),
      },
      {
        sheet: 'Laundry-Titipan',
        judul: 'Laundry per Status',
        headers: ['Status', 'Transaksi', 'Santri', 'Pakaian', 'Pendapatan (Rp)'],
        rows: d.laundry.status.map((x: any) => [
          x.Status, x.Transaksi, x.Santri, x.Pakaian, x.Pendapatan,
        ]),
        footer: [
          'Total',
          r.laundry.total,
          r.laundry.santri,
          r.laundry.pakaian,
          r.laundry.pendapatan,
        ],
        catatan:
          'Catatan: Total Santri adalah santri unik. Santri yang sama bisa tercatat pada status Harian dan Seragam, sehingga Total Santri bukan penjumlahan kolom Santri.',
      },
      {
        sheet: 'Laundry-Titipan',
        judul: 'Jenis Pakaian Terbanyak',
        headers: ['No', 'Jenis', 'Jumlah', 'Pendapatan (Rp)'],
        rows: d.laundry.jenisTerbanyak.map((x: any, i: number) => [
          i + 1, namaPakaian(x.Jenis), x.Jumlah, x.Pendapatan,
        ]),
      },
      {
        sheet: 'Laundry-Titipan',
        judul: 'Kamar Laundry Terbanyak',
        headers: ['Kamar', 'Transaksi', 'Santri', 'Pakaian', 'Pendapatan (Rp)'],
        rows: d.laundry.kamarTerbanyak.map((x: any) => [
          x.Kamar, x.Transaksi, x.Santri, x.Pakaian, x.Pendapatan,
        ]),
      },
      {
        sheet: 'Laundry-Titipan',
        judul: 'Titipan Uang per Asrama',
        headers: ['Asrama', 'Transaksi', 'Nominal (Rp)'],
        rows: lengkapiAsrama(
          d.titipanUang.perAsrama,
          ['Transaksi', 'Nominal'],
          data.scope.asrama
        ).map((x: any) => [x.Asrama, x.Transaksi, x.Nominal]),
        footer: ['Total', r.titipanUang.total, r.titipanUang.nominal],
      },
      {
        sheet: 'Laundry-Titipan',
        judul: 'Titipan Barang per Asrama',
        headers: ['Asrama', 'Transaksi', 'Santri'],
        rows: lengkapiAsrama(
          d.titipanBarang.perAsrama,
          ['Transaksi', 'Santri'],
          data.scope.asrama
        ).map((x: any) => [x.Asrama, x.Transaksi, x.Santri]),
        footer: ['Total', r.titipanBarang.total, r.titipanBarang.santri],
      },
            {
        sheet: 'Kembali-Bakti-SARPRA',
        judul: 'Kembali Laundry per Tingkat',
        headers: ['Tingkat', 'Nota', 'Sudah', 'Belum', 'Pakaian Belum', 'Nominal Belum (Rp)'],
        rows: (d.kembaliLaundry?.perTingkat || []).map((x: any) => [
          x.Tingkat, x.Total, x.Sudah, x.Belum, x.BelumPakaian, x.BelumHarga,
        ]),
        footer: [
          'Total',
          r.kembaliLaundry?.total || 0,
          r.kembaliLaundry?.sudah || 0,
          r.kembaliLaundry?.belum || 0,
          r.kembaliLaundry?.belumPakaian || 0,
          r.kembaliLaundry?.belumHarga || 0,
        ],
      },
      {
        sheet: 'Kembali-Bakti-SARPRA',
        judul: 'Nota Belum Kembali Tertua',
        headers: ['Tanggal', 'No Nota', 'Tingkat', 'Kamar', 'No Tas', 'Pakaian', 'Harga (Rp)'],
        rows: (d.kembaliLaundry?.belumTertua || []).map((x: any) => [
          tanggalIndo(x.Tanggal), x.NoTransaksi, x.Tingkat, x.Kamar, x.NoTas, x.Pakaian, x.Harga,
        ]),
      },
      {
        sheet: 'Kembali-Bakti-SARPRA',
        judul: 'Bakti Lingkungan per Asrama',
        headers: ['Asrama', 'Total', 'Hadir', 'Izin', 'Sakit', 'Belum'],
        rows: lengkapiAsrama(
          d.bakti?.perAsrama || [],
          ['Total', 'Hadir', 'Izin', 'Sakit', 'Belum'],
          data.scope.asrama
        ).map((x: any) => [x.Asrama, x.Total, x.Hadir, x.Izin, x.Sakit, x.Belum]),
        footer: [
          'Total',
          r.bakti?.total || 0,
          r.bakti?.hadir || 0,
          r.bakti?.izin || 0,
          r.bakti?.sakit || 0,
          r.bakti?.belum || 0,
        ],
      },
      {
        sheet: 'Kembali-Bakti-SARPRA',
        judul: 'Bakti Lingkungan per Tugas',
        headers: ['Tugas', 'Total', 'Hadir', 'Izin', 'Sakit', 'Belum'],
        rows: (d.bakti?.perTugas || []).map((x: any) => [
          x.Tugas, x.Total, x.Hadir, x.Izin, x.Sakit, x.Belum,
        ]),
        footer: [
          'Total',
          r.bakti?.total || 0,
          r.bakti?.hadir || 0,
          r.bakti?.izin || 0,
          r.bakti?.sakit || 0,
          r.bakti?.belum || 0,
        ],
      },
      {
        sheet: 'Kembali-Bakti-SARPRA',
        judul: 'Kamar dengan Ketidakhadiran Bakti Terbanyak',
        headers: ['Asrama', 'Kamar', 'Tugas', 'Total', 'Hadir', 'Izin', 'Sakit', 'Belum'],
        rows: (d.bakti?.kamarBelum || []).map((x: any) => [
          x.Asrama, x.Kamar, x.Tugas, x.Total, x.Hadir, x.Izin, x.Sakit, x.Belum,
        ]),
      },
      {
        sheet: 'Kembali-Bakti-SARPRA',
        judul: 'SARPRA per Asrama',
        headers: ['Asrama', 'Total', 'Baru', 'Diproses', 'Selesai', 'Jumlah Barang'],
        rows: lengkapiAsrama(
          d.sarpra?.perAsrama || [],
          ['Total', 'Baru', 'Diproses', 'Selesai', 'JumlahBarang'],
          data.scope.asrama
        ).map((x: any) => [
          x.Asrama, x.Total, x.Baru, x.Diproses, x.Selesai, x.JumlahBarang,
        ]),
        footer: [
          'Total',
          r.sarpra?.total || 0,
          r.sarpra?.baru || 0,
          r.sarpra?.diproses || 0,
          r.sarpra?.selesai || 0,
          r.sarpra?.jumlahBarang || 0,
        ],
      },
      {
        sheet: 'Kembali-Bakti-SARPRA',
        judul: 'SARPRA per Kategori',
        headers: ['Kategori', 'Laporan', 'Belum Selesai', 'Jumlah Barang'],
        rows: (d.sarpra?.perKategori || []).map((x: any) => [
          x.Kategori, x.Total, x.BelumSelesai, x.JumlahBarang,
        ]),
        footer: [
          'Total',
          jumlahKolom(d.sarpra?.perKategori || [], 'Total'),
          jumlahKolom(d.sarpra?.perKategori || [], 'BelumSelesai'),
          jumlahKolom(d.sarpra?.perKategori || [], 'JumlahBarang'),
        ],
      },
      {
        sheet: 'Kembali-Bakti-SARPRA',
        judul: 'SARPRA per Kondisi',
        headers: ['Kondisi', 'Laporan', 'Belum Selesai', 'Jumlah Barang'],
        rows: (d.sarpra?.perKondisi || []).map((x: any) => [
          x.Kondisi, x.Total, x.BelumSelesai, x.JumlahBarang,
        ]),
        footer: [
          'Total',
          jumlahKolom(d.sarpra?.perKondisi || [], 'Total'),
          jumlahKolom(d.sarpra?.perKondisi || [], 'BelumSelesai'),
          jumlahKolom(d.sarpra?.perKondisi || [], 'JumlahBarang'),
        ],
      },
      {
        sheet: 'Kembali-Bakti-SARPRA',
        judul: 'SARPRA Belum Selesai Tertua',
        headers: ['Tanggal', 'No Laporan', 'Asrama', 'Tingkat / Kamar', 'Kategori', 'Jenis', 'Kondisi', 'Jumlah', 'Status'],
        rows: (d.sarpra?.belumSelesai || []).map((x: any) => [
          tanggalIndo(x.Tanggal), x.NoLaporan || '-', x.Asrama, `${x.Tingkat} / ${x.Kamar}`,
          x.Kategori, x.Jenis, x.Kondisi, x.Jumlah, x.Status,
        ]),
      },
      {
        sheet: 'Tren',
        judul: 'Tren Harian Semua Modul',
        headers: ['Tanggal', 'Kesehatan', 'Ajuan', 'Suket', 'Catatan', 'Rekom', 'Laundry',
          'Kembali Laundry', 'Bakti', 'SARPRA', 'Titipan Uang', 'Titipan Barang', 'Total'],
        rows: (data.tren || []).map((x: any) => [
          x.tanggal, x.kesehatan, x.ajuan, x.suket, x.catatan, x.rekom, x.laundry,
          x.kembaliLaundry || 0, x.bakti || 0, x.sarpra || 0,
          x.titipanUang, x.titipanBarang, x.total,
        ]),
      },
    ]
  }

  async function exportExcel() {
    if (!data || exporting) return
    setExporting('excel')
    setError('')
    try {
      const modulExcel: any = await import('exceljs')
      const ExcelJS = modulExcel.default || modulExcel
      const modulSaver: any = await import('file-saver')
      const saveAs = modulSaver.saveAs || modulSaver.default

      const wb = new ExcelJS.Workbook()
      wb.creator = data.scope.namaAdmin || namaAdmin || 'Pelayanan Asrama'
      wb.created = new Date()

      const grup = new Map<string, any[]>()
      buatDaftarTabelExport().forEach((tabel) => {
        if (!grup.has(tabel.sheet)) grup.set(tabel.sheet, [])
        grup.get(tabel.sheet)?.push(tabel)
      })

      const garis = {
        top: { style: 'thin', color: { argb: 'E2E8F0' } },
        left: { style: 'thin', color: { argb: 'E2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'E2E8F0' } },
        right: { style: 'thin', color: { argb: 'E2E8F0' } },
      }

      for (const [namaSheet, tabels] of Array.from(grup.entries())) {
        const ws = wb.addWorksheet(namaSheet)
        const maksKolom = Math.max(6, ...tabels.map((t: any) => t.headers.length))
        const lebar = Array(maksKolom).fill(12)
        const catatLebar = (row: any[]) => {
          row.forEach((cell, i) => {
            const panjang = String(cell ?? '').length + 2
            lebar[i] = Math.min(44, Math.max(lebar[i] || 12, panjang))
          })
        }

        ws.mergeCells(1, 1, 1, maksKolom)
        const kop1 = ws.getCell(1, 1)
        kop1.value = 'PELAYANAN ASRAMA'
        kop1.font = { size: 16, bold: true, color: { argb: '0F172A' } }
        kop1.alignment = { horizontal: 'center', vertical: 'middle' }
        ws.getRow(1).height = 24

        ws.mergeCells(2, 1, 2, maksKolom)
        const kop2 = ws.getCell(2, 1)
        kop2.value = 'LAPORAN REKAP SEMUA MODUL'
        kop2.font = { size: 13, bold: true, color: { argb: '047857' } }
        kop2.alignment = { horizontal: 'center', vertical: 'middle' }
        ws.getRow(2).height = 20

      ws.mergeCells(3, 1, 3, maksKolom)
      ws.getCell(3, 1).value =
        `Periode: ${tanggalIndo(data.periode.dari)} sampai ${tanggalIndo(data.periode.sampai)}` +
        `\nPembanding: ${tanggalIndo(data.periode.pembanding.dari)} sampai ${tanggalIndo(data.periode.pembanding.sampai)}`
      ws.getCell(3, 1).alignment = {
        horizontal: 'center',
        vertical: 'middle',
        wrapText: true,
      }
      ws.getRow(3).height = 30

        ws.mergeCells(4, 1, 4, maksKolom)
        ws.getCell(4, 1).value =
          `Cakupan: ${data.scope.asrama} | Penyusun: ${data.scope.namaAdmin || namaAdmin}`
        ws.getCell(4, 1).alignment = { horizontal: 'center' }

        let baris = 6
        for (const tabel of tabels) {
          ws.mergeCells(baris, 1, baris, Math.max(tabel.headers.length, 1))
          const judulCell = ws.getCell(baris, 1)
          judulCell.value = tabel.judul
          judulCell.font = { size: 12, bold: true, color: { argb: '065F46' } }
          judulCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'D1FAE5' } }
          judulCell.alignment = { vertical: 'middle' }
          ws.getRow(baris).height = 22
          baris++

          if (!tabel.rows.length) {
            ws.mergeCells(baris, 1, baris, Math.max(tabel.headers.length, 1))
            const kosong = ws.getCell(baris, 1)
            kosong.value = 'Tidak ada data pada periode ini.'
            kosong.font = { italic: true, color: { argb: '64748B' } }
            baris += 2
            continue
          }

          tabel.headers.forEach((h: string, i: number) => {
            const cell = ws.getCell(baris, i + 1)
            cell.value = h
            cell.font = { bold: true, color: { argb: 'FFFFFF' } }
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '047857' } }
            cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
            cell.border = garis
          })
          catatLebar(tabel.headers)
          baris++

          const semuaBaris = [...tabel.rows, ...(tabel.footer ? [tabel.footer] : [])]
          semuaBaris.forEach((row: any[], ri: number) => {
            const isFooter = Boolean(tabel.footer) && ri === semuaBaris.length - 1
            row.forEach((nilai: any, i: number) => {
              const cell = ws.getCell(baris, i + 1)
              cell.value = nilai
              cell.border = garis
              cell.alignment = {
                vertical: 'middle',
                wrapText: true,
                horizontal: typeof nilai === 'number' ? 'right' : 'left',
              }
              if (typeof nilai === 'number') cell.numFmt = '#,##0'
              if (isFooter) {
                cell.font = { bold: true, color: { argb: '0F172A' } }
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F1F5F9' } }
              }
            })
          catatLebar(row.map((c: any) => (typeof c === 'number' ? fmt(c) : c)))
          baris++
        })
        if (tabel.catatan) {
          ws.mergeCells(baris, 1, baris, Math.max(tabel.headers.length, 1))
          const catatanCell = ws.getCell(baris, 1)
          catatanCell.value = tabel.catatan
          catatanCell.font = { size: 10, italic: true, color: { argb: '64748B' } }
          catatanCell.alignment = { vertical: 'middle', wrapText: true }
          ws.getRow(baris).height = 28
          baris++
        }
        baris++
        }

        lebar.forEach((w, i) => {
          ws.getColumn(i + 1).width = w
        })
        ws.pageSetup = {
          orientation: 'landscape',
          paperSize: 9,
          fitToPage: true,
          fitToWidth: 1,
          fitToHeight: 0,
        }
        ws.printTitles = '1:4'
        ws.views = [{ state: 'frozen', ySplit: 5 }]
      }

      const buffer = await wb.xlsx.writeBuffer()
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })
      saveAs(blob, namaFileExport('xlsx'))
    } catch (e: any) {
      setError(e.message || 'Gagal export Excel')
    } finally {
      setExporting('')
    }
  }

  async function exportPdf() {
    if (!data || exporting) return
    setExporting('pdf')
    setError('')
    try {
      const modulPdf: any = await import('jspdf')
      const jsPDF = modulPdf.default || modulPdf.jsPDF
      const modulAutoTable: any = await import('jspdf-autotable')
      const autoTable = modulAutoTable.default || modulAutoTable

      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
      const lebarHalaman = doc.internal.pageSize.getWidth()
      const tinggiHalaman = doc.internal.pageSize.getHeight()

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(16)
      doc.setTextColor(15, 23, 42)
      doc.text('PELAYANAN ASRAMA', lebarHalaman / 2, 14, { align: 'center' })
      doc.setFontSize(14)
      doc.setTextColor(4, 120, 87)
      doc.text('LAPORAN REKAP SEMUA MODUL', lebarHalaman / 2, 21, { align: 'center' })
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(10)
      doc.setTextColor(51, 65, 85)
      doc.text(
        `Periode: ${tanggalIndo(data.periode.dari)} sampai ${tanggalIndo(data.periode.sampai)}` +
          ` | Pembanding: ${tanggalIndo(data.periode.pembanding.dari)} sampai ${tanggalIndo(data.periode.pembanding.sampai)}`,
        lebarHalaman / 2,
        27,
        { align: 'center' }
      )
      doc.text(`Cakupan: ${data.scope.asrama}`, 12, 33)
      doc.text(`Penyusun: ${data.scope.namaAdmin || namaAdmin}`, lebarHalaman - 12, 33, {
        align: 'right',
      })
      doc.setDrawColor(4, 120, 87)
      doc.setLineWidth(0.6)
      doc.line(12, 36, lebarHalaman - 12, 36)

      let y = 42
      const formatBaris = (row: any[]) =>
        row.map((c: any) => (typeof c === 'number' ? fmt(c) : String(c ?? '')))

      for (const tabel of buatDaftarTabelExport()) {
        if (y > 178) {
          doc.addPage()
          y = 16
        }
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(11)
        doc.setTextColor(15, 23, 42)
        doc.text(tabel.judul, 12, y)
        y += 3

        autoTable(doc, {
          startY: y,
          head: [tabel.headers],
          body: tabel.rows.length
            ? tabel.rows.map(formatBaris)
            : [[{
                content: 'Tidak ada data pada periode ini',
                colSpan: tabel.headers.length,
                styles: { halign: 'center', textColor: [100, 116, 139] },
              }]],
          foot: tabel.footer ? [formatBaris(tabel.footer)] : undefined,
          theme: 'grid',
          styles: { font: 'helvetica', fontSize: 8, cellPadding: 1.6, valign: 'middle' },
          headStyles: { fillColor: [4, 120, 87], textColor: [255, 255, 255], fontStyle: 'bold' },
          footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
          alternateRowStyles: { fillColor: [248, 250, 252] },
          margin: { left: 12, right: 12, top: 16, bottom: 14 },
          didDrawPage: () => {
            doc.setFont('helvetica', 'normal')
            doc.setFontSize(8)
            doc.setTextColor(100, 116, 139)
            doc.text(
              `Laporan Rekap | ${tanggalIndo(data.periode.dari)} - ${tanggalIndo(data.periode.sampai)} | ${data.scope.asrama}`,
              12,
              tinggiHalaman - 7
            )
            doc.text(`Halaman ${doc.getNumberOfPages()}`, lebarHalaman - 12, tinggiHalaman - 7, {
              align: 'right',
            })
          },
        })
      y = (doc as any).lastAutoTable.finalY + 5
      if (tabel.catatan) {
        if (y > tinggiHalaman - 18) {
          doc.addPage()
          y = 16
        }
        doc.setFont('helvetica', 'italic')
        doc.setFontSize(8)
        doc.setTextColor(100, 116, 139)
        const barisCatatan = doc.splitTextToSize(tabel.catatan, lebarHalaman - 24)
        doc.text(barisCatatan, 12, y)
        y += barisCatatan.length * 4 + 4
      } else {
        y += 4
      }
    }

      if (y > 160) {
        doc.addPage()
        y = 20
      }
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(10)
      doc.setTextColor(15, 23, 42)
      doc.text(`Dicetak pada ${tanggalIndo(formatTanggalLocal(new Date()))}`, 12, y)
      y += 10
    doc.text('Penyusun,', 35, y)
    doc.text('Mengetahui,', 205, y)
    y += 6
    doc.text(
      data.scope.asramaMudabbir
        ? `Mudabbir Asrama ${data.scope.asramaMudabbir}`
        : 'Mudabbir',
      205,
      y
    )
      y += 24
      doc.setDrawColor(15, 23, 42)
      doc.setLineWidth(0.3)
      doc.line(35, y, 95, y)
      doc.line(205, y, 265, y)
      y += 6
    doc.setFont('helvetica', 'bold')
    doc.text(data.scope.namaAdmin || namaAdmin || '', 35, y)
    doc.text(data.scope.namaMudabbir || '(............................)', 205, y)

      doc.save(namaFileExport('pdf'))
    } catch (e: any) {
      setError(e.message || 'Gagal export PDF')
    } finally {
      setExporting('')
    }
  }
  const bolehPilihAsrama = levelAdmin === 'creator' || asramaAdmin === 'Semua'

  const gayaTombolPreset = (aktif: boolean): CSSProperties => ({
    padding: '8px 14px',
    borderRadius: 999,
    border: aktif ? '1px solid #047857' : '1px solid #cbd5e1',
    background: aktif ? '#047857' : '#fff',
    color: aktif ? '#fff' : '#334155',
    fontWeight: 700,
    fontSize: 14,
    cursor: 'pointer',
  })

  const gayaInput: CSSProperties = {
    padding: '8px 10px',
    borderRadius: 8,
    border: '1px solid #cbd5e1',
    fontSize: 14,
    background: '#fff',
    color: '#0f172a',
  }

  if (adminSiap && !bolehAkses) {
    return (
      <div style={{ maxWidth: 900, margin: '0 auto', padding: 16 }}>
        <div style={gayaKartu}>
          <h1 style={{ fontSize: 22, marginTop: 0 }}>Laporan Rekap</h1>
          <p style={{ color: '#b91c1c', fontWeight: 700 }}>
Akses ditolak. Akun kamu belum diberi akses Laporan Rekap. Minta admin mencentang menu Laporan Rekap di Akses User.
          </p>
          {error ? <p style={{ color: '#64748b' }}>{error}</p> : null}
        </div>
      </div>
    )
  }

  const r = data?.ringkasan
  const p = data?.penghuni
  const d = data?.detail

  const asramaRekom: string[] = d
    ? !data.scope.asrama || data.scope.asrama === 'Semua Asrama'
      ? DAFTAR_ASRAMA
      : [data.scope.asrama]
    : []
  const rowsRekomPerAsrama = asramaRekom.map((asrama) => {
    const ambil = (jenis: string) =>
      Number(
        d.rekom.perAsrama.find((x: any) => x.Asrama === asrama && x.Jenis === jenis)?.Total || 0
      )
    const siswa = ambil('Siswa')
    const pendidik = ambil('Pendidik')
    const khusus = ambil('Khusus')
    const mudabbir = ambil('Mudabbir')
    return [asrama, siswa, pendidik, khusus, mudabbir, siswa + pendidik + khusus + mudabbir]
  })

  const tren: any[] = data?.tren || []
  const trenMaks = Math.max(1, ...tren.map((x: any) => Number(x.total || 0)))

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: 16 }}>
      <h1 style={{ fontSize: 26, margin: '4px 0 4px', color: '#0f172a' }}>Laporan Rekap</h1>
      <p style={{ margin: '0 0 16px', color: '#64748b' }}>
        Rekap semua modul untuk mudabbir dan yayasan, lengkap dengan data penghuni dan pembanding
        periode sebelumnya.
      </p>

      <div style={gayaKartu}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          <button style={gayaTombolPreset(presetAktif === 'hari')} onClick={() => pilihPreset('hari')}>
            Hari Ini
          </button>
          <button style={gayaTombolPreset(presetAktif === '7')} onClick={() => pilihPreset('7')}>
            7 Hari
          </button>
          <button style={gayaTombolPreset(presetAktif === '30')} onClick={() => pilihPreset('30')}>
            30 Hari
          </button>
          <button style={gayaTombolPreset(presetAktif === 'bulan')} onClick={() => pilihPreset('bulan')}>
            Bulan Ini
          </button>
          <button style={gayaTombolPreset(presetAktif === '90')} onClick={() => pilihPreset('90')}>
            90 Hari
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'end' }}>
          <label style={{ display: 'grid', gap: 4, fontSize: 13, fontWeight: 700, color: '#475569' }}>
            Dari
            <input
              type="date"
              value={dari}
              onChange={(e) => setDari(e.target.value)}
              style={gayaInput}
            />
          </label>
          <label style={{ display: 'grid', gap: 4, fontSize: 13, fontWeight: 700, color: '#475569' }}>
            Sampai
            <input
              type="date"
              value={sampai}
              onChange={(e) => setSampai(e.target.value)}
              style={gayaInput}
            />
          </label>
          {bolehPilihAsrama ? (
            <label style={{ display: 'grid', gap: 4, fontSize: 13, fontWeight: 700, color: '#475569' }}>
              Asrama
              <select
                value={asramaPilih}
                onChange={(e) => gantiAsrama(e.target.value)}
                style={gayaInput}
              >
                <option value="">Semua Asrama</option>
                {DAFTAR_ASRAMA.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <div style={{ fontSize: 14, color: '#334155', paddingBottom: 9 }}>
              Asrama: <strong>{data?.scope?.asrama || asramaAdmin || '-'}</strong>
            </div>
          )}
          <button
            onClick={tampilkanCustom}
            style={{
              padding: '9px 18px',
              borderRadius: 8,
              border: '1px solid #047857',
              background: '#047857',
              color: '#fff',
              fontWeight: 800,
              fontSize: 14,
              cursor: 'pointer',
            }}
          >
            Tampilkan
          </button>
            <button
            onClick={exportExcel}
            disabled={!data || loading || Boolean(exporting)}
            style={{
              padding: '9px 16px',
              borderRadius: 8,
              border: '1px solid #047857',
              background: '#fff',
              color: '#047857',
              fontWeight: 800,
              fontSize: 14,
              cursor: !data || loading || exporting ? 'not-allowed' : 'pointer',
              opacity: !data || loading || exporting ? 0.55 : 1,
            }}
          >
            {exporting === 'excel' ? 'Membuat Excel...' : 'Export Excel'}
          </button>
          <button
            onClick={exportPdf}
            disabled={!data || loading || Boolean(exporting)}
            style={{
              padding: '9px 16px',
              borderRadius: 8,
              border: '1px solid #b91c1c',
              background: '#fff',
              color: '#b91c1c',
              fontWeight: 800,
              fontSize: 14,
              cursor: !data || loading || exporting ? 'not-allowed' : 'pointer',
              opacity: !data || loading || exporting ? 0.55 : 1,
            }}
          >
            {exporting === 'pdf' ? 'Membuat PDF...' : 'Export PDF'}
          </button>
          {loading ? <span style={{ color: '#64748b', paddingBottom: 9 }}>Memuat...</span> : null}
        </div>

        {data ? (
          <div style={{ marginTop: 14, fontSize: 14, color: '#334155', lineHeight: 1.7 }}>
            <div>
              Periode: <strong>{tanggalIndo(data.periode.dari)}</strong> sampai{' '}
              <strong>{tanggalIndo(data.periode.sampai)}</strong> ({fmt(data.periode.hari)} hari)
            </div>
            <div>
              Pembanding: {tanggalIndo(data.periode.pembanding.dari)} sampai{' '}
              {tanggalIndo(data.periode.pembanding.sampai)}
            </div>
            <div>
              Cakupan: <strong>{data.scope.asrama}</strong> | Penyusun:{' '}
              {data.scope.namaAdmin || namaAdmin}
            </div>
          </div>
        ) : null}
      </div>

      {error ? (
        <div
          style={{
            marginTop: 16,
            padding: 14,
            borderRadius: 10,
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            fontWeight: 700,
          }}
        >
          {error}
        </div>
      ) : null}

      {data && r && p && d ? (
        <>
          <Bagian judul="Ringkasan Periode">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: 12,
              }}
            >
              <KartuModul
                judul="Kesehatan Harian"
                data={r.kesehatan}
                detail={`MI ${fmt(r.kesehatan.mi)} | MTs ${fmt(r.kesehatan.mts)} | MA ${fmt(r.kesehatan.ma)}`}
              />
              <KartuModul
                judul="Ajuan Berobat"
                data={r.ajuan}
                detail={`MI ${fmt(r.ajuan.mi)} | MTs ${fmt(r.ajuan.mts)} | MA ${fmt(r.ajuan.ma)}`}
              />
              <KartuModul
                judul="Suket Berobat"
                data={r.suket}
                detail={`MI ${fmt(r.suket.mi)} | MTs ${fmt(r.suket.mts)} | MA ${fmt(r.suket.ma)}`}
              />
              <KartuModul
                judul="Catatan Pelajar"
                data={r.catatan}
                detail={`Ringan ${fmt(r.catatan.ringan)} | Sedang ${fmt(r.catatan.sedang)} | Berat ${fmt(r.catatan.berat)}`}
              />
              <KartuModul
                judul="Rekomendasi"
                data={r.rekom}
                detail={`Siswa ${fmt(r.rekom.siswa)} | Pendidik ${fmt(r.rekom.pendidik)} | Khusus ${fmt(r.rekom.khusus)} | Mudabbir ${fmt(r.rekom.mudabbir)}`}
              />
              <KartuModul
                judul="Laundry"
                data={r.laundry}
                detail={`Santri ${fmt(r.laundry.santri)} | Kamar ${fmt(r.laundry.kamar)} | Pakaian ${fmt(r.laundry.pakaian)} | Pendapatan ${rupiah(r.laundry.pendapatan)}`}
              />
                            <KartuModul
                judul="Kembali Laundry"
                data={r.kembaliLaundry}
                detail={`Sudah ${fmt(r.kembaliLaundry?.sudah)} (${persenNilai(r.kembaliLaundry?.persenSudah)}) | Belum ${fmt(r.kembaliLaundry?.belum)} nota | Nominal belum ${rupiah(r.kembaliLaundry?.belumHarga)} | Konfirmasi periode ini ${fmt(r.kembaliLaundry?.konfirmasi)}`}
              />
              <KartuModul
                judul="Bakti Lingkungan"
                data={r.bakti}
                detail={`Hadir ${fmt(r.bakti?.hadir)} (${persenNilai(r.bakti?.persenHadir)}) | Izin ${fmt(r.bakti?.izin)} | Sakit ${fmt(r.bakti?.sakit)} | Belum ${fmt(r.bakti?.belum)}`}
              />
              <KartuModul
                judul="SARPRA"
                data={r.sarpra}
                detail={`Baru ${fmt(r.sarpra?.baru)} | Diproses ${fmt(r.sarpra?.diproses)} | Selesai ${fmt(r.sarpra?.selesai)} | Belum selesai semua ${fmt(r.sarpra?.belumSelesaiSemua)}`}
              />
              <KartuModul
                judul="Titipan Uang"
                data={r.titipanUang}
                detail={`Nominal ${rupiah(r.titipanUang.nominal)} | Sebelumnya ${rupiah(r.titipanUang.nominalSebelumnya)}`}
              />
              <KartuModul
                judul="Titipan Barang"
                data={r.titipanBarang}
                detail={`Santri ${fmt(r.titipanBarang.santri)}`}
              />
            </div>
          </Bagian>

          <Bagian judul="Bab 1. Data Penghuni">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: 12,
                marginBottom: 12,
              }}
            >
              <div style={gayaKartu}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#475569' }}>TOTAL SANTRI</div>
                <div style={{ fontSize: 32, fontWeight: 800 }}>{fmt(p.santri.total)}</div>
                <div style={{ fontSize: 13, color: '#64748b' }}>
                  Laki-laki {fmt(p.santri.lakiLaki)} | Perempuan {fmt(p.santri.perempuan)}
                </div>
              </div>
              <div style={gayaKartu}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#475569' }}>TOTAL PENDIDIK</div>
                <div style={{ fontSize: 32, fontWeight: 800 }}>{fmt(p.pendidik.total)}</div>
                <div style={{ fontSize: 13, color: '#64748b' }}>
                  Laki-laki {fmt(p.pendidik.lakiLaki)} | Perempuan {fmt(p.pendidik.perempuan)}
                </div>
              </div>
              <div style={gayaKartu}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#475569' }}>
                  RASIO SANTRI : PENDIDIK
                </div>
                <div style={{ fontSize: 32, fontWeight: 800 }}>
                  {p.rasioSantriPendidik === null
                    ? '-'
                    : `${String(p.rasioSantriPendidik).replace('.', ',')} : 1`}
                </div>
                <div style={{ fontSize: 13, color: '#64748b' }}>Berdasarkan penghuni aktif</div>
              </div>
            </div>

            <div style={{ display: 'grid', gap: 12 }}>
              <TabelSederhana
                judul="Santri per Asrama"
                headers={['Asrama', 'Laki-laki', 'Perempuan', 'MI', 'MTs', 'MA', 'Total']}
                kolomAngka={[1, 2, 3, 4, 5, 6]}
                rows={p.santri.perAsrama.map((x: any) => [
                  x.Asrama, x.LakiLaki, x.Perempuan, x.MI, x.MTs, x.MA, x.Total,
                ])}
                footer={['Total', p.santri.lakiLaki, p.santri.perempuan,
                  p.santri.perJenjang.find((x: any) => x.Jenjang === 'MI')?.Total || 0,
                  p.santri.perJenjang.find((x: any) => x.Jenjang === 'MTs')?.Total || 0,
                  p.santri.perJenjang.find((x: any) => x.Jenjang === 'MA')?.Total || 0,
                  p.santri.total]}
              />
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                  gap: 12,
                }}
              >
                <TabelSederhana
                  judul="Santri per Jenjang"
                  headers={['Jenjang', 'Laki-laki', 'Perempuan', 'Total']}
                  kolomAngka={[1, 2, 3]}
                  rows={p.santri.perJenjang.map((x: any) => [
                    x.Jenjang, x.LakiLaki, x.Perempuan, x.Total,
                  ])}
                  footer={['Total', p.santri.lakiLaki, p.santri.perempuan, p.santri.total]}
                />
                <TabelSederhana
                  judul="Pendidik per Unsur"
                  headers={['Unsur', 'Laki-laki', 'Perempuan', 'Total']}
                  kolomAngka={[1, 2, 3]}
                  rows={p.pendidik.perUnsur.map((x: any) => [
                    x.Unsur, x.LakiLaki, x.Perempuan, x.Total,
                  ])}
                  footer={['Total', p.pendidik.lakiLaki, p.pendidik.perempuan, p.pendidik.total]}
                />
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                  gap: 12,
                }}
              >
                <TabelSederhana
                  judul="Santri per Tingkat"
                  headers={['Tingkat', 'Jenjang', 'Laki-laki', 'Perempuan', 'Total']}
                  kolomAngka={[2, 3, 4]}
                  rows={p.santri.perTingkat.map((x: any) => [
                    x.Tingkat, x.Jenjang, x.LakiLaki, x.Perempuan, x.Total,
                  ])}
                  footer={['Total', '', p.santri.lakiLaki, p.santri.perempuan, p.santri.total]}
                />
                <TabelSederhana
                  judul="Santri per Asal / Koordinator"
                  headers={['Asal', 'Laki-laki', 'Perempuan', 'Total']}
                  kolomAngka={[1, 2, 3]}
                  rows={p.santri.perAsal.map((x: any) => [
                    x.Asal, x.LakiLaki, x.Perempuan, x.Total,
                  ])}
                  footer={['Total', p.santri.lakiLaki, p.santri.perempuan, p.santri.total]}
                />
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                  gap: 12,
                }}
              >
                <TabelSederhana
                  judul="Pendidik per Tingkat"
                  headers={['Tingkat', 'Laki-laki', 'Perempuan', 'Total']}
                  kolomAngka={[1, 2, 3]}
                  rows={p.pendidik.perTingkat.map((x: any) => [
                    x.Tingkat, x.LakiLaki, x.Perempuan, x.Total,
                  ])}
                  footer={['Total', p.pendidik.lakiLaki, p.pendidik.perempuan, p.pendidik.total]}
                />
                <TabelSederhana
                  judul="Pendidik per Asrama"
                  headers={['Asrama', 'Andalan', 'MBT', 'GSB', 'Total']}
                  kolomAngka={[1, 2, 3, 4]}
                  rows={p.pendidik.perAsrama.map((x: any) => [
                    x.Asrama, x.Andalan, x.MBT, x.GSB, x.Total,
                  ])}
                  footer={['Total',
                    p.pendidik.perUnsur.find((x: any) => x.Unsur === 'Andalan')?.Total || 0,
                    p.pendidik.perUnsur.find((x: any) => x.Unsur === 'MBT')?.Total || 0,
                    p.pendidik.perUnsur.find((x: any) => x.Unsur === 'GSB')?.Total || 0,
                    p.pendidik.total]}
                />
              </div>
              <details>
                <summary style={{ cursor: 'pointer', fontWeight: 700, color: '#334155' }}>
                  Rincian santri per rombel ({fmt(p.santri.perRombel.length)} rombel)
                </summary>
                <div style={{ marginTop: 10 }}>
                  <TabelSederhana
                    judul="Santri per Rombel"
                    headers={['Tingkat', 'Jenjang', 'Rombel', 'Laki-laki', 'Perempuan', 'Total']}
                    kolomAngka={[3, 4, 5]}
                    rows={p.santri.perRombel.map((x: any) => [
                      x.Tingkat, x.Jenjang, x.Kelas, x.LakiLaki, x.Perempuan, x.Total,
                    ])}
                    footer={['Total', '', '', p.santri.lakiLaki, p.santri.perempuan, p.santri.total]}
                  />
                </div>
              </details>
            </div>
          </Bagian>

          <Bagian judul="Bab 2. Kesehatan, Ajuan, dan Suket">
            <div style={{ display: 'grid', gap: 12 }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                  gap: 12,
                }}
              >
                <TabelSederhana
                  judul="Kesehatan per Asrama"
                  headers={['Asrama', 'MI', 'MTs', 'MA', 'Total']}
                  kolomAngka={[1, 2, 3, 4]}
                  rows={lengkapiAsrama(
                    d.kesehatan.perAsrama,
                    ['MI', 'MTs', 'MA', 'Total'],
                    data.scope.asrama
                  ).map((x: any) => [x.Asrama, x.MI, x.MTs, x.MA, x.Total])}
                  footer={[
                    'Total',
                    jumlahKolom(d.kesehatan.perAsrama, 'MI'),
                    jumlahKolom(d.kesehatan.perAsrama, 'MTs'),
                    jumlahKolom(d.kesehatan.perAsrama, 'MA'),
                    jumlahKolom(d.kesehatan.perAsrama, 'Total'),
                  ]}
                />
                <TabelSederhana
                  judul="Jenis Sakit Terbanyak"
                  headers={['No', 'Jenis Sakit', 'Total']}
                  kolomAngka={[0, 2]}
                  rows={d.kesehatan.jenisTerbanyak.map((x: any, i: number) => [
                    i + 1, x.JenisSakit, x.Total,
                  ])}
                />
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                  gap: 12,
                }}
              >
                <TabelSederhana
                  judul="Ajuan Berobat per Asrama"
                  headers={['Asrama', 'MI', 'MTs', 'MA', 'Total']}
                  kolomAngka={[1, 2, 3, 4]}
                  rows={lengkapiAsrama(
                    d.ajuan.perAsrama,
                    ['MI', 'MTs', 'MA', 'Total'],
                    data.scope.asrama
                  ).map((x: any) => [x.Asrama, x.MI, x.MTs, x.MA, x.Total])}
                  footer={[
                    'Total',
                    jumlahKolom(d.ajuan.perAsrama, 'MI'),
                    jumlahKolom(d.ajuan.perAsrama, 'MTs'),
                    jumlahKolom(d.ajuan.perAsrama, 'MA'),
                    jumlahKolom(d.ajuan.perAsrama, 'Total'),
                  ]}
                />
                <TabelSederhana
                  judul="Tujuan Ajuan Terbanyak"
                  headers={['No', 'Tujuan', 'Total']}
                  kolomAngka={[0, 2]}
                  rows={d.ajuan.tujuanTerbanyak.map((x: any, i: number) => [
                    i + 1, x.TujuanAjuan, x.Total,
                  ])}
                />
              </div>
              <TabelSederhana
                judul="Suket Berobat per Asrama"
                headers={['Asrama', 'MI', 'MTs', 'MA', 'Total']}
                kolomAngka={[1, 2, 3, 4]}
                rows={lengkapiAsrama(
                  d.suket.perAsrama,
                  ['MI', 'MTs', 'MA', 'Total'],
                  data.scope.asrama
                ).map((x: any) => [x.Asrama, x.MI, x.MTs, x.MA, x.Total])}
                footer={[
                  'Total',
                  jumlahKolom(d.suket.perAsrama, 'MI'),
                  jumlahKolom(d.suket.perAsrama, 'MTs'),
                  jumlahKolom(d.suket.perAsrama, 'MA'),
                  jumlahKolom(d.suket.perAsrama, 'Total'),
                ]}
              />
            </div>
          </Bagian>

          <Bagian judul="Bab 3. Catatan Pelajar dan Rekomendasi">
            <div style={{ display: 'grid', gap: 12 }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                  gap: 12,
                }}
              >
                <TabelSederhana
                  judul="Catatan per Asrama"
                  headers={['Asrama', 'Ringan', 'Sedang', 'Berat', 'Total']}
                  kolomAngka={[1, 2, 3, 4]}
                  rows={lengkapiAsrama(
                    d.catatan.perAsrama,
                    ['Ringan', 'Sedang', 'Berat', 'Total'],
                    data.scope.asrama
                  ).map((x: any) => [x.Asrama, x.Ringan, x.Sedang, x.Berat, x.Total])}
                  footer={[
                    'Total',
                    jumlahKolom(d.catatan.perAsrama, 'Ringan'),
                    jumlahKolom(d.catatan.perAsrama, 'Sedang'),
                    jumlahKolom(d.catatan.perAsrama, 'Berat'),
                    jumlahKolom(d.catatan.perAsrama, 'Total'),
                  ]}
                />
                <TabelSederhana
                  judul="Kasus Terbanyak"
                  headers={['No', 'Kode', 'Kasus', 'Total']}
                  kolomAngka={[0, 3]}
                  rows={d.catatan.kasusTerbanyak.map((x: any, i: number) => [
                    i + 1, x.KodeKasus, x.NamaKasus, x.Total,
                  ])}
                />
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                  gap: 12,
                }}
              >
                <TabelSederhana
                  judul="Rekomendasi per Asrama"
                  headers={['Asrama', 'Siswa', 'Pendidik', 'Khusus', 'Mudabbir', 'Total']}
                  kolomAngka={[1, 2, 3, 4, 5]}
                  rows={rowsRekomPerAsrama}
                  footer={[
                    'Total',
                    r.rekom.siswa,
                    r.rekom.pendidik,
                    r.rekom.khusus,
                    r.rekom.mudabbir,
                    r.rekom.total,
                  ]}
                />
                <TabelSederhana
                  judul="Tujuan Eksternal Terbanyak"
                  headers={['No', 'Tujuan', 'Total']}
                  kolomAngka={[0, 2]}
                  rows={d.rekom.tujuanTerbanyak.map((x: any, i: number) => [
                    i + 1, x.Tujuan, x.Total,
                  ])}
                />
              </div>
            </div>
          </Bagian>

          <Bagian judul="Bab 4. Laundry dan Titipan">
            <div style={{ display: 'grid', gap: 12 }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                  gap: 12,
                }}
              >
                <div style={{ display: 'grid', gap: 8, alignContent: 'start' }}>
                  <TabelSederhana
                    judul="Laundry per Status"
                    headers={['Status', 'Transaksi', 'Santri', 'Pakaian', 'Pendapatan']}
                    kolomAngka={[1, 2, 3, 4]}
                    rows={d.laundry.status.map((x: any) => [
                      x.Status, x.Transaksi, x.Santri, x.Pakaian, rupiah(x.Pendapatan),
                    ])}
                    footer={[
                      'Total',
                      r.laundry.total,
                      r.laundry.santri,
                      r.laundry.pakaian,
                      rupiah(r.laundry.pendapatan),
                    ]}
                  />
                  <div style={{ fontSize: 12, color: '#64748b', padding: '0 4px' }}>
                    Catatan: santri yang sama dapat tercatat pada status Harian dan
                    Seragam, sehingga jumlah santri per status dapat melebihi total
                    santri unik pada baris Total.
                  </div>
                </div>
                <TabelSederhana
                  judul="Jenis Pakaian Terbanyak"
                  headers={['No', 'Jenis', 'Jumlah', 'Pendapatan']}
                  kolomAngka={[0, 2, 3]}
                  rows={d.laundry.jenisTerbanyak.map((x: any, i: number) => [
                    i + 1, namaPakaian(x.Jenis), x.Jumlah, rupiah(x.Pendapatan),
                  ])}
                />
              </div>
              <TabelSederhana
                judul="Kamar Laundry Terbanyak"
                headers={['Kamar', 'Transaksi', 'Santri', 'Pakaian', 'Pendapatan']}
                kolomAngka={[1, 2, 3, 4]}
                rows={d.laundry.kamarTerbanyak.map((x: any) => [
                  x.Kamar, x.Transaksi, x.Santri, x.Pakaian, rupiah(x.Pendapatan),
                ])}
              />
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                  gap: 12,
                }}
              >
                <TabelSederhana
                  judul="Titipan Uang per Asrama"
                  headers={['Asrama', 'Transaksi', 'Nominal']}
                  kolomAngka={[1, 2]}
                  rows={lengkapiAsrama(
                    d.titipanUang.perAsrama,
                    ['Transaksi', 'Nominal'],
                    data.scope.asrama
                  ).map((x: any) => [x.Asrama, x.Transaksi, rupiah(x.Nominal)])}
                  footer={[
                    'Total',
                    r.titipanUang.total,
                    rupiah(r.titipanUang.nominal),
                  ]}
                />
                <TabelSederhana
                  judul="Titipan Barang per Asrama"
                  headers={['Asrama', 'Transaksi', 'Santri']}
                  kolomAngka={[1, 2]}
                  rows={lengkapiAsrama(
                    d.titipanBarang.perAsrama,
                    ['Transaksi', 'Santri'],
                    data.scope.asrama
                  ).map((x: any) => [x.Asrama, x.Transaksi, x.Santri])}
                  footer={[
                    'Total',
                    r.titipanBarang.total,
                    r.titipanBarang.santri,
                  ]}
                />
              </div>
            </div>
          </Bagian>
          <Bagian judul="Bab 5. Kembali Laundry, Bakti Lingkungan, dan SARPRA">
            <div style={{ display: 'grid', gap: 12 }}>
              <div
                style={{
                  display: 'grid',
                  gap: 12,
                }}
              >
                <TabelSederhana
                  judul="Kembali Laundry per Tingkat"
                  headers={['Tingkat', 'Nota', 'Sudah', 'Belum', 'Pakaian Belum', 'Nominal Belum']}
                  kolomAngka={[1, 2, 3, 4, 5]}
                  rows={(d.kembaliLaundry?.perTingkat || []).map((x: any) => [
                    x.Tingkat, x.Total, x.Sudah, x.Belum, x.BelumPakaian, rupiah(x.BelumHarga),
                  ])}
                  footer={[
                    'Total',
                    r.kembaliLaundry?.total || 0,
                    r.kembaliLaundry?.sudah || 0,
                    r.kembaliLaundry?.belum || 0,
                    r.kembaliLaundry?.belumPakaian || 0,
                    rupiah(r.kembaliLaundry?.belumHarga || 0),
                  ]}
                />
                <TabelSederhana
                  judul="Nota Belum Kembali Tertua"
                  headers={['Tanggal', 'No Nota', 'Tingkat', 'Kamar', 'No Tas', 'Pakaian', 'Harga']}
                  kolomAngka={[5, 6]}
                  rows={(d.kembaliLaundry?.belumTertua || []).map((x: any) => [
                    tanggalIndo(x.Tanggal), x.NoTransaksi, x.Tingkat, x.Kamar, x.NoTas,
                    x.Pakaian, rupiah(x.Harga),
                  ])}
                />
              </div>
              <div
                style={{
                  display: 'grid',
                  gap: 12,
                }}
              >
                <TabelSederhana
                  judul="Bakti Lingkungan per Asrama"
                  headers={['Asrama', 'Total', 'Hadir', 'Izin', 'Sakit', 'Belum']}
                  kolomAngka={[1, 2, 3, 4, 5]}
                  rows={lengkapiAsrama(
                    d.bakti?.perAsrama || [],
                    ['Total', 'Hadir', 'Izin', 'Sakit', 'Belum'],
                    data.scope.asrama
                  ).map((x: any) => [x.Asrama, x.Total, x.Hadir, x.Izin, x.Sakit, x.Belum])}
                  footer={[
                    'Total',
                    r.bakti?.total || 0,
                    r.bakti?.hadir || 0,
                    r.bakti?.izin || 0,
                    r.bakti?.sakit || 0,
                    r.bakti?.belum || 0,
                  ]}
                />
                <TabelSederhana
                  judul="Bakti Lingkungan per Tugas"
                  headers={['Tugas', 'Total', 'Hadir', 'Izin', 'Sakit', 'Belum']}
                  kolomAngka={[1, 2, 3, 4, 5]}
                  rows={(d.bakti?.perTugas || []).map((x: any) => [
                    x.Tugas, x.Total, x.Hadir, x.Izin, x.Sakit, x.Belum,
                  ])}
                  footer={[
                    'Total',
                    r.bakti?.total || 0,
                    r.bakti?.hadir || 0,
                    r.bakti?.izin || 0,
                    r.bakti?.sakit || 0,
                    r.bakti?.belum || 0,
                  ]}
                />
              </div>
              <TabelSederhana
                judul="Kamar dengan Ketidakhadiran Bakti Terbanyak"
                headers={['Asrama', 'Kamar', 'Tugas', 'Total', 'Hadir', 'Izin', 'Sakit', 'Belum']}
                kolomAngka={[3, 4, 5, 6, 7]}
                rows={(d.bakti?.kamarBelum || []).map((x: any) => [
                  x.Asrama, x.Kamar, x.Tugas, x.Total, x.Hadir, x.Izin, x.Sakit, x.Belum,
                ])}
              />
                <TabelSederhana
                  judul="SARPRA per Asrama"
                  headers={['Asrama', 'Total', 'Baru', 'Diproses', 'Selesai', 'Jumlah Barang']}
                  kolomAngka={[1, 2, 3, 4, 5]}
                  rows={lengkapiAsrama(
                    d.sarpra?.perAsrama || [],
                    ['Total', 'Baru', 'Diproses', 'Selesai', 'JumlahBarang'],
                    data.scope.asrama
                  ).map((x: any) => [
                    x.Asrama, x.Total, x.Baru, x.Diproses, x.Selesai, x.JumlahBarang,
                  ])}
                  footer={[
                    'Total',
                    r.sarpra?.total || 0,
                    r.sarpra?.baru || 0,
                    r.sarpra?.diproses || 0,
                    r.sarpra?.selesai || 0,
                    r.sarpra?.jumlahBarang || 0,
                  ]}
                />
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                  gap: 12,
                }}
              >
                <TabelSederhana
                  judul="SARPRA per Kategori"
                  headers={['Kategori', 'Laporan', 'Belum Selesai', 'Jumlah Barang']}
                  kolomAngka={[1, 2, 3]}
                  rows={(d.sarpra?.perKategori || []).map((x: any) => [
                    x.Kategori, x.Total, x.BelumSelesai, x.JumlahBarang,
                  ])}
                  footer={[
                    'Total',
                    jumlahKolom(d.sarpra?.perKategori || [], 'Total'),
                    jumlahKolom(d.sarpra?.perKategori || [], 'BelumSelesai'),
                    jumlahKolom(d.sarpra?.perKategori || [], 'JumlahBarang'),
                  ]}
                />
                <TabelSederhana
                  judul="SARPRA per Kondisi"
                  headers={['Kondisi', 'Laporan', 'Belum Selesai', 'Jumlah Barang']}
                  kolomAngka={[1, 2, 3]}
                  rows={(d.sarpra?.perKondisi || []).map((x: any) => [
                    x.Kondisi, x.Total, x.BelumSelesai, x.JumlahBarang,
                  ])}
                  footer={[
                    'Total',
                    jumlahKolom(d.sarpra?.perKondisi || [], 'Total'),
                    jumlahKolom(d.sarpra?.perKondisi || [], 'BelumSelesai'),
                    jumlahKolom(d.sarpra?.perKondisi || [], 'JumlahBarang'),
                  ]}
                />
              </div>
              <TabelSederhana
                judul="SARPRA Belum Selesai Tertua"
                headers={['Tanggal', 'No Laporan', 'Asrama', 'Tingkat / Kamar', 'Kategori', 'Jenis', 'Kondisi', 'Jumlah', 'Status']}
                kolomAngka={[7]}
                rows={(d.sarpra?.belumSelesai || []).map((x: any) => [
                  tanggalIndo(x.Tanggal), x.NoLaporan || '-', x.Asrama, `${x.Tingkat} / ${x.Kamar}`,
                  x.Kategori, x.Jenis, x.Kondisi, x.Jumlah, x.Status,
                ])}
              />
            </div>
          </Bagian>

          <Bagian judul="Tren Harian Semua Modul">
            <div style={gayaKartu}>
              {tren.length <= 1 ? (
                <div style={{ color: '#64748b' }}>
                  Periode satu hari, total kejadian {fmt(tren[0]?.total)}.
                </div>
              ) : (
                <>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-end',
                      gap: 3,
                      height: 150,
                      overflowX: 'auto',
                      paddingTop: 8,
                    }}
                  >
                    {tren.map((x: any) => (
                      <div
                        key={x.tanggal}
                        title={`${tanggalIndo(x.tanggal)}: ${fmt(x.total)} kejadian`}
                        style={{
                          flex: '1 0 10px',
                          height: `${Math.max(3, (Number(x.total || 0) / trenMaks) * 130)}px`,
                          background: '#047857',
                          borderRadius: '4px 4px 0 0',
                          minWidth: 10,
                        }}
                      />
                    ))}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 12,
                      color: '#64748b',
                      marginTop: 6,
                    }}
                  >
                    <span>{tren[0]?.label}</span>
                    <span>Total tertinggi {fmt(trenMaks)} per hari</span>
                    <span>{tren[tren.length - 1]?.label}</span>
                  </div>
                </>
              )}
            </div>
          </Bagian>
        </>
      ) : null}
    </div>
  )
}