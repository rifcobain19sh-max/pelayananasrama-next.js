'use client'

import { useCallback, useEffect, useState } from 'react'
import { getAdmin } from '@/lib/auth'
import { useAksesMenu } from '@/lib/akses'
import Toast, { type ToastData } from '@/components/Toast'
import KonfirmasiHapus from '@/components/KonfirmasiHapus'

const API = process.env.NEXT_PUBLIC_API_URL || ''

type AdminRow = {
  KodeAdmin: string
  NamaAdmin: string
  LevelAdmin: string
  AsramaAdmin: string
  IdGR?: string | null
  IdMBT?: string | null
  IdGSB?: string | null
  NoWA?: string | null
  PinACC?: string | null
  FileTTD?: string | null
}

const LEVEL_OPTIONS = ['Creator', 'Supervisor', 'Administrator', 'Operator', 'Piket', 'Kontributor']
function getAllowedLevels(levelLogin: string) {
  const u = (levelLogin || '').toUpperCase();
  if (u === 'CREATOR') return LEVEL_OPTIONS;
  if (u === 'SUPERVISOR') return LEVEL_OPTIONS.filter((l) => ['Administrator', 'Operator', 'Piket', 'Kontributor'].includes(l));
  if (u === 'ADMINISTRATOR') return LEVEL_OPTIONS.filter((l) => ['Operator', 'Piket', 'Kontributor'].includes(l));
    if (u === 'OPERATOR') return LEVEL_OPTIONS.filter((l) => ['Piket', 'Kontributor'].includes(l));
  if (u === 'PIKET') return LEVEL_OPTIONS.filter((l) => ['Kontributor'].includes(l));
  return [];
}
const ASRAMA_OPTIONS = ['Persahabatan', 'Al Madani', 'Al Musthafa', 'Al Fajr', 'Al Nur']

function idGuru(row: AdminRow) {
  return [
    row.IdGR && `GR ${row.IdGR}`,
    row.IdMBT && `MBT ${row.IdMBT}`,
    row.IdGSB && `GSB ${row.IdGSB}`,
  ]
    .filter(Boolean)
    .join(' • ')
}

export default function AksesUser() {
  const [list, setList] = useState<AdminRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterAsrama, setFilterAsrama] = useState('Semua')
  const [levelLogin, setLevelLogin] = useState('')
  const [asramaLogin, setAsramaLogin] = useState('')
  const [kodeLogin, setKodeLogin] = useState('')

  const [showModal, setShowModal] = useState(false)
  const [isEdit, setIsEdit] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    kodeAdmin: '',
    namaAdmin: '',
    passwordAdmin: '',
    levelAdmin: 'Administrator',
    asramaAdmin: 'Persahabatan',
    idGR: '',
    idMBT: '',
    idGSB: '',
    noWA: '',
    pinACC: '',
    fileTTD: '',
  })
  const [aksesUser, setAksesUser] = useState<AdminRow | null>(null)
  const [aksesList, setAksesList] = useState<any[]>([])
  const [showAkses, setShowAkses] = useState(false)
  const [savingAkses, setSavingAkses] = useState(false)
const allowedLevels = getAllowedLevels(levelLogin);
  const isCreator = (levelLogin || '').trim().toUpperCase() === 'CREATOR';
  const aksesHalaman = useAksesMenu('MASTER_ADMIN');
  const canAccess = aksesHalaman === 'boleh';
  const [toast, setToast] = useState<ToastData | null>(null)
  const [targetHapus, setTargetHapus] = useState<AdminRow | null>(null)
  const [menghapus, setMenghapus] = useState(false)
  const [exporting, setExporting] = useState(false)
  const tutupToast = useCallback(() => setToast(null), [])
  function tampilToast(pesan: string, tipe: 'sukses' | 'error' = 'sukses') {
    setToast({ id: Date.now(), tipe, pesan })
  }

  useEffect(() => {
    const a: any = getAdmin()
    if (a) { setLevelLogin(a.LevelAdmin); setAsramaLogin(a.AsramaAdmin); setKodeLogin(a.KodeAdmin || a.Username || '') }
  }, [])

  async function load() {
    if (!levelLogin || !kodeLogin || !canAccess) return
    setLoading(true)
    try {
      const qs = new URLSearchParams()
      qs.set('kodeReq', kodeLogin)
      qs.set('level', levelLogin)
      if ((levelLogin || '').toUpperCase() !== 'CREATOR' && asramaLogin && asramaLogin !== 'Semua') {
        qs.set('asramaAdmin', asramaLogin)
      }
      const r = await fetch(`${API}/api/admin/list?${qs.toString()}`)
      const d = await r.json()
      setList(Array.isArray(d) ? d : d.data || [])
    } catch { setList([]) }
    setLoading(false)
  }
  useEffect(() => { load() }, [levelLogin, asramaLogin, kodeLogin, canAccess])

  async function exportExcel() {
    if (!isCreator || exporting) return
    setExporting(true)
    try {
      const r = await fetch(`${API}/api/admin/export-data?kodeReq=${encodeURIComponent(kodeLogin)}`)
      const d = await r.json()
      if (!r.ok) throw new Error(d.message || d.error || 'Gagal mengambil data export')

      const adminRows: any[] = Array.isArray(d.admin) ? d.admin : []
      const menuRows: any[] = Array.isArray(d.menu) ? d.menu : []
      const aksesRows: any[] = Array.isArray(d.akses) ? d.akses : []

      const ExcelJS = (await import('exceljs')).default
      const wb: any = new ExcelJS.Workbook()
      wb.creator = 'Pelayanan Asrama'
      wb.created = new Date()

      function rapikanHeader(sheet: any) {
        sheet.getRow(1).height = 32
        sheet.getRow(1).eachCell((cell: any) => {
          cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B2A4A' } }
          cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
        })
        sheet.views = [{ state: 'frozen', ySplit: 1 }]
        sheet.autoFilter = {
          from: { row: 1, column: 1 },
          to: { row: 1, column: sheet.columnCount },
        }
      }

      function hurufKolom(n: number) {
        let s = ''
        while (n > 0) {
          const sisa = (n - 1) % 26
          s = String.fromCharCode(65 + sisa) + s
          n = Math.floor((n - 1) / 26)
        }
        return s
      }

      // ===== Sheet Admin =====
      const sheetAdmin = wb.addWorksheet('Admin')
      sheetAdmin.properties.tabColor = { argb: 'FF0B2A4A' }
      sheetAdmin.columns = [
        { header: 'KodeAdmin', key: 'KodeAdmin', width: 18 },
        { header: 'NamaAdmin', key: 'NamaAdmin', width: 34 },
        { header: 'LevelAdmin', key: 'LevelAdmin', width: 17 },
        { header: 'AsramaAdmin', key: 'AsramaAdmin', width: 17 },
        { header: 'IdGR', key: 'IdGR', width: 15 },
        { header: 'IdMBT', key: 'IdMBT', width: 15 },
        { header: 'IdGSB', key: 'IdGSB', width: 15 },
        { header: 'NoWA', key: 'NoWA', width: 19 },
        { header: 'PasswordBaru', key: 'PasswordBaru', width: 17 },
        { header: 'PinACCBaru', key: 'PinACCBaru', width: 15 },
        { header: 'FileTTD', key: 'FileTTD', width: 26 },
      ]
      sheetAdmin.addRows(adminRows.map((a) => ({
        KodeAdmin: a.KodeAdmin || '',
        NamaAdmin: a.NamaAdmin || '',
        LevelAdmin: a.LevelAdmin || '',
        AsramaAdmin: a.AsramaAdmin || '',
        IdGR: a.IdGR || '',
        IdMBT: a.IdMBT || '',
        IdGSB: a.IdGSB || '',
        NoWA: a.NoWA || '',
        PasswordBaru: '',
        PinACCBaru: '',
        FileTTD: a.FileTTD || '',
      })))
      ;['KodeAdmin', 'IdGR', 'IdMBT', 'IdGSB', 'NoWA', 'PasswordBaru', 'PinACCBaru'].forEach((k) => {
        sheetAdmin.getColumn(k).numFmt = '@'
      })
      for (let i = 2; i <= adminRows.length + 201; i++) {
        sheetAdmin.getCell(`C${i}`).dataValidation = {
          type: 'list', allowBlank: true,
          formulae: [`"${LEVEL_OPTIONS.join(',')}"`],
        }
        sheetAdmin.getCell(`D${i}`).dataValidation = {
          type: 'list', allowBlank: true,
          formulae: [`"${[...ASRAMA_OPTIONS, 'Semua'].join(',')}"`],
        }
      }
      rapikanHeader(sheetAdmin)

      // ===== Sheet Akses_Menu =====
      const aksesMap = new Map<string, number>()
      aksesRows.forEach((a) => {
        aksesMap.set(`${String(a.KodeAdmin || '').toLowerCase()}|${a.KodeMenu}`, Number(a.Boleh) ? 1 : 0)
      })
      const sheetAkses = wb.addWorksheet('Akses_Menu')
      sheetAkses.properties.tabColor = { argb: 'FF15803D' }
      sheetAkses.columns = [
        { header: 'KodeAdmin', key: 'KodeAdmin', width: 18 },
        ...menuRows.map((m) => ({ header: m.KodeMenu, key: m.KodeMenu, width: 13 })),
      ]
      sheetAkses.addRows(adminRows.map((a) => {
        const row: any = { KodeAdmin: a.KodeAdmin || '' }
        menuRows.forEach((m) => {
          row[m.KodeMenu] = aksesMap.get(`${String(a.KodeAdmin || '').toLowerCase()}|${m.KodeMenu}`) || 0
        })
        return row
      }))
      sheetAkses.getColumn('KodeAdmin').numFmt = '@'
      menuRows.forEach((m) => {
        const col = sheetAkses.getColumn(m.KodeMenu)
        col.numFmt = '0'
        col.alignment = { horizontal: 'center' }
      })
      for (let r = 2; r <= adminRows.length + 1; r++) {
        for (let c = 2; c <= menuRows.length + 1; c++) {
          sheetAkses.getCell(r, c).dataValidation = {
            type: 'whole', operator: 'between', allowBlank: true, formulae: [0, 1],
            showErrorMessage: true,
            errorTitle: 'Isi 0 atau 1',
            error: 'Akses menu hanya boleh diisi 0 atau 1.',
          }
        }
      }
      if (adminRows.length && menuRows.length) {
        const ref = `B2:${hurufKolom(menuRows.length + 1)}${adminRows.length + 1}`
        sheetAkses.addConditionalFormatting({
          ref,
          rules: [
            {
              type: 'cellIs', operator: 'equal', formulae: ['1'], priority: 1,
              style: {
                fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFDCFCE7' } },
                font: { bold: true, color: { argb: 'FF166534' } },
              },
            },
            {
              type: 'cellIs', operator: 'equal', formulae: ['0'], priority: 2,
              style: { font: { color: { argb: 'FF94A3B8' } } },
            },
          ],
        })
      }
      rapikanHeader(sheetAkses)
      sheetAkses.views = [{ state: 'frozen', xSplit: 1, ySplit: 1 }]

      // ===== Sheet Referensi =====
      const sheetRef = wb.addWorksheet('Referensi')
      sheetRef.properties.tabColor = { argb: 'FFD97706' }
      sheetRef.columns = [
        { header: 'LevelAdmin', key: 'LevelAdmin', width: 18 },
        { header: 'AsramaAdmin', key: 'AsramaAdmin', width: 18 },
        { header: 'KodeMenu', key: 'KodeMenu', width: 30 },
        { header: 'NamaMenu', key: 'NamaMenu', width: 34 },
        { header: 'Kategori', key: 'Kategori', width: 16 },
        { header: 'IsAktif', key: 'IsAktif', width: 10 },
      ]
      const jumlahRef = Math.max(LEVEL_OPTIONS.length, ASRAMA_OPTIONS.length + 1, menuRows.length)
      for (let i = 0; i < jumlahRef; i++) {
        sheetRef.addRow({
          LevelAdmin: LEVEL_OPTIONS[i] || '',
          AsramaAdmin: [...ASRAMA_OPTIONS, 'Semua'][i] || '',
          KodeMenu: menuRows[i]?.KodeMenu || '',
          NamaMenu: menuRows[i]?.NamaMenu || '',
          Kategori: menuRows[i]?.Kategori || '',
          IsAktif: menuRows[i] ? (Number(menuRows[i].IsAktif) ? 1 : 0) : '',
        })
      }
      rapikanHeader(sheetRef)

      // ===== Sheet Petunjuk =====
      const sheetPetunjuk = wb.addWorksheet('Petunjuk')
      sheetPetunjuk.properties.tabColor = { argb: 'FF64748B' }
      sheetPetunjuk.columns = [{ header: 'Petunjuk Import Akses User', key: 'petunjuk', width: 118 }]
      ;[
        '1. Jangan mengubah nama sheet dan baris header.',
        '2. KodeAdmin adalah kunci. Kode yang sudah ada akan diupdate, kode baru akan ditambahkan.',
        '3. User yang barisnya dihapus dari Excel tidak ikut terhapus dari aplikasi.',
        '4. PasswordBaru kosong pada user lama berarti password tidak berubah. User baru wajib mengisi PasswordBaru.',
        '5. PinACCBaru kosong berarti PIN tidak berubah. Isi tanda - jika PIN mau dikosongkan.',
        '6. FileTTD hanya nama file tanda tangan yang sudah ada di server. Kosong berarti tidak berubah, isi tanda - jika mau dikosongkan.',
        '7. IdGR, IdMBT, IdGSB cukup isi salah satu sesuai kategori guru.',
        '8. NoWA ditulis sebagai teks, contoh 081234567890 atau 6281234567890.',
        '9. Di sheet Akses_Menu, 1 berarti boleh dan 0 berarti tidak boleh.',
        '10. Baris user baru di sheet Admin juga ditambahkan ke sheet Akses_Menu dengan KodeAdmin yang sama.',
      ].forEach((teks) => {
        const row = sheetPetunjuk.addRow({ petunjuk: teks })
        row.height = 24
        row.getCell(1).alignment = { vertical: 'middle', wrapText: true }
      })
      rapikanHeader(sheetPetunjuk)
      sheetPetunjuk.autoFilter = undefined

      const buffer = await wb.xlsx.writeBuffer()
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `Akses-User_${new Date().toISOString().slice(0, 10)}.xlsx`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      tampilToast(`Export Excel selesai: ${adminRows.length} user`)
    } catch (e: any) {
      tampilToast(e.message || 'Gagal export Excel', 'error')
    } finally {
      setExporting(false)
    }
  }

  function openTambah() {
    setIsEdit(false)
    const u = (levelLogin || '').toUpperCase();
    const defaultLevel = u === 'ADMINISTRATOR' ? 'Operator' : u === 'OPERATOR' ? 'Piket' : u === 'PIKET' ? 'Kontributor' : 'Administrator';
    const defaultAsrama = (asramaLogin && asramaLogin !== 'Semua') ? asramaLogin : 'Persahabatan';
    setForm({
      kodeAdmin: '',
      namaAdmin: '',
      passwordAdmin: '',
      levelAdmin: defaultLevel,
      asramaAdmin: defaultAsrama,
      idGR: '',
      idMBT: '',
      idGSB: '',
      noWA: '',
      pinACC: '',
      fileTTD: '',
    })
    setShowModal(true)
  }
  function openEdit(row: AdminRow) {
    setIsEdit(true)
    setForm({
      kodeAdmin: row.KodeAdmin,
      namaAdmin: row.NamaAdmin,
      passwordAdmin: '',
      levelAdmin: row.LevelAdmin,
      asramaAdmin: row.AsramaAdmin === 'Semua' ? 'Persahabatan' : row.AsramaAdmin,
      idGR: row.IdGR || '',
      idMBT: row.IdMBT || '',
      idGSB: row.IdGSB || '',
      noWA: row.NoWA || '',
      pinACC: row.PinACC || '',
      fileTTD: row.FileTTD || '',
    })
    setShowModal(true)
  }

  async function handleSimpan() {
    if (!form.kodeAdmin.trim() || !form.namaAdmin.trim() || !form.levelAdmin) return tampilToast('Kode, Nama, Level wajib diisi', 'error')
    if (!isEdit && !form.passwordAdmin.trim()) return tampilToast('Password wajib diisi untuk user baru', 'error')
    const jumlahId = [form.idGR, form.idMBT, form.idGSB].filter((v) => v.trim()).length
    if (jumlahId > 1) return tampilToast('IdGR, IdMBT, IdGSB cukup isi salah satu sesuai kategori guru', 'error')
    const noWA = form.noWA.replace(/[\s-]/g, '')
    if (noWA && !/^\+?\d{10,15}$/.test(noWA)) return tampilToast('NoWA tidak valid, contoh: 081234567890 atau 6281234567890', 'error')
    setSaving(true)
    try {
      const url = isEdit
        ? `${API}/api/admin/update/${encodeURIComponent(form.kodeAdmin)}`
        : `${API}/api/admin/tambah`
      const r = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          idGR: form.idGR.trim(),
          idMBT: form.idMBT.trim(),
          idGSB: form.idGSB.trim(),
          noWA,
          pinACC: form.pinACC.trim(),
          fileTTD: form.fileTTD.trim(),
        kodeReq: kodeLogin,
          asramaReq: asramaLogin,
        }),
      })
      const d = await r.json()
      if (!r.ok) throw new Error(d.message || 'Gagal simpan')
      tampilToast(d.message || 'User tersimpan')
      setShowModal(false)
      setSearch('')
      setFilterAsrama('Semua')
      await load()
    } catch (e: any) { tampilToast(e.message || 'Gagal simpan', 'error') }
    setSaving(false)
  }

  function mintaHapus(row: AdminRow) {
    if (row.KodeAdmin === kodeLogin) return tampilToast('Tidak bisa hapus akun sendiri', 'error')
    setTargetHapus(row)
  }

  async function handleHapus() {
    if (!targetHapus || menghapus) return
    const kode = targetHapus.KodeAdmin
    setMenghapus(true)
    try {
      const r = await fetch(`${API}/api/admin/hapus/${encodeURIComponent(kode)}?levelReq=${encodeURIComponent(levelLogin)}&kodeReq=${encodeURIComponent(kodeLogin)}&asramaReq=${encodeURIComponent(asramaLogin)}`, { method: 'DELETE' })
      const d = await r.json()
      if (!r.ok) throw new Error(d.message || 'Gagal hapus')
      setTargetHapus(null)
      tampilToast(d.message || 'User terhapus')
      await load()
    } catch (e: any) { tampilToast(e.message || 'Gagal hapus', 'error') }
    setMenghapus(false)
  }

  async function bukaAkses(row: AdminRow) {
    setAksesUser(row)
    setShowAkses(true)
    try {
      const r = await fetch(`${API}/api/admin/akses/${encodeURIComponent(row.KodeAdmin)}?kodeReq=${encodeURIComponent(kodeLogin)}`)
      const d = await r.json()
      setAksesList(Array.isArray(d) ? d : [])
    } catch { setAksesList([]) }
  }

  function toggleAkses(idmenu: number, checked: boolean) {
    setAksesList((prev) => prev.map((m) => m.IDMenu === idmenu ? { ...m, Boleh: checked ? 1 : 0 } : m))
  }

  function toggleKategori(kat: string, checked: boolean) {
    setAksesList((prev) => prev.map((m) => m.Kategori === kat ? { ...m, Boleh: checked ? 1 : 0 } : m))
  }

  async function simpanAkses() {
    if (!aksesUser) return
    setSavingAkses(true)
    try {
      const r = await fetch(`${API}/api/admin/akses/${encodeURIComponent(aksesUser.KodeAdmin)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kodeReq: kodeLogin, akses: aksesList.map((m) => ({ IDMenu: m.IDMenu, Boleh: m.Boleh ? 1 : 0 })) }),
      })
      const d = await r.json()
      if (!r.ok) throw new Error(d.message || 'Gagal simpan akses')
      tampilToast(d.message || 'Akses menu tersimpan')
      setShowAkses(false)
    } catch (e: any) { tampilToast(e.message || 'Gagal simpan akses', 'error') }
    setSavingAkses(false)
  }

  if (aksesHalaman === 'loading') {
    return <div className="card"><p>Memeriksa akses...</p></div>
  }

  if (aksesHalaman === 'tidak') {
    return <div className="card"><h3>Akses Ditolak</h3><p>Akun kamu belum diberi akses Akses User. Minta admin mencentang menu Admin di Akses User.</p></div>
  }

  const filtered = list.filter((r) => {
    const q = search.toLowerCase()
    const matchSearch = [r.KodeAdmin, r.NamaAdmin, r.IdGR, r.IdMBT, r.IdGSB, r.NoWA].some((v) =>
      (v || '').toLowerCase().includes(q)
    )
    const matchAsrama = filterAsrama === 'Semua' || r.AsramaAdmin === filterAsrama
    return matchSearch && matchAsrama
  })

  return (
    <div>
      <Toast toast={toast} onTutup={tutupToast} />
      <KonfirmasiHapus
        terbuka={!!targetHapus}
        judul="Hapus user?"
        pesan={<>User <b>{targetHapus?.KodeAdmin}</b>{targetHapus?.NamaAdmin && targetHapus.NamaAdmin.trim().toLowerCase() !== targetHapus.KodeAdmin.trim().toLowerCase() ? ` (${targetHapus.NamaAdmin})` : ''} akan dihapus permanen dan tidak bisa login lagi. Tindakan ini tidak bisa dibatalkan.</>}
        teksKonfirmasi="Ya, Hapus"
        memproses={menghapus}
        onBatal={() => setTargetHapus(null)}
        onKonfirmasi={handleHapus}
      />
      <h1 className="page-title">Akses User</h1>
      <p style={{ color: '#6B7280', fontSize: 13.5, margin: '0 0 16px' }}>Kelola user login — sama seperti Form Admin di aplikasi desktop. KodeAdmin = username login.</p>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input className="input" placeholder="Cari Kode / Nama / ID Guru / No WA..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ flex: 1, minWidth: 180 }} />
          <select className="input" value={filterAsrama} onChange={(e) => setFilterAsrama(e.target.value)} style={{ width: 160 }}>
            <option value="Semua">Semua Asrama</option>
            {ASRAMA_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          {isCreator && (
            <button
              className="btn"
              style={{ background: '#15803d', color: '#fff' }}
              onClick={exportExcel}
              disabled={exporting}
            >
              {exporting ? 'Menyiapkan Excel...' : 'Export Excel'}
            </button>
          )}
          {allowedLevels.length > 0 && <button className="btn btn-teal" onClick={openTambah}>+ Tambah User</button>}
        </div>
      </div>

      <div className="card">
        {loading ? <div className="empty">Memuat data...</div> : filtered.length === 0 ? <div className="empty">Belum ada user.</div> : (
          <div className="table-wrap">
            <table className="table-admin">
              <thead><tr><th>KODE ADMIN</th><th>NAMA ADMIN</th><th>LEVEL</th><th>ASRAMA</th><th>ID GURU</th><th>NO WA</th><th>PIN ACC</th><th>FILE TTD</th><th>AKSI</th></tr></thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.KodeAdmin}>
                    <td><b>{r.KodeAdmin}</b></td>
                    <td>{r.NamaAdmin}</td>
                    <td><span className="badge badge-ksr">{r.LevelAdmin}</span></td>
                    <td>{r.AsramaAdmin}</td>
                    <td>{idGuru(r) || '-'}</td>
                    <td>{r.NoWA || '-'}</td>
                    <td>{r.PinACC ? 'Ada' : '-'}</td>
                    <td style={{ wordBreak: 'break-all' }}>{r.FileTTD || '-'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button className="btn btn-navy" style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => openEdit(r)}>Edit</button>
                        <button className="btn btn-teal" style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => bukaAkses(r)}>Akses Menu</button>
                        <button className="btn" style={{ background: '#8B0000', color: '#fff', padding: '6px 12px', fontSize: 12 }} onClick={() => mintaHapus(r)} disabled={r.KodeAdmin === kodeLogin}>Hapus</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99, padding: 16 }} onClick={() => setShowModal(false)}>
          <div className="card" style={{ width: '100%', maxWidth: 560, maxHeight: '90vh', overflowY: 'auto', margin: 0 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 14px' }}>{isEdit ? 'Edit User' : 'Tambah User'}</h3>
            <label style={{ fontSize: 13, fontWeight: 600 }}>KodeAdmin (Username Login) *</label>
            <input className="input" autoComplete="off" name="kode-admin-baru" maxLength={20} value={form.kodeAdmin} disabled={isEdit} onChange={(e) => setForm({ ...form, kodeAdmin: e.target.value.toLowerCase().replace(/\s/g, '') })} placeholder="Contoh: syarif" style={{ width: '100%', margin: '4px 0 10px' }} />
            <label style={{ fontSize: 13, fontWeight: 600 }}>NamaAdmin *</label>
            <input className="input" autoComplete="off" name="nama-admin-baru" maxLength={50} value={form.namaAdmin} onChange={(e) => setForm({ ...form, namaAdmin: e.target.value })} placeholder="Nama lengkap" style={{ width: '100%', margin: '4px 0 10px' }} />
            <label style={{ fontSize: 13, fontWeight: 600 }}>PasswordAdmin {isEdit ? '(Kosongkan kalau tidak diubah)' : '*'}</label>
            <input className="input" type="text" autoComplete="new-password" name="password-admin-baru" maxLength={20} value={form.passwordAdmin} onChange={(e) => setForm({ ...form, passwordAdmin: e.target.value })} placeholder={isEdit ? 'Kosongkan = password lama' : 'Maks 20 karakter'} style={{ width: '100%', margin: '4px 0 10px' }} />
            <label style={{ fontSize: 13, fontWeight: 600 }}>LevelAdmin *</label>
            <select className="input" value={form.levelAdmin} onChange={(e) => setForm({ ...form, levelAdmin: e.target.value })} style={{ width: '100%', margin: '4px 0 10px' }}>
              {allowedLevels.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
            <label style={{ fontSize: 13, fontWeight: 600 }}>AsramaAdmin *</label>
            <select className="input" value={form.asramaAdmin} disabled={form.levelAdmin.toUpperCase() === 'CREATOR'} onChange={(e) => setForm({ ...form, asramaAdmin: e.target.value })} style={{ width: '100%', margin: '4px 0 10px' }}>
              {ASRAMA_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
            {form.levelAdmin.toUpperCase() === 'CREATOR' && <p style={{ fontSize: 12, color: '#6B7280', margin: '-4px 0 12px' }}>CREATOR otomatis Asrama = Semua</p>}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
              <div>
                <label style={{ fontSize: 13, fontWeight: 600 }}>IdGR (Andalan)</label>
                <input className="input" maxLength={100} value={form.idGR} onChange={(e) => setForm({ ...form, idGR: e.target.value })} placeholder="ID Andalan" style={{ width: '100%', margin: '4px 0 10px' }} />
              </div>
              <div>
                <label style={{ fontSize: 13, fontWeight: 600 }}>IdMBT</label>
                <input className="input" maxLength={100} value={form.idMBT} onChange={(e) => setForm({ ...form, idMBT: e.target.value })} placeholder="ID MBT" style={{ width: '100%', margin: '4px 0 10px' }} />
              </div>
              <div>
                <label style={{ fontSize: 13, fontWeight: 600 }}>IdGSB</label>
                <input className="input" maxLength={100} value={form.idGSB} onChange={(e) => setForm({ ...form, idGSB: e.target.value })} placeholder="ID GSB" style={{ width: '100%', margin: '4px 0 10px' }} />
              </div>
            </div>
            <p style={{ fontSize: 12, color: '#6B7280', margin: '-4px 0 12px' }}>IdGR, IdMBT, IdGSB cukup isi salah satu sesuai kategori guru. Kosongkan kalau bukan guru.</p>

            <label style={{ fontSize: 13, fontWeight: 600 }}>NoWA</label>
            <input className="input" autoComplete="off" name="nowa-admin" inputMode="tel" maxLength={20} value={form.noWA} onChange={(e) => setForm({ ...form, noWA: e.target.value })} placeholder="Contoh: 081234567890" style={{ width: '100%', margin: '4px 0 10px' }} />
            <label style={{ fontSize: 13, fontWeight: 600 }}>PinACC</label>
            <input className="input" type="password" autoComplete="new-password" name="pinacc-admin" maxLength={100} value={form.pinACC} onChange={(e) => setForm({ ...form, pinACC: e.target.value })} placeholder="PIN persetujuan, kosongkan kalau tidak ada" style={{ width: '100%', margin: '4px 0 10px' }} />
            <label style={{ fontSize: 13, fontWeight: 600 }}>FileTTD</label>
            <input className="input" maxLength={255} value={form.fileTTD} onChange={(e) => setForm({ ...form, fileTTD: e.target.value })} placeholder="Contoh: ttd/nama-pejabat.png" style={{ width: '100%', margin: '4px 0 16px' }} />

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn" onClick={() => setShowModal(false)}>Batal</button>
              <button className="btn btn-teal" onClick={handleSimpan} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </div>
        </div>
      )}

      {showAkses && aksesUser && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99, padding: 16 }} onClick={() => setShowAkses(false)}>
          <div className="card" style={{ width: '100%', maxWidth: 560, margin: 0, maxHeight: '85vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 4px' }}>Akses Menu - {aksesUser.KodeAdmin}</h3>
            <p style={{ fontSize: 12.5, color: '#6B7280', margin: '0 0 14px' }}>{aksesUser.NamaAdmin} • {aksesUser.LevelAdmin} • {aksesUser.AsramaAdmin}</p>
            {['Menu Utama', 'Master', 'Transaksi', 'Laporan', 'Utility'].map((kat) => {
              const items = aksesList.filter((m) => m.Kategori === kat)
              if (!items.length) return null
              const labelKat = kat === 'Transaksi' ? 'CATATAN PELAJAR' : kat === 'Master' ? 'PENGATURAN' : kat.toUpperCase()
              const semuaCentang = items.every((m) => !!m.Boleh)
              return (
                <div key={kat} style={{ marginBottom: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F3F4F6', padding: '6px 10px', borderRadius: 6 }}>
                    <b style={{ fontSize: 13 }}>{labelKat}</b>
                    <label style={{ fontSize: 12, cursor: 'pointer' }}>
                      <input type="checkbox" checked={semuaCentang} onChange={(e) => toggleKategori(kat, e.target.checked)} style={{ marginRight: 6 }} />
                      Pilih Semua
                    </label>
                  </div>
                  {items.map((m) => (
                    <label key={m.IDMenu} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '7px 10px', fontSize: 13.5, cursor: 'pointer', opacity: m.IsAktif ? 1 : 0.6 }}>
                      <input type="checkbox" checked={!!m.Boleh} onChange={(e) => toggleAkses(m.IDMenu, e.target.checked)} />
                      <span style={{ flex: 1 }}>{m.NamaMenu}</span>
                      {!m.IsAktif && <span style={{ fontSize: 11, color: '#9CA3AF' }}>(belum aktif)</span>}
                    </label>
                  ))}
                </div>
              )
            })}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
              <button className="btn" onClick={() => setShowAkses(false)}>Batal</button>
              <button className="btn btn-teal" onClick={simpanAkses} disabled={savingAkses}>{savingAkses ? 'Menyimpan...' : 'Simpan Akses'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
