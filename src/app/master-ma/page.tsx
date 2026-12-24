'use client'

import { useEffect, useState } from 'react'
import { getAdmin } from '@/lib/auth'
import { useAksesMenu } from '@/lib/akses'

const API = process.env.NEXT_PUBLIC_API_URL || ''

type MaRow = {
  IdMA: string
  NamaMA: string
  GenderMA: string
  KamarMA: string | null
  AsramaMA: string
  InstansiMA: string
  TingkatMA: string
  KelasMA: string
  AsalMA: string | null
}

const ASRAMA_OPTIONS = ['Persahabatan', 'Al Madani', 'Al Musthafa', 'Al Fajr', 'Al Nur']
const KELAS_OPTIONS = ['Kelas 07', 'Kelas 08', 'Kelas 09', 'Kelas 10', 'Kelas 11', 'Kelas 12']
const GENDER_OPTIONS = ['Laki-laki', 'Perempuan']

const labelStyle = { fontSize: 13, fontWeight: 600 } as const
const inputStyle = { width: '100%', margin: '4px 0 10px' } as const

export default function MasterMa() {
  const [list, setList] = useState<MaRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterAsrama, setFilterAsrama] = useState('Semua')
  const [filterKelas, setFilterKelas] = useState('Semua')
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
    idMA: '', namaMA: '', genderMA: 'Laki-laki', kamarMA: '',
    asramaMA: 'Persahabatan', tingkatMA: 'Kelas 07', asalMA: '', kelasMA: '', instansiMA: 'Santri',
  })

  const [hapusRow, setHapusRow] = useState<MaRow | null>(null)
  const [alasanHapus, setAlasanHapus] = useState('')
  const [menghapus, setMenghapus] = useState(false)
  const [hapusError, setHapusError] = useState('')

  const isCreator = (levelLogin || '').toUpperCase() === 'CREATOR'
  const aksesHalaman = useAksesMenu('MASTER_MA')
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
      const r = await fetch(`${API}/api/master-ma/list?kodeReq=${encodeURIComponent(kodeLogin)}`)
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
    setForm({ idMA: '', namaMA: '', genderMA: 'Laki-laki', kamarMA: '', asramaMA: defaultAsrama, tingkatMA: 'Kelas 07', asalMA: '', kelasMA: '', instansiMA: 'Santri' })
    setShowModal(true)
  }

  function openEdit(row: MaRow) {
    setIsEdit(true)
    setFormError('')
    setForm({
      idMA: row.IdMA || '',
      namaMA: row.NamaMA || '',
      genderMA: row.GenderMA || 'Laki-laki',
      kamarMA: row.KamarMA || '',
      asramaMA: String(row.AsramaMA || 'Persahabatan').replace(/-/g, ' '),
      tingkatMA: row.TingkatMA || 'Kelas 07',
      asalMA: row.AsalMA || '',
      kelasMA: row.KelasMA || '',
      instansiMA: row.InstansiMA || 'Santri',
    })
    setShowModal(true)
  }

  async function handleSimpan() {
    if (!form.idMA.trim() || !form.namaMA.trim()) {
      setFormError('IdMA dan Nama wajib diisi.')
      return
    }
    setSaving(true)
    setFormError('')
    setPesan('')
    setPesanError('')
    try {
      const url = isEdit
        ? `${API}/api/master-ma/update/${encodeURIComponent(form.idMA)}`
        : `${API}/api/master-ma/tambah`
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

  function openHapus(row: MaRow) {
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
      const r = await fetch(`${API}/api/master-ma/hapus/${encodeURIComponent(hapusRow.IdMA)}`, {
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
    return <div className="card"><h3>Akses Ditolak</h3><p>Akun kamu belum diberi akses Master MA. Minta admin mencentang menu MA di Akses User.</p></div>
  }

  const filtered = list.filter((r) => {
    const q = search.toLowerCase()
    const matchSearch = !q
      || String(r.IdMA || '').toLowerCase().includes(q)
      || String(r.NamaMA || '').toLowerCase().includes(q)
      || String(r.KamarMA || '').toLowerCase().includes(q)
      || String(r.TingkatMA || '').toLowerCase().includes(q)
      || String(r.KelasMA || '').toLowerCase().includes(q)
      || String(r.AsalMA || '').toLowerCase().includes(q)
    const matchAsrama = filterAsrama === 'Semua' || r.AsramaMA === filterAsrama
    const matchKelas = filterKelas === 'Semua' || r.TingkatMA === filterKelas
    return matchSearch && matchAsrama && matchKelas
  })

  const asramaFormOptions = ASRAMA_OPTIONS.includes(form.asramaMA)
    ? ASRAMA_OPTIONS
    : [form.asramaMA, ...ASRAMA_OPTIONS]

  const kelasFormOptions = KELAS_OPTIONS.includes(form.tingkatMA)
    ? KELAS_OPTIONS
    : [form.tingkatMA, ...KELAS_OPTIONS]

  return (
    <div>
      <h1 className="page-title">Master MA</h1>
      <p style={{ color: '#6B7280', fontSize: 13.5, margin: '0 0 16px' }}>
        Kelola data pelajar MTs dan MA dari TBL_MA, umur 13 sampai 17 tahun. Kelas dipilih dari dropdown Kelas 07 sampai Kelas 12, Rombel mengikuti data yang sudah ada, contoh XI.S.C.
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
          <select className="input" value={filterKelas} onChange={(e) => setFilterKelas(e.target.value)} style={{ width: 140 }}>
            <option value="Semua">Semua Kelas</option>
            {KELAS_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <button className="btn btn-teal" onClick={openTambah}>+ Tambah MA</button>
        </div>
        <p style={{ color: '#6B7280', fontSize: 12.5, margin: '10px 0 0' }}>
          Menampilkan {filtered.length} dari {list.length} MA.{filtered.length > 200 ? ' Tabel menampilkan 200 baris pertama, pakai pencarian atau filter untuk mempersempit.' : ''}
        </p>
      </div>

      <div className="card">
        {loading ? <div className="empty">Memuat data...</div> : filtered.length === 0 ? <div className="empty">Belum ada data MA.</div> : (
          <div className="table-wrap">
            <table className="table-admin">
              <thead>
                <tr>
                  <th>ID</th><th>NAMA</th><th>GENDER</th><th>KELAS</th><th>ROMBEL</th>
                  <th>KAMAR</th><th>ASRAMA</th><th>INSTANSI</th><th>ASAL</th><th>AKSI</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, 200).map((r) => (
                  <tr key={r.IdMA}>
                    <td><b>{r.IdMA}</b></td>
                    <td>{r.NamaMA}</td>
                    <td>{r.GenderMA}</td>
                    <td><span className="badge badge-ksr">{r.TingkatMA}</span></td>
                    <td>{r.KelasMA}</td>
                    <td>{r.KamarMA || '-'}</td>
                    <td>{r.AsramaMA}</td>
                    <td>{r.InstansiMA}</td>
                    <td>{r.AsalMA || '-'}</td>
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
            <h3 style={{ margin: '0 0 14px' }}>{isEdit ? 'Edit MA' : 'Tambah MA'}</h3>
            {formError && (
              <div style={{ background: '#FEF2F2', color: '#991B1B', fontSize: 13, padding: '8px 10px', borderRadius: 6, marginBottom: 12 }}>{formError}</div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 14px' }}>
              <div>
                <label style={labelStyle}>IdMA *</label>
                <input className="input" maxLength={20} value={form.idMA} disabled={isEdit}
                  onChange={(e) => setForm({ ...form, idMA: e.target.value.toUpperCase().replace(/\s/g, '') })}
                  placeholder="NIS, contoh: D20260058" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Gender *</label>
                <select className="input" value={form.genderMA} onChange={(e) => setForm({ ...form, genderMA: e.target.value })} style={inputStyle}>
                  {GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
            </div>
            <label style={labelStyle}>Nama *</label>
            <input className="input" maxLength={200} value={form.namaMA} onChange={(e) => setForm({ ...form, namaMA: e.target.value })} placeholder="Nama lengkap" style={inputStyle} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 14px' }}>
              <div>
                <label style={labelStyle}>Kelas *</label>
                <select className="input" value={form.tingkatMA} onChange={(e) => setForm({ ...form, tingkatMA: e.target.value })} style={inputStyle}>
                  {kelasFormOptions.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Rombel</label>
                <input className="input" maxLength={20} value={form.kelasMA} onChange={(e) => setForm({ ...form, kelasMA: e.target.value })} placeholder="Contoh: XI.S.C" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Kamar</label>
                <input className="input" maxLength={50} value={form.kamarMA} onChange={(e) => setForm({ ...form, kamarMA: e.target.value })} placeholder="Contoh: 12" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Asrama *</label>
                <select className="input" value={form.asramaMA} disabled={!isCreator} onChange={(e) => setForm({ ...form, asramaMA: e.target.value })} style={inputStyle}>
                  {asramaFormOptions.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Instansi</label>
                <input className="input" maxLength={20} value={form.instansiMA} onChange={(e) => setForm({ ...form, instansiMA: e.target.value })} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Asal</label>
                <input className="input" maxLength={50} value={form.asalMA} onChange={(e) => setForm({ ...form, asalMA: e.target.value })} placeholder="Kota / daerah asal" style={inputStyle} />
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
            <h3 style={{ margin: '0 0 8px' }}>Hapus MA</h3>
            <p style={{ fontSize: 13.5, color: '#374151', margin: '0 0 12px' }}>
              Hapus <b>{hapusRow.NamaMA}</b> ({hapusRow.IdMA}) dari {hapusRow.AsramaMA}?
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
