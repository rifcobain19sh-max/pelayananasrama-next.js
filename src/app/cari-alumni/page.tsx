'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { getAdmin } from '@/lib/auth'
import { useAksesMenu } from '@/lib/akses'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'

type AlumniRingkas = {
  noinduk: string
  nama: string | null
  namaPendek: string | null
  jeniskel: string | null
  jeniskelLabel: string | null
  tempatLahir: string | null
  tanggalLahir: string | null
  tahunMasuk: string | null
  tingkat: string | null
  semester: string | null
  adaFoto: boolean
  tahunAktif: number | null
  tahunTerakhir: number | null
  tingkatTerakhir: string | null
  semesterTerakhir: string | null
  kodeKelasTerakhir: string | null
  namaKelasTerakhir: string | null
  statusLabel: string
}

type RiwayatKelas = {
  tahunAjaran: number | null
  tingkat: string | null
  semester: string | null
  kodeKelas: string | null
  namaKelas: string | null
  ranking: number | null
  kodeRuang: string | null
  waliKelas1: string | null
  namaWaliKelas1: string | null
  waliKelas2: string | null
  namaWaliKelas2: string | null
}

type FieldDef = {
  label: string
  keys: string[]
  tipe?: 'tanggal' | 'yaTidak'
}

type SectionDef = {
  judul: string
  fields: FieldDef[]
}

const f = (label: string, ...keys: string[]): FieldDef => ({ label, keys })
const ft = (label: string, key: string): FieldDef => ({ label, keys: [key], tipe: 'tanggal' })
const fb = (label: string, key: string): FieldDef => ({ label, keys: [key], tipe: 'yaTidak' })

const SECTIONS: SectionDef[] = [
  {
    judul: 'Identitas',
    fields: [
      f('No. Induk', 'Noinduk'),
      f('No. Daftar', 'Nodaft'),
      f('Nomor Janji', 'Nomor_janji'),
      f('NISN', 'NISN'),
      f('No. Induk MI AZ', 'noindukMI_AZ'),
      f('Nama', 'Nama'),
      f('Nama Pendek', 'Nama_pendek_s'),
      f('Jenis Kelamin', 'jeniskelLabel', 'Jeniskel'),
      f('Tempat Lahir', 'TempatL'),
      ft('Tanggal Lahir', 'TglL'),
      f('Agama', 'AgamaNama', 'Agama'),
      f('Golongan Darah', 'GoldarahNama', 'goldarah'),
      f('Rhesus Darah', 'RhesusNama', 'rhdarah'),
      f('NIK', 'NIK'),
      f('No. KK', 'NKK'),
      f('Warga Negara', 'WargaNegaraNama', 'warganegara'),
      f('Negara', 'NegaraNama', 'Negara'),
      f('Saudara Kandung', 'Saudarakandung'),
      f('Saudara Tiri', 'SaudaraTiri'),
      f('Anak ke (Ayah dan Ibu)', 'Anakkeai'),
      f('Anak ke (Ayah)', 'Anakkea'),
      f('Anak ke (Ibu)', 'Anakkei'),
      f('Telepon', 'Telpon'),
      f('Telepon Lain', 'TelponLain'),
      f('Email', 'Email'),
      f('Status Riwayat', 'statusLabel'),
      f('Tahun Terakhir', 'tahunTerakhir'),
      f('Tingkat Terakhir', 'tingkatTerakhir'),
      f('Semester Terakhir', 'semesterTerakhir'),
      f('Kelas Terakhir', 'namaKelasTerakhir', 'kodeKelasTerakhir'),
      f('Tingkat di Data Induk', 'tingkat'),
      f('Semester di Data Induk', 'semester'),
      f('Stats', 'stats'),
      f('Keterangan Status', 'ket_status'),
      fb('Ada di Data Lulus', 'adaDiLulus'),
      fb('Ada di Data Mundur', 'adaDiMundur'),
    ],
  },
  {
    judul: 'Alamat',
    fields: [
      f('Alamat', 'Alamat'),
      f('Kelurahan', 'KelurahanNama', 'Kelurahan'),
      f('Kecamatan', 'KecamatanNama', 'Kecamatan'),
      f('Kabupaten/Kota', 'KabupatenNama', 'Kabupaten'),
      f('Propinsi', 'PropinsiNama', 'Propinsi'),
      f('Kode Pos', 'Kodepos'),
      f('Negara', 'NegaraNama', 'Negara'),
    ],
  },
  {
    judul: 'Asal Sekolah',
    fields: [
      f('Jenis Asal Sekolah', 'JenisAsalSekolahNama', 'JenisAsalSekolah_lama', 'JenisAsalSekolah'),
      f('Nama Sekolah Asal', 'Asalsekolah'),
      f('Alamat Sekolah Asal', 'Alamatasalseko'),
      f('NPSN', 'NPSN'),
      f('No. STTB/Ijazah', 'NoSTTB'),
      f('Tahun STTB/Ijazah', 'ThSTTB'),
      f('Jumlah Nilai STTB', 'JumnilSTTB'),
      f('Rata-rata STTB', 'RataSTTB'),
      fb('PAUD', 'PAUD'),
      fb('TK/RA', 'TK_RA'),
    ],
  },
  {
    judul: 'Ayah',
    fields: [
      f('Nama Ayah', 'NamaA'),
      f('Nama Pendek Ayah', 'Nama_pendek_a'),
      f('Gelar Depan', 'gelarDepanA'),
      f('Gelar Belakang', 'gelarBlkA'),
      f('NIK Ayah', 'NIKA'),
      f('Tempat Lahir', 'TempatLA'),
      ft('Tanggal Lahir', 'TglLA'),
      f('Agama', 'AgamaANama', 'AgamaA'),
      f('Status', 'StatusANama', 'StatusA'),
      f('Daerah Asal', 'DaerahA'),
      f('Warga Negara', 'WNAyahNama', 'WNAyah'),
      f('Pendidikan', 'PendidikanANama', 'PendidikanALamaNama', 'PendidikanA_lama', 'PendidikanA'),
      f('Pekerjaan', 'PekerjaanANama', 'PekerjaanALamaNama', 'PekerjaanA_lama', 'PekerjaanA'),
      f('Jabatan', 'jabatanA'),
      f('Instansi', 'instansiA'),
      f('Penghasilan', 'PenghasilanANama', 'penghasilanA_lama', 'penghasilanA'),
      f('Organisasi', 'Orgayah'),
      f('Jabatan Organisasi Masyarakat', 'jabormasA'),
      f('Alamat', 'AlamatA'),
      f('Kelurahan', 'KelurahanANama', 'KelurahanA'),
      f('Kecamatan', 'KecamatanANama', 'KecamatanA'),
      f('Kabupaten/Kota', 'KabupatenANama', 'KabupatenA'),
      f('Propinsi', 'PropinsiANama', 'PropinsiA'),
      f('Kode Pos', 'KodeposA'),
      f('Negara', 'NegaraANama', 'NegaraA'),
      f('Telepon', 'TelponA'),
      f('Telepon Lain', 'TelponLainA'),
      f('Email', 'EmailA'),
    ],
  },
  {
    judul: 'Ibu',
    fields: [
      f('Nama Ibu', 'NamaI'),
      f('Gelar Depan', 'gelarDepanI'),
      f('Gelar Belakang', 'gelarBlkI'),
      f('NIK Ibu', 'NIKI'),
      f('Tempat Lahir', 'TempatLI'),
      ft('Tanggal Lahir', 'TglLI'),
      f('Agama', 'AgamaINama', 'AgamaI'),
      f('Status', 'StatusINama', 'StatusI'),
      f('Daerah Asal', 'DaerahI'),
      f('Warga Negara', 'WNIbuNama', 'WNIbu'),
      f('Pendidikan', 'PendidikanINama', 'PendidikanILamaNama', 'PendidikanI_lama', 'PendidikanI'),
      f('Pekerjaan', 'PekerjaanINama', 'PekerjaanILamaNama', 'PekerjaanI_lama', 'PekerjaanI'),
      f('Jabatan', 'jabatanI'),
      f('Instansi', 'instansiI'),
      f('Penghasilan', 'PenghasilanINama', 'penghasilanI_lama', 'penghasilanI'),
      f('Organisasi', 'OrgIbu'),
      f('Jabatan Organisasi Masyarakat', 'jabormasI'),
      f('Alamat', 'AlamatI'),
      f('Kelurahan', 'KelurahanINama', 'KelurahanI'),
      f('Kecamatan', 'KecamatanINama', 'KecamatanI'),
      f('Kabupaten/Kota', 'KabupatenINama', 'KabupatenI'),
      f('Propinsi', 'PropinsiINama', 'PropinsiI'),
      f('Kode Pos', 'KodeposI'),
      f('Negara', 'NegaraINama', 'NegaraI'),
      f('Telepon', 'TelponI'),
      f('Telepon Lain', 'TelponLainI'),
      f('Email', 'EmailI'),
    ],
  },
  {
    judul: 'Orang Tua dan Koordinator',
    fields: [
      f('No. Induk Orang Tua', 'Noinduk_ortu'),
      f('Nama Koordinator', 'KoordinatorNama', 'nmkoorperson'),
      f('Pimpinan Koordinator', 'KoordinatorPimpinan'),
      f('Kode Koordinator', 'kdkoor'),
      f('Koordinator Kabupaten', 'Korkab'),
      f('Koordinator 1', 'koordinator1'),
      f('Koordinator 2', 'koordinator2'),
      f('Koordinator 3', 'koordinator3'),
    ],
  },
  {
    judul: 'Riwayat Sebelum Masuk dan Kuesioner',
    fields: [
      f('Cita-cita', 'CitaNama', 'cita2_lama', 'id_cita_cita'),
      f('Hobi', 'HobiNama', 'hobi_lama', 'id_hobi'),
      f('Pernah Sekolah', 'PernahSekolahNama', 'pernahsekolah'),
      f('Pernah Kelas', 'pernahkelas'),
      f('Nama Sekolah/Pondok Sebelumnya', 'namasekolahpernah'),
      f('Alamat Pondok Sebelumnya', 'alamatpondok'),
      f('Tahun Awal Mondok', 'tahunawalmondok'),
      f('Tahun Akhir Mondok', 'tahunakhirmondok'),
      f('Kursus 1', 'kursus1'),
      f('Tahun Awal Kursus 1', 'tahunawalkursus1'),
      f('Tahun Akhir Kursus 1', 'tahunakhirkursus1'),
      f('Kursus 2', 'kursus2'),
      f('Tahun Awal Kursus 2', 'tahunawalkursus2'),
      f('Tahun Akhir Kursus 2', 'tahunakhirkursus2'),
      f('Olahraga', 'olahraga'),
      f('Sebagai Olahraga', 'sebagaiolahraga'),
      f('Tahun Olahraga', 'tahunolahraga'),
      f('Seni', 'seni'),
      f('Sebagai Seni', 'sebagaiseni'),
      f('Tahun Seni', 'tahunseni'),
      f('Keilmuan', 'keilmuan'),
      f('Sebagai Ilmu', 'sebagaiilmu'),
      f('Tahun Ilmu', 'tahunilmu'),
      f('Lainnya', 'lainnya'),
      f('Sebagai Lain', 'sebagailain'),
      f('Tahun Lain', 'tahunlain'),
      f('Rencana', 'Rencana'),
      f('Rencana Bulan', 'rencanabulan'),
      f('Rencana Hari', 'rencanahari'),
      f('Tahudari', 'TahudariNama', 'Tahudari'),
      ...[1, 2, 3, 4, 5, 6].map((n) => fb(`Tahudari ${n}`, `Tahudari${n}`)),
      f('Kemauan', 'KemauanNama', 'Kemauan'),
      ...[1, 2, 3, 4, 5, 6].map((n) => fb(`Kemauan ${n}`, `Kemauan${n}`)),
      f('Besardi', 'BesardiNama', 'Besardi'),
      ...[1, 2, 3, 4, 5, 6].map((n) => fb(`Besardi ${n}`, `Besardi${n}`)),
      ...[1, 2, 3, 4, 5, 6].map((n) => fb(`Tinggaldi ${n}`, `Tinggaldi${n}`)),
      f('Lingkungan', 'LingkunganNama', 'lingkungan'),
      ...[1, 2, 3, 4, 5, 6].map((n) => fb(`Lingkungan ${n}`, `lingkungan${n}`)),
    ],
  },
  {
    judul: 'Imunisasi',
    fields: [
      fb('Hepatitis B', 'ImunisasiHepatitisB'),
      fb('BCG', 'ImunisasiBCG'),
      fb('DPT', 'ImunisasiDPT'),
      fb('Polio', 'ImunisasiPolio'),
      fb('Campak', 'ImunisasiCampak'),
      fb('COVID-19', 'ImunisasiCOVID19'),
    ],
  },
  {
    judul: 'Data Sistem',
    fields: [
      f('User Entry', 'UsrId_'),
      ft('Tanggal Entry', 'EntryD'),
      ft('Tanggal Update', 'UpdateD'),
      ft('Daten', 'Daten'),
      ft('Dateup', 'Dateup'),
      f('Timen', 'timen'),
      f('Timeup', 'timeup'),
    ],
  },
]

function kosong(nilai: any) {
  return nilai === null || nilai === undefined || (typeof nilai === 'string' && nilai.trim() === '')
}

function ambilNilai(data: Record<string, any>, keys: string[]) {
  for (const key of keys) {
    if (!kosong(data[key])) return data[key]
  }
  return null
}

function formatTanggal(nilai: any) {
  if (kosong(nilai)) return '-'
  const tanggal = new Date(String(nilai))
  if (Number.isNaN(tanggal.getTime()) || tanggal.getFullYear() < 1900) return String(nilai)
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(tanggal)
}

function formatNilai(nilai: any, tipe?: FieldDef['tipe']) {
  if (kosong(nilai)) return '-'
  if (tipe === 'yaTidak') return nilai === true || nilai === 1 || nilai === '1' ? 'Ya' : 'Tidak'
  if (tipe === 'tanggal') return formatTanggal(nilai)
  if (typeof nilai === 'boolean') return nilai ? 'Ya' : 'Tidak'
  if (typeof nilai === 'number') return nilai.toLocaleString('id-ID')
  return String(nilai).trim()
}

function badgeStatusStyle(statusLabel: string): CSSProperties {
  const aktif = statusLabel.startsWith('Aktif')
  const tanpa = statusLabel.startsWith('Tanpa')
  return {
    display: 'inline-block',
    padding: '3px 9px',
    borderRadius: 999,
    background: aktif ? '#dcfce7' : tanpa ? '#e2e8f0' : '#fef3c7',
    color: aktif ? '#166534' : tanpa ? '#475569' : '#92400e',
    fontSize: 11,
    fontWeight: 900,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
  }
}

function FotoAlumni({ nama, ukuran, src }: { nama: string | null; ukuran: number; src: string }) {
  const [gagal, setGagal] = useState(false)

  useEffect(() => {
    setGagal(false)
  }, [src])

  if (!src || gagal) {
    return (
      <div
        style={{
          width: ukuran,
          height: ukuran,
          flex: `0 0 ${ukuran}px`,
          display: 'grid',
          placeItems: 'center',
          borderRadius: Math.round(ukuran / 4),
          background: '#e0f2fe',
          color: '#075985',
          fontSize: Math.round(ukuran / 2.4),
          fontWeight: 900,
        }}
      >
        {String(nama || '?').trim().charAt(0).toUpperCase() || '?'}
      </div>
    )
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={nama || 'Foto alumni'}
      loading="lazy"
      onError={() => setGagal(true)}
      style={{
        width: ukuran,
        height: ukuran,
        flex: `0 0 ${ukuran}px`,
        objectFit: 'cover',
        objectPosition: 'top',
        borderRadius: Math.round(ukuran / 4),
        background: '#e2e8f0',
      }}
    />
  )
}

export default function CariAlumniPage() {
  const aksesHalaman = useAksesMenu('CARI_ALUMNI')

  const [kodeAdmin, setKodeAdmin] = useState('')
  const [levelAdmin, setLevelAdmin] = useState('')
  const [adminSiap, setAdminSiap] = useState(false)
  const [q, setQ] = useState('')
  const [hasil, setHasil] = useState<AlumniRingkas[]>([])
  const [totalHasil, setTotalHasil] = useState(0)
  const [sudahCari, setSudahCari] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [selectedNoinduk, setSelectedNoinduk] = useState('')
  const [detail, setDetail] = useState<Record<string, any> | null>(null)
  const [riwayat, setRiwayat] = useState<RiwayatKelas[]>([])
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [errorDetail, setErrorDetail] = useState('')
  const [tampilKosong, setTampilKosong] = useState(false)

  const requestRef = useRef(0)
  const detailRequestRef = useRef(0)
  const detailRef = useRef<HTMLDivElement | null>(null)

  const isCreator = levelAdmin === 'creator'
  const bolehMasuk = isCreator || aksesHalaman === 'boleh'

  useEffect(() => {
    const a: any = getAdmin()
    if (a) {
      setKodeAdmin(String(a.KodeAdmin || a.kodeAdmin || a.Username || a.username || ''))
      setLevelAdmin(String(a.LevelAdmin || a.levelAdmin || '').trim().toLowerCase())
    }
    setAdminSiap(true)
  }, [])

  async function cari(kata: string) {
    const bersih = kata.trim()
    if (bersih.length < 2 || !kodeAdmin || !bolehMasuk) return
    const requestId = ++requestRef.current
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ q: bersih, kodeAdmin })
      const r = await fetch(`${API}/api/cari-alumni/cari?${params.toString()}`, {
        cache: 'no-store',
      })
      const data = await r.json()
      if (requestId !== requestRef.current) return
      if (!r.ok) throw new Error(data.error || 'Gagal mencari data alumni')
      setHasil(Array.isArray(data.data) ? data.data : [])
      setTotalHasil(Number(data.total || 0))
      setSudahCari(true)
    } catch (e: any) {
      if (requestId !== requestRef.current) return
      setError(e.message || 'Gagal mencari data alumni')
      setHasil([])
      setTotalHasil(0)
      setSudahCari(true)
    } finally {
      if (requestId === requestRef.current) setLoading(false)
    }
  }

  useEffect(() => {
    if (!kodeAdmin || !bolehMasuk) return
    if (q.trim().length < 2) {
      requestRef.current++
      setHasil([])
      setTotalHasil(0)
      setSudahCari(false)
      setError('')
      setLoading(false)
      return
    }
    const timer = setTimeout(() => cari(q), 400)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, kodeAdmin, bolehMasuk])

  async function bukaDetail(noinduk: string) {
    if (!kodeAdmin || !bolehMasuk) return
    const requestId = ++detailRequestRef.current
    setSelectedNoinduk(noinduk)
    setLoadingDetail(true)
    setErrorDetail('')
    setDetail(null)
    setRiwayat([])
    try {
      const params = new URLSearchParams({ noinduk, kodeAdmin })
      const r = await fetch(`${API}/api/cari-alumni/detail?${params.toString()}`, {
        cache: 'no-store',
      })
      const data = await r.json()
      if (requestId !== detailRequestRef.current) return
      if (!r.ok) throw new Error(data.error || 'Gagal mengambil detail alumni')
      setDetail(data.data || null)
      setRiwayat(Array.isArray(data.riwayatKelas) ? data.riwayatKelas : [])
    } catch (e: any) {
      if (requestId !== detailRequestRef.current) return
      setErrorDetail(e.message || 'Gagal mengambil detail alumni')
    } finally {
      if (requestId === detailRequestRef.current) setLoadingDetail(false)
    }
  }

  useEffect(() => {
    if (detail && detailRef.current) {
      detailRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [detail])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setSelectedNoinduk('')
        setDetail(null)
        setRiwayat([])
        setErrorDetail('')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const cardStyle: CSSProperties = {
    background: '#fff',
    border: '1px solid #e2e8f0',
    borderRadius: 16,
    padding: 20,
    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.06)',
    marginBottom: 16,
  }

  if (!adminSiap || (!isCreator && aksesHalaman === 'loading')) {
    return (
      <div>
        <h1 className="page-title">Cari Data Alumni</h1>
        <div className="card"><div className="empty">Memuat akses...</div></div>
      </div>
    )
  }

  if (!bolehMasuk) {
    return (
      <div>
        <h1 className="page-title">Cari Data Alumni</h1>
        <div className="card">
          <div className="empty">Tidak punya akses ke halaman ini. Minta centang menu Cari Data Alumni di Akses User.</div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <h1 className="page-title">Cari Data Alumni</h1>

      <div style={cardStyle}>
        <label style={{ display: 'block', fontSize: 13, fontWeight: 800, color: '#334155', marginBottom: 8 }}>
          Cari berdasarkan No. Induk, nama, NISN, atau No. Daftar
        </label>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Contoh: 2019, nama alumni, NISN..."
            autoFocus
            style={{
              flex: '1 1 320px',
              padding: '11px 14px',
              border: '1px solid #cbd5e1',
              borderRadius: 12,
              fontSize: 15,
              outline: 'none',
            }}
          />
          {q && (
            <button
              type="button"
              onClick={() => setQ('')}
              style={{
                padding: '11px 16px',
                border: '1px solid #cbd5e1',
                borderRadius: 12,
                background: '#f8fafc',
                color: '#334155',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              Bersihkan
            </button>
          )}
        </div>
        <div style={{ marginTop: 10, fontSize: 13, color: '#64748b' }}>
          {loading
            ? 'Mencari...'
            : q.trim().length === 1
              ? 'Ketik minimal 2 karakter.'
              : sudahCari
                ? totalHasil >= 30
                  ? 'Menampilkan 30 hasil pertama. Persempit kata pencarian bila belum ketemu.'
                  : `${totalHasil} hasil ditemukan.`
                : 'Data dibaca dari database YPI, hanya untuk dilihat dan tidak diubah dari halaman ini.'}
        </div>
        {error && (
          <div style={{ marginTop: 12, padding: '10px 12px', borderRadius: 12, background: '#fef2f2', color: '#991b1b', fontSize: 14 }}>
            {error}
          </div>
        )}
      </div>

      {sudahCari && !loading && hasil.length === 0 && !error && (
        <div className="card"><div className="empty">Tidak ada data yang cocok.</div></div>
      )}

      {hasil.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 12,
            marginBottom: 16,
          }}
        >
          {hasil.map((orang) => {
            const terpilih = selectedNoinduk === orang.noinduk
            const ttl = [orang.tempatLahir, orang.tanggalLahir ? formatTanggal(orang.tanggalLahir) : '']
              .filter(Boolean)
              .join(', ')
            const kelasTerakhir = [
              orang.tingkatTerakhir ? `Tingkat ${orang.tingkatTerakhir}` : '',
              orang.semesterTerakhir ? `Semester ${orang.semesterTerakhir}` : '',
              orang.namaKelasTerakhir || orang.kodeKelasTerakhir
                ? `Kelas ${orang.namaKelasTerakhir || orang.kodeKelasTerakhir}`
                : '',
            ].filter(Boolean).join(' • ')
            return (
              <button
                key={orang.noinduk}
                type="button"
                onClick={() => bukaDetail(orang.noinduk)}
                style={{
                  textAlign: 'left',
                  background: '#fff',
                  border: terpilih ? '2px solid #0369a1' : '1px solid #e2e8f0',
                  borderRadius: 16,
                  padding: 16,
                  boxShadow: '0 8px 24px rgba(15, 23, 42, 0.06)',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <FotoAlumni
                    nama={orang.nama}
                    ukuran={52}
                    src={orang.adaFoto ? `${API}/api/cari-alumni/foto?kodeAdmin=${encodeURIComponent(kodeAdmin)}&noinduk=${encodeURIComponent(orang.noinduk)}&ukuran=kecil` : ''}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 900, color: '#0f172a', fontSize: 15 }}>
                        {orang.nama || '-'}
                      </span>
                      <span style={badgeStatusStyle(orang.statusLabel)}>{orang.statusLabel}</span>
                    </div>
                    <div style={{ marginTop: 4, fontSize: 13, color: '#475569' }}>
                      No. Induk {orang.noinduk}
                      {orang.jeniskelLabel ? ` • ${orang.jeniskelLabel}` : ''}
                      {orang.tahunMasuk ? ` • Masuk ${orang.tahunMasuk}` : ''}
                    </div>
                    {ttl && <div style={{ marginTop: 2, fontSize: 13, color: '#64748b' }}>{ttl}</div>}
                    {kelasTerakhir && (
                      <div style={{ marginTop: 2, fontSize: 13, color: '#64748b' }}>{kelasTerakhir}</div>
                    )}
                    <div style={{ marginTop: 6, fontSize: 12, color: orang.adaFoto ? '#0369a1' : '#94a3b8' }}>
                      {orang.adaFoto ? 'Foto tersedia' : 'Foto tidak tersedia'}
                    </div>
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      )}

      {(loadingDetail || errorDetail || detail) && (
        <div ref={detailRef} style={cardStyle}>
          {loadingDetail && <div className="empty">Memuat detail...</div>}

          {errorDetail && (
            <div style={{ padding: '10px 12px', borderRadius: 12, background: '#fef2f2', color: '#991b1b', fontSize: 14 }}>
              {errorDetail}
            </div>
          )}

          {detail && (
            <>
              <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                <FotoAlumni
                  nama={detail.Nama}
                  ukuran={84}
                  src={detail.adaFoto ? `${API}/api/cari-alumni/foto?kodeAdmin=${encodeURIComponent(kodeAdmin)}&noinduk=${encodeURIComponent(String(detail.Noinduk || ''))}&ukuran=detail` : ''}
                />
                <div style={{ flex: '1 1 320px', minWidth: 0 }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    <h2 style={{ margin: 0, fontSize: 22, color: '#0f172a' }}>{detail.Nama || '-'}</h2>
                    <span style={badgeStatusStyle(String(detail.statusLabel || ''))}>
                      {detail.statusLabel || '-'}
                    </span>
                  </div>
                  <div style={{ marginTop: 6, fontSize: 14, color: '#475569' }}>
                    No. Induk {detail.Noinduk || '-'}
                    {detail.jeniskelLabel ? ` • ${detail.jeniskelLabel}` : ''}
                    {detail.Noinduk ? ` • Masuk ${String(detail.Noinduk).slice(0, 4)}` : ''}
                  </div>
                  <div style={{ marginTop: 2, fontSize: 14, color: '#64748b' }}>
                    {[detail.TempatL, detail.TglL ? formatTanggal(detail.TglL) : ''].filter(Boolean).join(', ')}
                  </div>
                  <div style={{ marginTop: 6, fontSize: 13, color: detail.adaFoto ? '#0369a1' : '#94a3b8' }}>
                    {detail.adaFoto ? 'Foto tersedia.' : 'Foto tidak tersedia.'}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13, color: '#475569' }}>
                    <input
                      type="checkbox"
                      checked={tampilKosong}
                      onChange={(e) => setTampilKosong(e.target.checked)}
                    />
                    Tampilkan field kosong
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedNoinduk('')
                      setDetail(null)
                      setRiwayat([])
                      setErrorDetail('')
                    }}
                    style={{
                      padding: '9px 14px',
                      border: '1px solid #cbd5e1',
                      borderRadius: 12,
                      background: '#f8fafc',
                      color: '#334155',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    Tutup Detail
                  </button>
                </div>
              </div>

              {SECTIONS.map((section) => {
                const rows = section.fields
                  .map((field) => ({ field, nilai: ambilNilai(detail, field.keys) }))
                  .filter((row) => tampilKosong || !kosong(row.nilai))
                if (!rows.length) return null
                return (
                  <section key={section.judul} style={{ marginTop: 24 }}>
                    <h3 style={{ fontSize: 15, letterSpacing: 0.6, margin: '0 0 10px', color: '#334155' }}>
                      {section.judul}
                    </h3>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                        gap: '10px 18px',
                      }}
                    >
                      {rows.map(({ field, nilai }) => (
                        <div
                          key={field.label}
                          style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: 8 }}
                        >
                          <div style={{ fontSize: 12, fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.4 }}>
                            {field.label}
                          </div>
                          <div style={{ marginTop: 2, fontSize: 14, color: '#1e293b', wordBreak: 'break-word' }}>
                            {formatNilai(nilai, field.tipe)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )
              })}

              <section style={{ marginTop: 24 }}>
                <h3 style={{ fontSize: 15, letterSpacing: 0.6, margin: '0 0 10px', color: '#334155' }}>
                  Riwayat Kelas <span style={{ color: '#94a3b8' }}>({riwayat.length})</span>
                </h3>
                {riwayat.length === 0 ? (
                  <div className="empty">Tidak ada riwayat kelas.</div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                      <thead>
                        <tr style={{ background: '#0f2a4a', color: '#fff', textAlign: 'left' }}>
                          <th style={{ padding: '9px 10px' }}>Tahun</th>
                          <th style={{ padding: '9px 10px' }}>Tingkat</th>
                          <th style={{ padding: '9px 10px' }}>Semester</th>
                          <th style={{ padding: '9px 10px' }}>Kode Kelas</th>
                          <th style={{ padding: '9px 10px' }}>Nama Kelas</th>
                          <th style={{ padding: '9px 10px' }}>Ruang</th>
                          <th style={{ padding: '9px 10px' }}>Ranking</th>
                          <th style={{ padding: '9px 10px' }}>Wali Kelas 1</th>
                          <th style={{ padding: '9px 10px' }}>Wali Kelas 2</th>
                        </tr>
                      </thead>
                      <tbody>
                        {riwayat.map((r, i) => (
                          <tr key={`${r.tahunAjaran}-${r.semester}-${i}`} style={{ background: i % 2 ? '#f8fafc' : '#fff' }}>
                            <td style={{ padding: '8px 10px', borderBottom: '1px solid #e2e8f0' }}>{formatNilai(r.tahunAjaran)}</td>
                            <td style={{ padding: '8px 10px', borderBottom: '1px solid #e2e8f0' }}>{formatNilai(r.tingkat)}</td>
                            <td style={{ padding: '8px 10px', borderBottom: '1px solid #e2e8f0' }}>{formatNilai(r.semester)}</td>
                            <td style={{ padding: '8px 10px', borderBottom: '1px solid #e2e8f0' }}>{formatNilai(r.kodeKelas)}</td>
                            <td style={{ padding: '8px 10px', borderBottom: '1px solid #e2e8f0' }}>{formatNilai(r.namaKelas)}</td>
                            <td style={{ padding: '8px 10px', borderBottom: '1px solid #e2e8f0' }}>{formatNilai(r.kodeRuang)}</td>
                            <td style={{ padding: '8px 10px', borderBottom: '1px solid #e2e8f0' }}>{formatNilai(r.ranking)}</td>
                            <td style={{ padding: '8px 10px', borderBottom: '1px solid #e2e8f0' }}>
                              {r.namaWaliKelas1 || r.waliKelas1 || '-'}
                              {r.namaWaliKelas1 && r.waliKelas1 ? ` (${r.waliKelas1})` : ''}
                            </td>
                            <td style={{ padding: '8px 10px', borderBottom: '1px solid #e2e8f0' }}>
                              {r.namaWaliKelas2 || r.waliKelas2 || '-'}
                              {r.namaWaliKelas2 && r.waliKelas2 ? ` (${r.waliKelas2})` : ''}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      )}
    </div>
  )
}