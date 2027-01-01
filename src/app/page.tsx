'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { getAdmin } from '@/lib/auth'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'
const DAFTAR_ASRAMA = ['Persahabatan', 'Al Madani', 'Al Musthafa', 'Al Fajr', 'Al Nur']

// Delapan modul ini yang masuk grafik tren transaksi.
const MODUL = [
  { key: 'kesehatan', label: 'Kesehatan Harian', warna: '#0F766E', icon: '/icons/kesehatan.png', cocok: ['kesehatan'], input: '/kesehatan-harian/input' },
  { key: 'ajuan', label: 'Ajuan Berobat', warna: '#2563EB', icon: '/icons/ajuan-berobat.png', cocok: ['ajuan'], input: '/ajuan-berobat/input' },
  { key: 'suket', label: 'Suket Berobat', warna: '#7C3AED', icon: '/icons/suket-berobat.png', cocok: ['suket'], input: '/suket-berobat/input' },
  { key: 'catatan', label: 'Catatan Pelajar', warna: '#DC2626', icon: '/icons/catatan-pelajar.png', cocok: ['pelanggaran', 'catatan-pelajar'], input: '/pelanggaran/input' },
  { key: 'rekom', label: 'Rekom', warna: '#D97706', icon: '/icons/rekom.png', cocok: ['rekom'], input: '/rekom/input' },
  { key: 'laundry', label: 'Laundry', warna: '#0891B2', icon: '/icons/laundry.png', cocok: ['pendataan-laundry'], input: '/pendataan-laundry/input' },
  { key: 'titipanUang', label: 'Titipan Uang', warna: '#16A34A', icon: '/icons/titipan-uang.png', cocok: ['titipan-uang'], input: '/titipan-uang/input' },
  { key: 'titipanBarang', label: 'Titipan Barang', warna: '#EA580C', icon: '/icons/titipan-barang.png', cocok: ['titipan-barang'], input: '/titipan-barang/input' },
]

// Fase 1 + Penghuni: KPI jadi 12 kartu. Kembali Laundry dan Bakti tidak
// dimasukkan grafik utama supaya tidak dobel / tidak menenggelamkan modul lain.
const MODUL_BARU = [
  { key: 'kembaliLaundry', label: 'Kembali Laundry', warna: '#0E7490', icon: '/icons/laundry.png', cocok: ['kembali-laundry'], input: '/kembali-laundry/input' },
  { key: 'bakti', label: 'Bakti Lingkungan', warna: '#65A30D', icon: '/icons/bakti-lingkungan.png', cocok: ['bakti-lingkungan'], input: '/bakti-lingkungan/input' },
  { key: 'sarpra', label: 'SARPRA', warna: '#155E75', icon: '/icons/sarpra.png', cocok: ['sarpra'], input: '/sarpra/input' },
  { key: 'penghuni', label: 'Penghuni', warna: '#1E3A8A', icon: '/icons/master-biodata.png', cocok: [], input: '#penghuni' },
]
const MODUL_KPI = [...MODUL, ...MODUL_BARU]

const MODUL_AKSI = [
  ...MODUL.map((m) => ({ ...m, labelAksi: 'Input', tunggal: false })),
  { key: 'kembaliLaundry', label: 'Kembali Laundry', warna: '#0E7490', icon: '/icons/laundry.png', cocok: ['kembali-laundry'], input: '/kembali-laundry/input', labelAksi: 'Input', tunggal: false },
  { key: 'bakti', label: 'Bakti Lingkungan', warna: '#65A30D', icon: '/icons/bakti-lingkungan.png', cocok: ['bakti-lingkungan'], input: '/bakti-lingkungan/input', labelAksi: 'Input', tunggal: false },
  { key: 'sarpra', label: 'SARPRA', warna: '#155E75', icon: '/icons/sarpra.png', cocok: ['sarpra'], input: '/sarpra/input', labelAksi: 'Input', tunggal: false },
  { key: 'belanjaPU', label: 'Belanja PU', warna: '#DB2777', icon: '/icons/pelayanan-umum.png', cocok: ['pelayanan-umum/belanja'], input: '/pelayanan-umum/belanja/input', labelAksi: 'Input', tunggal: false },
  { key: 'masterBiodata', label: 'Master Biodata', warna: '#1E3A8A', icon: '/icons/master-biodata.png', cocok: ['biodata'], input: '/biodata/daftar', labelAksi: 'Lihat', tunggal: true },
  { key: 'logHapus', label: 'Log Hapus', warna: '#991B1B', icon: '/icons/log-hapus.png', cocok: ['log-hapus'], input: '/log-hapus', labelAksi: 'Lihat', tunggal: true },
]

const ROUTE_DAFTAR_PASTI = [
  '/pelanggaran', '/rekom', '/kesehatan-harian', '/ajuan-berobat',
  '/suket-berobat', '/pendataan-laundry', '/titipan-uang', '/titipan-barang',
  '/kembali-laundry/daftar', '/bakti-lingkungan/daftar', '/sarpra/daftar',
]

const WARNA_AKTIVITAS: Record<string, string> = {
  'Kesehatan Harian': '#0F766E',
  'Ajuan Berobat': '#2563EB',
  'Suket Berobat': '#7C3AED',
  'Catatan Pelajar': '#DC2626',
  Rekom: '#D97706',
  Laundry: '#0891B2',
  'Kembali Laundry': '#0E7490',
  'Bakti Lingkungan': '#65A30D',
  SARPRA: '#155E75',
  'Titipan Uang': '#16A34A',
  'Titipan Barang': '#EA580C',
}

function fmt(n: any) {
  return Number(n || 0).toLocaleString('id-ID')
}
function namaPakaian(nama: any) {
  return String(nama || '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()
}
function rupiah(n: any) {
  if (n === null || n === undefined) return 'Disembunyikan'
  return `Rp ${fmt(Math.round(Number(n || 0)))}`
}
function persen(n: any) {
  if (n === null || n === undefined) return '-'
  return `${String(Number(n).toFixed(1)).replace('.', ',')}%`
}
function tglIndo(iso: any) {
  const teks = String(iso || '').slice(0, 10)
  const b = teks.split('-')
  if (b.length !== 3) return teks || '-'
  const bulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
  return `${Number(b[2])} ${bulan[Number(b[1]) - 1] || b[1]} ${b[0]}`
}

const kartu: CSSProperties = {
  background: '#fff',
  border: '1px solid #E5E7EB',
  borderRadius: 16,
  padding: 18,
  boxShadow: '0 1px 3px rgba(15,23,42,.05)',
}
const judulPanel: CSSProperties = { margin: 0, fontSize: 17, fontWeight: 800, color: '#111827' }
const subPanel: CSSProperties = { margin: '4px 0 0', fontSize: 13, color: '#6B7280' }

export default function DashboardPage() {
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [levelAdmin, setLevelAdmin] = useState('')
  const [asramaAdmin, setAsramaAdmin] = useState('')
  const [rentang, setRentang] = useState<'hari' | '7' | '30'>('hari')
  const [asramaPilihan, setAsramaPilihan] = useState('')
  const [menus, setMenus] = useState<any[]>([])
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [modulSembunyi, setModulSembunyi] = useState<string[]>([])

  const bolehPilihAsrama = levelAdmin === 'CREATOR' || asramaAdmin === 'Semua'

  useEffect(() => {
    const a: any = getAdmin()
    if (a) {
      setKodeAdmin(String(a.KodeAdmin || a.kodeAdmin || a.Kode || a.kode || a.Username || a.username || '').trim())
      setLevelAdmin(String(a.LevelAdmin || a.levelAdmin || '').trim().toUpperCase())
      setAsramaAdmin(String(a.AsramaAdmin || a.asramaAdmin || '').trim())
    }
  }, [])

  useEffect(() => {
    if (!kodeAdmin) return
    fetch(`${API}/api/menu?kodeAdmin=${encodeURIComponent(kodeAdmin)}`)
      .then((r) => r.json())
      .then((hasil) => setMenus(Array.isArray(hasil) ? hasil : []))
      .catch(() => setMenus([]))
  }, [kodeAdmin])

  useEffect(() => {
    if (!kodeAdmin) return
    let batal = false
    setLoading(true)
    setError('')
    const params = new URLSearchParams({ kodeAdmin, rentang })
    if (bolehPilihAsrama && asramaPilihan) params.set('asrama', asramaPilihan)
    fetch(`${API}/api/dashboard?${params.toString()}`)
      .then(async (r) => {
        const hasil = await r.json()
        if (!r.ok) throw new Error(hasil.error || hasil.message || 'Gagal memuat dashboard')
        return hasil
      })
      .then((hasil) => { if (!batal) setData(hasil) })
      .catch((e: any) => { if (!batal) setError(e.message || 'Gagal memuat dashboard') })
      .finally(() => { if (!batal) setLoading(false) })
    return () => { batal = true }
  }, [kodeAdmin, rentang, asramaPilihan, bolehPilihAsrama])

  function routeMenu(modul: any, jenis: 'input' | 'daftar') {
    if (!modul.cocok?.length) return null
    const ketemu = menus.find((m: any) => {
      const mentah = String(m.Route || m.route || '').toLowerCase()
      if (!mentah) return false
      const route = mentah.startsWith('/') ? mentah : `/${mentah}`
      if (route.includes('master')) return false
      if (!modul.cocok.some((c: string) => route.includes(c))) return false
      if (jenis === 'input') return route.includes('input') || (modul.tunggal && route === modul.input)
      return !route.includes('input') && (route.includes('daftar') || ROUTE_DAFTAR_PASTI.includes(route))
    })
    if (!ketemu) return null
    const route = String(ketemu.Route || ketemu.route || '')
    return route.startsWith('/') ? route : `/${route}`
  }

  const aksiCepat = MODUL_AKSI
    .map((m) => ({ ...m, routeInput: routeMenu(m, 'input'), routeDaftar: routeMenu(m, 'daftar') }))
    .filter((m) => m.routeInput || m.routeDaftar)

  const kpi = data?.kpi || {}
  const penghuni = data?.penghuni || null
  const perhatian = data?.perluPerhatian || null
  const chart: any[] = Array.isArray(data?.chart) ? data.chart : []
  const aktivitas: any[] = Array.isArray(data?.aktivitas) ? data.aktivitas : []
  const laundry = data?.laundry || {}

  function detailKpi(key: string, v: any) {
    if (!v) return '-'
    switch (key) {
      case 'kesehatan':
      case 'ajuan':
      case 'suket':
        return `MI ${fmt(v.mi)} • MTs ${fmt(v.mts)} • MA ${fmt(v.ma)}`
      case 'catatan':
        return `Ringan ${fmt(v.ringan)} • Sedang ${fmt(v.sedang)} • Berat ${fmt(v.berat)}`
      case 'rekom':
        return `Siswa ${fmt(v.siswa)} • Pendidik ${fmt(v.pendidik)} • Khusus ${fmt(v.khusus)} • Mudabbir ${fmt(v.mudabbir)}`
      case 'laundry':
        return `${fmt(v.santri)} santri • ${fmt(v.kamar)} kamar • ${fmt(v.pakaian)} pakaian`
      case 'titipanUang':
        return rupiah(v.nominal)
      case 'titipanBarang':
        return `${fmt(v.santri)} santri`
      case 'kembaliLaundry':
        return `Sudah ${fmt(v.sudah)} (${persen(v.persenSudah)}) • Belum ${fmt(v.belum)} nota`
      case 'bakti':
        return `Hadir ${fmt(v.hadir)} (${persen(v.persenHadir)}) • Izin ${fmt(v.izin)} • Sakit ${fmt(v.sakit)} • Belum ${fmt(v.belum)}`
      case 'sarpra':
        return `Baru ${fmt(v.baru)} • Diproses ${fmt(v.diproses)} • Selesai ${fmt(v.selesai)}`
      case 'penghuni':
        return `Santri ${fmt(v.santri)} • Guru ${fmt(v.pendidik)}`
      default:
        return '-'
    }
  }

  function labelBanding(v: any) {
    if (!v) return '-'
    if (v.persen === null || v.persen === undefined) {
      if (!Number(v.total || 0) && !Number(v.sebelumnya || 0)) return 'Sama dengan periode sebelumnya'
      return `+${fmt(v.selisih)} dari periode sebelumnya (sebelumnya 0)`
    }
    const tanda = Number(v.selisih || 0) > 0 ? '+' : ''
    return `${tanda}${fmt(v.selisih)} (${tanda}${persen(v.persen)}) dari periode sebelumnya`
  }

  const penghuniPerAsrama = useMemo(() => {
    const peta = new Map<string, any>()
    for (const r of penghuni?.santri?.perAsrama || []) {
      peta.set(r.Asrama, { asrama: r.Asrama, santri: Number(r.Total || 0), pendidik: 0, mi: Number(r.MI || 0), mts: Number(r.MTs || 0), ma: Number(r.MA || 0) })
    }
    for (const r of penghuni?.pendidik?.perAsrama || []) {
      const lama = peta.get(r.Asrama) || { asrama: r.Asrama, santri: 0, pendidik: 0, mi: 0, mts: 0, ma: 0 }
      lama.pendidik = Number(r.Total || 0)
      peta.set(r.Asrama, lama)
    }
    return [...peta.values()]
  }, [penghuni])

  const maksChart = Math.max(1, ...chart.map((r) => Number(r.total || 0)))
  const lebarChart = 920
  const tinggiChart = 300
  const padKiri = 44
  const padBawah = 34
  const padAtas = 16
  function titikChart(key: string) {
    if (!chart.length) return ''
    return chart.map((r, i) => {
      const x = padKiri + (chart.length === 1 ? 0 : (i * (lebarChart - padKiri - 16)) / (chart.length - 1))
      const y = padAtas + (1 - Number(r[key] || 0) / maksChart) * (tinggiChart - padAtas - padBawah)
      return `${x},${y}`
    }).join(' ')
  }

  return (
    <div style={{ padding: 24, background: '#F8FAFC', minHeight: '100%' }}>
      <style>{`
        .dash-kpi { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:14px; }
        .dash-aksi { display:grid; grid-template-columns:repeat(auto-fit,minmax(158px,1fr)); gap:12px; }
        .dash-3 { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px; }
        .dash-2 { display:grid; grid-template-columns:minmax(0,1.55fr) minmax(320px,.85fr); gap:14px; align-items:start; }
        @media (max-width:1100px){ .dash-kpi{grid-template-columns:repeat(3,minmax(0,1fr));} .dash-2{grid-template-columns:1fr;} }
        @media (max-width:760px){ .dash-kpi{grid-template-columns:repeat(2,minmax(0,1fr));} .dash-3{grid-template-columns:1fr;} }
        @media (max-width:480px){ .dash-kpi{grid-template-columns:1fr;} }
      `}</style>

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start', marginBottom: 18 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 28, fontWeight: 900, color: '#0F172A' }}>Dashboard</h1>
          <p style={{ margin: '6px 0 0', color: '#64748B', fontSize: 14 }}>
            {data?.scope?.asrama || asramaAdmin || 'Semua Asrama'}
            {data?.periode ? ` • ${tglIndo(data.periode.dari)} sampai ${tglIndo(data.periode.sampai)}` : ''}
            {loading ? ' • Memuat...' : ''}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          {bolehPilihAsrama && (
            <select
              value={asramaPilihan}
              onChange={(e) => setAsramaPilihan(e.target.value)}
              style={{ height: 40, borderRadius: 10, border: '1px solid #CBD5E1', padding: '0 12px', background: '#fff', fontWeight: 700 }}
            >
              <option value="">Semua Asrama</option>
              {DAFTAR_ASRAMA.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          )}
          <div style={{ display: 'flex', background: '#E2E8F0', borderRadius: 12, padding: 4 }}>
            {([['hari', 'Hari Ini'], ['7', '7 Hari'], ['30', '30 Hari']] as const).map(([nilai, label]) => (
              <button
                key={nilai}
                onClick={() => setRentang(nilai)}
                style={{
                  border: 0, borderRadius: 9, padding: '8px 14px', cursor: 'pointer', fontWeight: 800,
                  background: rentang === nilai ? '#0F766E' : 'transparent',
                  color: rentang === nilai ? '#fff' : '#334155',
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div style={{ ...kartu, borderColor: '#FECACA', background: '#FEF2F2', color: '#991B1B', marginBottom: 14 }}>
          {error}
        </div>
      )}

      <section style={{ ...kartu, marginBottom: 14 }}>
        <h2 style={judulPanel}>Aksi Cepat</h2>
        <p style={subPanel}>Modul yang bisa diakses akun ini.</p>
        <div className="dash-aksi" style={{ marginTop: 14 }}>
          {aksiCepat.map((m) => (
            <div key={m.key} style={{ border: '1px solid #E5E7EB', borderRadius: 14, padding: 12, background: '#fff' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44 }}>
                <Image src={m.icon} alt="" width={42} height={42} style={{ objectFit: 'contain' }} />
                <strong style={{ color: '#111827', fontSize: 14, lineHeight: 1.25 }}>{m.label}</strong>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                {m.routeInput && (
                  <Link href={m.routeInput} style={{ flex: 1, textAlign: 'center', background: m.warna, color: '#fff', textDecoration: 'none', borderRadius: 9, padding: '8px 6px', fontSize: 13, fontWeight: 800 }}>
                    {m.labelAksi}
                  </Link>
                )}
                {m.routeDaftar && !m.tunggal && (
                  <Link href={m.routeDaftar} style={{ flex: 1, textAlign: 'center', background: '#F1F5F9', color: '#334155', textDecoration: 'none', borderRadius: 9, padding: '8px 6px', fontSize: 13, fontWeight: 800 }}>
                    Daftar
                  </Link>
                )}
              </div>
            </div>
          ))}
          {!aksiCepat.length && <span style={{ color: '#64748B', fontSize: 14 }}>Menu belum termuat.</span>}
        </div>
      </section>

      <section className="dash-kpi" style={{ marginBottom: 14 }}>
        {MODUL_KPI.map((m) => {
          const v = kpi[m.key]
          const route = m.key === 'penghuni' ? '#penghuni' : routeMenu(m, 'daftar')
          const isi = (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#64748B' }}>{m.label}</div>
                  <div style={{ fontSize: 32, fontWeight: 900, color: '#0F172A', lineHeight: 1.1, marginTop: 4 }}>{fmt(v?.total)}</div>
                </div>
                <span style={{ width: 52, height: 52, borderRadius: 14, background: `${m.warna}18`, display: 'grid', placeItems: 'center' }}>
                  <Image src={m.icon} alt="" width={40} height={40} style={{ objectFit: 'contain' }} />
                </span>
              </div>
              <div style={{ marginTop: 10, fontSize: 13, color: '#334155', lineHeight: 1.45 }}>{detailKpi(m.key, v)}</div>
              <div style={{ marginTop: 6, fontSize: 12, color: Number(v?.selisih || 0) < 0 ? '#DC2626' : '#059669', fontWeight: 700 }}>
                {m.key === 'penghuni' ? 'Tidak mengikuti filter periode' : labelBanding(v)}
              </div>
            </>
          )
          return route ? (
            <Link key={m.key} href={route} style={{ ...kartu, textDecoration: 'none', borderTop: `4px solid ${m.warna}` }}>{isi}</Link>
          ) : (
            <div key={m.key} style={{ ...kartu, borderTop: `4px solid ${m.warna}` }}>{isi}</div>
          )
        })}
      </section>

      {perhatian && (
        <section style={{ marginBottom: 14 }}>
          <div style={{ marginBottom: 10 }}>
            <h2 style={judulPanel}>Perlu Perhatian</h2>
            <p style={subPanel}>Nota laundry dihitung dari 30 hari terakhir, SARPRA dari semua yang belum selesai, Bakti mengikuti periode terpilih.</p>
          </div>
          <div className="dash-3">
            <Link href="/kembali-laundry/daftar" style={{ ...kartu, textDecoration: 'none', borderLeft: '5px solid #0E7490' }}>
              <div style={{ fontWeight: 900, color: '#0E7490' }}>Nota Laundry Belum Kembali (30 Hari)</div>
              <div style={{ fontSize: 30, fontWeight: 900, color: '#0F172A', marginTop: 6 }}>{fmt(perhatian.kembaliLaundry?.belum)} nota</div>
              <div style={{ color: '#475569', fontSize: 13, lineHeight: 1.55 }}>
                {fmt(perhatian.kembaliLaundry?.belumPakaian)} pakaian • {rupiah(perhatian.kembaliLaundry?.belumHarga)}
                <br />Tertua: {perhatian.kembaliLaundry?.tertua ? tglIndo(perhatian.kembaliLaundry.tertua) : '-'}
              </div>
            </Link>
            <Link href="/bakti-lingkungan/daftar" style={{ ...kartu, textDecoration: 'none', borderLeft: '5px solid #65A30D' }}>
              <div style={{ fontWeight: 900, color: '#4D7C0F' }}>Bakti Belum Hadir</div>
              <div style={{ fontSize: 30, fontWeight: 900, color: '#0F172A', marginTop: 6 }}>{fmt(perhatian.bakti?.belumHadir)} presensi</div>
              <div style={{ color: '#475569', fontSize: 13, lineHeight: 1.55 }}>
                Izin {fmt(perhatian.bakti?.izin)} • Sakit {fmt(perhatian.bakti?.sakit)} • Belum {fmt(perhatian.bakti?.belum)}
                <br />{fmt(perhatian.bakti?.kamarBelum)} kamar masih ada yang belum diisi
              </div>
            </Link>
            <Link href="/sarpra/daftar" style={{ ...kartu, textDecoration: 'none', borderLeft: '5px solid #155E75' }}>
              <div style={{ fontWeight: 900, color: '#155E75' }}>SARPRA Belum Selesai</div>
              <div style={{ fontSize: 30, fontWeight: 900, color: '#0F172A', marginTop: 6 }}>{fmt(perhatian.sarpra?.belumSelesai)} laporan</div>
              <div style={{ color: '#475569', fontSize: 13, lineHeight: 1.55 }}>
                Baru {fmt(perhatian.sarpra?.baru)} • Diproses {fmt(perhatian.sarpra?.diproses)}
                <br />Tertua: {perhatian.sarpra?.tertua ? tglIndo(perhatian.sarpra.tertua) : '-'}
              </div>
            </Link>
          </div>
        </section>
      )}

      <div className="dash-2" style={{ marginBottom: 14 }}>
        <section style={kartu}>
          <h2 style={judulPanel}>Tren Transaksi</h2>
          <p style={subPanel}>Delapan modul transaksi utama. Klik nama modul untuk menyembunyikan atau menampilkan garisnya.</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '14px 0' }}>
            {MODUL.map((m) => {
              const sembunyi = modulSembunyi.includes(m.key)
              return (
                <button
                  key={m.key}
                  onClick={() => setModulSembunyi((lama) => sembunyi ? lama.filter((x) => x !== m.key) : [...lama, m.key])}
                  style={{ border: `1px solid ${m.warna}`, background: sembunyi ? '#fff' : `${m.warna}18`, color: sembunyi ? '#94A3B8' : m.warna, borderRadius: 999, padding: '6px 10px', fontSize: 12, fontWeight: 800, cursor: 'pointer' }}
                >
                  {m.label}
                </button>
              )
            })}
          </div>
          <svg viewBox={`0 0 ${lebarChart} ${tinggiChart}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label="Grafik tren transaksi">
            {[0, 0.25, 0.5, 0.75, 1].map((p) => {
              const y = padAtas + p * (tinggiChart - padAtas - padBawah)
              return (
                <g key={p}>
                  <line x1={padKiri} x2={lebarChart - 16} y1={y} y2={y} stroke="#E2E8F0" />
                  <text x={padKiri - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#64748B">{fmt(Math.round(maksChart * (1 - p)))}</text>
                </g>
              )
            })}
            {MODUL.filter((m) => !modulSembunyi.includes(m.key)).map((m) => (
              <polyline key={m.key} points={titikChart(m.key)} fill="none" stroke={m.warna} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            ))}
            {chart.map((r, i) => {
              if (chart.length > 14 && i % Math.ceil(chart.length / 10) !== 0) return null
              const x = padKiri + (chart.length === 1 ? 0 : (i * (lebarChart - padKiri - 16)) / (chart.length - 1))
              return <text key={`${r.label}-${i}`} x={x} y={tinggiChart - 10} textAnchor="middle" fontSize="11" fill="#64748B">{r.label}</text>
            })}
          </svg>
        </section>

        <section style={kartu}>
          <h2 style={judulPanel}>Aktivitas Terakhir</h2>
          <p style={subPanel}>Termasuk konfirmasi Kembali Laundry, presensi Bakti per kamar, dan laporan SARPRA.</p>
          <div style={{ marginTop: 14, display: 'grid', gap: 10, maxHeight: 560, overflowY: 'auto', paddingRight: 4 }}>
            {aktivitas.map((a, i) => (
              <div key={`${a.Modul}-${a.No}-${i}`} style={{ border: '1px solid #E5E7EB', borderRadius: 12, padding: 11 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <strong style={{ color: WARNA_AKTIVITAS[a.Modul] || '#334155', fontSize: 13 }}>{a.Modul}</strong>
                  <span style={{ color: '#94A3B8', fontSize: 12 }}>{a.Jam ? String(a.Jam).slice(0, 5) : ''}</span>
                </div>
                <div style={{ fontWeight: 800, color: '#111827', marginTop: 3 }}>{a.Nama || '-'}</div>
                <div style={{ color: '#475569', fontSize: 13, lineHeight: 1.45 }}>{a.Keterangan || '-'}</div>
                <div style={{ color: '#94A3B8', fontSize: 12, marginTop: 4 }}>
                  {a.No || '-'} • {a.Asrama || '-'} • {tglIndo(a.Tanggal)}
                </div>
              </div>
            ))}
            {!aktivitas.length && <span style={{ color: '#64748B', fontSize: 14 }}>Belum ada aktivitas pada periode ini.</span>}
          </div>
        </section>
      </div>

      {penghuni && (
        <section id="penghuni" style={{ ...kartu, marginBottom: 14 }}>
          <h2 style={judulPanel}>Penghuni</h2>
          <p style={subPanel}>
            Santri {fmt(penghuni.santri?.total)} (MI {fmt(penghuni.santri?.mi)} • MTs {fmt(penghuni.santri?.mts)} • MA {fmt(penghuni.santri?.ma)})
            {' '}• Guru {fmt(penghuni.pendidik?.total)} (Andalan {fmt(penghuni.pendidik?.andalan)} • MBT {fmt(penghuni.pendidik?.mbt)} • GSB {fmt(penghuni.pendidik?.gsb)})
          </p>
          <div style={{ overflowX: 'auto', marginTop: 14 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ background: '#EFF6FF', color: '#1E3A8A' }}>
                  {['Asrama', 'Santri', 'MI', 'MTs', 'MA', 'Guru', 'Total'].map((h) => (
                    <th key={h} style={{ textAlign: h === 'Asrama' ? 'left' : 'right', padding: '10px 12px', borderBottom: '1px solid #DBEAFE' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {penghuniPerAsrama.map((r) => (
                  <tr key={r.asrama}>
                    <td style={{ padding: '10px 12px', borderBottom: '1px solid #F1F5F9', fontWeight: 800 }}>{r.asrama}</td>
                    <td style={{ padding: '10px 12px', borderBottom: '1px solid #F1F5F9', textAlign: 'right' }}>{fmt(r.santri)}</td>
                    <td style={{ padding: '10px 12px', borderBottom: '1px solid #F1F5F9', textAlign: 'right' }}>{fmt(r.mi)}</td>
                    <td style={{ padding: '10px 12px', borderBottom: '1px solid #F1F5F9', textAlign: 'right' }}>{fmt(r.mts)}</td>
                    <td style={{ padding: '10px 12px', borderBottom: '1px solid #F1F5F9', textAlign: 'right' }}>{fmt(r.ma)}</td>
                    <td style={{ padding: '10px 12px', borderBottom: '1px solid #F1F5F9', textAlign: 'right' }}>{fmt(r.pendidik)}</td>
                    <td style={{ padding: '10px 12px', borderBottom: '1px solid #F1F5F9', textAlign: 'right', fontWeight: 900 }}>{fmt(r.santri + r.pendidik)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ ...subPanel, marginTop: 12 }}>
            Gender santri: Laki-laki {fmt(penghuni.santri?.lakiLaki)} • Perempuan {fmt(penghuni.santri?.perempuan)}.
            {' '}Gender guru: Laki-laki {fmt(penghuni.pendidik?.lakiLaki)} • Perempuan {fmt(penghuni.pendidik?.perempuan)}.
          </p>
        </section>
      )}

      <section style={kartu}>
        <h2 style={judulPanel}>Ringkasan Laundry</h2>
        <p style={subPanel}>
          {fmt(laundry.transaksi)} transaksi • {fmt(laundry.santri)} santri • {fmt(laundry.kamar)} kamar • {fmt(laundry.pakaian)} pakaian • {rupiah(laundry.pendapatan)}
        </p>
        <div className="dash-3" style={{ marginTop: 14 }}>
          <div>
            <h3 style={{ margin: '0 0 10px', fontSize: 15 }}>Status Laundry</h3>
            {(laundry.status || []).map((r: any) => (
              <div key={r.Status} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '8px 0', borderBottom: '1px solid #F1F5F9', fontSize: 13 }}>
                <span>{r.Status}</span><strong>{fmt(r.Transaksi)} nota</strong>
              </div>
            ))}
            {!laundry.status?.length && <span style={{ color: '#64748B', fontSize: 13 }}>Belum ada data.</span>}
          </div>
          <div>
            <h3 style={{ margin: '0 0 10px', fontSize: 15 }}>Kamar Terbanyak</h3>
            {(laundry.kamarTerbanyak || []).map((r: any) => (
              <div key={r.Kamar} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '8px 0', borderBottom: '1px solid #F1F5F9', fontSize: 13 }}>
                <span>Kamar {r.Kamar}</span><strong>{fmt(r.Santri)} santri</strong>
              </div>
            ))}
            {!laundry.kamarTerbanyak?.length && <span style={{ color: '#64748B', fontSize: 13 }}>Belum ada data.</span>}
          </div>
          <div>
            <h3 style={{ margin: '0 0 10px', fontSize: 15 }}>Jenis Pakaian Terbanyak</h3>
            {(laundry.jenisTerbanyak || []).map((r: any) => (
              <div key={r.Jenis} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '8px 0', borderBottom: '1px solid #F1F5F9', fontSize: 13 }}>
                <span>{namaPakaian(r.Jenis)}</span><strong>{fmt(r.Jumlah)}</strong>
              </div>
            ))}
            {!laundry.jenisTerbanyak?.length && <span style={{ color: '#64748B', fontSize: 13 }}>Belum ada data.</span>}
          </div>
        </div>
      </section>
    </div>
  )
}
