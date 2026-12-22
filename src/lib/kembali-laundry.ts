import type { CSSProperties } from 'react'

// Lib bersama halaman Input dan Daftar Kembali Laundry.
// Nama penanda tangan mengikuti contoh cetak Crystal Report desktop,
// ganti di sini kalau pejabatnya berubah.
export const NAMA_MUDABBIR_PERSAHABATAN = 'Khairul Amri Pratama, S.Pd.'
export const NAMA_PENJAB_LAUNDRY_PERSAHABATAN = 'Annisa Isnaeni Sofariyah'

export const TINGKAT_LIST = ['Kelas 01', 'Kelas 02', 'Kelas 03', 'Kelas 04', 'Kelas 05', 'Kelas 06']

export type BarisKembali = {
  NoTransaksi: string
  TingkatMI: string
  KamarMI: string
  NoTas: string
  JumlahPakaian: number
  TotalHargaPakaian: number
  StatusLaundry: string
  TglTransaksi: string
  TglTransaksiDate: string
  IdKembali: string
  TglKembali: string
  AdminKembali: string
  StatusKembali: string
}

export type RingkasanKembali = {
  total: number
  sudah: number
  belum: number
  totalPakaian: number
  totalHarga: number
  belumPakaian?: number
  belumHarga?: number
}

export function hariIni() {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function tanggalLalu(hari: number) {
  const d = new Date()
  d.setDate(d.getDate() - hari)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

export function formatTanggal(iso: string) {
  const bagian = String(iso || '').slice(0, 10).split('-')
  if (bagian.length !== 3) return iso || '-'
  const bulan = NAMA_BULAN[Number(bagian[1]) - 1] || bagian[1]
  return `${Number(bagian[2])} ${bulan} ${bagian[0]}`
}

// Format Tanggal Pengecekan di contoh cetak desktop: 22-Desember-2026
export function formatTanggalStrip(iso: string) {
  const bagian = String(iso || '').slice(0, 10).split('-')
  if (bagian.length !== 3) return iso || '-'
  const bulan = NAMA_BULAN[Number(bagian[1]) - 1] || bagian[1]
  return `${bagian[2]}-${bulan}-${bagian[0]}`
}

export function formatTanggalJam(nilai: string) {
  if (!nilai) return '-'
  const tanggal = formatTanggal(nilai)
  const jam = String(nilai).slice(11, 16)
  return jam && jam !== '00:00' ? `${tanggal} ${jam}` : tanggal
}

export function formatAngka(nilai: number) {
  return Number(nilai || 0).toLocaleString('id-ID')
}

export function escapeHtml(nilai: unknown) {
  return String(nilai ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export const inputStyle: CSSProperties = {
  width: '100%',
  padding: '11px 13px',
  border: '1px solid #cbd5e1',
  borderRadius: 10,
  fontSize: 15,
  background: '#fff',
  boxSizing: 'border-box',
}

export const labelStyle: CSSProperties = {
  display: 'block',
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: 0.4,
  color: '#475569',
  marginBottom: 6,
  textTransform: 'uppercase',
}

export const cardStyle: CSSProperties = {
  background: '#fff',
  border: '1px solid #e2e8f0',
  borderRadius: 16,
  padding: 20,
  boxShadow: '0 8px 24px rgba(15, 23, 42, 0.06)',
  marginBottom: 16,
}

export const thStyle: CSSProperties = {
  textAlign: 'left',
  padding: '11px 12px',
  background: '#0b2a4a',
  color: '#fff',
  fontSize: 12,
  letterSpacing: 0.4,
  textTransform: 'uppercase',
  whiteSpace: 'nowrap',
}

export const tdStyle: CSSProperties = {
  padding: '10px 12px',
  borderBottom: '1px solid #e2e8f0',
  verticalAlign: 'middle',
  fontSize: 14,
}

export const tombolUtama: CSSProperties = {
  padding: '11px 18px',
  borderRadius: 10,
  border: 'none',
  background: '#0b2a4a',
  color: '#fff',
  fontWeight: 800,
  cursor: 'pointer',
}

export const tombolKedua: CSSProperties = {
  padding: '11px 18px',
  borderRadius: 10,
  border: '1px solid #cbd5e1',
  background: '#fff',
  color: '#475569',
  fontWeight: 800,
  cursor: 'pointer',
}

export function warnaStatusKembali(status: string): CSSProperties {
  return status === 'Sudah'
    ? { background: '#dcfce7', color: '#166534' }
    : { background: '#fee2e2', color: '#991b1b' }
}

type InfoCetakBelum = {
  tingkat: string
  tanggalTransaksi: string
  tanggalInputData?: string
  adminInputData?: string
  namaAdmin?: string
}

// Cetak Laporan Pengecekan Laundry Belum Kembali, mengikuti format
// Crystal Report desktop: kop, info, tabel, tanda tangan Mudabbir dan Penjab.
export function cetakBelumKembali(rows: BarisKembali[], info: InfoCetakBelum) {
  const totalPakaian = rows.reduce((a, r) => a + Number(r.JumlahPakaian || 0), 0)
  const totalHarga = rows.reduce((a, r) => a + Number(r.TotalHargaPakaian || 0), 0)

  const barisData = rows.length
    ? rows
        .map(
          (d, i) => `<tr>
            <td class="tengah">${i + 1}</td>
            <td class="nowrap">${escapeHtml(d.NoTransaksi)}</td>
            <td class="nowrap">${escapeHtml(formatTanggal(d.TglTransaksiDate || d.TglTransaksi))}</td>
            <td class="tengah">${escapeHtml(d.KamarMI)}</td>
            <td class="nowrap">${escapeHtml(d.NoTas)}</td>
            <td>${escapeHtml(d.StatusLaundry)}</td>
            <td class="tengah">${formatAngka(d.JumlahPakaian)}</td>
            <td class="kanan">${formatAngka(d.TotalHargaPakaian)}</td>
            <td class="tengah"><span class="badge-belum">Belum</span></td>
          </tr>`
        )
        .join('')
    : `<tr><td colspan="9" class="kosong">Tidak ada nota yang belum kembali pada tanggal dan tingkat ini.</td></tr>`

  const html = `<!doctype html>
<html lang="id"><head><meta charset="utf-8">
<title>Laporan Pengecekan Laundry Belum Kembali ${escapeHtml(info.tingkat)}</title>
<style>
  @page { size: A4 portrait; margin: 14mm 14mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; font-size: 12.5px; }
  .bismillah { text-align: center; font-size: 18px; margin-bottom: 10px; }
  .kop-1 { text-align: center; font-size: 19px; font-weight: 900; letter-spacing: 0.6px; color: #0b2a4a; }
  .kop-2 { text-align: center; font-size: 17px; font-weight: 900; letter-spacing: 0.6px; color: #0b2a4a; margin-top: 3px; }
  .garis { border-bottom: 3px solid #0b2a4a; margin-top: 12px; }
  .garis-emas { border-bottom: 1.2px solid #c9a227; margin-top: 2.5px; margin-bottom: 18px; }
  .info { border-collapse: collapse; margin-bottom: 18px; }
  .info td { padding: 3px 8px 3px 0; vertical-align: top; }
  .info-label { width: 170px; color: #334155; }
  .info-nilai { font-weight: 700; }
  table.data { width: 100%; border-collapse: collapse; font-size: 12px; }
  table.data thead { display: table-header-group; }
  table.data th { background: #0b2a4a; color: #fff; text-align: left; padding: 8px 9px; font-size: 11px; letter-spacing: 0.4px; text-transform: uppercase; }
  table.data td { padding: 6.5px 9px; border-bottom: 1px solid #e2e8f0; vertical-align: middle; }
  table.data tbody tr:nth-child(even) td { background: #f8fafc; }
  table.data tr { page-break-inside: avoid; }
  table.data tfoot td { font-weight: 900; border-top: 2px solid #0b2a4a; background: #f1f5f9; }
  .tengah { text-align: center; }
  .kanan { text-align: right; }
  .nowrap { white-space: nowrap; }
  .badge-belum { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 800; background: #fee2e2; color: #991b1b; }
  .kosong { text-align: center; color: #64748b; padding: 22px 12px !important; }
  .ringkas { color: #475569; margin-top: 10px; }
  .ttd-wrap { display: flex; justify-content: space-between; gap: 40px; margin-top: 44px; page-break-inside: avoid; }
  .ttd { width: 46%; text-align: center; }
  .ttd-label { color: #0f172a; }
  .ttd-ruang { height: 78px; }
  .ttd-nama { font-weight: 800; }
</style></head><body>
  <div class="bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
  <div class="kop-1">MANAJEMEN ASRAMA 130 PERSAHABATAN</div>
  <div class="kop-2">LAPORAN PENGECEKAN LAUNDRY BELUM KEMBALI</div>
  <div class="garis"></div><div class="garis-emas"></div>

  <table class="info">
    <tr><td class="info-label">Tanggal Transaksi</td><td>:</td><td class="info-nilai">${escapeHtml(formatTanggal(info.tanggalTransaksi))}</td></tr>
    <tr><td class="info-label">Tingkat</td><td>:</td><td class="info-nilai">${escapeHtml(info.tingkat)}</td></tr>
    <tr><td class="info-label">Tanggal Input Data</td><td>:</td><td class="info-nilai">${escapeHtml(formatTanggal(info.tanggalInputData || info.tanggalTransaksi))}</td></tr>
    <tr><td class="info-label">Admin Input Data</td><td>:</td><td class="info-nilai">${escapeHtml(info.adminInputData || '-')}</td></tr>
    <tr><td class="info-label">Tanggal Pengecekan</td><td>:</td><td class="info-nilai">${escapeHtml(formatTanggalStrip(hariIni()))}</td></tr>
  </table>

  <table class="data">
    <thead><tr>
      <th style="width:5%">No.</th><th style="width:19%">No. Transaksi</th>
      <th style="width:17%">Tanggal Transaksi</th><th style="width:9%">Kamar</th>
      <th style="width:10%">Tas</th><th style="width:10%">Jenis</th>
      <th style="width:10%">Pakaian</th><th style="width:12%">Total Harga</th>
      <th style="width:8%">Status</th>
    </tr></thead>
    <tbody>${barisData}</tbody>
    <tfoot><tr>
      <td colspan="6" class="kanan">Total ${rows.length} nota belum kembali</td>
      <td class="tengah">${formatAngka(totalPakaian)}</td>
      <td class="kanan">${formatAngka(totalHarga)}</td>
      <td></td>
    </tr></tfoot>
  </table>

  <div class="ringkas">Dicetak dari Aplikasi Pelayanan Asrama oleh ${escapeHtml(info.namaAdmin || '-')}.</div>

  <div class="ttd-wrap">
    <div class="ttd">
      <div class="ttd-label">Mudabbir Persahabatan</div>
      <div class="ttd-ruang"></div>
      <div class="ttd-nama">${escapeHtml(NAMA_MUDABBIR_PERSAHABATAN)}</div>
    </div>
    <div class="ttd">
      <div class="ttd-label">Penjab Laundry Persahabatan</div>
      <div class="ttd-ruang"></div>
      <div class="ttd-nama">${escapeHtml(NAMA_PENJAB_LAUNDRY_PERSAHABATAN)}</div>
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
}
