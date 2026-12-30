'use client'

import { useEffect, useState, type CSSProperties } from 'react'

export const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'

export type Pejabat = {
  jenisTahap: string
  jabatan: string
  asramaAtauInstansi: string
  nama: string
}

export type ProfilGuru = {
  kategori: string
  id: string
  nama: string
  gender: string
  kamar: string
  asrama: string
  instansi: string
  tingkat: string
  kelas: string
  asal: string
}

export type Izin = {
  idIzin: number
  noIzin: string
  kodeAdminPemohon: string
  kategoriGuru: string
  idGuru: string
  namaGuru: string
  asrama: string
  tingkat: string
  kelas: string
  kamar: string
  jenisIzin: string
  tglBerangkat: string
  jamBerangkat: string
  tglKembali: string
  jamKembali: string
  tujuan: string
  keperluan: string
  status: string
  tahapAktif: number
  noRekom: string
  tglAjuan: string
  tglSelesaiProses: string
  jumlahTahap?: number
  tahapDisetujui?: number
  keteranganTahapAktif?: string
}

export type TahapIzin = {
  idTahap: number
  idIzin: number
  urutan: number
  jenisTahap: string
  keteranganTahap: string
  asramaAtauInstansi: string
  status: string
  kodeAdminPenindak: string
  namaPenindak: string
  jabatanPenindak: string
  catatan: string
  tglMulaiTahap: string
  tglTindak: string
}

export const ASRAMA_LIST = ['Persahabatan', 'Al Madani', 'Al Musthafa', 'Al Fajr', 'Al Nur']
export const KATEGORI_LIST = ['Andalan', 'MBT', 'GSB']
export const STATUS_IZIN_LIST = ['Menunggu Persetujuan', 'Disetujui', 'Ditolak']

export function kodeDariAdmin(a: any): string {
  if (!a) return ''
  return String(a.KodeAdmin || a.kodeAdmin || a.Kode || a.kode || a.Username || a.username || '').trim()
}

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

export function formatTanggal(tanggal: string): string {
  const t = String(tanggal || '').slice(0, 10)
  const b = t.split('-').map(Number)
  if (b.length !== 3 || b.some((n) => !n)) return t || '-'
  return `${b[2]} ${BULAN[b[1] - 1]} ${b[0]}`
}

export function formatWaktu(tanggal: string, jam: string): string {
  return `${formatTanggal(tanggal)} ${String(jam || '').slice(0, 5)}`
}

export function formatTanggalJam(nilai: string): string {
  const t = String(nilai || '')
  if (!t) return '-'
  return `${formatTanggal(t.slice(0, 10))} ${t.slice(11, 16)}`
}

export function formatMenunggu(menit: number): string {
  const m = Math.max(0, Number(menit || 0))
  if (m < 60) return `${m} menit`
  const jam = Math.floor(m / 60)
  const sisa = m % 60
  if (jam < 24) return sisa ? `${jam} jam ${sisa} menit` : `${jam} jam`
  const hari = Math.floor(jam / 24)
  return `${hari} hari ${jam % 24} jam`
}

function tanggalISO(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function hariIni(): string {
  return tanggalISO(new Date())
}

export function tanggalLalu(hari: number): string {
  const d = new Date()
  d.setDate(d.getDate() - hari)
  return tanggalISO(d)
}

export const cardStyle: CSSProperties = {
  background: '#fff',
  border: '1px solid #e2e8f0',
  borderRadius: 16,
  padding: 20,
  marginBottom: 16,
}

export const labelStyle: CSSProperties = {
  display: 'block',
  fontSize: 13,
  fontWeight: 800,
  color: '#334155',
  marginBottom: 6,
}

export const inputStyle: CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: 10,
  border: '1px solid #cbd5e1',
  fontSize: 15,
  boxSizing: 'border-box',
  background: '#fff',
  color: '#0f172a',
}

export const thStyle: CSSProperties = {
  textAlign: 'left',
  padding: '10px 12px',
  fontSize: 12,
  fontWeight: 800,
  letterSpacing: 0.4,
  textTransform: 'uppercase',
  color: '#64748b',
  borderBottom: '2px solid #e2e8f0',
  whiteSpace: 'nowrap',
}

export const tdStyle: CSSProperties = {
  padding: '10px 12px',
  fontSize: 14,
  borderBottom: '1px solid #f1f5f9',
  verticalAlign: 'top',
}

export const tombolUtama: CSSProperties = {
  padding: '10px 18px',
  borderRadius: 10,
  border: 'none',
  background: '#0b2a4a',
  color: '#fff',
  fontWeight: 800,
  cursor: 'pointer',
  fontSize: 15,
}

export const tombolKedua: CSSProperties = {
  padding: '10px 18px',
  borderRadius: 10,
  border: '1px solid #cbd5e1',
  background: '#fff',
  color: '#334155',
  fontWeight: 800,
  cursor: 'pointer',
  fontSize: 15,
}

export function warnaStatus(status: string): CSSProperties {
  if (status === 'Disetujui') return { background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0' }
  if (status === 'Ditolak') return { background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca' }
  if (status === 'Menunggu' || status === 'Menunggu Persetujuan') {
    return { background: '#fffbeb', color: '#92400e', border: '1px solid #fde68a' }
  }
  return { background: '#f8fafc', color: '#64748b', border: '1px solid #e2e8f0' }
}

export function BadgeStatus({ status }: { status: string }) {
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '4px 10px',
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 800,
        whiteSpace: 'nowrap',
        ...warnaStatus(status),
      }}
    >
      {status || '-'}
    </span>
  )
}

export function PesanError({ pesan }: { pesan: string }) {
  if (!pesan) return null
  return (
    <div style={{ ...cardStyle, background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}>{pesan}</div>
  )
}

export function PesanSukses({ pesan }: { pesan: string }) {
  if (!pesan) return null
  return (
    <div style={{ ...cardStyle, background: '#f0fdf4', borderColor: '#bbf7d0', color: '#166534' }}>{pesan}</div>
  )
}


// ===== CETAK SURAT IZIN =====

function escapeHtml(nilai: string): string {
  return String(nilai || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

const HARI_PANJANG = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const BULAN_PANJANG = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

export function formatTanggalPanjang(tanggal: string, jam?: string): string {
  const t = String(tanggal || '').slice(0, 10)
  const b = t.split('-').map(Number)
  if (b.length !== 3 || b.some((n) => !n)) return t || '-'
  const d = new Date(b[0], b[1] - 1, b[2])
  const dasar = `${HARI_PANJANG[d.getDay()]}, ${b[2]} ${BULAN_PANJANG[b[1] - 1]} ${b[0]}`
  return jam ? `${dasar} pukul ${String(jam).slice(0, 5)}` : dasar
}

function labelTandaTangan(t: TahapIzin, izin: Izin): string {
  const jenis = (t.jenisTahap || '').trim().toUpperCase()
  const keterangan = (t.keteranganTahap || '').trim()
  const jabatan = (t.jabatanPenindak || '').trim()
  const wilayah = (t.asramaAtauInstansi || '').trim()

  if (jenis === 'KEPALA') {
    const sumberTingkat = `${wilayah} ${keterangan} ${izin.tingkat || ''}`.toUpperCase()
    const tingkat = /\bMTS\b/.test(sumberTingkat)
      ? 'MTs'
      : /\bPAUD\b/.test(sumberTingkat)
        ? 'PAUD'
        : /\bMA\b/.test(sumberTingkat)
          ? 'MA'
          : /\bMI\b/.test(sumberTingkat)
            ? 'MI'
            : wilayah
    const wakil = jabatan.match(/wakil(?:\s+kepala(?:\s+madrasah)?)?\s*(\d+)?/i)
    if (wakil) {
      const nomor = wakil[1] ? `${wakil[1]} ` : ''
      return `Wakil ${nomor}Kepala ${tingkat} Al-Zaytun`.replace(/\s+/g, ' ').trim()
    }
    return `Kepala ${tingkat} Al-Zaytun`.replace(/\s+/g, ' ').trim()
  }

  if (jenis === 'MUDABBIR') {
    const jabatanMudabbir = jabatan || 'Mudabbir'
    const asrama = wilayah || izin.asrama || ''
    if (asrama && !jabatanMudabbir.toLowerCase().includes(asrama.toLowerCase())) {
      return /asrama$/i.test(jabatanMudabbir)
        ? `${jabatanMudabbir} ${asrama}`
        : `${jabatanMudabbir} Asrama ${asrama}`
    }
    return jabatanMudabbir
  }

  return jabatan || keterangan
}

function htmlSuratIzin(izin: Izin, tahap: TahapIzin[]): string {
  const sekarang = new Date()
  const tglCetak = `${sekarang.getDate()} ${BULAN_PANJANG[sekarang.getMonth()]} ${sekarang.getFullYear()}`
  const nomor = izin.noRekom || izin.noIzin

  // Jumlah blok tanda tangan mengikuti tahap yang terbentuk pada ajuan ini.
  // Urutannya sesuai urutan persetujuan, misalnya Mudabbir, Kepala Madrasah, MPAP.
  const tahapTandaTangan = [...tahap].sort((a, b) => a.urutan - b.urutan)
  const jumlahTandaTangan = Math.max(1, Math.min(3, tahapTandaTangan.length))

  const blokTandaTangan = tahapTandaTangan
    .map((t) => {
      const label = labelTandaTangan(t, izin)
      return `<div class="ttd">
         <div class="jabatan">${escapeHtml(label)},</div>
         <div class="ruang"></div>
         <div class="nama">${escapeHtml(t.namaPenindak || '') || '&nbsp;'}</div>
       </div>`
    })
    .join('')

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>Surat Izin ${escapeHtml(izin.noIzin)}</title>
<style>
  @page { size: 107mm 110mm; margin: 0; }
  * { box-sizing: border-box; }
  html, body { width: 107mm; }
  body {
    font-family: "Times New Roman", Times, serif;
    color: #111;
    margin: 0;
    overflow: hidden;
  }
  .surat {
    width: 107mm;
    height: 109.5mm;
    border: 1.5px solid #111;
    outline: 1px solid #111;
    outline-offset: -4px;
    padding: 3mm 5mm 2.5mm;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .kop { text-align: center; border-bottom: 3px double #111; padding-bottom: 1.2mm; margin-bottom: 1.8mm; line-height: 1.15; }
  .kop .yayasan { font-size: 6.5pt; letter-spacing: 0.6px; }
  .kop .asrama { font-size: 10pt; font-weight: bold; letter-spacing: 0.4px; margin: 0.4mm 0; white-space: nowrap; }
  .kop .mahad { font-size: 7pt; letter-spacing: 1.6px; }
  h1 { text-align: center; font-size: 10pt; line-height: 1.15; text-decoration: underline; margin: 0 0 0.5mm; letter-spacing: 0.6px; }
  .nomor { text-align: center; font-size: 8pt; line-height: 1.2; margin-bottom: 1.8mm; }
  p { font-size: 8.5pt; line-height: 1.25; text-align: justify; margin: 0 0 1.2mm; }
  table.isi { border-collapse: collapse; margin: 0 0 1.5mm 4mm; font-size: 8.5pt; }
  table.isi td { padding: 0.25mm 1.5mm 0.25mm 0; vertical-align: top; line-height: 1.22; }
  table.isi td.label { width: 29mm; }
  .penutup { margin-bottom: 0; }
  .ttd-wrap { margin: 1.8mm 0 0; }
  .ttd-wrap.jumlah-1 { width: 48mm; margin-left: auto; }
  .tanggal { font-size: 8.5pt; line-height: 1.25; margin-bottom: 0.5mm; }
  .jumlah-2 .tanggal { margin-left: calc(50% + 2mm); text-align: left; white-space: nowrap; }
  .jumlah-3 .tanggal { margin-left: calc(38.81% + 0.56mm); text-align: left; white-space: nowrap; }
  .ttd-row { display: grid; gap: 4mm; align-items: start; }
  .jumlah-1 .ttd-row { grid-template-columns: 1fr; }
  .jumlah-2 .ttd-row { grid-template-columns: repeat(2, 1fr); }
  .jumlah-3 .ttd-row { grid-template-columns: 1.3fr 1.3fr 0.75fr; gap: 2.5mm; }
  .ttd { font-size: 8.5pt; line-height: 1.22; min-width: 0; overflow-wrap: anywhere; }
  .jumlah-2 .ttd { font-size: 8pt; }
  .jumlah-3 .ttd { font-size: 7.4pt; line-height: 1.18; }
  .ttd .jabatan { font-size: 7.8pt; white-space: nowrap; }
  .jumlah-3 .ttd .jabatan { font-size: 6.8pt; letter-spacing: -0.1px; }
  .ttd .ruang { height: 8mm; }
  .jumlah-3 .ttd .ruang { height: 7mm; }
  .ttd .nama { font-weight: bold; text-decoration: underline; }
  .catatan {
    margin-top: auto;
    font-size: 6pt;
    color: #444;
    border-top: 1px solid #999;
    padding-top: 1mm;
    line-height: 1.2;
    white-space: nowrap;
  }
</style>
</head>
<body>
  <div class="surat">
    <div class="kop">
      <div class="yayasan">YAYASAN PESANTREN INDONESIA</div>
      <div class="asrama">MANAJEMEN ASRAMA 130 ${escapeHtml(izin.asrama.toUpperCase())}</div>
      <div class="mahad">MA'HAD AL-ZAYTUN</div>
    </div>

    <h1>SURAT IZIN KELUAR KAMPUS</h1>
    <div class="nomor">Nomor: ${escapeHtml(nomor)}</div>

    <p>Memberikan izin keluar kampus kepada:</p>

    <table class="isi">
      <tr><td class="label">Nama</td><td>:</td><td><strong>${escapeHtml(izin.namaGuru)}</strong></td></tr>
      <tr><td class="label">Kategori</td><td>:</td><td>Guru ${escapeHtml(izin.kategoriGuru)} (${escapeHtml(izin.idGuru)})</td></tr>
      <tr><td class="label">Asrama / Kamar</td><td>:</td><td>${escapeHtml(izin.asrama)} / ${escapeHtml(izin.kamar)}</td></tr>
      <tr><td class="label">Tingkat / Kelas</td><td>:</td><td>${escapeHtml(izin.tingkat)} / ${escapeHtml(izin.kelas)}</td></tr>
      <tr><td class="label">Berangkat</td><td>:</td><td>${escapeHtml(formatTanggalPanjang(izin.tglBerangkat, izin.jamBerangkat))}</td></tr>
      <tr><td class="label">Kembali</td><td>:</td><td>${escapeHtml(formatTanggalPanjang(izin.tglKembali, izin.jamKembali))}</td></tr>
      <tr><td class="label">Tujuan</td><td>:</td><td>${escapeHtml(izin.tujuan)}</td></tr>
      <tr><td class="label">Keperluan</td><td>:</td><td>${escapeHtml(izin.keperluan)}</td></tr>
    </table>

    <p class="penutup">Demikian surat izin ini dibuat untuk dipergunakan seperlunya.</p>

    <div class="ttd-wrap jumlah-${jumlahTandaTangan}">
      <div class="tanggal">Al-Zaytun, ${tglCetak}</div>
      <div class="ttd-row">${blokTandaTangan}</div>
    </div>

    <div class="catatan">Dicetak dari Aplikasi Pelayanan Asrama. No izin ${escapeHtml(izin.noIzin)}.</div>
  </div>
</body>
</html>`
}

// Cetak lewat iframe tersembunyi, pola yang sama dengan titipan/rekom:
// tidak ada jendela about:blank, langsung dialog print.
export function cetakSuratIzin(izin: Izin, tahap: TahapIzin[]) {
  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  document.body.appendChild(iframe)

  const jendela = iframe.contentWindow
  if (!jendela) {
    iframe.remove()
    throw new Error('Cetak gagal dibuka. Coba klik Cetak Surat lagi.')
  }

  jendela.document.open()
  jendela.document.write(htmlSuratIzin(izin, tahap))
  jendela.document.close()

  setTimeout(() => {
    jendela.focus()
    jendela.print()
    setTimeout(() => iframe.remove(), 1000)
  }, 300)
}

// Modal detail satu ajuan beserta semua tahapnya.
export function DetailIzinModal({
  idIzin,
  kodeAdmin,
  onClose,
}: {
  idIzin: number
  kodeAdmin: string
  onClose: () => void
}) {
  const [izin, setIzin] = useState<Izin | null>(null)
  const [tahap, setTahap] = useState<TahapIzin[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let aktif = true
    async function muat() {
      setLoading(true)
      setError('')
      try {
        const r = await fetch(`${API}/api/izin/detail/${idIzin}?kodeAdmin=${encodeURIComponent(kodeAdmin)}`)
        const hasil = await r.json()
        if (!r.ok) throw new Error(hasil.message || 'Gagal memuat detail izin')
        if (!aktif) return
        setIzin(hasil.izin || null)
        setTahap(Array.isArray(hasil.tahap) ? hasil.tahap : [])
      } catch (e: any) {
        if (aktif) setError(e.message || 'Gagal memuat detail izin')
      } finally {
        if (aktif) setLoading(false)
      }
    }
    muat()
    return () => {
      aktif = false
    }
  }, [idIzin, kodeAdmin])

  const barisInfo: [string, string][] = izin
    ? [
        ['No Izin', izin.noIzin],
        ['Nama', `${izin.namaGuru} (${izin.kategoriGuru})`],
        ['Asrama', `${izin.asrama} kamar ${izin.kamar}`],
        ['Tingkat / Kelas', `${izin.tingkat} / ${izin.kelas}`],
        ['Jenis Izin', izin.jenisIzin],
        ['Berangkat', formatWaktu(izin.tglBerangkat, izin.jamBerangkat)],
        ['Kembali', formatWaktu(izin.tglKembali, izin.jamKembali)],
        ['Tujuan', izin.tujuan],
        ['Keperluan', izin.keperluan],
        ['Diajukan', formatTanggalJam(izin.tglAjuan)],
      ]
    : []

  return (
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
      onClick={onClose}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: 16,
          padding: 24,
          maxWidth: 620,
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <h2 style={{ fontSize: 20, margin: '0 0 4px' }}>Detail Izin</h2>
          {izin && <BadgeStatus status={izin.status} />}
        </div>

        {loading && <p style={{ color: '#64748b' }}>Memuat detail...</p>}
        {error && <p style={{ color: '#991b1b' }}>{error}</p>}

        {izin && (
          <>
            <div style={{ marginTop: 12 }}>
              {barisInfo.map(([label, nilai]) => (
                <div
                  key={label}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '140px 1fr',
                    gap: 10,
                    padding: '7px 0',
                    borderBottom: '1px solid #f1f5f9',
                    fontSize: 14,
                  }}
                >
                  <span style={{ color: '#64748b', fontWeight: 700 }}>{label}</span>
                  <span style={{ fontWeight: 600 }}>{nilai || '-'}</span>
                </div>
              ))}
            </div>

            <h3 style={{ fontSize: 16, margin: '20px 0 10px' }}>Tahap Persetujuan</h3>
            <div style={{ display: 'grid', gap: 10 }}>
              {tahap.map((t) => (
                <div
                  key={t.idTahap}
                  style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: '12px 14px' }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      flexWrap: 'wrap',
                    }}
                  >
                    <strong style={{ fontSize: 14 }}>
                      {t.urutan}. {t.keteranganTahap}
                    </strong>
                    <BadgeStatus status={t.status} />
                  </div>
                  {t.namaPenindak && (
                    <p style={{ margin: '8px 0 0', fontSize: 13, color: '#475569' }}>
                      {t.status} oleh {t.namaPenindak}
                      {t.jabatanPenindak ? ` (${t.jabatanPenindak})` : ''}
                      {t.tglTindak ? `, ${formatTanggalJam(t.tglTindak)}` : ''}
                    </p>
                  )}
                  {t.catatan && (
                    <p style={{ margin: '6px 0 0', fontSize: 13, color: '#475569' }}>Catatan: {t.catatan}</p>
                  )}
                  {t.status === 'Menunggu' && t.tglMulaiTahap && (
                    <p style={{ margin: '8px 0 0', fontSize: 13, color: '#92400e' }}>
                      Menunggu sejak {formatTanggalJam(t.tglMulaiTahap)}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap', marginTop: 20 }}>
          {izin && izin.status === 'Disetujui' && (
            <button
              type="button"
              style={{ ...tombolUtama, background: '#15803d' }}
              onClick={() => {
                try {
                  cetakSuratIzin(izin, tahap)
                } catch (e: any) {
                  setError(e.message || 'Cetak gagal dibuka.')
                }
              }}
            >
              Cetak Surat Izin
            </button>
          )}
          <button type="button" style={tombolKedua} onClick={onClose}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  )
}
