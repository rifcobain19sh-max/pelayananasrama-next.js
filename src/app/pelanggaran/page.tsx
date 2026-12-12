'use client'
import { useEffect, useState } from 'react'
import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

const API = process.env.NEXT_PUBLIC_API_URL || ''

type Row = {
  NoTransaksi: string; TanggalTransaksiDate: string; ID: string; Nama: string;
  Tingkat: string; Kelas: string; Asrama: string; Kamar: string; Asal: string;
  KodeKasus: string; NamaKasus: string; DeskripsiKasus: string; TipeKasus: string; NamaAdmin: string
}

export default function DaftarPelanggaran() {
  const [f, setF] = useState({ asrama: '', admin: '', tingkat: '', kelas: '', kamar: '', id: '', asal: '', tipe: '', tglAwal: '', tglAkhir: '' })
  const [opt, setOpt] = useState<any>({ asrama: [], admin: [], tingkat: [], kelas: [], kamar: [], asal: [], tipe: ['KSR', 'KSS', 'KSB'] })
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(false)

  function set(k: string, v: string) { setF(prev => ({ ...prev, [k]: v })) }

  async function loadOptions() {
    try {
      const r = await fetch(`${API}/api/pelanggaran/filter-options`)
      const d = await r.json()
      setOpt(d)
    } catch {}
  }

  async function load() {
    setLoading(true)
    try {
      const qs = new URLSearchParams(Object.fromEntries(Object.entries(f).filter(([_, v]) => v !== '')))
      const r = await fetch(`${API}/api/pelanggaran/filter?${qs.toString()}`)
      const d = await r.json()
      setRows(Array.isArray(d) ? d : [])
    } catch { setRows([]) } finally { setLoading(false) }
  }

  useEffect(() => { loadOptions(); load() }, [])

  function reset() {
    setF({ asrama: '', admin: '', tingkat: '', kelas: '', kamar: '', id: '', asal: '', tipe: '', tglAwal: '', tglAkhir: '' })
    setTimeout(() => load(), 50)
  }

  function exportExcel() {
    const data = rows.map(r => ({
      NoTransaksi: r.NoTransaksi,
      Tanggal: r.TanggalTransaksiDate ? new Date(r.TanggalTransaksiDate).toLocaleDateString('id-ID') : '',
      ID: r.ID, Nama: r.Nama, Tingkat: r.Tingkat, Kelas: r.Kelas,
      Asrama: r.Asrama, Kamar: r.Kamar, Asal: r.Asal,
      Tipe: r.TipeKasus, KodeKasus: r.KodeKasus, NamaKasus: r.NamaKasus, Deskripsi: r.DeskripsiKasus,
      Admin: r.NamaAdmin,
    }))
    const ws = XLSX.utils.json_to_sheet(data)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Pelanggaran')
    XLSX.writeFile(wb, `Daftar_Pelanggaran_${new Date().toISOString().slice(0, 10)}.xlsx`)
  }

  function exportPDF() {
    const doc = new jsPDF({ orientation: 'landscape' })
    doc.setFontSize(14)
    doc.text('Daftar Pelanggaran Pelajar - Pelayanan Asrama', 14, 14)
    doc.setFontSize(9)
    doc.text(`Total: ${rows.length} data | Filter: ${[f.asrama, f.admin, f.tingkat, f.kelas, f.kamar, f.id, f.asal, f.tipe, f.tglAwal, f.tglAkhir].filter(Boolean).join(', ') || 'Semua'}`, 14, 21)
    autoTable(doc, {
      startY: 26,
      head: [['No Transaksi', 'Tanggal', 'ID / Nama', 'Tingkat/Kelas', 'Asrama/Kamar', 'Asal', 'Kasus', 'Admin']],
      body: rows.map(r => [
        r.NoTransaksi,
        r.TanggalTransaksiDate ? new Date(r.TanggalTransaksiDate).toLocaleDateString('id-ID') : '',
        `${r.ID}\n${r.Nama}`,
        `${r.Tingkat} / ${r.Kelas}`,
        `${r.Asrama} / ${r.Kamar}`,
        r.Asal || '',
        `${r.TipeKasus} ${r.KodeKasus} - ${r.NamaKasus}\n${r.DeskripsiKasus || ''}`,
        r.NamaAdmin || '',
      ]),
      styles: { fontSize: 7 },
      headStyles: { fillColor: [15, 42, 74] },
    })
    doc.save(`Daftar_Pelanggaran_${new Date().toISOString().slice(0, 10)}.pdf`)
  }

  async function hapus(no: string) {
    if (!confirm(`Hapus ${no}?`)) return
    await fetch(`${API}/api/pelanggaran/${encodeURIComponent(no)}`, { method: 'DELETE' })
    load()
  }

  const sel = (label: string, k: string, arr: string[]) => (
    <div className="form-group">
      <label>{label}</label>
      <select className="form-select" value={(f as any)[k]} onChange={(e) => set(k, e.target.value)}>
        <option value="">Semua</option>
        {arr.map(v => <option key={v} value={v}>{v}</option>)}
      </select>
    </div>
  )

  return (
    <div>
      <h1 className="page-title">Daftar Pelanggaran</h1>
      <p className="page-subtitle">Filter 9 kondisi dari TBL_Daftar_Pelanggaran, bisa export Excel & PDF.</p>

      <div className="card form-card">
        <h3 style={{ margin: '0 0 14px' }}>Filter</h3>
        <div className="form-grid">
          {sel('1. Asrama', 'asrama', opt.asrama)}
          {sel('2. Admin', 'admin', opt.admin)}
          {sel('3. Tingkat', 'tingkat', opt.tingkat)}
          {sel('4. Kelas', 'kelas', opt.kelas)}
          {sel('5. Kamar', 'kamar', opt.kamar)}
          <div className="form-group"><label>6. ID / No Induk</label><input className="form-input" value={f.id} onChange={(e) => set('id', e.target.value)} placeholder="Contoh: D20260058" /></div>
          <div className="form-group"><label>7. Asal</label><input className="form-input" value={f.asal} onChange={(e) => set('asal', e.target.value)} placeholder="Contoh: Jakarta" /></div>
          {sel('8. Tipe Kasus', 'tipe', opt.tipe)}
          <div className="form-group"><label>9. Tanggal Awal</label><input type="date" className="form-input" value={f.tglAwal} onChange={(e) => set('tglAwal', e.target.value)} /></div>
          <div className="form-group"><label>9. Tanggal Akhir</label><input type="date" className="form-input" value={f.tglAkhir} onChange={(e) => set('tglAkhir', e.target.value)} /></div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
          <button className="btn btn-navy" onClick={load} disabled={loading}>{loading ? 'Memuat...' : 'Tampilkan'}</button>
          <button className="btn btn-outline" onClick={reset}>Reset Filter</button>
          <button className="btn btn-teal" onClick={exportExcel} disabled={!rows.length}>Export Excel ({rows.length})</button>
          <button className="btn btn-navy" onClick={exportPDF} disabled={!rows.length}>Export PDF ({rows.length})</button>
        </div>
      </div>

      <div className="card form-card">
        <h3 style={{ margin: '0 0 14px' }}>Hasil: {rows.length} data</h3>
        {rows.length === 0 ? <div className="empty">Tidak ada data sesuai filter.</div> : (
          <div className="table-wrap">
            <table className="table-admin">
              <thead><tr><th>NO TRANSAKSI</th><th>TANGGAL</th><th>SANTRI</th><th>TINGKAT / KELAS</th><th>ASRAMA / KAMAR</th><th>ASAL</th><th>KASUS</th><th>ADMIN</th><th></th></tr></thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.NoTransaksi + r.KodeKasus}>
                    <td><b>{r.NoTransaksi}</b><br /><span style={{ fontSize: 12, color: '#6B7280' }}>{r.ID}</span></td>
                    <td>{r.TanggalTransaksiDate ? new Date(r.TanggalTransaksiDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}</td>
                    <td><b>{r.Nama}</b></td>
                    <td>{r.Tingkat} / {r.Kelas}</td>
                    <td>{r.Asrama} / {r.Kamar}</td>
                    <td>{r.Asal}</td>
                    <td><span className="badge badge-ksr">{r.TipeKasus}</span> {r.KodeKasus} - {r.NamaKasus}<br /><span style={{ fontSize: 12, color: '#6B7280' }}>{r.DeskripsiKasus}</span></td>
                    <td>{r.NamaAdmin}</td>
                    <td><button className="btn-danger" onClick={() => hapus(r.NoTransaksi)}>Hapus</button></td>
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