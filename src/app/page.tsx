'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { getAdmin } from '@/lib/auth'
import { BarChart, Bar, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

const API = process.env.NEXT_PUBLIC_API_URL || ''

type Row = {
  IDTrans: number; NoTransaksi: string; TanggalTransaksi?: string; TanggalTransaksiDate?: string;
  ID: string; Nama: string; Tingkat: string; Kelas: string;
  Asrama: string; Kamar: string; Asal?: string;
  TipeKasus: string; KodeKasus: string; NamaKasus: string; DeskripsiKasus: string;
  CatatanPelanggaran?: string; FotoPelanggaran?: string | null; url_foto?: string | null;
  NamaAdmin?: string; TanggalAdmin?: string; JamAdmin?: string;
}

export default function Dashboard() {
  const router = useRouter()
  const [list, setList] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [todayStr, setTodayStr] = useState('')
  const [levelAdmin, setLevelAdmin] = useState('')
  const [asramaAdmin, setAsramaAdmin] = useState('')

  useEffect(() => {
    // FIX: new Date() harus di dalam useEffect, jangan di render.
    // Kalau di render, Next.js anggap unstable dan build gagal.
    setTodayStr(new Date().toDateString())
    const a: any = getAdmin()
    if (!a) return
    const kodeAdmin = a.KodeAdmin || a.kodeAdmin || ''
    if (!kodeAdmin) {
      setLevelAdmin(a.LevelAdmin); setAsramaAdmin(a.AsramaAdmin)
      return
    }
    // Guard DB-driven: kalau nggak punya WEB_DASHBOARD, lempar ke menu pertama yang dia punya
    fetch(`${API}/api/menu?kodeAdmin=${encodeURIComponent(kodeAdmin)}`)
      .then((r) => r.json())
      .then((menus) => {
        const codes = Array.isArray(menus) ? menus.map((m: any) => m.KodeMenu) : []
        if (!codes.includes('WEB_DASHBOARD')) {
          const first = Array.isArray(menus) && menus[0] ? menus[0].Route : '/pelanggaran/input'
          router.replace(first)
          return
        }
        setLevelAdmin(a.LevelAdmin); setAsramaAdmin(a.AsramaAdmin)
      })
      .catch(() => { setLevelAdmin(a.LevelAdmin); setAsramaAdmin(a.AsramaAdmin) })
  }, [])

  useEffect(() => {
    if (!levelAdmin) return
    fetch(`${API}/api/pelanggaran/daftar?level=${encodeURIComponent(levelAdmin)}&asramaAdmin=${encodeURIComponent(asramaAdmin)}`)
      .then((r) => r.json())
      .then((data) => setList(Array.isArray(data) ? data : data.data || []))
      .catch(() => setList([]))
      .finally(() => setLoading(false))
  }, [levelAdmin, asramaAdmin])

  const hariIni = list.filter((r) => {
    if (!todayStr) return false
    // Pakai TanggalTransaksiDate (Date) karena TanggalTransaksi varchar "12 Desember 2026" tidak bisa di-parse
    const raw = r.TanggalTransaksiDate || ''
    if (!raw) return false
    const d = new Date(raw)
    if (isNaN(d.getTime())) return false
    return d.toDateString() === todayStr
  }).length

  const total = list.length
  const ksr = list.filter((r) => r.KodeKasus.toUpperCase().startsWith('KSR')).length
  const kss = list.filter((r) => r.KodeKasus.toUpperCase().startsWith('KSS')).length
  const ksb = list.filter((r) => r.KodeKasus.toUpperCase().startsWith('KSB')).length
  const recent = [...list].sort((a, b) => Number(b.IDTrans) - Number(a.IDTrans)).slice(0, 10)

  // BAR: X = Jenis, Y = Jumlah (angka yang sama dengan 4 card di atas)
  const barData = [
    { name: 'Ringan', jumlah: ksr, fill: '#16A34A' },
    { name: 'Sedang', jumlah: kss, fill: '#D97706' },
    { name: 'Berat', jumlah: ksb, fill: '#DC2626' },
  ]

  // LINE: 30 hari terakhir (1 bulan), 3 garis
  const lineData = (() => {
    const arr: { tanggal: string; Ringan: number; Sedang: number; Berat: number }[] = []
    for (let i = 29; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const label = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })
      const ds = d.toDateString()
      const dayList = list.filter((r) => {
        if (!r.TanggalTransaksiDate) return false
        const rd = new Date(r.TanggalTransaksiDate)
        return !isNaN(rd.getTime()) && rd.toDateString() === ds
      })
      arr.push({
        tanggal: label,
        Ringan: dayList.filter((r) => r.KodeKasus.toUpperCase().startsWith('KSR')).length,
        Sedang: dayList.filter((r) => r.KodeKasus.toUpperCase().startsWith('KSS')).length,
        Berat: dayList.filter((r) => r.KodeKasus.toUpperCase().startsWith('KSB')).length,
      })
    }
    return arr
  })()

  function badgeClass(kode: string) {
    if (kode.toUpperCase().startsWith('KSR')) return 'badge badge-ksr'
    if (kode.toUpperCase().startsWith('KSS')) return 'badge badge-kss'
    return 'badge badge-ksb'
  }

  return (
    <div>
      <h1 className="page-title">Dashboard</h1>
      
      <div className="grid-4">
        <div className="card card-teal">
          <div className="card-label">TOTAL CATATAN PELAJAR</div>
          <div className="card-value">{loading ? '...' : total}</div>
          <div className="card-desc">Hari ini: {loading ? '...' : hariIni} kasus</div>
        </div>
        <div className="card card-navy">
          <div className="card-label">CATATAN PELAJAR RINGAN</div>
          <div className="card-value">{loading ? '...' : ksr}</div>
          <div className="card-desc">Total KSR</div>
        </div>
        <div className="card card-teal">
          <div className="card-label">CATATAN PELAJAR SEDANG</div>
          <div className="card-value">{loading ? '...' : kss}</div>
          <div className="card-desc">Total KSS</div>
        </div>
        <div className="card card-navy">
          <div className="card-label">CATATAN PELAJAR BERAT</div>
          <div className="card-value">{loading ? '...' : ksb}</div>
          <div className="card-desc">Perlu perhatian</div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <h3 style={{ margin: '0 0 6px' }}>Aksi Cepat</h3>
        <p style={{ color: '#6B7280', fontSize: 13.5, margin: '0 0 16px' }}>Mulai dari sini untuk input atau cek daftar catatan pelajar.</p>
        <div className="flex-gap">
          <Link href="/pelanggaran/input" className="btn btn-teal">+ Input Catatan Pelajar</Link>
          <Link href="/pelanggaran" className="btn btn-navy">Lihat Daftar Catatan Pelajar</Link>
        </div>
      </div>

      {/* CHART: Desktop sebelahan, HP atas-bawah (Bar di atas, Line di bawah) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18, marginBottom: 18 }}>
        {/* BAR CHART */}
        <div className="card" style={{ margin: 0 }}>
          <h3 style={{ margin: '0 0 4px' }}>Total per Jenis Catatan Pelajar</h3>
          <p style={{ color: '#6B7280', fontSize: 13, margin: '0 0 12px' }}>Sumbu X = Jenis, Sumbu Y = Jumlah • Total: {loading ? '...' : total} kasus</p>
          <div style={{ width: '100%', height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip formatter={(v: any) => [`${v} kasus`, 'Jumlah']} />
                <Bar dataKey="jumlah" radius={[8, 8, 0, 0]}>
                  {barData.map((e) => <Cell key={e.name} fill={e.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* LINE CHART */}
        <div className="card" style={{ margin: 0 }}>
          <h3 style={{ margin: '0 0 4px' }}>Tren 30 Hari Terakhir</h3>
          <p style={{ color: '#6B7280', fontSize: 13, margin: '0 0 12px' }}>Hijau = Ringan • Orange = Sedang • Merah = Berat</p>
          <div style={{ width: '100%', height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="tanggal" interval={4} tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="Ringan" stroke="#16A34A" strokeWidth={2.5} dot={{ r: 2 }} activeDot={{ r: 4 }} />
                <Line type="monotone" dataKey="Sedang" stroke="#D97706" strokeWidth={2.5} dot={{ r: 2 }} activeDot={{ r: 4 }} />
                <Line type="monotone" dataKey="Berat" stroke="#DC2626" strokeWidth={2.5} dot={{ r: 2 }} activeDot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ margin: '0 0 14px' }}>10 Catatan Pelajar Terakhir</h3>
        {loading ? (
          <div className="empty">Memuat data...</div>
        ) : recent.length === 0 ? (
          <div className="empty">Belum ada data catatan pelajar.</div>
        ) : (
          <div className="table-wrap">
            <table className="table-admin">
              <thead>
                <tr>
                  <th>NO TRANSAKSI</th>
                  <th>TANGGAL</th>
                  <th>PELAJAR</th>
                  <th>NAMA CATATAN PELAJAR</th>
                  <th>DESKRIPSI</th>
                  <th>CATATAN</th>
                  <th>FOTO</th>
                  <th>ADMIN</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((r, idx) => (
                  <tr key={`${r.IDTrans}-${r.NoTransaksi}-${idx}`}>
                    <td><b>{r.NoTransaksi || '-'}</b></td>
                    <td>
                      {r.TanggalTransaksiDate
                        ? new Date(r.TanggalTransaksiDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
                        : ''}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', minWidth: 220 }}>
                        <img
                          src={r.url_foto ? `${API}/${r.url_foto}` : `${API}/api/pelanggaran/siswa/${r.ID}/foto`}
                          alt={r.Nama || 'Foto pelajar'}
                          style={{ width: 50, height: 65, objectFit: 'cover', borderRadius: 8, border: '1px solid #E5E7EB', background: '#fff', flexShrink: 0 }}
                          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                        />
                        <div style={{ lineHeight: 1.7 }}>
                          <b style={{ fontSize: 14 }}>{r.Nama || '-'}</b>
                          <div style={{ fontSize: 12, color: '#64748B' }}>ID: {r.ID || '-'}</div>
                          <div style={{ fontSize: 12, color: '#64748B' }}>Kamar: {r.Kamar || '-'}</div>
                          <div style={{ fontSize: 12, color: '#64748B' }}>Kelas: {r.Kelas || '-'}</div>
                          <div style={{ fontSize: 12, color: '#64748B' }}>Asal: {r.Asal || '-'}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <b>{r.NamaKasus}</b>
                      <br />
                      <span style={{ fontSize: 12, color: '#64748B' }}>{r.KodeKasus}</span>
                    </td>
                    <td>{r.DeskripsiKasus}</td>
                    <td>{r.CatatanPelanggaran || '-'}</td>
                    <td>
                      {r.FotoPelanggaran ? (
                        <a href={`${API}${r.FotoPelanggaran}`} target="_blank" rel="noreferrer" title="Klik untuk membuka foto">
                          <img
                            src={`${API}${r.FotoPelanggaran}`}
                            alt="Foto bukti"
                            style={{ width: 60, height: 60, objectFit: 'cover', borderRadius: 8, border: '1px solid #E5E7EB', cursor: 'zoom-in' }}
                          />
                        </a>
                      ) : (
                        <span style={{ color: '#9CA3AF' }}>-</span>
                      )}
                    </td>
                    <td>{r.NamaAdmin || '-'}<br /><span style={{ fontSize: 12, color: '#6B7280' }}>{r.TanggalAdmin || ''} • {r.JamAdmin || ''}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}