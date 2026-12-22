'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { getAdmin } from '@/lib/auth'
import {
  TINGKAT_LIST,
  cardStyle,
  formatAngka,
  formatTanggal,
  formatTanggalJam,
  hariIni,
  inputStyle,
  labelStyle,
  tanggalLalu,
  tdStyle,
  thStyle,
  tombolKedua,
  tombolUtama,
  warnaStatusKembali,
  type BarisKembali,
  type RingkasanKembali,
} from '@/lib/kembali-laundry'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'
const PAGE_SIZE = 50

export default function DaftarKembaliLaundryPage() {
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [namaAdmin, setNamaAdmin] = useState('')

  const [dari, setDari] = useState(tanggalLalu(30))
  const [sampai, setSampai] = useState(hariIni())
  const [tingkat, setTingkat] = useState('')
  const [status, setStatus] = useState('Belum')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const [data, setData] = useState<BarisKembali[]>([])
  const [total, setTotal] = useState(0)
  const [ringkasan, setRingkasan] = useState<RingkasanKembali | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadingExcel, setLoadingExcel] = useState(false)
  const [error, setError] = useState('')
  const [sukses, setSukses] = useState('')
  const [barisBatal, setBarisBatal] = useState<BarisKembali | null>(null)
  const [loadingBatal, setLoadingBatal] = useState(false)

  const totalHalaman = Math.max(1, Math.ceil(total / PAGE_SIZE))

  useEffect(() => {
    const a: any = getAdmin()
    if (a) {
      setKodeAdmin(
        String(a.KodeAdmin || a.kodeAdmin || a.Kode || a.kode || a.Username || a.username || '').trim()
      )
      setNamaAdmin(String(a.NamaAdmin || a.namaAdmin || '').trim())
    }
  }, [])

  useEffect(() => {
    if (kodeAdmin) muat(1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kodeAdmin])

  function paramsDaftar(halaman: number, ukuran: number) {
    const params = new URLSearchParams({
      kodeAdmin,
      dari,
      sampai,
      page: String(halaman),
      pageSize: String(ukuran),
    })
    if (tingkat) params.set('tingkat', tingkat)
    if (status) params.set('status', status)
    if (search.trim()) params.set('search', search.trim())
    return params
  }

  async function muat(halaman: number) {
    setLoading(true)
    setError('')
    try {
      const r = await fetch(`${API}/api/kembali-laundry/daftar?${paramsDaftar(halaman, PAGE_SIZE).toString()}`)
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || hasil.error || 'Gagal memuat daftar kembali laundry')
      setData(Array.isArray(hasil.data) ? hasil.data : [])
      setTotal(Number(hasil.total || 0))
      setRingkasan(hasil.ringkasan || null)
      setPage(halaman)
    } catch (e: any) {
      setError(e.message || 'Gagal memuat daftar kembali laundry')
    } finally {
      setLoading(false)
    }
  }

  async function batalkan() {
    if (!barisBatal || loadingBatal) return
    setLoadingBatal(true)
    setError('')
    setSukses('')
    try {
      const r = await fetch(`${API}/api/kembali-laundry/batal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kodeAdmin, noTransaksi: barisBatal.NoTransaksi }),
      })
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || hasil.error || 'Gagal membatalkan konfirmasi kembali')
      setSukses(`Konfirmasi nota ${barisBatal.NoTransaksi} dibatalkan, statusnya kembali Belum.`)
      setBarisBatal(null)
      await muat(page)
    } catch (e: any) {
      setError(e.message || 'Gagal membatalkan konfirmasi kembali')
    } finally {
      setLoadingBatal(false)
    }
  }

  async function exportExcel() {
    if (loadingExcel) return
    setLoadingExcel(true)
    setError('')
    setSukses('')
    try {
      const semua: BarisKembali[] = []
      let halaman = 1
      let totalSemua = 0
      while (true) {
        const r = await fetch(`${API}/api/kembali-laundry/daftar?${paramsDaftar(halaman, 200).toString()}`)
        const hasil = await r.json()
        if (!r.ok) throw new Error(hasil.message || hasil.error || 'Gagal mengambil data export')
        if (halaman === 1) {
          totalSemua = Number(hasil.total || 0)
          if (totalSemua > 10000) {
            throw new Error(`Data ada ${totalSemua} baris, terlalu banyak untuk satu export. Persempit periode atau filternya dulu.`)
          }
        }
        const isi: BarisKembali[] = Array.isArray(hasil.data) ? hasil.data : []
        semua.push(...isi)
        if (semua.length >= totalSemua || isi.length === 0) break
        halaman += 1
      }

      const ExcelJS = (await import('exceljs')).default
      const wb: any = new ExcelJS.Workbook()
      wb.creator = 'Aplikasi Pelayanan Asrama'
      wb.title = 'Daftar Kembali Laundry Persahabatan'
      const ws: any = wb.addWorksheet('Kembali Laundry')

      const NAVY = 'FF0B2A4A'
      const GARIS = 'FFCBD5E1'
      const tipis = { style: 'thin', color: { argb: GARIS } }
      const borderSemua = { top: tipis, left: tipis, bottom: tipis, right: tipis }
      const isi = (argb: string) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } })

      const kolom = [
        ['No', 6], ['No Transaksi', 22], ['Tanggal Transaksi', 18], ['Tingkat', 12],
        ['Kamar', 10], ['No Tas', 10], ['Jenis', 12], ['Pakaian', 10],
        ['Total Harga', 14], ['Konfirmasi', 13], ['ID Kembali', 12],
        ['Tanggal Kembali', 19], ['Admin Kembali', 24],
      ] as const
      kolom.forEach(([, lebar], i) => {
        ws.getColumn(i + 1).width = lebar
      })
      const hurufTerakhir = 'M'

      ws.mergeCells(`A1:${hurufTerakhir}1`)
      const judul = ws.getCell('A1')
      judul.value = 'MANAJEMEN ASRAMA 130 PERSAHABATAN'
      judul.font = { size: 15, bold: true, color: { argb: NAVY } }
      judul.alignment = { horizontal: 'center', vertical: 'middle' }
      ws.getRow(1).height = 24

      ws.mergeCells(`A2:${hurufTerakhir}2`)
      const sub = ws.getCell('A2')
      sub.value = 'DAFTAR KEMBALI LAUNDRY'
      sub.font = { size: 13, bold: true, color: { argb: NAVY } }
      sub.alignment = { horizontal: 'center', vertical: 'middle' }
      ws.getRow(2).height = 22

      const info = [
        ['Periode Transaksi', `${formatTanggal(dari)} s.d. ${formatTanggal(sampai)}`],
        ['Tingkat', tingkat || 'Semua Tingkat'],
        ['Status Kembali', status || 'Semua Status'],
        ...(search.trim() ? [['Pencarian', search.trim()]] : []),
        ['Diexport Oleh', namaAdmin || kodeAdmin || '-'],
        ['Jumlah Baris', String(semua.length)],
      ]
      info.forEach(([label, nilai], i) => {
        const baris = 4 + i
        ws.mergeCells(`A${baris}:C${baris}`)
        ws.mergeCells(`D${baris}:G${baris}`)
        const selLabel = ws.getCell(`A${baris}`)
        selLabel.value = label
        selLabel.font = { size: 11, bold: true, color: { argb: 'FF64748B' } }
        const selNilai = ws.getCell(`D${baris}`)
        selNilai.value = nilai
        selNilai.font = { size: 11, bold: true }
      })

      const barisHeader = 4 + info.length + 1
      kolom.forEach(([namaKolom], i) => {
        const sel = ws.getCell(barisHeader, i + 1)
        sel.value = namaKolom
        sel.font = { size: 11, bold: true, color: { argb: 'FFFFFFFF' } }
        sel.fill = isi(NAVY)
        sel.border = borderSemua
        sel.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
      })
      ws.getRow(barisHeader).height = 30

      semua.forEach((d, i) => {
        const baris = barisHeader + 1 + i
        const latar = i % 2 ? 'FFF8FAFC' : 'FFFFFFFF'
        const nilai: any[] = [
          i + 1,
          d.NoTransaksi,
          formatTanggal(d.TglTransaksiDate),
          d.TingkatMI,
          d.KamarMI,
          d.NoTas,
          d.StatusLaundry,
          d.JumlahPakaian,
          d.TotalHargaPakaian,
          d.StatusKembali,
          d.IdKembali,
          formatTanggalJam(d.TglKembali),
          d.AdminKembali,
        ]
        nilai.forEach((isiSel, j) => {
          const sel = ws.getCell(baris, j + 1)
          sel.value = isiSel
          sel.font = { size: 11, bold: j === 1 }
          sel.fill = isi(latar)
          sel.border = borderSemua
          sel.alignment = {
            horizontal: [0, 3, 4, 5, 6, 7, 9, 10].includes(j) ? 'center' : j === 8 ? 'right' : 'left',
            vertical: 'middle',
          }
          if (j === 8) sel.numFmt = '#,##0'
          if (j === 9) {
            sel.fill = isi(d.StatusKembali === 'Sudah' ? 'FFDCFCE7' : 'FFFEE2E2')
            sel.font = { size: 11, bold: true, color: { argb: d.StatusKembali === 'Sudah' ? 'FF166534' : 'FF991B1B' } }
          }
        })
      })

      ws.views = [{ state: 'frozen', ySplit: barisHeader }]
      ws.pageSetup = { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
      ws.pageMargins = { left: 0.3, right: 0.3, top: 0.45, bottom: 0.45, header: 0.25, footer: 0.25 }
      ws.printTitleRows = `${barisHeader}:${barisHeader}`
      ws.oddFooter = { center: 'Daftar Kembali Laundry · Halaman &P dari &N', right: '&D' }

      const buffer = await wb.xlsx.writeBuffer()
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `daftar-kembali-laundry-${dari}-sd-${sampai}.xlsx`
      a.click()
      URL.revokeObjectURL(url)
      setSukses(`Excel terdownload, ${semua.length} baris.`)
    } catch (e: any) {
      setError(e.message || 'Gagal export Excel')
    } finally {
      setLoadingExcel(false)
    }
  }

  function badgeStatus(nilai: string) {
    return (
      <span
        style={{
          display: 'inline-block',
          padding: '4px 12px',
          borderRadius: 999,
          fontSize: 12,
          fontWeight: 800,
          whiteSpace: 'nowrap',
          ...warnaStatusKembali(nilai),
        }}
      >
        {nilai}
      </span>
    )
  }

  return (
    <main style={{ maxWidth: 1180, margin: '0 auto', padding: 24, color: '#0f172a' }}>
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
          <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Daftar Kembali Laundry</h1>
          <p style={{ margin: 0, color: '#64748b' }}>
            Riwayat konfirmasi nota kembali dan nota yang masih belum kembali.
          </p>
        </div>
        <Link
          href="/kembali-laundry/input"
          style={{
            padding: '10px 18px',
            borderRadius: 10,
            background: '#15803d',
            color: '#fff',
            fontWeight: 800,
            textDecoration: 'none',
          }}
        >
          Input Kembali Laundry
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
          <div>
            <label style={labelStyle}>Dari Tanggal Transaksi</label>
            <input type="date" style={inputStyle} value={dari} onChange={(e) => setDari(e.target.value)} />
          </div>
          <div>
            <label style={labelStyle}>Sampai Tanggal Transaksi</label>
            <input type="date" style={inputStyle} value={sampai} onChange={(e) => setSampai(e.target.value)} />
          </div>
          <div>
            <label style={labelStyle}>Tingkat</label>
            <select style={inputStyle} value={tingkat} onChange={(e) => setTingkat(e.target.value)}>
              <option value="">Semua Tingkat</option>
              {TINGKAT_LIST.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Status Kembali</label>
            <select style={inputStyle} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Semua Status</option>
              <option value="Belum">Belum</option>
              <option value="Sudah">Sudah</option>
            </select>
          </div>
          <div>
            <label style={labelStyle}>Cari No Transaksi / Kamar / Tas</label>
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
          <button type="button" style={tombolKedua} onClick={exportExcel} disabled={loadingExcel}>
            {loadingExcel ? 'Menyiapkan Excel...' : 'Export Excel'}
          </button>
        </div>
      </section>

      {ringkasan && (
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: 12,
            marginBottom: 16,
          }}
        >
          {[
            { label: 'Total Nota', nilai: ringkasan.total, warna: '#0b2a4a' },
            { label: 'Sudah Kembali', nilai: ringkasan.sudah, warna: '#15803d' },
            { label: 'Belum Kembali', nilai: ringkasan.belum, warna: '#b91c1c' },
            { label: 'Total Pakaian', nilai: ringkasan.totalPakaian, warna: '#0e7490' },
            { label: 'Total Harga', nilai: ringkasan.totalHarga, warna: '#b45309' },
          ].map((k) => (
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
              <div style={{ fontSize: 28, fontWeight: 900, color: k.warna }}>{formatAngka(k.nilai)}</div>
            </div>
          ))}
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
            <h2 style={{ fontSize: 18, margin: '0 0 4px' }}>Data Kembali Laundry</h2>
            <p style={{ margin: 0, color: '#64748b', fontSize: 14 }}>
              {formatAngka(total)} baris sesuai filter. Ringkasan di atas dihitung tanpa filter status.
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
          <table style={{ width: '100%', minWidth: 1160, borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle}>No</th>
                <th style={thStyle}>No Transaksi</th>
                <th style={thStyle}>Tgl Transaksi</th>
                <th style={thStyle}>Tingkat</th>
                <th style={thStyle}>Kamar</th>
                <th style={thStyle}>No Tas</th>
                <th style={thStyle}>Jenis</th>
                <th style={thStyle}>Pakaian</th>
                <th style={thStyle}>Total Harga</th>
                <th style={thStyle}>Konfirmasi</th>
                <th style={thStyle}>Tgl Kembali</th>
                <th style={thStyle}>Admin Kembali</th>
                <th style={thStyle}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d, i) => (
                <tr key={d.NoTransaksi} style={{ background: i % 2 ? '#f8fafc' : '#fff' }}>
                  <td style={tdStyle}>{(page - 1) * PAGE_SIZE + i + 1}</td>
                  <td style={{ ...tdStyle, fontWeight: 800, whiteSpace: 'nowrap' }}>{d.NoTransaksi}</td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{formatTanggal(d.TglTransaksiDate)}</td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{d.TingkatMI}</td>
                  <td style={tdStyle}>{d.KamarMI}</td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{d.NoTas}</td>
                  <td style={tdStyle}>{d.StatusLaundry}</td>
                  <td style={tdStyle}>{formatAngka(d.JumlahPakaian)}</td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{formatAngka(d.TotalHargaPakaian)}</td>
                  <td style={tdStyle}>{badgeStatus(d.StatusKembali)}</td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{formatTanggalJam(d.TglKembali)}</td>
                  <td style={tdStyle}>{d.AdminKembali || '-'}</td>
                  <td style={tdStyle}>
                    {d.StatusKembali === 'Sudah' ? (
                      <button
                        type="button"
                        onClick={() => setBarisBatal(d)}
                        style={{
                          padding: '8px 12px',
                          borderRadius: 8,
                          border: '1px solid #fecaca',
                          background: '#fef2f2',
                          color: '#991b1b',
                          fontWeight: 800,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        Batalkan
                      </button>
                    ) : (
                      '-'
                    )}
                  </td>
                </tr>
              ))}
              {!loading && data.length === 0 && (
                <tr>
                  <td style={{ ...tdStyle, color: '#64748b' }} colSpan={13}>
                    Tidak ada data kembali laundry pada filter ini.
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td style={{ ...tdStyle, color: '#64748b' }} colSpan={13}>
                    Memuat data...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {barisBatal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 60,
          }}
        >
          <div style={{ background: '#fff', borderRadius: 16, padding: 24, maxWidth: 440, width: '100%' }}>
            <h2 style={{ fontSize: 19, margin: '0 0 8px' }}>Batalkan Konfirmasi Kembali?</h2>
            <p style={{ margin: '0 0 18px', color: '#475569', lineHeight: 1.6 }}>
              Nota <strong>{barisBatal.NoTransaksi}</strong> kamar {barisBatal.KamarMI} {barisBatal.NoTas}{' '}
              akan kembali berstatus <strong>Belum</strong>. Tanggal kembali dan admin kembali dikosongkan.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button type="button" style={tombolKedua} onClick={() => setBarisBatal(null)} disabled={loadingBatal}>
                Tidak
              </button>
              <button
                type="button"
                style={{ ...tombolUtama, background: loadingBatal ? '#94a3b8' : '#b91c1c' }}
                onClick={batalkan}
                disabled={loadingBatal}
              >
                {loadingBatal ? 'Membatalkan...' : 'Ya, Batalkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
