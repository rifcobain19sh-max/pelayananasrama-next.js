'use client'
import { useEffect, useState } from 'react'
import ExcelJS from 'exceljs'
import { saveAs } from 'file-saver'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

const API = process.env.NEXT_PUBLIC_API_URL || ''

type Row = {
  NoTransaksi: string; TanggalTransaksiDate: string; ID: string; Nama: string;
  Tingkat: string; Kelas: string; Asrama: string; Kamar: string; Asal: string;
  KodeKasus: string; NamaKasus: string; DeskripsiKasus: string; TipeKasus: string; NamaAdmin: string;
  CatatanPelanggaran?: string; FotoPelanggaran?: string | null; url_foto?: string | null
}

function hariIni() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`; // 2026-12-16
}
function fmtDisplay(iso: string) {
  if (!iso) return '';
  const p = iso.split('-');
  if (p.length !== 3) return iso;
  return `${p[2]}/${p[1]}/${p[0]}`; // 2026-12-16 -> 16/12/2026
}

function InputTanggal({ value, onChange }: { value: string; onChange: (iso: string) => void }) {
  const [teks, setTeks] = useState(fmtDisplay(value));

  useEffect(() => { setTeks(fmtDisplay(value)); }, [value]);

  function handleTeks(v: string) {
    const digits = v.replace(/\D/g, '').slice(0, 8);
    let formatted = digits;
    if (digits.length > 2) formatted = digits.slice(0, 2) + '/' + digits.slice(2);
    if (digits.length > 4) formatted = digits.slice(0, 2) + '/' + digits.slice(2, 4) + '/' + digits.slice(4);
    setTeks(formatted);

    if (digits.length === 8) {
      const dd = digits.slice(0, 2);
      const mm = digits.slice(2, 4);
      const yyyy = digits.slice(4, 8);
      if (Number(dd) >= 1 && Number(dd) <= 31 && Number(mm) >= 1 && Number(mm) <= 12) {
        onChange(`${yyyy}-${mm}-${dd}`);
      }
    }
    if (digits.length === 0) onChange('');
  }

  return (
    <div className="relative">
      <input
        type="text"
        inputMode="numeric"
        placeholder="dd/mm/yyyy"
        value={teks}
        onChange={e => handleTeks(e.target.value)}
        className="form-input"
        style={{ paddingRight: 34 }}
      />
      <span className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-base">📅</span>
      <input
        type="date"
        value={value}
        onChange={e => {
          onChange(e.target.value);
          setTeks(fmtDisplay(e.target.value));
        }}
        className="absolute right-0 top-0 h-full w-10 opacity-0 cursor-pointer"
      />
    </div>
  );
}

function tipeDariKode(kode: string) {
  if (kode.startsWith('KSR')) return 'Ringan'
  if (kode.startsWith('KSS')) return 'Sedang'
  if (kode.startsWith('KSB')) return 'Berat'
  return ''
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
   const [f, setF] = useState({ asrama: '', admin: '', tingkat: '', kelas: '', kamar: '', id: '', asal: '', tipe: '', tglAwal: hariIni(), tglAkhir: hariIni() })
  const [opt, setOpt] = useState<any>({ asrama: [], admin: [], tingkat: [], kelas: [], kamar: [], asal: [], tipe: [] })
  const [rows, setRows] = useState<Row[]>([])
  const tampilRows = rows.filter((r) => {
    if (f.asrama && r.Asrama !== f.asrama) return false
    if (f.tipe) {
      const prefix = f.tipe === 'Ringan' ? 'KSR' : f.tipe === 'Sedang' ? 'KSS' : 'KSB'
      if (!String(r.KodeKasus || '').startsWith(prefix)) return false
    }
    if (f.tingkat && r.Tingkat !== f.tingkat) return false
    if (f.kelas && r.Kelas !== f.kelas) return false
    if (f.kamar && String(r.Kamar) !== String(f.kamar)) return false
    if (f.id && !String(r.ID || '').toLowerCase().includes(f.id.toLowerCase())) return false
    if (f.asal && !String(r.Asal || '').toLowerCase().includes(f.asal.toLowerCase())) return false
    if (f.admin && r.NamaAdmin !== f.admin) return false
    if (f.tglAwal && r.TanggalTransaksiDate && new Date(r.TanggalTransaksiDate) < new Date(f.tglAwal)) return false
    if (f.tglAkhir && r.TanggalTransaksiDate && new Date(r.TanggalTransaksiDate) > new Date(f.tglAkhir + 'T23:59:59')) return false
    return true
  })
  const [loading, setLoading] = useState(false)
  const [showAdv, setShowAdv] = useState(false)
  const [hapusTarget, setHapusTarget] = useState<Row | null>(null)
  const [menghapus, setMenghapus] = useState(false)
  const [pesan, setPesan] = useState('')

  const isCreator = (admin.LevelAdmin || '').toUpperCase() === 'CREATOR'
  const bolehHapus = ['CREATOR', 'SUPERVISOR', 'ADMINISTRATOR'].includes((admin.LevelAdmin || '').toUpperCase())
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
      let list = Array.isArray(d) ? d : []
      if (ff.tipe) {
        const prefix = ff.tipe === 'Ringan' ? 'KSR' : ff.tipe === 'Sedang' ? 'KSS' : ff.tipe === 'Berat' ? 'KSB' : ''
        if (prefix) list = list.filter((row: any) => String(row.KodeKasus || '').startsWith(prefix))
      }
      setRows(list)
    } catch { setRows([]) } finally { setLoading(false) }
  }

  useEffect(() => {
    const a = getAdmin()
    const kodeAdmin = (a as any).KodeAdmin || ''
    if (!kodeAdmin) {
      window.location.replace('/pelanggaran/input')
      return
    }
    // Guard DB-driven: cek TRX_KESISWAAN_DAFTAR dari /api/menu
    fetch(`${API}/api/menu?kodeAdmin=${encodeURIComponent(kodeAdmin)}`)
      .then((r) => r.json())
      .then((menus) => {
        const codes = Array.isArray(menus) ? menus.map((m: any) => m.KodeMenu) : []
        if (!codes.includes('TRX_KESISWAAN_DAFTAR')) {
          const first = Array.isArray(menus) && menus[0] ? menus[0].Route : '/pelanggaran/input'
          window.location.replace(first)
          return
        }
        setAdmin(a)
               const initF = { asrama: '', admin: '', tingkat: '', kelas: '', kamar: '', id: '', asal: '', tipe: '', tglAwal: hariIni(), tglAkhir: hariIni() }
        if ((a.LevelAdmin || '').toUpperCase() !== 'CREATOR' && a.AsramaAdmin) initF.asrama = a.AsramaAdmin
        setF(initF)
        loadOptions(initF.asrama, '', a)
        load(a, initF)
      })
      .catch(() => {
        window.location.replace('/pelanggaran/input')
      })
  }, [])

  useEffect(() => { if (admin.AsramaAdmin || admin.LevelAdmin) loadOptions(f.asrama, f.tingkat, admin) }, [f.asrama, f.tingkat])

  function reset() {
    const nf = { asrama: lockedAsrama || '', admin: '', tingkat: '', kelas: '', kamar: '', id: '', asal: '', tipe: '', tglAwal: hariIni(), tglAkhir: hariIni() }
    setF(nf); setShowAdv(false); setTimeout(() => load(admin, nf), 50)
  }

  async function exportExcel() {
    const total = tampilRows.length
    const ringan = tampilRows.filter(r => String(r.KodeKasus || '').startsWith('KSR')).length
    const sedang = tampilRows.filter(r => String(r.KodeKasus || '').startsWith('KSS')).length
    const berat = tampilRows.filter(r => String(r.KodeKasus || '').startsWith('KSB')).length
    const aktif: string[] = []
    if (f.asrama) aktif.push(`Asrama: ${f.asrama}`)
    if (f.tipe) aktif.push(`Tipe: ${f.tipe}`)
    if (f.tingkat) aktif.push(`Tingkat: ${f.tingkat}`)
    if (f.kelas) aktif.push(`Kelas: ${f.kelas}`)
    if (f.kamar) aktif.push(`Kamar: ${f.kamar}`)
    if (f.admin) aktif.push(`Admin: ${f.admin}`)
    if (f.id) aktif.push(`ID: ${f.id}`)
    if (f.asal) aktif.push(`Asal: ${f.asal}`)
        if (f.tglAwal || f.tglAkhir) aktif.push(`Tanggal: ${fmtDisplay(f.tglAwal) || '-'} s/d ${fmtDisplay(f.tglAkhir) || '-'}`)
    const filterText = aktif.length ? aktif.join(' | ') : 'Semua data (tanpa filter)'

    const wb = new ExcelJS.Workbook()
    const ws = wb.addWorksheet('Catatan Pelajar')
    ws.columns = [
      { width: 24 }, { width: 13 }, { width: 13 }, { width: 26 }, { width: 16 },
      { width: 20 }, { width: 15 }, { width: 34 }, { width: 46 }, { width: 24 },
    ]

    ws.mergeCells('A1:J1')
    const c1 = ws.getCell('A1'); c1.value = 'APLIKASI PELAYANAN ASRAMA'; c1.font = { size: 16, bold: true, color: { argb: 'FF0F2A4A' } }
    ws.mergeCells('A2:J2')
    const c2 = ws.getCell('A2'); c2.value = 'Daftar Catatan Pelajar'; c2.font = { size: 12, bold: true, color: { argb: 'FF0F766E' } }
    ws.mergeCells('A3:J3')
    const c3 = ws.getCell('A3'); c3.value = `${filterText} | Diexport oleh: ${admin.NamaAdmin || '-'} | ${new Date().toLocaleString('id-ID')}`; c3.font = { size: 9, color: { argb: 'FF6B7280' } }

    ws.mergeCells('A5:B5'); ws.getCell('A5').value = `TOTAL: ${total}`
    ws.mergeCells('C5:D5'); ws.getCell('C5').value = `RINGAN: ${ringan}`
    ws.mergeCells('E5:F5'); ws.getCell('E5').value = `SEDANG: ${sedang}`
    ws.mergeCells('G5:H5'); ws.getCell('G5').value = `BERAT: ${berat}`
    ;['A5', 'C5', 'E5', 'G5'].forEach((cell, i) => {
      const c = ws.getCell(cell)
      c.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } }
      c.alignment = { horizontal: 'center', vertical: 'middle' }
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ['FF0F2A4A', 'FF16A34A', 'FFD97706', 'FFDC2626'][i] } }
    })
    ws.getRow(5).height = 22

    const headers = ['No Transaksi', 'Tanggal', 'ID', 'Nama', 'Tingkat / Kelas', 'Asrama / Kamar', 'Asal', 'Kasus', 'Deskripsi', 'Admin']
    const headerRow = ws.getRow(7)
    headers.forEach((h, i) => {
      const c = headerRow.getCell(i + 1)
      c.value = h; c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F2A4A' } }
      c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
    })
    headerRow.height = 28

    tampilRows.forEach((r, idx) => {
      const row = ws.getRow(8 + idx)
      const vals = [
        r.NoTransaksi,
        r.TanggalTransaksiDate ? new Date(r.TanggalTransaksiDate).toLocaleDateString('id-ID') : '',
        r.ID, r.Nama, `${r.Tingkat} / ${r.Kelas}`, `${r.Asrama} / ${r.Kamar}`, r.Asal || '',
        `${tipeDariKode(r.KodeKasus)} ${r.KodeKasus} - ${r.NamaKasus}`, r.DeskripsiKasus || '', r.NamaAdmin || '',
      ]
      vals.forEach((v, i) => {
        const c = row.getCell(i + 1)
        c.value = v; c.font = { size: 9 }; c.alignment = { vertical: 'middle', wrapText: true }
        if (idx % 2 === 1) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } }
      })
      row.height = 20
    })

    ws.autoFilter = { from: 'A7', to: 'J7' }
    ws.views = [{ state: 'frozen', ySplit: 7 }]
     ws.pageSetup = { orientation: 'landscape', fitToPage: true, paperSize: 9 }

    const buf = await wb.xlsx.writeBuffer()
    saveAs(new Blob([buf]), `Daftar_Catatan_Pelajar_${new Date().toISOString().slice(0, 10)}.xlsx`)
  }

  function exportPDF() {
    const total = tampilRows.length
    const ringan = tampilRows.filter(r => String(r.KodeKasus || '').startsWith('KSR')).length
    const sedang = tampilRows.filter(r => String(r.KodeKasus || '').startsWith('KSS')).length
    const berat = tampilRows.filter(r => String(r.KodeKasus || '').startsWith('KSB')).length
    const aktif: string[] = []
    if (f.asrama) aktif.push(`Asrama: ${f.asrama}`)
    if (f.tipe) aktif.push(`Tipe: ${f.tipe}`)
    if (f.tingkat) aktif.push(`Tingkat: ${f.tingkat}`)
    if (f.kelas) aktif.push(`Kelas: ${f.kelas}`)
    if (f.kamar) aktif.push(`Kamar: ${f.kamar}`)
    if (f.admin) aktif.push(`Admin: ${f.admin}`)
    if (f.id) aktif.push(`ID: ${f.id}`)
    if (f.asal) aktif.push(`Asal: ${f.asal}`)
        if (f.tglAwal || f.tglAkhir) aktif.push(`Tanggal: ${fmtDisplay(f.tglAwal) || '-'} s/d ${fmtDisplay(f.tglAkhir) || '-'}`)
    const filterText = aktif.length ? aktif.join(' | ') : 'Semua data (tanpa filter)'

    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
    doc.setFillColor(15, 42, 74); doc.rect(0, 0, 297, 22, 'F')
    doc.setTextColor(255, 255, 255); doc.setFontSize(14); doc.setFont('helvetica', 'bold')
    doc.text('APLIKASI PELAYANAN ASRAMA', 14, 9)
    doc.setFontSize(10); doc.setFont('helvetica', 'normal')
    doc.text('Daftar Catatan Pelajar', 14, 16)
    doc.setTextColor(80, 80, 80); doc.setFontSize(8)
    doc.text(filterText, 14, 27)
    doc.text(`Diexport oleh: ${admin.NamaAdmin || '-'} | ${new Date().toLocaleString('id-ID')} | Total: ${total} data`, 14, 31)

    doc.setFillColor(15, 42, 74); doc.roundedRect(14, 34, 60, 10, 1, 1, 'F')
    doc.setFillColor(22, 163, 74); doc.roundedRect(78, 34, 60, 10, 1, 1, 'F')
    doc.setFillColor(217, 119, 6); doc.roundedRect(142, 34, 60, 10, 1, 1, 'F')
    doc.setFillColor(220, 38, 38); doc.roundedRect(206, 34, 60, 10, 1, 1, 'F')
    doc.setTextColor(255, 255, 255); doc.setFontSize(9); doc.setFont('helvetica', 'bold')
    doc.text(`TOTAL: ${total}`, 18, 40.5)
    doc.text(`RINGAN: ${ringan}`, 82, 40.5)
    doc.text(`SEDANG: ${sedang}`, 146, 40.5)
    doc.text(`BERAT: ${berat}`, 210, 40.5)

    autoTable(doc, {
      startY: 48,
      head: [['No Transaksi', 'Tanggal', 'ID / Nama', 'Tingkat / Kelas', 'Asrama / Kamar', 'Asal', 'Kasus', 'Admin']],
       body: tampilRows.map(r => [r.NoTransaksi, r.TanggalTransaksiDate ? new Date(r.TanggalTransaksiDate).toLocaleDateString('id-ID') : '', `${r.ID}\n${r.Nama}`, `${r.Tingkat} / ${r.Kelas}`, `${r.Asrama} / ${r.Kamar}`, r.Asal || '', `${tipeDariKode(r.KodeKasus)} ${r.KodeKasus} - ${r.NamaKasus}\n${r.DeskripsiKasus || ''}`, r.NamaAdmin || '']),
      headStyles: { fillColor: [15, 42, 74], textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 7.5 },
      alternateRowStyles: { fillColor: [241, 245, 249] },
      columnStyles: { 0: { cellWidth: 32 }, 2: { cellWidth: 42 }, 6: { cellWidth: 68 } },
      didDrawPage: (data) => {
        doc.setFontSize(7); doc.setTextColor(120, 120, 120)
        doc.text(`Dicetak dari Aplikasi Pelayanan Asrama - ${new Date().toLocaleString('id-ID')}`, 14, 205)
        doc.text(`Halaman ${data.pageNumber} dari ${doc.getNumberOfPages()}`, 260, 205)
      },
    })

    const y = (doc as any).lastAutoTable.finalY + 10
    doc.setTextColor(0, 0, 0); doc.setFontSize(9)
    doc.text('Mengetahui,', 14, y)
   doc.text('Admin Catatan Pelajar,', 200, y)
    doc.text('(...........................)', 14, y + 18)
    doc.text(`(${admin.NamaAdmin || ''})`, 200, y + 18)

    doc.save(`Daftar_Catatan_Pelajar_${new Date().toISOString().slice(0, 10)}.pdf`)
  }

  async function hapus() {
    if (!hapusTarget || menghapus || !bolehHapus) return
    setMenghapus(true)
    try {
      const r = await fetch(`${API}/api/pelanggaran/${encodeURIComponent(hapusTarget.NoTransaksi)}`, { method: 'DELETE' })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) { setHapusTarget(null); setPesan(j.error || 'Gagal hapus data'); return }
      if (!j.deleted) { setHapusTarget(null); setPesan('Data tidak ditemukan, mungkin sudah terhapus.'); load(admin, f); return }
      setPesan(`Berhasil hapus ${hapusTarget.NoTransaksi}.`)
      setHapusTarget(null)
      load(admin, f)
    } catch { setHapusTarget(null); setPesan('Gagal hapus, cek koneksi API') }
    finally { setMenghapus(false) }
  }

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
    <h1 className="page-title">Daftar Catatan Pelajar</h1>
    {pesan && <div className="bg-yellow-100 border border-yellow-400 p-3 rounded text-sm" style={{ marginBottom: 14 }}>{pesan}</div>}
      
      <div className="card form-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3 style={{ margin: 0 }}>Filter</h3>
          <span style={{ fontSize: 12, background: '#E6F2F2', color: '#0F4A4A', padding: '4px 10px', borderRadius: 20 }}>{active.length} filter aktif {lockedAsrama ? `• Asrama dikunci ke ${lockedAsrama}` : ''}</span>
        </div>

        <div className="form-grid">
          {sel('Asrama', 'asrama', opt.asrama, !!lockedAsrama)}
          {sel('Tipe Kasus', 'tipe', opt.tipe)}
          <div className="form-group"><label>Tanggal Awal</label><InputTanggal value={f.tglAwal} onChange={(v) => set('tglAwal', v)} /></div>
          <div className="form-group"><label>Tanggal Akhir</label><InputTanggal value={f.tglAkhir} onChange={(v) => set('tglAkhir', v)} /></div>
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
              <button key={k} onClick={() => { if (k === 'asrama' && lockedAsrama) return; set(k, '') }} style={{ fontSize: 12, border: '1px solid #CBD5E1', background: '#fff', padding: '4px 10px', borderRadius: 20, cursor: 'pointer' }}>{labelMap[k]}: <b>{k === 'tglAwal' || k === 'tglAkhir' ? fmtDisplay(String(v)) : v}</b> {k === 'asrama' && lockedAsrama ? '(Kunci)' : '✕'}</button>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
          <button className="btn btn-navy" onClick={() => load(admin, f)} disabled={loading}>{loading ? 'Memuat...' : 'Tampilkan'}</button>
          <button className="btn btn-outline" onClick={() => setShowAdv(!showAdv)}>{showAdv ? 'Sembunyikan Filter Lengkap ▲' : 'Filter Lengkap ▼'}</button>
          <button className="btn btn-outline" onClick={reset}>Reset</button>
          <button className="btn btn-teal" onClick={exportExcel} disabled={!tampilRows.length}>Export Excel ({tampilRows.length})</button>
          <button className="btn btn-navy" onClick={exportPDF} disabled={!tampilRows.length}>Export PDF ({tampilRows.length})</button>
        </div>
      </div>

      <div className="card form-card">
        <h3 style={{ margin: '0 0 14px' }}>Hasil: {tampilRows.length} data</h3>
        {tampilRows.length === 0 ? <div className="empty">Tidak ada data sesuai filter.</div> : (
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
                  <th className="md:sticky md:right-0 md:z-20 md:shadow-[-8px_0_12px_-8px_rgba(0,0,0,0.35)]"></th>
                </tr>
              </thead>
              <tbody>
                   {tampilRows.map((r, idx) => (
                  <tr key={`${r.NoTransaksi}-${r.KodeKasus}-${idx}`} className="group">
                    <td><b>{r.NoTransaksi}</b></td>
                    <td>
                      {r.TanggalTransaksiDate
                        ? new Date(r.TanggalTransaksiDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
                        : ''}
                    </td>

                    {/* IDENTITAS PELAJAR + FOTO PELAJAR DALAM SATU KOLOM — SAMA KAYAK INPUT CARD 4 */}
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

                    <td>{r.NamaAdmin}</td>
                    <td className="md:sticky md:right-0 md:z-[5] md:bg-white group-hover:bg-gray-50 md:shadow-[-8px_0_12px_-8px_rgba(15,23,42,0.25)]">
                      {bolehHapus && (
                        <button className="btn-danger" onClick={() => { setPesan(''); setHapusTarget(r) }}>Hapus</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {hapusTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={() => { if (!menghapus) setHapusTarget(null) }}>
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-5 space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-red-100 flex items-center justify-center text-xl shrink-0">🗑️</div>
              <div>
                <h2 className="font-bold text-lg leading-tight">Hapus Catatan Pelajar?</h2>
                <p className="text-sm text-gray-500">Data berikut akan dihapus permanen.</p>
              </div>
            </div>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm space-y-1">
              <p className="font-mono text-xs text-gray-500">{hapusTarget.NoTransaksi}</p>
              <p><b>{hapusTarget.Nama}</b> <span className="text-gray-500">({hapusTarget.ID})</span></p>
              <p>{hapusTarget.NamaKasus} <span className="text-gray-500">({hapusTarget.KodeKasus})</span></p>
              <p className="text-gray-500">
                {hapusTarget.TanggalTransaksiDate
                  ? new Date(hapusTarget.TanggalTransaksiDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
                  : '-'}
                {' • '}{hapusTarget.Kelas} • Kamar {hapusTarget.Kamar} {hapusTarget.Asrama}
              </p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setHapusTarget(null)} disabled={menghapus} className="flex-1 bg-gray-200 hover:bg-gray-300 px-4 py-2 rounded-lg disabled:opacity-50">Batal</button>
              <button onClick={hapus} disabled={menghapus} className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg disabled:opacity-50">{menghapus ? 'Menghapus...' : 'Ya, Hapus'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}