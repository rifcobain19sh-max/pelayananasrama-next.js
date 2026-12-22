'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { getAdmin } from '@/lib/auth'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

const API = process.env.NEXT_PUBLIC_API_URL || ''

type Rentang = 'hari' | '7' | '30'

const MODUL = [
  { key: 'kesehatan', label: 'Kesehatan Harian', warna: '#0F766E', icon: '/icons/kesehatan.png', cocok: ['kesehatan'], input: '/kesehatan-harian/input' },
  { key: 'ajuan', label: 'Ajuan Berobat', warna: '#2563EB', icon: '/icons/ajuan-berobat.png', cocok: ['ajuan'], input: '/ajuan-berobat/input' },
  { key: 'suket', label: 'Suket Berobat', warna: '#7C3AED', icon: '/icons/suket-berobat.png', cocok: ['suket'], input: '/suket-berobat/input' },
  { key: 'catatan', label: 'Catatan Pelajar', warna: '#DC2626', icon: '/icons/catatan-pelajar.png', cocok: ['pelanggaran', 'catatan-pelajar'], input: '/pelanggaran/input' },
  { key: 'rekom', label: 'Rekom', warna: '#D97706', icon: '/icons/rekom.png', cocok: ['rekom'], input: '/rekom/input' },
  { key: 'laundry', label: 'Laundry', warna: '#0891B2', icon: '/icons/laundry.png', cocok: ['laundry'], input: '/pendataan-laundry/input' },
  { key: 'titipanUang', label: 'Titipan Uang', warna: '#16A34A', icon: '/icons/titipan-uang.png', cocok: ['titipan-uang'], input: '/titipan-uang/input' },
  { key: 'titipanBarang', label: 'Titipan Barang', warna: '#EA580C', icon: '/icons/titipan-barang.png', cocok: ['titipan-barang'], input: '/titipan-barang/input' },
]

const MODUL_AKSI = [
  ...MODUL.map((m) => ({ ...m, labelAksi: 'Input', tunggal: false })),
  { key: 'bakti', label: 'Bakti Lingkungan', warna: '#65A30D', icon: '/icons/bakti-lingkungan.png', cocok: ['bakti-lingkungan'], input: '/bakti-lingkungan/input', labelAksi: 'Input', tunggal: false },
  { key: 'sarpra', label: 'SARPRA', warna: '#155E75', icon: '/icons/sarpra.png', cocok: ['sarpra'], input: '/sarpra/input', labelAksi: 'Input', tunggal: false },
  { key: 'masterBiodata', label: 'Master Biodata', warna: '#1E3A8A', icon: '/icons/master-biodata.png', cocok: ['biodata'], input: '/biodata/daftar', labelAksi: 'Lihat', tunggal: true },
  { key: 'logHapus', label: 'Log Hapus', warna: '#991B1B', icon: '/icons/log-hapus.png', cocok: ['log-hapus'], input: '/log-hapus', labelAksi: 'Lihat', tunggal: true },
]

const ROUTE_DAFTAR_PASTI = [
  '/pelanggaran', '/rekom', '/kesehatan-harian', '/ajuan-berobat',
  '/suket-berobat', '/pendataan-laundry', '/titipan-uang', '/titipan-barang',
]

function fmt(n: any) {
  return Number(n || 0).toLocaleString('id-ID')
}

function rupiah(n: any) {
  return `Rp ${fmt(Math.round(Number(n || 0)))}`
}

function tglIndo(iso: any) {
  if (!iso) return '-'
  const bagian = String(iso).slice(0, 10).split('-')
  if (bagian.length !== 3) return String(iso)
  const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
  return `${Number(bagian[2])} ${bulan[Number(bagian[1]) - 1] || ''} ${bagian[0]}`
}

// Ambil field dari row tanpa peduli huruf besar kecil nama kolomnya
function ambil(row: any, keys: string[]) {
  if (!row) return undefined
  for (const k of Object.keys(row)) {
    if (keys.includes(k.toLowerCase())) return row[k]
  }
  return undefined
}

function modulDariKey(key: string) {
  return MODUL.find((m) => m.key === key) || { key, label: key, warna: '#6B7280', icon: '', cocok: [], input: '' }
}

function KartuKpi({ judul, nilai, detail, warna, route }: any) {
  const isi = (
    <>
      <div className="card-label">{judul}</div>
      <div className="card-value">{nilai}</div>
      <div className="card-desc" style={{ lineHeight: 1.7 }}>{detail}</div>
    </>
  )
  const style = { margin: 0, borderTop: `4px solid ${warna}`, display: 'block', textDecoration: 'none', color: 'inherit' }
  return route ? (
    <Link href={route} className="card" style={style}>{isi}</Link>
  ) : (
    <div className="card" style={style}>{isi}</div>
  )
}

function DaftarMini({ judul, rows, kosong, renderRow }: any) {
  return (
    <div>
      <h4 style={{ margin: '0 0 6px', fontSize: 14 }}>{judul}</h4>
      {rows.length === 0 ? (
        <div style={{ color: '#9CA3AF', fontSize: 13, padding: '8px 0' }}>{kosong}</div>
      ) : (
        rows.slice(0, 6).map((r: any, i: number) => (
          <div
            key={i}
            style={{
              display: 'flex', justifyContent: 'space-between', gap: 12,
              padding: '8px 0', borderBottom: '1px solid #F3F4F6', alignItems: 'baseline',
            }}
          >
            {renderRow(r)}
          </div>
        ))
      )}
    </div>
  )
}

export default function Dashboard() {
  const router = useRouter()
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [menus, setMenus] = useState<any[]>([])
  const [menuStatus, setMenuStatus] = useState<'loading' | 'ok' | 'gagal'>('loading')
  const [rentang, setRentang] = useState<Rentang>('hari')
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const a: any = getAdmin()
    if (!a) {
      setMenuStatus('gagal')
      setLoading(false)
      return
    }
    const kode = a.KodeAdmin || a.kodeAdmin || ''
    if (!kode) {
      setError('Kode admin tidak ditemukan. Silakan login ulang.')
      setMenuStatus('gagal')
      setLoading(false)
      return
    }
    // Guard DB-driven: kalau nggak punya WEB_DASHBOARD, lempar ke menu pertama yang dia punya
    fetch(`${API}/api/menu?kodeAdmin=${encodeURIComponent(kode)}`)
      .then((r) => r.json())
      .then((hasil) => {
        const arr = Array.isArray(hasil) ? hasil : hasil.data || []
        const codes = arr.map((m: any) => m.KodeMenu)
        if (!codes.includes('WEB_DASHBOARD')) {
          const first = arr[0] ? arr[0].Route : '/pelanggaran/input'
          router.replace(first)
          return
        }
        setMenus(arr)
        setMenuStatus('ok')
        setKodeAdmin(kode)
      })
      .catch(() => {
        setMenus([])
        setMenuStatus('gagal')
        setKodeAdmin(kode)
      })
  }, [router])

  useEffect(() => {
    if (!kodeAdmin) return
    let abaikan = false
    setLoading(true)
    setError('')
    fetch(`${API}/api/dashboard?kodeAdmin=${encodeURIComponent(kodeAdmin)}&rentang=${rentang}`)
      .then(async (r) => {
        const json = await r.json().catch(() => null)
        if (!r.ok) throw new Error((json && json.error) || 'Gagal memuat dashboard')
        return json
      })
      .then((json) => { if (!abaikan) setData(json) })
      .catch((e) => { if (!abaikan) setError(e.message || 'Gagal memuat dashboard') })
      .finally(() => { if (!abaikan) setLoading(false) })
    return () => { abaikan = true }
  }, [kodeAdmin, rentang])

  function routeMenu(modul: any, jenis: 'input' | 'daftar') {
    if (menuStatus === 'loading') return null
    if (menuStatus === 'gagal') {
      if (jenis === 'input') return modul.input
      return modul.key === 'catatan' ? '/pelanggaran' : modul.input.replace('/input', '/daftar')
    }
    const ketemu = menus.find((m: any) => {
      const mentah = String(m.Route || m.route || '').toLowerCase()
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
    .map((m) => ({ ...m, route: routeMenu(m, 'input') }))
    .filter((m) => m.route)

  const tampilLoading = loading && !data
  const scope = data?.scope || {}
  const kpi = data?.kpi || {}
  const kKes = kpi.kesehatan || {}
  const kAju = kpi.ajuan || {}
  const kSuk = kpi.suket || {}
  const kCat = kpi.catatan || {}
  const kRek = kpi.rekom || {}
  const kLau = kpi.laundry || {}
  const kTU = kpi.titipanUang || {}
  const kTB = kpi.titipanBarang || {}
  const bolehNominal = scope.bolehNominal === true
  const chart = Array.isArray(data?.chart) ? data.chart : []
  const aktivitas = Array.isArray(data?.aktivitas) ? data.aktivitas : []
  const laundry = data?.laundry || {}
  const labelRentang = rentang === 'hari' ? 'Hari Ini' : rentang === '7' ? '7 Hari Terakhir' : '30 Hari Terakhir'

  const detailJenjang = (k: any) => (
    <div>MI {fmt(k.mi)} • MTs {fmt(k.mts)} • MA {fmt(k.ma)}</div>
  )

  return (
    <div>
      {/* HEADER + FILTER RENTANG */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap', marginBottom: 18 }}>
        <div>
<h1 className="page-title" style={{ marginBottom: 4 }}>Dashboard</h1>
<p style={{ color: '#6B7280', fontSize: 13.5, margin: 0 }}>
  {data
    ? `${scope.namaAdmin || '-'} • ${scope.level || '-'}`
    : 'Memuat data...'}
</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {([
            { v: 'hari', label: 'Hari Ini' },
            { v: '7', label: '7 Hari' },
            { v: '30', label: '30 Hari' },
          ] as { v: Rentang; label: string }[]).map((f) => (
            <button
              key={f.v}
              type="button"
              className="btn"
              onClick={() => setRentang(f.v)}
              style={{
                background: rentang === f.v ? '#0F766E' : '#E5E7EB',
                color: rentang === f.v ? '#fff' : '#374151',
                fontWeight: 600,
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* AKSI CEPAT */}
      <div className="card" style={{ marginBottom: 18 }}>
        <h3 style={{ margin: '0 0 6px' }}>Aksi Cepat</h3>
        <p style={{ color: '#6B7280', fontSize: 13.5, margin: '0 0 16px' }}>
          Tombol yang tampil mengikuti akses menu akun kamu.
        </p>
        {menuStatus === 'loading' ? (
          <div style={{ color: '#9CA3AF', fontSize: 13.5 }}>Memuat menu...</div>
        ) : aksiCepat.length === 0 ? (
          <div style={{ color: '#9CA3AF', fontSize: 13.5 }}>Tidak ada menu input yang bisa diakses akun ini.</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10 }}>
            {aksiCepat.map((m) => (
              <Link
                key={m.key}
                href={m.route as string}
                className="btn"
                style={{
                  display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left',
                  background: m.warna, color: '#fff', textDecoration: 'none',
                  padding: '12px 14px', borderRadius: 14, minHeight: 74,
                  boxShadow: '0 6px 16px rgba(15, 23, 42, 0.12)',
                }}
              >
                <span
                  style={{
                    width: 50, height: 50, flexShrink: 0, display: 'flex',
                    alignItems: 'center', justifyContent: 'center',
                    background: 'rgba(255,255,255,0.94)', borderRadius: 14,
                  }}
                >
                  <Image
                    src={m.icon}
                    alt=""
                    width={40}
                    height={40}
                    style={{ width: 40, height: 40, objectFit: 'contain', display: 'block' }}
                  />
                </span>
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 12, fontWeight: 600, opacity: 0.85, lineHeight: 1.15 }}>
                    {m.labelAksi}
                  </span>
                  <span style={{ display: 'block', fontSize: 15, fontWeight: 700, lineHeight: 1.25 }}>
                    {m.label}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="card" style={{ marginBottom: 18, borderLeft: '4px solid #DC2626', background: '#FEF2F2' }}>
          <b style={{ color: '#991B1B' }}>Dashboard gagal dimuat.</b>
          <div style={{ color: '#7F1D1D', fontSize: 13.5, marginTop: 4 }}>{error}</div>
        </div>
      )}

      {/* KPI 8 MODUL */}
      <div className="grid-4" style={{ marginBottom: 18 }}>
        <KartuKpi
          judul="KESEHATAN HARIAN" warna={modulDariKey('kesehatan').warna}
          route={routeMenu(modulDariKey('kesehatan'), 'daftar')}
          nilai={tampilLoading ? '...' : fmt(kKes.total)}
          detail={tampilLoading ? 'Memuat...' : detailJenjang(kKes)}
        />
        <KartuKpi
          judul="AJUAN BEROBAT" warna={modulDariKey('ajuan').warna}
          route={routeMenu(modulDariKey('ajuan'), 'daftar')}
          nilai={tampilLoading ? '...' : fmt(kAju.total)}
          detail={tampilLoading ? 'Memuat...' : detailJenjang(kAju)}
        />
        <KartuKpi
          judul="SUKET BEROBAT" warna={modulDariKey('suket').warna}
          route={routeMenu(modulDariKey('suket'), 'daftar')}
          nilai={tampilLoading ? '...' : fmt(kSuk.total)}
          detail={tampilLoading ? 'Memuat...' : detailJenjang(kSuk)}
        />
        <KartuKpi
          judul="CATATAN PELAJAR" warna={modulDariKey('catatan').warna}
          route={routeMenu(modulDariKey('catatan'), 'daftar')}
          nilai={tampilLoading ? '...' : fmt(kCat.total)}
          detail={tampilLoading ? 'Memuat...' : (
            <div>
              <span style={{ color: '#16A34A', fontWeight: 600 }}>Ringan {fmt(kCat.ringan)}</span>
              {' • '}
              <span style={{ color: '#D97706', fontWeight: 600 }}>Sedang {fmt(kCat.sedang)}</span>
              {' • '}
              <span style={{ color: '#DC2626', fontWeight: 600 }}>Berat {fmt(kCat.berat)}</span>
            </div>
          )}
        />
        <KartuKpi
          judul="REKOM" warna={modulDariKey('rekom').warna}
          route={routeMenu(modulDariKey('rekom'), 'daftar')}
          nilai={tampilLoading ? '...' : fmt(kRek.total)}
          detail={tampilLoading ? 'Memuat...' : (
            <>
              <div>Siswa {fmt(kRek.siswa)} • Pendidik {fmt(kRek.pendidik)}</div>
              <div>Khusus {fmt(kRek.khusus)} • Mudabbir {fmt(kRek.mudabbir)}</div>
            </>
          )}
        />
        <KartuKpi
          judul="LAUNDRY" warna={modulDariKey('laundry').warna}
          route={routeMenu(modulDariKey('laundry'), 'daftar')}
          nilai={tampilLoading ? '...' : fmt(kLau.transaksi)}
          detail={tampilLoading ? 'Memuat...' : (
            <>
              <div>Santri {fmt(kLau.santri)} • Kamar {fmt(kLau.kamar)} • Tas {fmt(kLau.tas)}</div>
              <div>Pakaian {fmt(kLau.pakaian)}</div>
              {bolehNominal && (
                <div>{rupiah(kLau.pendapatan)} • Rata-rata {kLau.rataRata == null ? '-' : rupiah(kLau.rataRata)}</div>
              )}
            </>
          )}
        />
        <KartuKpi
          judul="TITIPAN UANG" warna={modulDariKey('titipanUang').warna}
          route={routeMenu(modulDariKey('titipanUang'), 'daftar')}
          nilai={tampilLoading ? '...' : fmt(kTU.transaksi)}
          detail={tampilLoading ? 'Memuat...' : (
            <div>{bolehNominal ? rupiah(kTU.nominal) : 'Nominal disembunyikan untuk level ini'}</div>
          )}
        />
        <KartuKpi
          judul="TITIPAN BARANG" warna={modulDariKey('titipanBarang').warna}
          route={routeMenu(modulDariKey('titipanBarang'), 'daftar')}
          nilai={tampilLoading ? '...' : fmt(kTB.transaksi)}
          detail={tampilLoading ? 'Memuat...' : <div>Santri {fmt(kTB.santri)}</div>}
        />
      </div>

      {/* CHART: Desktop sebelahan, HP atas-bawah */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 18, marginBottom: 18 }}>
        <div className="card" style={{ margin: 0 }}>
          <h3 style={{ margin: '0 0 4px' }}>Total Transaksi {rentang === 'hari' ? 'per Jam' : 'per Hari'}</h3>
          <p style={{ color: '#6B7280', fontSize: 13, margin: '0 0 12px' }}>Semua modul digabung • {labelRentang}</p>
          <div style={{ width: '100%', height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" interval={chart.length > 14 ? 2 : 0} tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip formatter={(v: any, name: any) => [`${fmt(v)} transaksi`, name]} />
                <Bar dataKey="total" name="Total" fill="#0F766E" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card" style={{ margin: 0 }}>
          <h3 style={{ margin: '0 0 4px' }}>Tren per Modul</h3>
          <p style={{ color: '#6B7280', fontSize: 13, margin: '0 0 12px' }}>Delapan modul dalam satu grafik • {labelRentang}</p>
          <div style={{ width: '100%', height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chart} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" interval={chart.length > 14 ? 2 : 0} tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip formatter={(v: any, name: any) => [`${fmt(v)} transaksi`, name]} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {MODUL.map((m) => (
                  <Line
                    key={m.key}
                    type="monotone"
                    dataKey={m.key}
                    name={m.label}
                    stroke={m.warna}
                    strokeWidth={2}
                    dot={chart.length <= 7 ? { r: 2 } : false}
                    activeDot={{ r: 4 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* PANEL LAUNDRY */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'baseline' }}>
          <h3 style={{ margin: 0 }}>Laundry</h3>
          <span style={{ color: '#6B7280', fontSize: 13 }}>
            {fmt(kLau.transaksi)} transaksi • {fmt(kLau.santri)} santri • {fmt(kLau.kamar)} kamar • {fmt(kLau.pakaian)} pakaian
            {bolehNominal ? ` • ${rupiah(kLau.pendapatan)}` : ''}
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 22, marginTop: 14 }}>
          <DaftarMini
            judul="Per Status"
            rows={Array.isArray(laundry.status) ? laundry.status : []}
            kosong="Belum ada data laundry pada rentang ini."
            renderRow={(r: any) => (
              <>
                <b style={{ fontSize: 13.5 }}>{ambil(r, ['status']) || '-'}</b>
                <span style={{ color: '#6B7280', fontSize: 13, textAlign: 'right' }}>
                  {fmt(ambil(r, ['transaksi', 'jumlahtransaksi', 'totaltransaksi']))} transaksi • {fmt(ambil(r, ['pakaian', 'jumlahpakaian', 'totalpakaian']))} pakaian
                  {bolehNominal ? ` • ${rupiah(ambil(r, ['pendapatan', 'totalpendapatan', 'totalhargapakaian']))}` : ''}
                </span>
              </>
            )}
          />
          <DaftarMini
            judul="Kamar Terbanyak"
            rows={Array.isArray(laundry.kamarTerbanyak) ? laundry.kamarTerbanyak : []}
            kosong="Belum ada data kamar pada rentang ini."
            renderRow={(r: any) => (
              <>
                <b style={{ fontSize: 13.5 }}>Kamar {ambil(r, ['kamar']) || '-'}</b>
                <span style={{ color: '#6B7280', fontSize: 13, textAlign: 'right' }}>
                  {fmt(ambil(r, ['santri', 'jumlahsantri', 'totalsantri']))} santri • {fmt(ambil(r, ['transaksi', 'jumlahtransaksi', 'totaltransaksi']))} transaksi • {fmt(ambil(r, ['pakaian', 'jumlahpakaian', 'totalpakaian']))} pakaian
                </span>
              </>
            )}
          />
          <DaftarMini
            judul="Jenis Pakaian Terbanyak"
            rows={Array.isArray(laundry.jenisTerbanyak) ? laundry.jenisTerbanyak : []}
            kosong="Belum ada data jenis pakaian pada rentang ini."
            renderRow={(r: any) => (
              <>
                <b style={{ fontSize: 13.5 }}>{ambil(r, ['jenis', 'jenispakaian', 'nama']) || '-'}</b>
                <span style={{ color: '#6B7280', fontSize: 13, textAlign: 'right' }}>
                  {fmt(ambil(r, ['jumlah', 'qty', 'total']))}
                  {bolehNominal ? ` • ${rupiah(ambil(r, ['pendapatan', 'totalpendapatan']))}` : ''}
                </span>
              </>
            )}
          />
        </div>
      </div>

      {/* AKTIVITAS TERAKHIR */}
      <div className="card">
        <h3 style={{ margin: '0 0 4px' }}>Aktivitas Terakhir</h3>
        <p style={{ color: '#6B7280', fontSize: 13, margin: '0 0 14px' }}>Transaksi paling baru dari semua modul • {labelRentang}</p>
        {tampilLoading ? (
          <div className="empty">Memuat data...</div>
        ) : aktivitas.length === 0 ? (
          <div className="empty">Belum ada aktivitas pada rentang ini.</div>
        ) : (
          <div className="table-wrap">
            <table className="table-admin">
              <thead>
                <tr>
                  <th>MODUL</th>
                  <th>NO TRANSAKSI</th>
                  <th>NAMA</th>
                  <th>KETERANGAN</th>
                  <th>ASRAMA</th>
                  <th>WAKTU</th>
                </tr>
              </thead>
              <tbody>
                {aktivitas.map((r: any, idx: number) => {
                  const m = modulDariKey(r.Modul)
                  return (
                    <tr key={`${r.Modul}-${r.No}-${idx}`}>
                      <td>
                        <span
                          style={{
                            background: `${m.warna}1A`, color: m.warna, fontWeight: 600,
                            fontSize: 12, padding: '3px 9px', borderRadius: 999, whiteSpace: 'nowrap',
                          }}
                        >
                          {m.label}
                        </span>
                      </td>
                      <td><b>{r.No || '-'}</b></td>
                      <td>{r.Nama || '-'}</td>
                      <td>{r.Keterangan || '-'}</td>
                      <td>{r.Asrama || '-'}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        {tglIndo(r.Tanggal)}
                        <br />
                        <span style={{ fontSize: 12, color: '#6B7280' }}>{String(r.Jam || '').replace(/\./g, ':')}</span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}