'use client'

import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { getAdmin } from '@/lib/auth'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'

type Jenis = 'pendidik' | 'siswa' | 'khusus' | 'mudabbir'

type Orang = {
  Sumber: string
  Id: string
  Nama: string
  Gender: string | null
  Kamar: string | null
  Asrama: string | null
  Instansi: string | null
  Tingkat: string | null
  Kelas: string | null
  Asal: string | null
  Jabatan: string | null
  TipeId: string | null
}

type Manajer = {
  KodeManajer: string
  NamaManajer: string
  JabatanManajer: string
  InstansiManajer: string
}

type Mudabbir = {
  KodeMudabbir: string
  NamaMudabbir: string
  JabatanMudabbir: string
  AsramaMudabbir: string
}

type TujuanRekom = {
  IdTujuan: number
  NamaTujuan: string
  Kategori: string
  Peruntukan: string
  Urutan: number
}

const BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

function pad(n: number) {
  return String(n).padStart(2, '0')
}

function formatTanggalIndonesia(tanggal: string) {
  const [tahun, bulan, hari] = tanggal.split('-').map(Number)
  return `${pad(hari)} ${BULAN[bulan - 1]} ${tahun}`
}

function formatBerangkatKembali(nilai: string) {
  if (!nilai) return ''
  const [tanggal, jam] = nilai.split('T')
  return `${formatTanggalIndonesia(tanggal)} ${(jam || '').slice(0, 5).replace(':', '.')}`
}

type RekomTersimpan = {
  Jenis: Jenis
  NoRekom: string
  Id: string
  Nama: string
  Gender: string
  Tingkat: string
  Kelas: string
  Asal: string
  Kamar: string
  Asrama: string
  Instansi: string
  Tujuan: string
  Berangkat: string
  Kembali: string
  TglRekom: string
  JamRekom: string
  KetRekom: string
  Jabatan: string
  Pejabat: string
  Validasi: string
  Validator: string
  PetugasRekom: string
}

function escapeHtml(nilai: string) {
  return String(nilai || '-')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function htmlSuratInput(r: RekomTersimpan) {
  if (r.Jenis === 'mudabbir') {
    const sekarang = new Date()
    const waktuCetak = `${pad(sekarang.getHours())}.${pad(sekarang.getMinutes())}.${pad(sekarang.getSeconds())}`
    const kopAsrama =
      r.Asrama.toUpperCase() === 'PERSAHABATAN'
        ? 'MANAJEMEN ASRAMA 130 PERSAHABATAN'
        : `MANAJEMEN ASRAMA ${r.Asrama.toUpperCase()}`
    const baris: [string, string][] = [
      ['Nama', r.Nama],
      ['No.Induk', r.Id],
      ['Gender', r.Gender],
      ['Kamar', `${r.Kamar} ${r.Asrama}`.trim()],
      ['Tingkat', `${r.Tingkat} ${r.Kelas}`.trim()],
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
<html lang="id"><head><meta charset="utf-8" /><title>${escapeHtml(r.NoRekom)}</title>
<style>
  @page { size: 10.7cm 11cm; margin: 2mm; }
    * { box-sizing: border-box; }
  body { margin: 0; color: #111827; font-family: "Times New Roman", Times, serif; font-size: 9pt; line-height: 1.25; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .surat { border: 1.5px solid #111827; min-height: 10.5cm; padding: 8px 11px 7px; display: flex; flex-direction: column; }
  .kop { text-align: center; color: #07823a; font-family: Arial, Helvetica, sans-serif; font-size: 10pt; font-weight: 800; letter-spacing: .4px; }
  .bismillah { text-align: center; font-size: 11pt; margin: 5px 0 3px; }
  .judul { text-align: center; font-size: 10.5pt; font-weight: 800; text-decoration: underline; letter-spacing: .3px; }
  .nomor { text-align: center; margin: 2px 0 7px; }
  table { width: 100%; border-collapse: collapse; }
  td { vertical-align: top; padding: 1px 0; }
  td.label { width: 72px; }
  td.titik { width: 12px; text-align: center; }
  .hamdalah { text-align: center; font-size: 10.5pt; margin: 8px 0 4px; }
  .bawah { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
  .ttd { width: 45mm; text-align: center; }
  .ruang-ttd { height: 28px; }
  .nama-ttd { font-weight: 700; text-decoration: underline; }
  .footer { margin-top: auto; padding-top: 5px; display: flex; justify-content: space-between; gap: 10px; font-size: 7.5pt; }
</style></head>
<body><div class="surat">
  <div class="kop">${escapeHtml(kopAsrama)}</div>
  <div class="bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
  <div class="judul">SURAT IZIN KELUAR KAMPUS</div>
  <div class="nomor">No : ${escapeHtml(r.NoRekom)}</div>
  <div>Diberikan kepada :</div>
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
</div></body></html>`
  }

  const penanda: { jabatan: string; nama: string }[] = []
  if (r.Jenis === 'pendidik' || r.Jenis === 'khusus') {
    penanda.push({ jabatan: r.Jabatan || 'Mudabbir', nama: r.Pejabat })
    if (r.Jenis === 'pendidik' && r.Validator) {
      penanda.push({ jabatan: r.Validasi || 'Kepala Madrasah', nama: r.Validator })
    }
    if (r.Jenis === 'pendidik' && r.Kelas.toUpperCase() !== 'ANDALAN') {
      penanda.push({ jabatan: 'Ketua MPAP', nama: 'Dr. Ali Aminulloh, MPdI., M.E.' })
    }
  } else {
    penanda.push({ jabatan: 'Petugas Piket', nama: r.PetugasRekom })
  }

  const judulSurat =
    r.Jenis === 'siswa' ? 'SURAT IZIN KELUAR ASRAMA' : 'SURAT IZIN KELUAR KAMPUS'
  const tingkatKelas =
    r.Jenis === 'siswa' ? `${r.Tingkat || '-'} / ${r.Kelas || '-'}` : `${r.Tingkat || '-'} - ${r.Kelas || '-'}`
  const barisKeperluan: [string, string][] =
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
<html lang="id"><head><meta charset="utf-8" /><title>${escapeHtml(r.NoRekom)}</title>
<style>
  @page { size: 10.7cm 11cm; margin: 2mm; }
    * { box-sizing: border-box; }
  body { margin: 0; color: #111827; font-family: Arial, Helvetica, sans-serif; font-size: 8.4pt; line-height: 1.22; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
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
  .identitas { display: grid; grid-template-columns: 1fr 1fr; column-gap: 10px; row-gap: 2px; margin-bottom: 7px; }
  .identitas .full { grid-column: 1 / -1; }
  .identitas span { font-weight: 700; }
  table { width: 100%; border-collapse: collapse; margin: 0 0 6px; }
  td { vertical-align: top; padding: 1px 0; }
  td.label { width: 72px; font-weight: 700; }
  td.titik { width: 12px; text-align: center; }
  .tanggal { text-align: right; margin: 5px 0 2px; }
  .tanda-tangan { display: grid; grid-template-columns: repeat(${penanda.length}, 1fr); gap: 8px; font-size: 7.9pt; ${penanda.length === 1 ? 'width: 43mm; margin-left: auto;' : ''} }
  .ttd { text-align: center; }
  .ruang-ttd { height: 24px; }
  .nama-ttd { font-weight: 700; text-decoration: underline; overflow-wrap: anywhere; }
  .petugas { margin-top: auto; padding-top: 3px; border-top: 1px solid #d1d5db; font-size: 6.8pt; color: #6b7280; }
</style></head>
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
  <p>Demikian untuk dipergunakan sebagaimana mestinya.</p>
  <div class="tanggal">Al-Zaytun, ${escapeHtml(r.TglRekom)}</div>
  <div class="tanda-tangan">${kolomTandaTangan}</div>
  <div class="petugas">Petugas Rekom: ${escapeHtml(r.PetugasRekom)} &middot; Jam Rekom: ${escapeHtml(r.JamRekom)}</div>
  </div>
</body></html>`
}

export default function InputRekomPage() {
  const [jenis, setJenis] = useState<Jenis>('pendidik')
  const [idInput, setIdInput] = useState('')
  const [orangList, setOrangList] = useState<Orang[]>([])
  const [orang, setOrang] = useState<Orang | null>(null)
  const [manajerList, setManajerList] = useState<Manajer[]>([])
  const [mudabbirList, setMudabbirList] = useState<Mudabbir[]>([])
  const [pejabatKode, setPejabatKode] = useState('')
  const [validatorKode, setValidatorKode] = useState('')
  const [tujuan, setTujuan] = useState('')
  const [tujuanList, setTujuanList] = useState<TujuanRekom[]>([])
  const [tujuanLainnya, setTujuanLainnya] = useState('')
  const [loadingTujuan, setLoadingTujuan] = useState(false)
  const [berangkat, setBerangkat] = useState('')
  const [kembali, setKembali] = useState('')
  const [ket, setKet] = useState('')
   const [namaAdmin, setNamaAdmin] = useState('')
  const [levelAdmin, setLevelAdmin] = useState('')
  const [asramaAdmin, setAsramaAdmin] = useState('')
  const bolehPendidik = ['creator', 'supervisor', 'administrator'].includes(levelAdmin)
  const [loadingCari, setLoadingCari] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [sukses, setSukses] = useState('')
  const [rekomTersimpan, setRekomTersimpan] = useState<RekomTersimpan | null>(null)

  useEffect(() => {
    const a: any = getAdmin()
    if (a) {
      setNamaAdmin(a.NamaAdmin || '')
      const level = String(a.LevelAdmin || a.levelAdmin || '').trim().toLowerCase()
      setLevelAdmin(level)
      setAsramaAdmin(String(a.AsramaAdmin || a.asramaAdmin || '').trim())
      if (!['creator', 'supervisor', 'administrator'].includes(level)) {
        setJenis('siswa')
      }
    }

    fetch(`${API}/api/rekom/master`)
      .then(async (r) => {
        const data = await r.json()
        if (!r.ok) throw new Error(data.error || 'Gagal ambil master penanda tangan')
        setManajerList(data.manajer || [])
        setMudabbirList(data.mudabbir || [])
      })
      .catch((e) => setError(e.message))
  }, [])

  const formatRekom = useMemo(() => {
    if (!orang) return ''
    if (jenis === 'siswa') return 'Rekom Siswa'
    if (jenis === 'khusus') return 'Rekom Khusus'
    if (jenis === 'mudabbir') return 'Rekom Mudabbir'
    if ((orang.Kelas || '').toUpperCase() === 'ANDALAN') return 'Rekom Guru Andalan'
    return `Rekom Guru ${orang.Kelas || ''}-${orang.TipeId || ''}`
  }, [jenis, orang])

  const perluValidator = useMemo(() => {
    if (jenis !== 'pendidik' || !orang) return false
    const kelas = (orang.Kelas || '').toUpperCase()
    return kelas === 'MBT' || (kelas === 'GSB' && orang.TipeId === 'ID_GR')
  }, [jenis, orang])

  const tandaTangan = useMemo(() => {
    if (!orang) return ''
    if (jenis === 'siswa') return 'Mengikuti format Rekom Siswa'
    if (jenis === 'khusus') return 'Mudabbir / Wakil Mudabbir / Sekretaris Mudabbir'
    if (jenis === 'mudabbir') return 'Ketua MPAP'
    if ((orang.Kelas || '').toUpperCase() === 'ANDALAN') return 'Mudabbir'
    if ((orang.Kelas || '').toUpperCase() === 'GSB' && orang.TipeId === 'ID_GS') {
      return 'Mudabbir, Ketua MPAP'
    }
    return 'Mudabbir, Kepala Madrasah, Ketua MPAP'
  }, [jenis, orang])

  const mudabbirOptions = useMemo(() => {
    if (jenis === 'khusus') {
      const asramaKhusus =
        asramaAdmin && asramaAdmin !== 'Semua' ? asramaAdmin : orang?.Asrama || ''
      return mudabbirList.filter((m) => {
        const jabatan = (m.JabatanMudabbir || '').trim().toLowerCase()
        const jabatanBoleh = [
          'mudabbir',
          'wakil mudabbir',
          'sekretaris mudabbir',
        ].includes(jabatan)
        return jabatanBoleh && (!asramaKhusus || m.AsramaMudabbir === asramaKhusus)
      })
    }
    if (!orang) return mudabbirList
    const samaAsrama = mudabbirList.filter((m) => m.AsramaMudabbir === orang.Asrama)
    return samaAsrama.length ? samaAsrama : mudabbirList
  }, [mudabbirList, orang, jenis, asramaAdmin])

  const validatorOptions = useMemo(() => {
    const kepala = manajerList.filter((m) =>
      (m.JabatanManajer || '').toLowerCase().includes('kepala')
    )
    if (!orang) return kepala
    const samaTingkat = kepala.filter((m) => m.InstansiManajer === orang.Tingkat)
    return samaTingkat.length ? samaTingkat : kepala
  }, [manajerList, orang])

  const tujuanFinal =
    tujuan === '__LAINNYA__' ? tujuanLainnya.trim() : tujuan.trim()

  const tujuanGroups = useMemo(() => {
    const grup = new Map<string, TujuanRekom[]>()
    for (const t of tujuanList) {
      const isi = grup.get(t.Kategori) || []
      isi.push(t)
      grup.set(t.Kategori, isi)
    }
    return Array.from(grup.entries())
  }, [tujuanList])

  useEffect(() => {
    if (!orang || (jenis !== 'pendidik' && jenis !== 'khusus')) return
    const pilihan =
      mudabbirOptions.find((m) => m.JabatanMudabbir === 'Mudabbir') || mudabbirOptions[0]
    setPejabatKode(pilihan ? pilihan.KodeMudabbir : '')
  }, [orang, jenis, mudabbirOptions])

  useEffect(() => {
    if (!orang || jenis !== 'pendidik' || !perluValidator) {
      setValidatorKode('')
      return
    }
    const pilihan =
      validatorOptions.find((m) => m.InstansiManajer === orang.Tingkat) || validatorOptions[0]
    setValidatorKode(pilihan ? pilihan.KodeManajer : '')
  }, [orang, jenis, perluValidator, validatorOptions])

  useEffect(() => {
    setTujuan('')
    setTujuanLainnya('')
    if (!orang) {
      setTujuanList([])
      return
    }
    let batal = false
    const peruntukan = jenis === 'siswa' ? 'Santri' : 'Guru'
    const asrama = orang.Asrama || ''
    setLoadingTujuan(true)
    fetch(
      `${API}/api/rekom/tujuan?peruntukan=${encodeURIComponent(peruntukan)}&asrama=${encodeURIComponent(asrama)}`
    )
      .then(async (r) => {
        const data = await r.json()
        if (!r.ok) throw new Error(data.error || 'Gagal ambil daftar tujuan')
        if (!batal) setTujuanList(Array.isArray(data) ? data : [])
      })
      .catch((e) => {
        if (!batal) {
          setTujuanList([])
          setError(e.message)
        }
      })
      .finally(() => {
        if (!batal) setLoadingTujuan(false)
      })
    return () => {
      batal = true
    }
  }, [jenis, orang])

  function gantiJenis(j: Jenis) {
    if (j !== 'siswa' && !bolehPendidik) {
      setError('Input Rekom Pendidik, Khusus, dan Mudabbir hanya untuk Creator, Supervisor, dan Administrator')
      return
    }
    setJenis(j)
    setIdInput('')
    setOrangList([])
    setOrang(null)
    setPejabatKode('')
    setValidatorKode('')
    setTujuan('')
    setTujuanLainnya('')
    setTujuanList([])
    setRekomTersimpan(null)
    setError('')
    setSukses('')
  }

  async function cariOrang() {
       const id = idInput.trim().toUpperCase()
    if (!id) {
      setError('ID wajib diisi')
      return
    }
    setLoadingCari(true)
    setError('')
    setSukses('')
    setOrang(null)
    setOrangList([])
    setTujuan('')
    setTujuanLainnya('')
    setTujuanList([])
    try {
      const endpointCari =
        jenis === 'mudabbir'
          ? `${API}/api/rekom/mudabbir/${encodeURIComponent(id)}`
          : `${API}/api/rekom/orang/${encodeURIComponent(id)}`
      const r = await fetch(endpointCari)
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || 'Data tidak ditemukan')

      const list: Orang[] = Array.isArray(data) ? data : [data]
      const cocok = list.filter((o) =>
        jenis === 'siswa'
          ? ['MI', 'MA'].includes(o.Sumber)
          : jenis === 'mudabbir'
            ? o.Sumber === 'MUDABBIR'
            : ['GURU', 'GSB', 'MBT'].includes(o.Sumber)
      )
      if (!cocok.length) {
        throw new Error(
          jenis === 'siswa'
            ? 'ID ini bukan data Siswa MI atau MA. Periksa lagi jenis rekomnya.'
            : jenis === 'mudabbir'
              ? 'ID ini tidak ada di TBL_DATA_MUDABBIR.'
              : 'ID ini bukan data Guru, GSB, atau MBT. Periksa lagi jenis rekomnya.'
        )
      }
      setOrangList(cocok)
      setOrang(cocok[0])
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoadingCari(false)
    }
  }

  async function simpan() {
    if (jenis !== 'siswa' && !bolehPendidik) {
      setError('Input Rekom Pendidik, Khusus, dan Mudabbir hanya untuk Creator, Supervisor, dan Administrator')
      return
    }
    if (!orang) {
      setError('Cari ID dulu sampai datanya muncul')
      return
    }
    if (!ket.trim()) {
           setError(jenis === 'mudabbir' ? 'Keperluan wajib diisi' : 'Keterangan wajib diisi')
      return
    }
    if (!tujuanFinal) {
      setError(
        tujuan === '__LAINNYA__'
          ? 'Tujuan Lainnya wajib ditulis'
          : 'Tujuan wajib dipilih'
      )
      return
    }
    if (jenis !== 'siswa' && (!berangkat || !kembali)) {
      setError('Berangkat dan Kembali wajib diisi')
      return
    }
    if (jenis !== 'siswa') {
      const waktuBerangkat = new Date(berangkat).getTime()
      const waktuKembali = new Date(kembali).getTime()
      if (waktuKembali <= waktuBerangkat) {
        setError('Waktu Kembali harus setelah Berangkat. Cek tanggalnya dulu, lalu jamnya.')
        return
      }
      if (waktuKembali - waktuBerangkat < 60 * 60 * 1000) {
        setError('Selisih Kembali dari Berangkat minimal 1 jam.')
        return
      }
    }

    const pejabat = mudabbirList.find((m) => m.KodeMudabbir === pejabatKode)
    if ((jenis === 'pendidik' || jenis === 'khusus') && !pejabat) {
      setError('Penanda tangan Mudabbir wajib dipilih')
      return
    }
    const validator = manajerList.find((m) => m.KodeManajer === validatorKode)

    const now = new Date()
    const tglRekomDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
    const jam = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`

    setSaving(true)
    setError('')
    setSukses('')
    try {
      const r = await fetch(`${API}/api/rekom/${jenis}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tglRekomDate,
          noRekom: '',
          id: orang.Id,
          nama: orang.Nama,
          gender: orang.Gender || '',
          tingkat: orang.Tingkat || '',
          kelas: orang.Kelas || '',
          asal: orang.Asal || '',
          kamar: orang.Kamar || '',
          asrama: orang.Asrama || '',
          asramaAdmin:
            asramaAdmin && asramaAdmin !== 'Semua' ? asramaAdmin : orang.Asrama || '',
          instansi: orang.Instansi || '',
          tujuan: tujuanFinal,
          berangkat: jenis !== 'siswa' ? formatBerangkatKembali(berangkat) : '',
          kembali: jenis !== 'siswa' ? formatBerangkatKembali(kembali) : '',
          tglRekom: formatTanggalIndonesia(tglRekomDate),
          jamRekom: jenis !== 'siswa' ? jam.replace(/:/g, '.') : jam,
          ketRekom: ket.trim(),
          jabatan:
            jenis === 'pendidik' || jenis === 'khusus'
              ? pejabat?.JabatanMudabbir || ''
              : '',
          pejabat:
            jenis === 'pendidik' || jenis === 'khusus'
              ? pejabat?.NamaMudabbir || ''
              : '',
          validasi: jenis === 'pendidik' && validator ? 'Kepala Madrasah' : '',
          validator: jenis === 'pendidik' ? validator?.NamaManajer || '' : '',
          petugasRekom: namaAdmin,
        }),
      })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || 'Gagal menyimpan rekom')

      setSukses(
        `Rekom tersimpan dengan NoRekom ${data.noRekom}. Klik Print Rekom untuk mencetak.`
      )
      setRekomTersimpan({
        Jenis: jenis,
        NoRekom: data.noRekom,
        Id: orang.Id,
        Nama: orang.Nama,
        Gender: orang.Gender || '',
        Tingkat: orang.Tingkat || '',
        Kelas: orang.Kelas || '',
        Asal: orang.Asal || '',
        Kamar: orang.Kamar || '',
        Asrama: orang.Asrama || '',
        Instansi: orang.Instansi || '',
        Tujuan: tujuanFinal,
        Berangkat: jenis !== 'siswa' ? formatBerangkatKembali(berangkat) : '',
        Kembali: jenis !== 'siswa' ? formatBerangkatKembali(kembali) : '',
        TglRekom: formatTanggalIndonesia(tglRekomDate),
        JamRekom: jenis !== 'siswa' ? jam.replace(/:/g, '.') : jam,
        KetRekom: ket.trim(),
        Jabatan:
          jenis === 'pendidik' || jenis === 'khusus'
            ? pejabat?.JabatanMudabbir || ''
            : '',
        Pejabat:
          jenis === 'pendidik' || jenis === 'khusus'
            ? pejabat?.NamaMudabbir || ''
            : '',
        Validasi: jenis === 'pendidik' && validator ? 'Kepala Madrasah' : '',
        Validator: jenis === 'pendidik' ? validator?.NamaManajer || '' : '',
        PetugasRekom: namaAdmin,
      })
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

   function resetSemua() {
    setIdInput('')
    setOrangList([])
    setOrang(null)
    setPejabatKode('')
    setValidatorKode('')
    setTujuan('')
    setTujuanLainnya('')
    setTujuanList([])
    setBerangkat('')
    setKembali('')
    setKet('')
    setRekomTersimpan(null)
    setError('')
    setSukses('')
  }

  function cetakRekom() {
    if (!rekomTersimpan) return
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
      setError('Cetak gagal dibuka. Coba klik Print Rekom lagi.')
      return
    }

    jendela.document.open()
    jendela.document.write(htmlSuratInput(rekomTersimpan))
    jendela.document.close()
    jendela.onafterprint = () => {
      iframe.remove()
      resetSemua()
    }
    window.setTimeout(() => {
      jendela.focus()
      jendela.print()
    }, 350)
  }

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

  function tanggalJam24(
    label: string,
    nilai: string,
    setNilai: (v: string) => void
  ) {
    const [tanggal = '', jamMenit = ''] = nilai.split('T')
    const [jam = '00', menit = '00'] = jamMenit.split(':')
    const ubah = (t: string, j: string, m: string) =>
      setNilai(t ? `${t}T${j}:${m}` : '')

    return (
      <div>
        <label style={labelStyle}>{label} (24 jam)</label>
        <input
          style={{ ...inputStyle, marginBottom: 8 }}
          type="date"
          value={tanggal}
          onChange={(e) => ubah(e.target.value, jam, menit)}
        />
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto 1fr',
            gap: 8,
            alignItems: 'center',
          }}
        >
          <select
            style={inputStyle}
            value={jam}
            onChange={(e) => ubah(tanggal, e.target.value, menit)}
          >
            {Array.from({ length: 24 }, (_, i) => pad(i)).map((j) => (
              <option key={j} value={j}>
                {j}
              </option>
            ))}
          </select>
          <span style={{ fontWeight: 800 }}>:</span>
          <select
            style={inputStyle}
            value={menit}
            onChange={(e) => ubah(tanggal, jam, e.target.value)}
          >
            {Array.from({ length: 60 }, (_, i) => pad(i)).map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>
    )
  }

  return (
    <main style={{ maxWidth: 980, margin: '0 auto', padding: 24, color: '#0f172a' }}>
      <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Input Rekom</h1>
      <p style={{ margin: '0 0 20px', color: '#64748b' }}>
        Cari ID, periksa format suratnya, isi keperluan, lalu simpan. Nomor rekom dibuat otomatis.
      </p>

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
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
          {(['pendidik', 'siswa', 'khusus', 'mudabbir'] as Jenis[])
            .filter((j) => j === 'siswa' || bolehPendidik)
            .map((j) => (
            <button
              key={j}
              type="button"
              onClick={() => gantiJenis(j)}
              style={{
                padding: '10px 18px',
                borderRadius: 999,
                border: '1px solid #0b2a4a',
                background: jenis === j ? '#0b2a4a' : '#fff',
                color: jenis === j ? '#fff' : '#0b2a4a',
                fontWeight: 700,
                cursor: 'pointer',
                textTransform: 'capitalize',
              }}
            >
              {j === 'pendidik'
                ? 'Guru'
                : j === 'khusus'
                  ? 'Khusus'
                  : j === 'mudabbir'
                    ? 'Mudabbir'
                    : 'Siswa'}
            </button>
          ))}
        </div>

        <label style={labelStyle}>ID</label>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            style={{ ...inputStyle, flex: '1 1 260px' }}
            value={idInput}
            onChange={(e) => setIdInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') cariOrang()
            }}
            placeholder={
              jenis === 'mudabbir'
                ? 'Contoh GR1300485'
                : jenis === 'siswa'
                  ? 'Contoh D20230109'
                  : 'Contoh GR1300509 atau GS2000098'
            }
          />
          <button
            type="button"
            onClick={cariOrang}
            disabled={loadingCari}
            style={{
              padding: '10px 22px',
              borderRadius: 10,
              border: 'none',
              background: '#0e7490',
              color: '#fff',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {loadingCari ? 'Mencari...' : 'Cari'}
          </button>
        </div>

        {orangList.length > 1 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
            {orangList.map((o) => (
              <button
                key={`${o.Sumber}-${o.Id}`}
                type="button"
                onClick={() => setOrang(o)}
                style={{
                  padding: '8px 12px',
                  borderRadius: 999,
                  border: '1px solid #94a3b8',
                  background: orang?.Sumber === o.Sumber ? '#e0f2fe' : '#fff',
                  cursor: 'pointer',
                }}
              >
                {o.Sumber}: {o.Nama}
              </button>
            ))}
          </div>
        )}

        {orang && (
          <div style={{ marginTop: 18 }}>
            <div
              style={{
                display: 'inline-block',
                padding: '6px 12px',
                borderRadius: 999,
                background: '#ecfeff',
                color: '#155e75',
                fontWeight: 800,
                marginBottom: 14,
              }}
            >
              {formatRekom}
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: 14,
              }}
            >
              {[
                ['Nama', orang.Nama],
                ['ID / Sumber', `${orang.Id} / ${orang.Sumber}`],
                ['Tingkat / Kelas', `${orang.Tingkat || '-'} / ${orang.Kelas || '-'}`],
                ['Asrama / Kamar', `${orang.Asrama || '-'} / ${orang.Kamar || '-'}`],
                ['Instansi / Gender', `${orang.Instansi || '-'} / ${orang.Gender || '-'}`],
                jenis === 'mudabbir'
                  ? ['Jabatan / Asal', `${orang.Jabatan || '-'} / ${orang.Asal || '-'}`]
                  : ['Asal', orang.Asal || '-'],
                ['Tanda tangan', tandaTangan],
              ].map(([label, nilai]) => (
                <div key={label}>
                  <div style={labelStyle}>{label}</div>
                  <div style={{ fontWeight: 650 }}>{nilai}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <section style={cardStyle}>
        <div style={{ marginBottom: 14 }}>
          <label style={labelStyle}>Tujuan</label>
          <select
            style={inputStyle}
            value={tujuan}
            onChange={(e) => setTujuan(e.target.value)}
            disabled={!orang || loadingTujuan}
          >
            <option value="">
              {!orang
                ? 'Cari ID dulu'
                : loadingTujuan
                  ? 'Mengambil daftar tujuan...'
                  : 'Pilih tujuan'}
            </option>
            {tujuanGroups.map(([kategori, isi]) => (
              <optgroup key={kategori} label={kategori}>
                {isi.map((t) => (
                  <option key={t.IdTujuan} value={t.NamaTujuan}>
                    {t.NamaTujuan}
                  </option>
                ))}
              </optgroup>
            ))}
            <option value="__LAINNYA__">Lainnya...</option>
          </select>
          {tujuan === '__LAINNYA__' && (
            <input
              style={{ ...inputStyle, marginTop: 8 }}
              value={tujuanLainnya}
              onChange={(e) => setTujuanLainnya(e.target.value)}
              placeholder="Tulis tujuan lainnya"
              maxLength={jenis === 'mudabbir' ? 50 : 100}
            />
          )}
        </div>

        {jenis !== 'siswa' && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 14,
              marginBottom: 14,
            }}
          >
            {tanggalJam24('Berangkat', berangkat, setBerangkat)}
            {tanggalJam24('Kembali', kembali, setKembali)}
          </div>
        )}

        <div style={{ marginBottom: jenis !== 'siswa' ? 14 : 0 }}>
          <label style={labelStyle}>{jenis === 'mudabbir' ? 'Keperluan' : 'Keterangan'}</label>
          <textarea
            style={{ ...inputStyle, minHeight: 92, resize: 'vertical' }}
            value={ket}
            onChange={(e) => setKet(e.target.value)}
            placeholder={jenis === 'mudabbir' ? 'Contoh Izin ke puskesmas' : 'Contoh Izin menghadiri munakahat'}
          />
        </div>

        {jenis === 'mudabbir' && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 12,
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              color: '#166534',
              fontWeight: 700,
            }}
          >
            Penanda tangan: Ketua MPAP, Dr. Ali Aminulloh, MPdI., M.E.
          </div>
        )}

        {(jenis === 'pendidik' || jenis === 'khusus') && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 14,
            }}
          >
            <div>
              <label style={labelStyle}>
                {jenis === 'khusus'
                  ? 'Mudabbir / Wakil / Sekretaris Mudabbir'
                  : 'Mudabbir / Wakil Mudabbir'}
              </label>
              <select
                style={inputStyle}
                value={pejabatKode}
                onChange={(e) => setPejabatKode(e.target.value)}
              >
                <option value="">Pilih penanda tangan</option>
                {mudabbirOptions.map((m) => (
                  <option key={m.KodeMudabbir} value={m.KodeMudabbir}>
                    {m.NamaMudabbir} - {m.JabatanMudabbir} - {m.AsramaMudabbir}
                  </option>
                ))}
              </select>
            </div>
            {jenis === 'pendidik' && (
              <div>
                <label style={labelStyle}>Kepala Madrasah</label>
                <select
                  style={inputStyle}
                  value={validatorKode}
                  onChange={(e) => setValidatorKode(e.target.value)}
                  disabled={!perluValidator}
                >
                  <option value="">
                    {perluValidator ? 'Kosong' : 'Tidak ada pada format ini'}
                  </option>
                  {validatorOptions.map((m) => (
                    <option key={m.KodeManajer} value={m.KodeManajer}>
                      {m.NamaManajer} - {m.JabatanManajer} - {m.InstansiManajer}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}
      </section>

      <section style={cardStyle}>
        <div style={labelStyle}>Petugas Rekom</div>
        <div style={{ fontWeight: 700, marginBottom: 16 }}>{namaAdmin || '-'}</div>
        <button
          type="button"
          onClick={simpan}
          disabled={saving || !orang || !!rekomTersimpan}
          style={{
            width: '100%',
            padding: '13px 20px',
            borderRadius: 12,
            border: 'none',
            background: saving || !orang || rekomTersimpan ? '#94a3b8' : '#0e7490',
            color: '#fff',
            fontSize: 15,
            fontWeight: 800,
            cursor: saving || !orang || rekomTersimpan ? 'not-allowed' : 'pointer',
          }}
        >
          {saving
            ? 'Menyimpan...'
            : rekomTersimpan
              ? `Sudah Tersimpan ${rekomTersimpan.NoRekom}`
              : 'Simpan Rekom'}
        </button>

        <button
          type="button"
          onClick={cetakRekom}
          disabled={!rekomTersimpan}
          style={{
            width: '100%',
            marginTop: 10,
            padding: '13px 20px',
            borderRadius: 12,
            border: 'none',
            background: rekomTersimpan ? '#15803d' : '#cbd5e1',
            color: '#fff',
            fontSize: 15,
            fontWeight: 800,
            cursor: rekomTersimpan ? 'pointer' : 'not-allowed',
          }}
        >
          {rekomTersimpan ? `Print Rekom ${rekomTersimpan.NoRekom}` : 'Print Rekom'}
        </button>

        {rekomTersimpan && (
          <button
            type="button"
            onClick={resetSemua}
            style={{
              width: '100%',
              marginTop: 10,
              padding: '11px 20px',
              borderRadius: 12,
              border: '1px solid #cbd5e1',
              background: '#fff',
              color: '#334155',
              fontSize: 14,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            Input Baru Tanpa Cetak
          </button>
        )}
      </section>
    </main>
  )
}