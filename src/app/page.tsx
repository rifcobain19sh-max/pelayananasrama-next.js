'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getAdmin } from '@/lib/auth'

const API = process.env.NEXT_PUBLIC_API_URL || ''

type Row = {
  IDTrans: number; NoTransaksi: string; TanggalTransaksi?: string; TanggalTransaksiDate?: string;
  ID: string; Nama: string; Tingkat: string; Kelas: string;
  Asrama: string; Kamar: string;
  TipeKasus: string; KodeKasus: string; NamaKasus: string; DeskripsiKasus: string;
  NamaAdmin?: string; TanggalAdmin?: string; JamAdmin?: string;
}

export default function Dashboard() {
  const [list, setList] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [todayStr, setTodayStr] = useState('')
  const [levelAdmin, setLevelAdmin] = useState('')
  const [asramaAdmin, setAsramaAdmin] = useState('')

  useEffect(() => {
    // FIX: new Date() harus di dalam useEffect, jangan di render.
    // Kalau di render, Next.js anggap unstable dan build gagal.
    setTodayStr(new Date().toDateString())
    const a = getAdmin()
    if (a) { setLevelAdmin(a.LevelAdmin); setAsramaAdmin(a.AsramaAdmin) }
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
          <div className="card-label">TOTAL PELANGGARAN</div>
          <div className="card-value">{loading ? '...' : total}</div>
          <div className="card-desc">Hari ini: {loading ? '...' : hariIni} kasus</div>
        </div>
        <div className="card card-navy">
          <div className="card-label">PELANGGARAN RINGAN</div>
          <div className="card-value">{loading ? '...' : ksr}</div>
          <div className="card-desc">Total KSR</div>
        </div>
        <div className="card card-teal">
          <div className="card-label">PELANGGARAN SEDANG</div>
          <div className="card-value">{loading ? '...' : kss}</div>
          <div className="card-desc">Total KSS</div>
        </div>
        <div className="card card-navy">
          <div className="card-label">PELANGGARAN BERAT</div>
          <div className="card-value">{loading ? '...' : ksb}</div>
          <div className="card-desc">Perlu perhatian</div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <h3 style={{ margin: '0 0 6px' }}>Aksi Cepat</h3>
        <p style={{ color: '#6B7280', fontSize: 13.5, margin: '0 0 16px' }}>Mulai dari sini untuk input atau cek daftar pelanggaran.</p>
        <div className="flex-gap">
          <Link href="/pelanggaran/input" className="btn btn-teal">+ Input Pelanggaran</Link>
          <Link href="/pelanggaran" className="btn btn-navy">Lihat Daftar Pelanggaran</Link>
        </div>
      </div>

      <div className="card">
        <h3 style={{ margin: '0 0 14px' }}>10 Pelanggaran Terakhir</h3>
        {loading ? (
          <div className="empty">Memuat data...</div>
        ) : recent.length === 0 ? (
          <div className="empty">Belum ada data pelanggaran.</div>
        ) : (
          <div className="table-wrap">
            <table className="table-admin">
              <thead><tr><th>NO TRANSAKSI</th><th>SANTRI</th><th>KASUS</th><th>ASRAMA</th><th>ADMIN</th></tr></thead>
              <tbody>
                {recent.map((r) => (
                  <tr key={r.IDTrans}>
                    <td><b>{r.NoTransaksi || '-'}</b></td>
                    <td><b>{r.Nama}</b><br /><span style={{ fontSize: 12, color: '#6B7280' }}>{r.Tingkat} / {r.Kelas} • {r.ID}</span></td>
                    <td><span className={badgeClass(r.KodeKasus)}>{r.KodeKasus.substring(0, 3)}</span>{' '}{r.NamaKasus}<br /><span style={{ fontSize: 12, color: '#6B7280' }}>{r.DeskripsiKasus}</span></td>
                                       <td>{r.Asrama} / {r.Kamar}</td>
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