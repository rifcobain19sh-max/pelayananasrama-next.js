'use client'

import { useEffect, useState } from 'react'
import { getAdmin } from '@/lib/auth'
import { useAksesMenu } from '@/lib/akses'

const API = process.env.NEXT_PUBLIC_API_URL || ''

type MbtRow = {
  IdMBT: string
  NamaMBT: string
  GenderMBT: string
  KamarMBT: string | null
  AsramaMBT: string
  InstansiMBT: string
  TingkatMBT: string
  KelasMBT: string
  AsalMBT: string | null
}

const ASRAMA_OPTIONS = ['Persahabatan', 'Al Madani', 'Al Musthafa', 'Al Fajr', 'Al Nur']
const TINGKAT_OPTIONS = ['PAUD', 'MI', 'MTs', 'MA']
const GENDER_OPTIONS = ['Laki-laki', 'Perempuan']

const labelStyle = { fontSize: 13, fontWeight: 600 } as const
const inputStyle = { width: '100%', margin: '4px 0 10px' } as const

export default function MasterMbt() {
  const [list, setList] = useState<MbtRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterAsrama, setFilterAsrama] = useState('Semua')
  const [filterTingkat, setFilterTingkat] = useState('Semua')
  const [levelLogin, setLevelLogin] = useState('')
  const [asramaLogin, setAsramaLogin] = useState('')
  const [kodeLogin, setKodeLogin] = useState('')
  const [pesan, setPesan] = useState('')
  const [pesanError, setPesanError] = useState('')

  const [showModal, setShowModal] = useState(false)
  const [isEdit, setIsEdit] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [form, setForm] = useState({
    idMBT: '', namaMBT: '', genderMBT: 'Laki-laki', kamarMBT: '',
    asramaMBT: 'Persahabatan', tingkatMBT: 'MI', asalMBT: '', kelasMBT: 'MBT', instansiMBT: 'Guru',
  })

  const [hapusRow, setHapusRow] = useState<MbtRow | null>(null)
  const [alasanHapus, setAlasanHapus] = useState('')
  const [menghapus, setMenghapus] = useState(false)
  const [hapusError, setHapusError] = useState('')

  const isCreator = (levelLogin || '').toUpperCase() === 'CREATOR'
  const aksesHalaman = useAksesMenu('MASTER_MBT')
  const canAccess = aksesHalaman === 'boleh'

  useEffect(() => {
    const a: any = getAdmin()
    if (a) {
      setLevelLogin(a.LevelAdmin || '')
      setAsramaLogin(String(a.AsramaAdmin || '').replace(/-/g, ' '))
      setKodeLogin(a.KodeAdmin || a.Username || '')
    }
  }, [])

  async function load() {
    if (!kodeLogin || !canAccess) return
    setLoading(true)
    try {
      const r = await fetch(`${API}/api/master-mbt/list?kodeReq=${encodeURIComponent(kodeLogin)}`)
      const d = await r.json()
      if (!r.ok) throw new Error(d.message || d.error || 'Gagal memuat data')
      setList(Array.isArray(d) ? d : d.data || [])
    } catch (e: any) {
      setList([])
      setPesanError(e.message || 'Gagal memuat data')
    }
    setLoading(false)
  }
  useEffect(() => { load() }, [kodeLogin, canAccess])

  function openTambah() {
    setIsEdit(false)
    setFormError('')
    const defaultAsrama = (!isCreator && asramaLogin && asramaLogin !== 'Semua') ? asramaLogin : 'Persahabatan'
    setForm({ idMBT: '', namaMBT: '', genderMBT: 'Laki-laki', kamarMBT: '', asramaMBT: defaultAsrama, tingkatMBT: 'MI', asalMBT: '', kelasMBT: 'MBT', instansiMBT: 'Guru' })
    setShowModal(true)
  }

  function openEdit(row: MbtRow) {
    setIsEdit(true)
    setFormError('')
    setForm({
      idMBT: row.IdMBT || '',
      namaMBT: row.NamaMBT || '',
      genderMBT: row.GenderMBT || 'Laki-laki',
      kamarMBT: row.KamarMBT || '',
      asramaMBT: String(row.AsramaMBT || 'Persahabatan').replace(/-/g, ' '),
      tingkatMBT: row.TingkatMBT || 'MI',
      asalMBT: row.AsalMBT || '',
      kelasMBT: row.KelasMBT || 'MBT',
      instansiMBT: row.InstansiMBT || 'Guru',
    })
    setShowModal(true)
  }

  async function handleSimpan() {
    if (!form.idMBT.trim() || !form.namaMBT.trim()) {
      setFormError('IdMBT dan Nama wajib diisi.')
      return
    }
    setSaving(true)
    setFormError('')
    setPesan('')
    setPesanError('')
    try {
      const url = isEdit
        ? `${API}/api/master-mbt/update/${encodeURIComponent(form.idMBT)}`
        : `${API}/api/master-mbt/tambah`
      const r = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, kodeReq: kodeLogin }),
      })
      const d = await r.json()
      if (!r.ok) throw new Error(d.message || d.error || 'Gagal simpan')
      setPesan(d.message || 'Data tersimpan.')
      setShowModal(false)
      await load()
    } catch (e: any) {
      setFormError(e.message || 'Gagal simpan')
    }
    setSaving(false)
  }

  function openHapus(row: MbtRow) {
    setHapusRow(row)
    setAlasanHapus('')
    setHapusError('')
  }

  async function handleHapus() {
    if (!hapusRow) return
    if (!alasanHapus.trim()) {
      setHapusError('Alasan hapus wajib diisi.')
      return
    }
    setMenghapus(true)
    setHapusError('')
    setPesan('')
    setPesanError('')
    try {
      const r = await fetch(`${API}/api/master-mbt/hapus/${encodeURIComponent(hapusRow.IdMBT)}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kodeReq: kodeLogin, alasan: alasanHapus.trim() }),
      })
      const d = await r.json()
      if (!r.ok) throw new Error(d.message || d.error || 'Gagal hapus')
      setPesan(d.message || 'Data terhapus.')
      setHapusRow(null)
      await load()
    } catch (e: any) {
      setHapusError(e.message || 'Gagal hapus')
    }
    setMenghapus(false)
  }

  if (aksesHalaman === 'loading') {
    return <div className="card"><p>Memeriksa akses...</p></div>
  }

  if (aksesHalaman === 'tidak') {
    return <div className="card"><h3>Akses Ditolak</h3><p>Akun kamu belum diberi akses Master MBT. Minta admin mencentang menu MBT di Akses User.</p></div>
  }

  const filtered = list.filter((r) => {
    const q = search.toLowerCase()
    const matchSearch = !q
      || String(r.IdMBT || '').toLowerCase().includes(q)
      || String(r.NamaMBT || '').toLowerCase().includes(q)
      || String(r.KamarMBT || '').toLowerCase().includes(q)
      || String(r.AsalMBT || '').toLowerCase().includes(q)
    const matchAsrama = filterAsrama === 'Semua' || r.AsramaMBT === filterAsrama
    const matchTingkat = filterTingkat === 'Semua' || r.TingkatMBT === filterTingkat
    return matchSearch && matchAsrama && matchTingkat
  })

  const asramaFormOptions = ASRAMA_OPTIONS.includes(form.asramaMBT)
    ? ASRAMA_OPTIONS
    : [form.asramaMBT, ...ASRAMA_OPTIONS]

  return (
    <div>
      <h1 className="page-title">Master MBT</h1>
      <p style={{ color: '#6B7280', fontSize: 13.5, margin: '0 0 16px' }}>
        Kelola data guru MBT dari TBL_MBT, guru junior yang sudah lulus S1 dan masih kuliah S2. Kelas dan Instansi mengikuti data yang sudah ada.
        {!isCreator && asramaLogin ? ` Kamu hanya melihat asrama ${asramaLogin}.` : ''}
      </p>

      {pesan && (
        <div className="card" style={{ marginBottom: 16, background: '#ECFDF5', color: '#065F46', fontSize: 13.5 }}>{pesan}</div>
      )}
      {pesanError && (
        <div className="card" style={{ marginBottom: 16, background: '#FEF2F2', color: '#991B1B', fontSize: 13.5 }}>{pesanError}</div>
      )}

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input className="input" placeholder="Cari ID / Nama / Kamar / Asal..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ flex: 1, minWidth: 180 }} />
          <select className="input" value={filterAsrama} onChange={(e) => setFilterAsrama(e.target.value)} style={{ width: 160 }} disabled={!isCreator}>
            <option value="Semua">Semua Asrama</option>
            {ASRAMA_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <select className="input" value={filterTingkat} onChange={(e) => setFilterTingkat(e.target.value)} style={{ width: 140 }}>
            <option value="Semua">Semua Tingkat</option>
            {TINGKAT_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <button className="btn btn-teal" onClick={openTambah}>+ Tambah MBT</button>
        </div>
        <p style={{ color: '#6B7280', fontSize: 12.5, margin: '10px 0 0' }}>
          Menampilkan {filtered.length} dari {list.length} MBT.
        </p>
      </div>

      <div className="card">
        {loading ? <div className="empty">Memuat data...</div> : filtered.length === 0 ? <div className="empty">Belum ada data MBT.</div> : (
          <div className="table-wrap">
            <table className="table-admin">
              <thead>
                <tr>
                  <th>ID</th><th>NAMA</th><th>GENDER</th><th>TINGKAT</th><th>KELAS</th>
                  <th>KAMAR</th><th>ASRAMA</th><th>INSTANSI</th><th>ASAL</th><th>AKSI</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.IdMBT}>
                    <td><b>{r.IdMBT}</b></td>
                    <td>{r.NamaMBT}</td>
                    <td>{r.GenderMBT}</td>
                    <td><span className="badge badge-ksr">{r.TingkatMBT}</span></td>
                    <td>{r.KelasMBT}</td>
                    <td>{r.KamarMBT || '-'}</td>
                    <td>{r.AsramaMBT}</td>
                    <td>{r.InstansiMBT}</td>
                    <td>{r.AsalMBT || '-'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button className="btn btn-navy" style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => openEdit(r)}>Edit</button>
                        <button className="btn" style={{ background: '#8B0000', color: '#fff', padding: '6px 12px', fontSize: 12 }} onClick={() => openHapus(r)}>Hapus</button>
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
          <div className="card" style={{ width: '100%', maxWidth: 560, margin: 0, maxHeight: '90vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 14px' }}>{isEdit ? 'Edit MBT' : 'Tambah MBT'}</h3>
            {formError && (
              <div style={{ background: '#FEF2F2', color: '#991B1B', fontSize: 13, padding: '8px 10px', borderRadius: 6, marginBottom: 12 }}>{formError}</div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 14px' }}>
              <div>
                <label style={labelStyle}>IdMBT *</label>
                <input className="input" maxLength={50} value={form.idMBT} disabled={isEdit}
                  onChange={(e) => setForm({ ...form, idMBT: e.target.value.toUpperCase().replace(/\s/g, '') })}
                  placeholder="Sesuai format ID MBT yang sudah ada" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Gender *</label>
                <select className="input" value={form.genderMBT} onChange={(e) => setForm({ ...form, genderMBT: e.target.value })} style={inputStyle}>
                  {GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
            </div>
            <label style={labelStyle}>Nama *</label>
            <input className="input" maxLength={200} value={form.namaMBT} onChange={(e) => setForm({ ...form, namaMBT: e.target.value })} placeholder="Nama lengkap" style={inputStyle} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 14px' }}>
              <div>
                <label style={labelStyle}>Tingkat *</label>
                <select className="input" value={form.tingkatMBT} onChange={(e) => setForm({ ...form, tingkatMBT: e.target.value })} style={inputStyle}>
                  {TINGKAT_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Kelas</label>
                <input className="input" maxLength={20} value={form.kelasMBT} onChange={(e) => setForm({ ...form, kelasMBT: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Kamar</label>
                <input className="input" maxLength={50} value={form.kamarMBT} onChange={(e) => setForm({ ...form, kamarMBT: e.target.value })} placeholder="Contoh: 12" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Asrama *</label>
                <select className="input" value={form.asramaMBT} disabled={!isCreator} onChange={(e) => setForm({ ...form, asramaMBT: e.target.value })} style={inputStyle}>
                  {asramaFormOptions.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Instansi</label>
                <input className="input" maxLength={20} value={form.instansiMBT} onChange={(e) => setForm({ ...form, instansiMBT: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Asal</label>
                <input className="input" maxLength={50} value={form.asalMBT} onChange={(e) => setForm({ ...form, asalMBT: e.target.value })} placeholder="Kota / daerah asal" style={inputStyle} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 6 }}>
              <button className="btn" onClick={() => setShowModal(false)}>Batal</button>
              <button className="btn btn-teal" onClick={handleSimpan} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </div>
        </div>
      )}

      {hapusRow && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99, padding: 16 }} onClick={() => setHapusRow(null)}>
          <div className="card" style={{ width: '100%', maxWidth: 440, margin: 0 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 8px' }}>Hapus MBT</h3>
            <p style={{ fontSize: 13.5, color: '#374151', margin: '0 0 12px' }}>
              Hapus <b>{hapusRow.NamaMBT}</b> ({hapusRow.IdMBT}) dari {hapusRow.AsramaMBT}?
              Data lama yang memakai ID ini, misalnya Rekom, bisa kehilangan nama.
              Penghapusan tercatat di Log Hapus.
            </p>
            {hapusError && (
              <div style={{ background: '#FEF2F2', color: '#991B1B', fontSize: 13, padding: '8px 10px', borderRadius: 6, marginBottom: 12 }}>{hapusError}</div>
            )}
            <label style={labelStyle}>Alasan Hapus *</label>
            <input className="input" value={alasanHapus} onChange={(e) => setAlasanHapus(e.target.value)} placeholder="Contoh: sudah tidak bertugas" style={inputStyle} />
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 6 }}>
              <button className="btn" onClick={() => setHapusRow(null)}>Batal</button>
              <button className="btn" style={{ background: '#8B0000', color: '#fff' }} onClick={handleHapus} disabled={menghapus}>
                {menghapus ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
