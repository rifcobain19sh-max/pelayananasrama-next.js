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

function getAdmin() {
  const norm = (o: any) => ({
    KodeAdmin: o?.KodeAdmin || o?.kodeAdmin || o?.Kode || '',
    NamaAdmin: o?.NamaAdmin || o?.namaAdmin || o?.Nama || o?.name || '',
    LevelAdmin: o?.LevelAdmin || o?.levelAdmin || o?.Level || o?.level || '',
    AsramaAdmin: o?.AsramaAdmin || o?.asramaAdmin || o?.Asrama || o?.asrama || '',
  })
  const tryParse = (s: string | null) => {
    if (!s) return null
    try {
      const j = JSON.parse(s)
      const o = j?.admin || j?.user || j?.data || j
      if (o && (o.AsramaAdmin || o.asramaAdmin || o.Asrama || o.LevelAdmin || o.levelAdmin)) return norm(o)
    } catch {}
    return null
  }
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (!k) continue
      const r = tryParse(localStorage.getItem(k))
      if (r) return r
    }
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i)
      if (!k) continue
      const r = tryParse(sessionStorage.getItem(k))
      if (r) return r
    }
  } catch {}
  return { LevelAdmin: '', AsramaAdmin: '', NamaAdmin: '' }
}

export default function DaftarPelanggaran() {
  const [admin, setAdmin] = useState<any>({ LevelAdmin: '', AsramaAdmin: '' })
  const [f, setF] = useState({ asrama: '', admin: '', tingkat: '', kelas: '', kamar: '', id: '', asal: '', tipe: '', tglAwal: '', tglAkhir: '' })
  const [opt, setOpt] = useState<any>({ asrama: [], admin: [], tingkat: [], kelas: [], kamar: [], asal: [], tipe: [] })
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(false)
  const [showAdv, setShowAdv] = useState(false)

  const isCreator = (admin.LevelAdmin || '').toUpperCase() === 'CREATOR'
  const lockedAsrama = !isCreator && admin.AsramaAdmin ? admin.AsramaAdmin : ''

  function set(k: string, v: string) {
    setF(prev => {
      const next: any = { ...prev, [k]: v }
      if (k === 'asrama') next.kamar = ''
      if (k === 'tingkat') next.kelas = ''
      return next
    })
  }

  async function loadOptions(asramaVal: string, tingkatVal: string, adm: any) {
    try {
      const qs = new URLSearchParams()
      if (asramaVal) qs.set('asrama', asramaVal)
      if (tingkatVal) qs.set('tingkat', tingkatVal)
      if (adm.LevelAdmin) qs.set('level', adm.LevelAdmin)
      if (adm.AsramaAdmin) qs.set('asramaAdmin', adm.AsramaAdmin)
      const r = await fetch(`${API}/api/pelanggaran/filter-options?${qs.toString()}`)
      setOpt(await r.json())
    } catch {}
  }

  async function load(adm: any, ff: any) {
    setLoading(true)
    try {
      const qs = new URLSearchParams()
      Object.entries(ff).forEach(([k, v]) => { if (v) qs.set(k, String(v)) })
      if (adm.LevelAdmin) qs.set('level', adm.LevelAdmin)
      if (adm.AsramaAdmin) qs.set('asramaAdmin', adm.AsramaAdmin)
      const r = await fetch(`${API}/api/pelanggaran/filter?${qs.toString()}`)
      const d = await r.json()
      setRows(Array.isArray(d) ? d : [])
    } catch { setRows([]) } finally { setLoading(false) }
  }

  useEffect(() => {
    const a = getAdmin()
    const lvl = (a.LevelAdmin || '').toUpperCase()
    if (a.LevelAdmin && !['CREATOR', 'SUPERVISOR', 'ADMINISTRATOR'].includes(lvl)) {
      window.location.replace('/pelanggaran/input')
      return
    }
    setAdmin(a)
    const initF = { asrama: '', admin: '', tingkat: '', kelas: '', kamar: '', id: '', asal: '', tipe: '', tglAwal: '', tglAkhir: '' }
    if ((a.LevelAdmin || '').toUpperCase() !== 'CREATOR' && a.AsramaAdmin) initF.asrama = a.AsramaAdmin
    setF(initF)
    loadOptions(initF.asrama, '', a)
    load(a, initF)
  }, [])

  useEffect(() => { if (admin.AsramaAdmin || admin.LevelAdmin) loadOptions(f.asrama, f.tingkat, admin) }, [f.asrama, f.tingkat])

  function reset() {
    const nf = { asrama: lockedAsrama || '', admin: '', tingkat: '', kelas: '', kamar: '', id: '', asal: '', tipe: '', tglAwal: '', tglAkhir: '' }
    setF(nf); setShowAdv(false); setTimeout(() => load(admin, nf), 50)
  }

  function exportExcel() {
    const data = rows.map(r => ({ NoTransaksi: r.NoTransaksi, Tanggal: r.TanggalTransaksiDate ? new Date(r.TanggalTransaksiDate).toLocaleDateString('id-ID') : '', ID: r.ID, Nama: r.Nama, Tingkat: r.Tingkat, Kelas: r.Kelas, Asrama: r.Asrama, Kamar: r.Kamar, Asal: r.Asal, Tipe: r.TipeKasus, KodeKasus: r.KodeKasus, NamaKasus: r.NamaKasus, Deskripsi: r.DeskripsiKasus, Admin: r.NamaAdmin }))
    const ws = XLSX.utils.json_to_sheet(data)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Pelanggaran')
    XLSX.writeFile(wb, `Daftar_Pelanggaran_${new Date().toISOString().slice(0, 10)}.xlsx`)
  }

  function exportPDF() {
    const doc = new jsPDF({ orientation: 'landscape' })
    doc.setFontSize(14); doc.text('Daftar Pelanggaran Pelajar - Pelayanan Asrama', 14, 14); doc.setFontSize(9); doc.text(`Total: ${rows.length} data`, 14, 21)
    autoTable(doc, { startY: 26, head: [['No Transaksi', 'Tanggal', 'ID / Nama', 'Tingkat/Kelas', 'Asrama/Kamar', 'Asal', 'Kasus', 'Admin']], body: rows.map(r => [r.NoTransaksi, r.TanggalTransaksiDate ? new Date(r.TanggalTransaksiDate).toLocaleDateString('id-ID') : '', `${r.ID}\n${r.Nama}`, `${r.Tingkat} / ${r.Kelas}`, `${r.Asrama} / ${r.Kamar}`, r.Asal || '', `${r.TipeKasus} ${r.KodeKasus} - ${r.NamaKasus}\n${r.DeskripsiKasus || ''}`, r.NamaAdmin || '']), styles: { fontSize: 7 }, headStyles: { fillColor: [15, 42, 74] } })
    doc.save(`Daftar_Pelanggaran_${new Date().toISOString().slice(0, 10)}.pdf`)
  }

  async function hapus(no: string) { if (!confirm(`Hapus ${no}?`)) return; await fetch(`${API}/api/pelanggaran/${encodeURIComponent(no)}`, { method: 'DELETE' }); load(admin, f) }

  const sel = (label: string, k: string, arr: string[], disabled = false, ph?: string) => (
    <div className="form-group">
      <label>{label} {disabled ? '(Terkunci)' : ''}</label>
      <select className="form-select" value={(f as any)[k]} onChange={(e) => set(k, e.target.value)} disabled={disabled} style={disabled ? { background: '#F3F4F6' } : {}}>
        <option value="">{ph || 'Semua'}</option>
        {arr.map(v => <option key={v} value={v}>{v}</option>)}
      </select>
    </div>
  )

  const active = Object.entries(f).filter(([_, v]) => v !== '')
  const labelMap: any = { asrama: 'Asrama', admin: 'Admin', tingkat: 'Tingkat', kelas: 'Kelas', kamar: 'Kamar', id: 'ID', asal: 'Asal', tipe: 'Tipe', tglAwal: 'Dari', tglAkhir: 'Sampai' }

  return (
    <div>
      <h1 className="page-title">Daftar Pelanggaran</h1>
      <p className="page-subtitle">Filter bertingkat, dikunci sesuai login: {admin.NamaAdmin ? `${admin.NamaAdmin} - ${admin.AsramaAdmin}` : ''}</p>

      <div className="card form-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 style={{ margin: 0 }}>Filter</h3>
          <span style={{ fontSize: 12, background: '#E6F2F2', color: '#0F4A4A', padding: '4px 10px', borderRadius: 20 }}>{active.length} filter aktif {lockedAsrama ? `• Asrama dikunci ke ${lockedAsrama}` : ''}</span>
        </div>

        <div className="form-grid">
          {sel('Asrama', 'asrama', opt.asrama, !!lockedAsrama)}
          {sel('Tipe Kasus', 'tipe', opt.tipe)}
          <div className="form-group"><label>Tanggal Awal</label><input type="date" className="form-input" value={f.tglAwal} onChange={(e) => set('tglAwal', e.target.value)} /></div>
          <div className="form-group"><label>Tanggal Akhir</label><input type="date" className="form-input" value={f.tglAkhir} onChange={(e) => set('tglAkhir', e.target.value)} /></div>
        </div>

        {showAdv && (
          <div style={{ marginTop: 16, borderTop: '1px solid #E5E7EB', paddingTop: 14 }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: '#0F2A4A', letterSpacing: 0.5, margin: '0 0 10px' }}>LOKASI & KELAS</p>
            <div className="form-grid">
              {sel('Tingkat', 'tingkat', opt.tingkat)}
              {sel('Kelas', 'kelas', opt.kelas, false, f.tingkat ? 'Pilih kelas' : 'Pilih Tingkat dulu')}
              {sel('Kamar', 'kamar', opt.kamar, false, lockedAsrama ? 'Pilih kamar' : 'Pilih Asrama dulu')}
            </div>
            <p style={{ fontSize: 12, fontWeight: 700, color: '#0F2A4A', letterSpacing: 0.5, margin: '16px 0 10px' }}>IDENTITAS & PETUGAS</p>
            <div className="form-grid">
              <div className="form-group"><label>ID / No Induk</label><input className="form-input" value={f.id} onChange={(e) => set('id', e.target.value)} placeholder="Contoh: D20260058" /></div>
              <div className="form-group"><label>Asal</label><input className="form-input" value={f.asal} onChange={(e) => set('asal', e.target.value)} placeholder="Contoh: Jakarta" /></div>
              {sel('Admin', 'admin', opt.admin)}
            </div>
          </div>
        )}

        {active.length > 0 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
            {active.map(([k, v]) => (
              <button key={k} onClick={() => { if (k === 'asrama' && lockedAsrama) return; set(k, '') }} style={{ fontSize: 12, border: '1px solid #CBD5E1', background: '#fff', padding: '4px 10px', borderRadius: 20, cursor: 'pointer' }}>{labelMap[k]}: <b>{v}</b> {k === 'asrama' && lockedAsrama ? '(Kunci)' : '✕'}</button>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
          <button className="btn btn-navy" onClick={() => load(admin, f)} disabled={loading}>{loading ? 'Memuat...' : 'Tampilkan'}</button>
          <button className="btn btn-outline" onClick={() => setShowAdv(!showAdv)}>{showAdv ? 'Sembunyikan Filter Lengkap ▲' : 'Filter Lengkap ▼'}</button>
          <button className="btn btn-outline" onClick={reset}>Reset</button>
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