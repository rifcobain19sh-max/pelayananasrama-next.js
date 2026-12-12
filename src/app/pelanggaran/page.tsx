'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

const API = process.env.NEXT_PUBLIC_API_URL || ''

type Row = {
  IDTrans: number; NoTransaksi: string; TanggalTransaksi?: string;
  ID: string; Nama: string; Tingkat: string; Kelas: string;
  Asrama: string; Kamar: string;
  TipeKasus: string; KodeKasus: string; NamaKasus: string; DeskripsiKasus: string;
  NamaAdmin?: string;
}

export default function DaftarPelanggaran() {
  const [list, setList] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [asrama, setAsrama] = useState('Semua')
  const [search, setSearch] = useState('')
  const [tipe, setTipe] = useState('Semua')
  const [pesan, setPesan] = useState('')

  async function load() {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (asrama !== 'Semua') params.append('asrama', asrama)
      if (search.trim()) params.append('search', search.trim())
           const res = await fetch(`${API}/api/pelanggaran/daftar?${params.toString()}`)
      const data = await res.json()
      setList(Array.isArray(data) ? data : data.data || [])
    } catch {
      setList([])
      setPesan('Gagal ambil data dari API. Cek BackendAPI / Tunnel jalan atau tidak.')
    } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const filtered = list.filter((r) => {
    if (tipe === 'Semua') return true
    return r.KodeKasus.toUpperCase().startsWith(tipe) || (r.TipeKasus || '').toUpperCase().includes(tipe)
  })

  const total = list.length
  const ksr = list.filter((r) => r.KodeKasus.toUpperCase().startsWith('KSR')).length
  const kss = list.filter((r) => r.KodeKasus.toUpperCase().startsWith('KSS')).length
  const ksb = list.filter((r) => r.KodeKasus.toUpperCase().startsWith('KSB')).length

  function badgeClass(r: Row) {
    const kode = r.KodeKasus.toUpperCase()
    if (kode.startsWith('KSR')) return 'badge badge-ksr'
    if (kode.startsWith('KSS')) return 'badge badge-kss'
    return 'badge badge-ksb'
  }

  async function hapus(noTransaksi: string) {
    if (!confirm(`Hapus pelanggaran ${noTransaksi} ?`)) return
    try {
      const res = await fetch(`${API}/api/pelanggaran/${encodeURIComponent(noTransaksi)}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Gagal hapus')
      setPesan(`Berhasil hapus ${noTransaksi}`)
      load()
    } catch (e: any) {
      setPesan(e.message || 'Gagal hapus')
    }
  }

  function formatTanggal(s?: string) {
    if (!s) return '-'
    const d = new Date(s)
    if (isNaN(d.getTime())) return s
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
  }

  return (
    <div>
      <h1 className="page-title">Daftar Pelanggaran</h1>
      <p className="page-subtitle">Semua pelanggaran dari TBL_DAFTAR_PELANGGARAN. Filter per asrama, cari nama / NoTransaksi, hapus per NoTransaksi.</p>

      {pesan && <div className="alert alert-success">{pesan}</div>}

      <div className="stat-mini">
        <div className="card"><div className="card-label">TOTAL</div><div className="card-value">{total}</div></div>
        <div className="card"><div className="card-label">KSR - RINGAN</div><div className="card-value" style={{ color: '#0B8A8A' }}>{ksr}</div></div>
        <div className="card"><div className="card-label">KSS - SEDANG</div><div className="card-value" style={{ color: '#92400E' }}>{kss}</div></div>
        <div className="card"><div className="card-label">KSB - BERAT</div><div className="card-value" style={{ color: '#991B1B' }}>{ksb}</div></div>
      </div>

      <div className="card form-card">
        <div className="filter-bar">
          <div className="form-group">
            <label>Filter Asrama</label>
            <select className="form-select" value={asrama} onChange={(e) => setAsrama(e.target.value)}>
              <option>Semua</option><option>Al Fajr</option><option>Al Madani</option><option>Al Musthafa</option><option>Al Nur</option><option>Persahabatan</option>
            </select>
          </div>
          <div className="form-group">
            <label>Cari Nama / NoTransaksi / No Induk</label>
            <input className="form-input" value={search} onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') load() }} placeholder="Contoh: Kayleen / 2044/PLG..." />
          </div>
          <div className="form-group" style={{ maxWidth: 160 }}>
            <label>Tipe</label>
            <select className="form-select" value={tipe} onChange={(e) => setTipe(e.target.value)}>
              <option>Semua</option><option value="KSR">KSR</option><option value="KSS">KSS</option><option value="KSB">KSB</option>
            </select>
          </div>
          <button className="btn btn-navy" onClick={load}>Tampilkan</button>
          <Link href="/pelanggaran/input" className="btn btn-teal">+ Input Baru</Link>
        </div>

        {loading ? (
          <div className="empty">Memuat data...</div>
        ) : filtered.length === 0 ? (
          <div className="empty">Tidak ada data. Coba ubah filter / kata kunci.</div>
        ) : (
          <div className="table-wrap">
            <table className="table-admin">
              <thead>
                <tr><th>NO TRANSAKSI</th><th>TANGGAL</th><th>SANTRI</th><th>ASRAMA</th><th>KASUS</th><th>ADMIN</th><th></th></tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.IDTrans}>
                    <td><b>{r.NoTransaksi}</b><br /><span style={{ fontSize: 12, color: '#6B7280' }}>{r.ID}</span></td>
                    <td>{formatTanggal(r.TanggalTransaksi)}</td>
                    <td><b>{r.Nama}</b><br /><span style={{ fontSize: 12, color: '#6B7280' }}>{r.Tingkat} / {r.Kelas}</span></td>
                    <td>{r.Asrama}<br /><span style={{ fontSize: 12, color: '#6B7280' }}>Kamar {r.Kamar}</span></td>
                    <td>
                      <span className={badgeClass(r)}>{r.KodeKasus.substring(0, 3)}</span>{' '}
                      <b>{r.KodeKasus}</b> - {r.NamaKasus}
                      <br /><span style={{ fontSize: 12, color: '#6B7280' }}>{r.DeskripsiKasus}</span>
                    </td>
                    <td>{r.NamaAdmin || '-'}</td>
                    <td><button className="btn-danger" onClick={() => hapus(r.NoTransaksi)}>Hapus</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p style={{ fontSize: 12.5, color: '#6B7280', marginTop: 12 }}>Menampilkan {filtered.length} dari {total} baris (filter asrama + search dari server, filter tipe dari browser).</p>
      </div>
    </div>
  )
}