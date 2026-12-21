'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { getAdmin } from '@/lib/auth'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'

type JenisFilter = 'semua' | 'pendidik' | 'siswa' | 'khusus' | 'mudabbir'

type Rekom = {
  Jenis: string
  IdRekom: number
  TglRekomDate: string | null
  NoRekom: string
  Id: string | null
  Nama: string | null
  Gender: string | null
  Tingkat: string | null
  Kelas: string | null
  Asal: string | null
  Kamar: string | null
  Asrama: string | null
  Instansi: string | null
  Tujuan: string | null
  Berangkat: string | null
  Kembali: string | null
  TglRekom: string | null
  JamRekom: string | null
  KetRekom: string | null
  Jabatan: string | null
  Pejabat: string | null
  Validasi: string | null
  Validator: string | null
  PetugasRekom: string | null
}

const ASRAMA = ['Persahabatan', 'Al Madani', 'Al Musthafa', 'Al Fajr', 'Al Nur']

type Manajer = {
  KodeManajer: string
  NamaManajer: string
  JabatanManajer: string
  InstansiManajer: string
}

type MudabbirMaster = {
  KodeMudabbir: string
  NamaMudabbir: string
  JabatanMudabbir: string
  AsramaMudabbir: string
}

type PenandaTangan = {
  jabatan: string
  nama: string
}

function pad(n: number) {
  return String(n).padStart(2, '0')
}

function hariIni() {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

function formatRekom(r: Rekom) {
  if (r.Jenis === 'siswa') return 'Rekom Siswa'
  if (r.Jenis === 'khusus') return 'Rekom Khusus'
  if (r.Jenis === 'mudabbir') return 'Rekom Mudabbir'
  const kelas = (r.Kelas || '').toUpperCase()
  if (kelas === 'ANDALAN') return 'Rekom Guru Andalan'
  const tipe = (r.Id || '').startsWith('GS')
    ? 'ID_GS'
    : (r.Id || '').startsWith('GR')
      ? 'ID_GR'
      : ''
  return tipe ? `Rekom Guru ${r.Kelas}-${tipe}` : `Rekom Guru ${r.Kelas || ''}`
}

function escapeHtml(nilai: string | null | undefined) {
  return String(nilai || '-')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function cariKetuaMpap(manajerList: Manajer[]) {
  return (
    manajerList.find((m) => {
      const jabatan = (m.JabatanManajer || '').toLowerCase()
      return jabatan.includes('ketua') && jabatan.includes('mpap')
    }) ||
    manajerList.find((m) => (m.JabatanManajer || '').toLowerCase().includes('mpap'))
  )
}

function penandaTanganSurat(
  r: Rekom,
  manajerList: Manajer[],
  mudabbirList: MudabbirMaster[]
): PenandaTangan[] {
  const ketuaMpap: PenandaTangan = {
    jabatan: 'Ketua MPAP',
    nama: 'Dr. Ali Aminulloh, MPdI., M.E.',
  }

  if (r.Jenis === 'pendidik' || r.Jenis === 'khusus') {
    const hasil: PenandaTangan[] = [
      { jabatan: r.Jabatan || 'Mudabbir', nama: r.Pejabat || '' },
    ]
    if (r.Jenis === 'pendidik' && r.Validator) {
      hasil.push({ jabatan: r.Validasi || 'Kepala Madrasah', nama: r.Validator })
    }
    if (r.Jenis === 'pendidik' && (r.Kelas || '').toUpperCase() !== 'ANDALAN') {
      hasil.push(ketuaMpap)
    }
    return hasil
  }

  if (r.Jenis === 'siswa') {
    return [
      {
        jabatan: 'Petugas Piket',
        nama: r.PetugasRekom || '',
      },
    ]
  }

  return [ketuaMpap]
}

function htmlSuratMudabbir(r: Rekom) {
  const sekarang = new Date()
  const waktuCetak = `${pad(sekarang.getHours())}.${pad(sekarang.getMinutes())}.${pad(
    sekarang.getSeconds()
  )}`
  const kopAsrama =
    (r.Asrama || '').toUpperCase() === 'PERSAHABATAN'
      ? 'MANAJEMEN ASRAMA 130 PERSAHABATAN'
      : `MANAJEMEN ASRAMA ${(r.Asrama || '').toUpperCase()}`
  const tingkat = `${r.Tingkat || ''} ${r.Kelas || ''}`.trim() || '-'
  const kamar = `${r.Kamar || ''} ${r.Asrama || ''}`.trim() || '-'

  const baris: [string, string | null][] = [
    ['Nama', r.Nama],
    ['No.Induk', r.Id],
    ['Gender', r.Gender],
    ['Kamar', kamar],
    ['Tingkat', tingkat],
    ['Tujuan', r.Tujuan],
    ['Berangkat', r.Berangkat],
    ['Kembali', r.Kembali],
    ['Keperluan', r.KetRekom],
  ]

  const isiBaris = baris
    .map(
      ([label, nilai]) =>
        `<tr><td class="label">${escapeHtml(label)}</td><td class="titik">:</td><td>${escapeHtml(nilai)}</td></tr>`
    )
    .join('')

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(r.NoRekom)}</title>
<style>
  @page { size: 10.7cm 11cm; margin: 2mm; }
    * { box-sizing: border-box; }
  body {
    margin: 0;
    color: #111827;
    font-family: "Times New Roman", Times, serif;
    font-size: 9pt;
    line-height: 1.25;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .surat {
    border: 1.5px solid #111827;
    min-height: 10.5cm;
    padding: 8px 11px 7px;
    display: flex;
    flex-direction: column;
  }
  .kop {
    text-align: center;
    color: #07823a;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 10pt;
    font-weight: 800;
    letter-spacing: .4px;
  }
  .bismillah {
    text-align: center;
    font-size: 11pt;
    margin: 5px 0 3px;
  }
  .judul {
    text-align: center;
    font-size: 10.5pt;
    font-weight: 800;
    text-decoration: underline;
    letter-spacing: .3px;
  }
  .nomor {
    text-align: center;
    margin: 2px 0 7px;
  }
  .diberikan {
    margin-bottom: 3px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
  }
  td {
    vertical-align: top;
    padding: 1px 0;
  }
  td.label {
    width: 72px;
  }
  td.titik {
    width: 12px;
    text-align: center;
  }
  .hamdalah {
    text-align: center;
    font-size: 10.5pt;
    margin: 8px 0 4px;
  }
  .bawah {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
  }
  .ttd {
    width: 45mm;
    text-align: center;
  }
  .ruang-ttd {
    height: 28px;
  }
  .nama-ttd {
    font-weight: 700;
    text-decoration: underline;
  }
  .footer {
    margin-top: auto;
    padding-top: 5px;
    display: flex;
    justify-content: space-between;
    gap: 10px;
    font-size: 7.5pt;
  }
  @media print { body { margin: 0; } }
</style>
</head>
<body>
  <div class="surat">
    <div class="kop">${escapeHtml(kopAsrama)}</div>
    <div class="bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
    <div class="judul">SURAT IZIN KELUAR KAMPUS</div>
    <div class="nomor">No : ${escapeHtml(r.NoRekom)}</div>

    <div class="diberikan">Diberikan kepada :</div>
    <table>${isiBaris}</table>

    <div class="hamdalah">وَالْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ</div>

    <div class="bawah">
      <div>Al-Zaytun, ${escapeHtml(r.TglRekom)}</div>
      <div class="ttd">
        <div>Mengetahui,</div>
        <div>Ketua MPAP</div>
        <div class="ruang-ttd"></div>
        <div class="nama-ttd">Dr. Ali Aminulloh, MPdI., M.E.</div>
      </div>
    </div>

    <div class="footer">
      <span>Admin : ${escapeHtml(r.PetugasRekom)}</span>
      <span>Waktu Cetak : ${waktuCetak}</span>
    </div>
  </div>
</body>
</html>`
}

function htmlSuratRekom(
  r: Rekom,
  manajerList: Manajer[],
  mudabbirList: MudabbirMaster[]
) {
  if (r.Jenis === 'mudabbir') return htmlSuratMudabbir(r)

  const penanda = penandaTanganSurat(r, manajerList, mudabbirList)
  const judulSurat =
    r.Jenis === 'siswa' ? 'SURAT IZIN KELUAR ASRAMA' : 'SURAT IZIN KELUAR KAMPUS'
  const tingkatKelas =
    r.Jenis === 'siswa'
      ? `${r.Tingkat || '-'} / ${r.Kelas || '-'}`
      : `${r.Tingkat || '-'} - ${r.Kelas || '-'}`

  const barisKeperluan: [string, string | null][] =
    r.Jenis === 'siswa'
      ? [
          ['Tujuan', r.Tujuan],
          ['Keterangan', r.KetRekom],
        ]
      : [
          ['Tujuan', r.Tujuan],
          ['Berangkat', r.Berangkat],
          ['Kembali', r.Kembali],
          ['Keterangan', r.KetRekom],
        ]

  const tabelKeperluan = barisKeperluan
    .map(
      ([label, nilai]) =>
        `<tr><td class="label">${escapeHtml(label)}</td><td class="titik">:</td><td>${escapeHtml(nilai)}</td></tr>`
    )
    .join('')

  const kolomTandaTangan = penanda
    .map(
      (p) => `
        <div class="ttd">
          <div>${escapeHtml(p.jabatan)},</div>
          <div class="ruang-ttd"></div>
          <div class="nama-ttd">${escapeHtml(p.nama || '................................')}</div>
        </div>`
    )
    .join('')

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(r.NoRekom)}</title>
<style>
  @page { size: 10.7cm 11cm; margin: 2mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    color: #111827;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 8.4pt;
    line-height: 1.22;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .surat { border: 1.5px solid #111827; min-height: 10.5cm; padding: 2.5mm 3mm 2mm; display: flex; flex-direction: column; }
  .kop { text-align: center; color: #07823a; font-family: "Times New Roman", Times, serif; }
  .kop .yayasan { font-size: 8.5pt; font-weight: 700; letter-spacing: .3px; line-height: 1.15; }
  .kop .mahad { font-size: 13pt; font-weight: 800; letter-spacing: .8px; line-height: 1.12; }
  .kop .asrama { font-size: 8.5pt; font-weight: 700; text-transform: uppercase; line-height: 1.15; }
  .garis { border-top: 2.5px solid #07823a; border-bottom: 1px solid #07823a; height: 3px; margin: 5px 0 8px; }
  .judul { text-align: center; margin-bottom: 7px; font-family: "Times New Roman", Times, serif; }
  .judul h1 { font-size: 10.5pt; margin: 0; text-decoration: underline; letter-spacing: .3px; line-height: 1.15; }
  .judul .nomor { margin-top: 2px; font-size: 8.6pt; }
  p { margin: 0 0 5px; }
  .identitas {
    display: grid;
    grid-template-columns: 1fr 1fr;
    column-gap: 10px;
    row-gap: 2px;
    margin-bottom: 7px;
  }
  .identitas .full { grid-column: 1 / -1; }
  .identitas span { font-weight: 700; }
  table { width: 100%; border-collapse: collapse; margin: 0 0 6px; }
  td { vertical-align: top; padding: 1px 0; }
  td.label { width: 72px; font-weight: 700; }
  td.titik { width: 12px; text-align: center; }
  .penutup { margin-top: 2px; }
  .tanggal { text-align: right; margin: 5px 0 2px; }
  .tanda-tangan {
    display: grid;
    grid-template-columns: repeat(${penanda.length}, 1fr);
    gap: 8px;
    font-size: 7.9pt;
    ${penanda.length === 1 ? 'width: 43mm; margin-left: auto;' : ''}
  }
  .ttd { text-align: center; }
  .ruang-ttd { height: 24px; }
  .nama-ttd { font-weight: 700; text-decoration: underline; overflow-wrap: anywhere; }
  .petugas {
    margin-top: auto;
    padding-top: 3px;
    border-top: 1px solid #d1d5db;
    font-size: 6.8pt;
    color: #6b7280;
  }
  @media print { body { margin: 0; } }
</style>
</head>
<body>
  <div class="surat">
  <div class="kop">
    <div class="yayasan">YAYASAN PESANTREN INDONESIA</div>
    <div class="mahad">MA'HAD AL-ZAYTUN</div>
    <div class="asrama">Asrama ${escapeHtml(r.Asrama)}</div>
  </div>
  <div class="garis"></div>

  <div class="judul">
    <h1>${judulSurat}</h1>
    <div class="nomor">Nomor: ${escapeHtml(r.NoRekom)}</div>
  </div>

  <p>Diberikan izin kepada:</p>
  <div class="identitas">
    <div class="full"><span>Nama</span> : <strong>${escapeHtml(r.Nama)}</strong></div>
    <div><span>ID</span> : ${escapeHtml(r.Id)}</div>
    <div><span>Tingkat/Kelas</span> : ${escapeHtml(tingkatKelas)}</div>
    <div><span>Gender</span> : ${escapeHtml(r.Gender)}</div>
    <div><span>Instansi</span> : ${escapeHtml(r.Instansi)}</div>
    <div><span>Kamar</span> : ${escapeHtml(`${r.Kamar || '-'} ${r.Asrama || ''}`.trim())}</div>
    <div><span>Asal</span> : ${escapeHtml(r.Asal)}</div>
  </div>

  <table>${tabelKeperluan}</table>

  <p class="penutup">Demikian untuk dipergunakan sebagaimana mestinya.</p>

  <div class="tanggal">Al-Zaytun, ${escapeHtml(r.TglRekom)}</div>
  <div class="tanda-tangan">${kolomTandaTangan}</div>

  <div class="petugas">Petugas Rekom: ${escapeHtml(r.PetugasRekom)} &middot; Jam Rekom: ${escapeHtml(r.JamRekom)}</div>
  </div>
</body>
</html>`
}

function labelJenis(jenis: string) {
  if (jenis === 'pendidik') return 'Pendidik'
  if (jenis === 'siswa') return 'Siswa'
  if (jenis === 'khusus') return 'Khusus'
  if (jenis === 'mudabbir') return 'Mudabbir'
  return jenis
}

export default function DaftarRekomPage() {
  const [jenis, setJenis] = useState<JenisFilter>('semua')
  const [dari, setDari] = useState('')
  const [sampai, setSampai] = useState('')
  const [search, setSearch] = useState('')
    const [asrama, setAsrama] = useState('')
  const [levelAdmin, setLevelAdmin] = useState('')
  const [asramaAdmin, setAsramaAdmin] = useState('')
  const [aksesSiap, setAksesSiap] = useState(false)
  const bolehSemuaAsrama = levelAdmin === 'creator'
  const bolehHapus = ['creator', 'supervisor', 'administrator'].includes(levelAdmin)
  const [data, setData] = useState<Rekom[]>([])
  const [manajerList, setManajerList] = useState<Manajer[]>([])
  const [mudabbirList, setMudabbirList] = useState<MudabbirMaster[]>([])
  const [detail, setDetail] = useState<Rekom | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [hapusTarget, setHapusTarget] = useState<Rekom | null>(null)
  const [menghapus, setMenghapus] = useState(false)
  const [pesan, setPesan] = useState('')

  async function loadData() {
    if (!dari || !sampai) return
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({
        jenis,
        dari,
        sampai,
        search: search.trim(),
      })
      const r = await fetch(`${API}/api/rekom/daftar?${params.toString()}`)
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.error || 'Gagal ambil daftar rekom')
      setData(Array.isArray(hasil) ? hasil : [])
    } catch (e: any) {
      setError(e.message)
      setData([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const a: any = getAdmin()
    if (a) {
      const level = String(a.LevelAdmin || a.levelAdmin || '').trim().toLowerCase()
      const asramaLogin = String(a.AsramaAdmin || a.asramaAdmin || '').trim()
      setLevelAdmin(level)
      setAsramaAdmin(asramaLogin)
      if (level !== 'creator' && asramaLogin) {
        setAsrama(asramaLogin)
      }
    }
    setAksesSiap(true)
  }, [])

  useEffect(() => {
    fetch(`${API}/api/rekom/master`)
      .then(async (r) => {
        const hasil = await r.json()
        if (!r.ok) throw new Error(hasil.error || 'Gagal ambil master penanda tangan')
        setManajerList(hasil.manajer || [])
        setMudabbirList(hasil.mudabbir || [])
      })
      .catch((e) => setError(e.message))
  }, [])

  async function hapusRekom() {
    if (!hapusTarget || menghapus || !bolehHapus) return
    setMenghapus(true)
    setError('')
    setPesan('')
    try {
      const a: any = getAdmin()
      const petugas = String(a?.NamaAdmin || a?.namaAdmin || '').trim()
      const q = new URLSearchParams({ level: levelAdmin, petugas })
      const r = await fetch(
        `${API}/api/rekom/${hapusTarget.Jenis}/${hapusTarget.IdRekom}?${q.toString()}`,
        { method: 'DELETE' }
      )
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error || 'Gagal hapus rekom')
      setPesan(`Berhasil hapus ${j.noRekom || hapusTarget.NoRekom}, tercatat di log.`)
      setHapusTarget(null)
      setDetail(null)
      loadData()
    } catch (e: any) {
      setHapusTarget(null)
      setError(e.message)
    } finally {
      setMenghapus(false)
    }
  }

  function cetakSurat(r: Rekom) {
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
      setError('Cetak gagal dibuka. Coba lagi.')
      return
    }

    jendela.document.open()
    jendela.document.write(htmlSuratRekom(r, manajerList, mudabbirList))
    jendela.document.close()
    jendela.focus()
    window.setTimeout(() => {
      jendela.print()
      window.setTimeout(() => iframe.remove(), 1000)
    }, 350)
  }

  useEffect(() => {
    const t = hariIni()
    setDari(t)
    setSampai(t)
  }, [])

  useEffect(() => {
    if (dari && sampai) loadData()
    // Search dijalankan lewat tombol Tampilkan atau Enter
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jenis, dari, sampai])

  const tampil = useMemo(() => {
    if (!aksesSiap) return []
    let hasil = data
    if (levelAdmin !== 'creator') {
      if (!asramaAdmin) return []
      hasil = hasil.filter((r) => r.Asrama === asramaAdmin)
    }
    if (asrama) {
      hasil = hasil.filter((r) => r.Asrama === asrama)
    }
    return hasil
  }, [data, asrama, levelAdmin, asramaAdmin, aksesSiap])

  const ringkasan = useMemo(
    () => ({
      total: tampil.length,
      pendidik: tampil.filter((r) => r.Jenis === 'pendidik').length,
      siswa: tampil.filter((r) => r.Jenis === 'siswa').length,
      khusus: tampil.filter((r) => r.Jenis === 'khusus').length,
      mudabbir: tampil.filter((r) => r.Jenis === 'mudabbir').length,
    }),
    [tampil]
  )

  const inputStyle: CSSProperties = {
    width: '100%',
    padding: '10px 12px',
    border: '1px solid #cbd5e1',
    borderRadius: 10,
    fontSize: 14,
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
    padding: '12px 14px',
    background: '#0b2a4a',
    color: '#fff',
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
  }
  const tdStyle: CSSProperties = {
    padding: '12px 14px',
    borderBottom: '1px solid #e2e8f0',
    verticalAlign: 'top',
    fontSize: 14,
  }
  const thAksiStyle: CSSProperties = {
    ...thStyle,
  }
  const tdAksiStyle: CSSProperties = {
    ...tdStyle,
    background: '#fff',
    whiteSpace: 'nowrap',
  }

  return (
    <main style={{ maxWidth: 1240, margin: '0 auto', padding: 24, color: '#0f172a' }}>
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
          <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Daftar Rekom</h1>
          <p style={{ margin: 0, color: '#64748b' }}>
           Rekom Pendidik, Siswa, Khusus, dan Mudabbir dalam satu daftar.
          </p>
        </div>
        <Link
          href="/rekom/input"
          style={{
            padding: '10px 18px',
            borderRadius: 10,
            background: '#0e7490',
            color: '#fff',
            fontWeight: 800,
            textDecoration: 'none',
          }}
        >
          + Input Rekom
        </Link>
      </div>

      {error && (
        <div style={{ ...cardStyle, background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}>
          {error}
        </div>
      )}

      {pesan && (
        <div style={{ ...cardStyle, background: '#f0fdf4', borderColor: '#bbf7d0', color: '#166534' }}>
          {pesan}
        </div>
      )}

      <section style={cardStyle}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: 14,
          }}
        >
          <div>
            <label style={labelStyle}>Jenis</label>
            <select
              style={inputStyle}
              value={jenis}
              onChange={(e) => setJenis(e.target.value as JenisFilter)}
            >
              <option value="semua">Semua</option>
              <option value="pendidik">Pendidik</option>
              <option value="siswa">Siswa</option>
              <option value="khusus">Khusus</option>
              <option value="mudabbir">Mudabbir</option>
            </select>
          </div>
          <div>
            <label style={labelStyle}>Asrama</label>
            <select
              style={{
                ...inputStyle,
                background: bolehSemuaAsrama ? '#fff' : '#f1f5f9',
                color: bolehSemuaAsrama ? '#0f172a' : '#475569',
              }}
              value={asrama}
              disabled={!bolehSemuaAsrama}
              onChange={(e) => setAsrama(e.target.value)}
            >
              {bolehSemuaAsrama && <option value="">Semua Asrama</option>}
              {!bolehSemuaAsrama && !asramaAdmin && (
                <option value="">AsramaAdmin belum diatur</option>
              )}
              {(bolehSemuaAsrama ? ASRAMA : asramaAdmin ? [asramaAdmin] : []).map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Dari Tanggal</label>
            <input
              style={inputStyle}
              type="date"
              value={dari}
              onChange={(e) => setDari(e.target.value)}
            />
          </div>
          <div>
            <label style={labelStyle}>Sampai Tanggal</label>
            <input
              style={inputStyle}
              type="date"
              value={sampai}
              onChange={(e) => setSampai(e.target.value)}
            />
          </div>
          <div>
            <label style={labelStyle}>Cari NoRekom / ID / Nama</label>
            <input
              style={inputStyle}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') loadData()
              }}
              placeholder="Contoh 356/Guru atau nama"
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              style={{
                width: '100%',
                padding: '11px 18px',
                borderRadius: 10,
                border: 'none',
                background: loading ? '#94a3b8' : '#0b2a4a',
                color: '#fff',
                fontWeight: 800,
                cursor: loading ? 'not-allowed' : 'pointer',
              }}
            >
              {loading ? 'Memuat...' : 'Tampilkan'}
            </button>
          </div>
        </div>
      </section>

      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: 14,
          marginBottom: 16,
        }}
      >
        {[
          ['Total Tampil', ringkasan.total],
          ['Pendidik', ringkasan.pendidik],
          ['Siswa', ringkasan.siswa],
          ['Khusus', ringkasan.khusus],
          ['Mudabbir', ringkasan.mudabbir],
        ].map(([label, nilai]) => (
          <div key={label} style={{ ...cardStyle, marginBottom: 0, padding: 16 }}>
            <div style={labelStyle}>{label}</div>
            <div style={{ fontSize: 28, fontWeight: 900 }}>{nilai}</div>
          </div>
        ))}
      </section>

      <section style={{ ...cardStyle, padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: 1120, borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle}>No</th>
                <th style={thStyle}>NoRekom</th>
                <th style={thStyle}>Tanggal</th>
                <th style={thStyle}>Nama</th>
                <th style={thStyle}>Tingkat / Kelas</th>
                <th style={thStyle}>Asrama</th>
                <th style={thStyle}>Tujuan</th>
                <th style={thStyle}>Keterangan</th>
                <th style={thStyle}>Petugas</th>
                <th style={thAksiStyle} className="md:sticky md:right-0 md:z-[3] md:shadow-[-8px_0_12px_-8px_rgba(15,23,42,0.35)]">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {tampil.map((r, i) => (
                <tr key={`${r.Jenis}-${r.IdRekom}`}>
                  <td style={tdStyle}>{i + 1}</td>
                  <td style={{ ...tdStyle, fontWeight: 800, whiteSpace: 'nowrap' }}>{r.NoRekom}</td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                    <div>{r.TglRekom || '-'}</div>
                    <div style={{ color: '#64748b', fontSize: 12 }}>{r.JamRekom || ''}</div>
                  </td>
                  <td style={tdStyle}>
                    <div style={{ fontWeight: 750 }}>{r.Nama || '-'}</div>
                    <div style={{ color: '#64748b', fontSize: 12 }}>
                      {r.Id || '-'} · {labelJenis(r.Jenis)}
                    </div>
                  </td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                    {r.Tingkat || '-'} / {r.Kelas || '-'}
                  </td>
                  <td style={tdStyle}>
                    <div>{r.Asrama || '-'}</div>
                    <div style={{ color: '#64748b', fontSize: 12 }}>Kamar {r.Kamar || '-'}</div>
                  </td>
                  <td style={{ ...tdStyle, minWidth: 150 }}>{r.Tujuan || '-'}</td>
                  <td style={{ ...tdStyle, minWidth: 220 }}>{r.KetRekom || '-'}</td>
                  <td style={tdStyle}>{r.PetugasRekom || '-'}</td>
                  <td style={tdAksiStyle} className="md:sticky md:right-0 md:z-[2] md:shadow-[-8px_0_12px_-8px_rgba(15,23,42,0.25)]">
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => setDetail(r)}
                        style={{
                          padding: '8px 14px',
                          borderRadius: 9,
                          border: '1px solid #0e7490',
                          background: '#fff',
                          color: '#0e7490',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        Detail
                      </button>
                      {bolehHapus && (
                        <button
                          type="button"
                          onClick={() => { setPesan(''); setError(''); setHapusTarget(r) }}
                          style={{
                            padding: '8px 14px',
                            borderRadius: 9,
                            border: '1px solid #dc2626',
                            background: '#fff',
                            color: '#dc2626',
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && tampil.length === 0 && (
                <tr>
                  <td style={{ ...tdStyle, textAlign: 'center', color: '#64748b' }} colSpan={10}>
                    Tidak ada rekom pada filter ini.
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td style={{ ...tdStyle, textAlign: 'center', color: '#64748b' }} colSpan={10}>
                    Memuat daftar rekom...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {detail && (
        <div
          onClick={() => setDetail(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 18,
            zIndex: 50,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 760,
              maxHeight: '90vh',
              overflowY: 'auto',
              background: '#fff',
              borderRadius: 18,
              padding: 24,
              boxSizing: 'border-box',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 16,
                alignItems: 'flex-start',
                marginBottom: 18,
              }}
            >
              <div>
                <div style={{ fontSize: 22, fontWeight: 900 }}>{detail.NoRekom}</div>
                <div style={{ color: '#155e75', fontWeight: 800 }}>{formatRekom(detail)}</div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => cetakSurat(detail)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 9,
                    border: 'none',
                    background: '#0e7490',
                    color: '#fff',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Cetak Surat
                </button>
                <button
                  type="button"
                  onClick={() => setDetail(null)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 9,
                    border: '1px solid #cbd5e1',
                    background: '#fff',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Tutup
                </button>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 16,
              }}
            >
              {[
                ['Nama', detail.Nama],
                ['ID', detail.Id],
                ['Jenis', labelJenis(detail.Jenis)],
                ['Tanggal Rekom', `${detail.TglRekom || '-'} ${detail.JamRekom || ''}`],
                ['Tingkat / Kelas', `${detail.Tingkat || '-'} / ${detail.Kelas || '-'}`],
                ['Asrama / Kamar', `${detail.Asrama || '-'} / ${detail.Kamar || '-'}`],
                ['Instansi / Gender', `${detail.Instansi || '-'} / ${detail.Gender || '-'}`],
                ['Asal', detail.Asal],
                ['Tujuan', detail.Tujuan],
                ['Berangkat', detail.Berangkat],
                ['Kembali', detail.Kembali],
                [
                  detail.Jenis === 'mudabbir' ? 'Keperluan' : 'Keterangan',
                  detail.KetRekom,
                ],
                [
                  'Penanda Tangan 1',
                  detail.Jenis === 'mudabbir'
                    ? 'Ketua MPAP : Dr. Ali Aminulloh, MPdI., M.E.'
                    : detail.Pejabat
                      ? `${detail.Jabatan || ''} : ${detail.Pejabat}`
                      : null,
                ],
                [
                  'Penanda Tangan 2',
                  detail.Validator ? `${detail.Validasi || ''} : ${detail.Validator}` : null,
                ],
                ['Petugas Rekom', detail.PetugasRekom],
              ].map(([label, nilai]) => (
                <div key={label}>
                  <div style={labelStyle}>{label}</div>
                  <div style={{ fontWeight: 650, overflowWrap: 'anywhere' }}>{nilai || '-'}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {hapusTarget && (
        <div
          onClick={() => { if (!menghapus) setHapusTarget(null) }}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 18,
            zIndex: 60,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 460,
              background: '#fff',
              borderRadius: 18,
              padding: 24,
              boxSizing: 'border-box',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  background: '#fee2e2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 20,
                  flexShrink: 0,
                }}
              >
                🗑️
              </div>
              <div>
                <div style={{ fontSize: 18, fontWeight: 900, lineHeight: 1.2 }}>Hapus Rekom?</div>
                <div style={{ fontSize: 13, color: '#64748b' }}>
                  Data berikut akan dihapus permanen dan tercatat di log.
                </div>
              </div>
            </div>

            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 12,
                padding: 14,
                fontSize: 14,
                marginBottom: 18,
              }}
            >
              <div style={{ fontFamily: 'monospace', fontSize: 12, color: '#64748b' }}>
                {hapusTarget.NoRekom}
              </div>
              <div style={{ fontWeight: 800 }}>
                {hapusTarget.Nama || '-'}{' '}
                <span style={{ color: '#64748b', fontWeight: 600 }}>({hapusTarget.Id || '-'})</span>
              </div>
              <div>{formatRekom(hapusTarget)}</div>
              <div style={{ color: '#64748b' }}>
                {hapusTarget.TglRekom || '-'} · {hapusTarget.Asrama || '-'} · Tujuan:{' '}
                {hapusTarget.Tujuan || '-'}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                onClick={() => setHapusTarget(null)}
                disabled={menghapus}
                style={{
                  flex: 1,
                  padding: '10px 14px',
                  borderRadius: 10,
                  border: '1px solid #cbd5e1',
                  background: '#f1f5f9',
                  fontWeight: 800,
                  cursor: menghapus ? 'not-allowed' : 'pointer',
                  opacity: menghapus ? 0.5 : 1,
                }}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={hapusRekom}
                disabled={menghapus}
                style={{
                  flex: 1,
                  padding: '10px 14px',
                  borderRadius: 10,
                  border: 'none',
                  background: '#dc2626',
                  color: '#fff',
                  fontWeight: 800,
                  cursor: menghapus ? 'not-allowed' : 'pointer',
                  opacity: menghapus ? 0.5 : 1,
                }}
              >
                {menghapus ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
