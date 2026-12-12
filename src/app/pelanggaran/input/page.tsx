'use client'

import { useEffect, useState } from 'react'
import { getAdmin } from '@/lib/auth'

const API = process.env.NEXT_PUBLIC_API_URL || ''

type Siswa = {
  ID: string; Nama: string; Gender: string; Kamar: string;
  Asrama: string; Instansi: string; Tingkat: string; Kelas: string; Asal: string;
}
type Kasus = { KodeKasus: string; TipeKasus: string; NamaKasus: string }
type Detail = { IdDetail: number; KodeKasus: string; DeskripsiKasus: string }
type Item = { TipeKasus: string; KodeKasus: string; NamaKasus: string; DeskripsiKasus: string; CatatanPelanggaran: string }
type Tersimpan = { IDTrans: number; NoTransaksi: string; TanggalTransaksi: string; KodeKasus: string; NamaKasus: string; DeskripsiKasus: string; CatatanPelanggaran: string; NamaAdmin: string; TanggalAdmin: string; JamAdmin: string }

export default function InputPelanggaran() {
  const [tanggalKasus, setTanggalKasus] = useState('')
  const [tanggalKasusText, setTanggalKasusText] = useState('')
  const [id, setId] = useState('')
  const [siswa, setSiswa] = useState<Siswa | null>(null)

const [namaAdmin, setNamaAdmin] = useState('')
const [levelAdmin, setLevelAdmin] = useState('')
const [asramaAdmin, setAsramaAdmin] = useState('')

useEffect(() => {
  const a = getAdmin()
  if (a) {
    setNamaAdmin(a.NamaAdmin)
    setLevelAdmin(a.LevelAdmin)
    setAsramaAdmin(a.AsramaAdmin)
  }
}, [])

  const [kasusList, setKasusList] = useState<Kasus[]>([])
  const [kodeKasus, setKodeKasus] = useState('')
  const [detailList, setDetailList] = useState<Detail[]>([])
  const [deskripsi, setDeskripsi] = useState('')
  const [catatan, setCatatan] = useState('')
  const [items, setItems] = useState<Item[]>([])
  const [tersimpan, setTersimpan] = useState<Tersimpan[]>([])
  const [loadingTersimpan, setLoadingTersimpan] = useState(false)

  const [loadingSiswa, setLoadingSiswa] = useState(false)
  const [saving, setSaving] = useState(false)
  const [pesan, setPesan] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Tanggal default = hari ini, isi di useEffect (jangan di useState)
  useEffect(() => {
    const now = new Date()
    const yyyy = now.getFullYear()
    const mm = String(now.getMonth() + 1).padStart(2, '0')
    const dd = String(now.getDate()).padStart(2, '0')
    setTanggalKasus(`${yyyy}-${mm}-${dd}`)
    setTanggalKasusText(now.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }))
  }, [])

  // Ambil daftar kasus
  useEffect(() => {
    fetch(`${API}/api/pelanggaran/kasus`)
      .then((r) => r.json())
      .then((data) => setKasusList(Array.isArray(data) ? data : data.data || []))
      .catch(() => setKasusList([]))
  }, [])

  // Kalau KodeKasus berubah, ambil detailnya
  useEffect(() => {
    if (!kodeKasus) { setDetailList([]); setDeskripsi(''); return }
    fetch(`${API}/api/pelanggaran/kasus-detail/${kodeKasus}`)
      .then((r) => r.json())
      .then((data) => setDetailList(Array.isArray(data) ? data : data.data || []))
      .catch(() => setDetailList([]))
    setDeskripsi('')
  }, [kodeKasus])

  async function cariSiswa() {
    if (!id.trim()) { setPesan({ type: 'error', text: 'Isi dulu No Induknya.' }); return }
    setLoadingSiswa(true); setPesan(null)
    try {
      const res = await fetch(`${API}/api/pelanggaran/siswa/${id.trim()}?level=${levelAdmin}&asramaAdmin=${asramaAdmin}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Santri tidak ditemukan')
            setSiswa(data)
      loadTersimpan(data.ID || id.trim())
    } catch (e: any) {
      setSiswa(null)
      setPesan({ type: 'error', text: e.message || 'Santri tidak ditemukan' })
      if ((e.message || '').toLowerCase().includes('asrama')) {
        setId(''); setItems([]); setKodeKasus(''); setDeskripsi(''); setCatatan('')
      }
    } finally { setLoadingSiswa(false) }
  }

    async function loadTersimpan(idSantri: string) {
    if (!idSantri) return
    setLoadingTersimpan(true)
    try {
      const res = await fetch(`${API}/api/pelanggaran/riwayat/${idSantri}`)
      const data = await res.json()
      setTersimpan(Array.isArray(data) ? data : [])
    } catch { setTersimpan([]) }
    finally { setLoadingTersimpan(false) }
  }

  function tambahItem() {
    if (!kodeKasus) { setPesan({ type: 'error', text: 'Pilih dulu kasusnya.' }); return }
    if (!deskripsi) { setPesan({ type: 'error', text: 'Pilih dulu deskripsi pelanggarannya.' }); return }
    const kasus = kasusList.find((k) => k.KodeKasus === kodeKasus)
    if (!kasus) return
    const duplikat = items.some((it) => it.KodeKasus === kodeKasus && it.DeskripsiKasus === deskripsi && it.CatatanPelanggaran === catatan)
    if (duplikat) { setPesan({ type: 'error', text: 'Kasus + deskripsi + catatan ini sudah ada di daftar.' }); return }
    setItems([...items, { TipeKasus: kasus.TipeKasus, KodeKasus: kasus.KodeKasus, NamaKasus: kasus.NamaKasus, DeskripsiKasus: deskripsi, CatatanPelanggaran: catatan }])
    setCatatan('')
    setPesan(null)
  }

  async function simpan() {
    if (!siswa) { setPesan({ type: 'error', text: 'Cari dulu santrinya.' }); return }
    if (items.length === 0) { setPesan({ type: 'error', text: 'Tambah dulu minimal 1 kasus.' }); return }
    if (!namaAdmin.trim()) { setPesan({ type: 'error', text: 'Isi Nama Admin.' }); return }
    setSaving(true); setPesan(null)
    try {
      const res = await fetch(`${API}/api/pelanggaran`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tanggalKasus, tanggalKasusText,
          id: siswa.ID, namaAdmin, levelAdmin, asramaAdmin, items,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        const msg = data.error || 'Gagal menyimpan'
        if (res.status === 403 || msg.toLowerCase().includes('asrama lain') || msg.toLowerCase().includes('bukan dari asrama')) {
          setSiswa(null); setId(''); setItems([]); setKodeKasus(''); setDeskripsi(''); setCatatan('')
        }
        throw new Error(msg)
      }
      setPesan({ type: 'success', text: `Berhasil disimpan — ${items.length} kasus. NoTransaksi: ${(data.noTransaksi || []).join(', ')}` })
      setItems([]); setKodeKasus(''); setDeskripsi(''); setCatatan('')
      loadTersimpan(siswa.ID)
    } catch (e: any) {
      setPesan({ type: 'error', text: e.message || 'Gagal menyimpan' })
    } finally { setSaving(false) }
  }

function badgeClass(tipe: string) {
  const t = (tipe || '').toUpperCase()
  if (t.includes('KSR') || t.includes('RINGAN')) return 'badge badge-ksr'
  if (t.includes('KSS') || t.includes('SEDANG')) return 'badge badge-kss'
  return 'badge badge-ksb'
}

function badgeLabel(item: Item) {
  // Tampilkan selalu KSR / KSS / KSB, ambil dari KodeKasus
  return item.KodeKasus.substring(0, 3).toUpperCase()
}

  return (
    <div>
      <h1 className="page-title">Input Pelanggaran</h1>

      {pesan && <div className={pesan.type === 'success' ? 'alert alert-success' : 'alert alert-error'}>{pesan.text}</div>}

      {/* CARD 1: SANTRI */}
      <div className="card form-card">
        <h3 style={{ margin: '0 0 14px' }}>1. Data Santri</h3>
        <div className="form-grid">
          <div className="form-group">
            <label>No Induk</label>
            <div className="form-row">
              <input className="form-input" value={id} onChange={(e) => setId(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') cariSiswa() }}
                placeholder="Contoh: D20260058" />
              <button className="btn btn-navy btn-sm" onClick={cariSiswa} disabled={loadingSiswa}>
                {loadingSiswa ? 'Mencari...' : 'Cari'}
              </button>
            </div>
          </div>
          <div className="form-group">
            <label>Tanggal Pelanggaran</label>
            <input type="date" className="form-input" value={tanggalKasus}
              onChange={(e) => {
                setTanggalKasus(e.target.value)
                const d = new Date(e.target.value + 'T00:00:00')
                if (!isNaN(d.getTime())) setTanggalKasusText(d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }))
              }} />
          </div>
          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label>Admin yang Login</label>
            <div className="siswa-card">
              <div className="siswa-item" style={{ gridColumn: '1 / -1' }}>
                <span>ADMIN</span>
                <b>{namaAdmin || '...'} — {levelAdmin} • {asramaAdmin}</b>
              </div>
            </div>
          </div>
        </div>

        {siswa && (
          <div className="siswa-card">
            <div className="siswa-item"><span>NAMA</span><b>{siswa.Nama}</b></div>
            <div className="siswa-item"><span>TINGKAT / KELAS</span><b>{siswa.Tingkat} / {siswa.Kelas}</b></div>
            <div className="siswa-item"><span>ASRAMA / KAMAR</span><b>{siswa.Asrama} / {siswa.Kamar}</b></div>
            <div className="siswa-item"><span>INSTANSI</span><b>{siswa.Instansi}</b></div>
            <div className="siswa-item"><span>GENDER</span><b>{siswa.Gender}</b></div>
            <div className="siswa-item"><span>ASAL</span><b>{siswa.Asal}</b></div>
          </div>
        )}
      </div>

      {/* CARD 2: KASUS */}
      <div className="card form-card">
        <h3 style={{ margin: '0 0 14px' }}>2. Tambah Data Pelanggaran</h3>
        <div className="form-grid">
          <div className="form-group">
            <label>Pilih Jenis Pelanggaran</label>
            <select className="form-select" value={kodeKasus} onChange={(e) => setKodeKasus(e.target.value)}>
              <option value="">-- Pilih Jenis Pelanggaran --</option>
              {kasusList.map((k) => (
                <option key={k.KodeKasus} value={k.KodeKasus}>{k.KodeKasus} - {k.NamaKasus} ({k.TipeKasus})</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Deskripsi Pelanggaran</label>
            <select className="form-select" value={deskripsi} onChange={(e) => setDeskripsi(e.target.value)} disabled={!kodeKasus}>
              <option value="">-- Pilih Deskripsi --</option>
              {detailList.map((d) => (
                <option key={d.IdDetail} value={d.DeskripsiKasus}>{d.DeskripsiKasus}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="form-group" style={{ marginTop: 12 }}>
          <label>Catatan Pelanggaran</label>
          <textarea className="form-input" value={catatan} onChange={(e) => setCatatan(e.target.value)} rows={3} placeholder="Tulis detail kronologi pelanggaran di sini, misal: ketahuan membawa HP saat jam belajar, HP disita, sudah dinasehati..." />
          <div style={{ fontSize: 12, color: '#6B7280', marginTop: 6 }}>Opsional, tapi disarankan diisi. Berlaku untuk 1 pelanggaran yang ditambahkan.</div>
        </div>
        <button className="btn btn-teal" onClick={tambahItem}>+ Tambah ke Daftar</button>
      </div>

      {/* CARD 3: DAFTAR */}
      <div className="card form-card">
        <h3 style={{ margin: '0 0 14px' }}>3. Daftar Pelanggaran yang Akan Disimpan <span className="badge badge-teal" style={{ marginLeft: 8 }}>{items.length} kasus</span></h3>
        {items.length === 0 ? (
          <div className="empty">Belum ada pelanggaran. Pilih Jenis Pelanggaran + deskripsi di atas, lalu klik Tambah.</div>
        ) : (
          <div className="table-wrap">
            <table className="table-admin">
                            <thead><tr><th>TIPE</th><th>KODE</th><th>NAMA KASUS</th><th>DESKRIPSI</th><th>CATATAN</th><th></th></tr></thead>
              <tbody>
                {items.map((it, i) => (
                  <tr key={i}>
                    <td><span className={badgeClass(it.TipeKasus)}>{badgeLabel(it)}</span></td>
                    <td><b>{it.KodeKasus}</b></td>
                    <td>{it.NamaKasus}</td>
                    <td>{it.DeskripsiKasus}</td>
                    <td>{it.CatatanPelanggaran || '-'}</td>
                    <td><button className="btn-danger" onClick={() => setItems(items.filter((_, idx) => idx !== i))}>Hapus</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div style={{ marginTop: 18, display: 'flex', gap: 12 }}>
          <button className="btn btn-teal" onClick={simpan} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan Pelanggaran'}</button>
          <button className="btn btn-outline" onClick={() => { setItems([]); setSiswa(null); setId(''); setKodeKasus(''); setDeskripsi(''); setCatatan(''); setTersimpan([]) }}>Reset</button>
        </div>
      </div>

      {/* CARD 4: TERSIMPAN */}
      <div className="card form-card">
        <h3 style={{ margin: '0 0 14px' }}>4. Data Pelanggaran Tersimpan <span className="badge badge-teal" style={{ marginLeft: 8 }}>{tersimpan.length} data</span></h3>
        {!siswa ? (
          <div className="empty">Cari santri dulu di atas, riwayat tersimpannya akan muncul di sini.</div>
        ) : loadingTersimpan ? (
          <div className="empty">Memuat data tersimpan...</div>
        ) : tersimpan.length === 0 ? (
          <div className="empty">Belum ada pelanggaran tersimpan untuk santri ini.</div>
        ) : (
          <div className="table-wrap">
            <table className="table-admin">
              <thead><tr><th>NO TRANSAKSI</th><th>TANGGAL</th><th>KODE</th><th>NAMA PELANGGARAN</th><th>DESKRIPSI</th><th>CATATAN</th><th>ADMIN</th></tr></thead>
              <tbody>
                {tersimpan.map((t) => (
                  <tr key={t.IDTrans}>
                    <td><b>{t.NoTransaksi}</b></td>
                    <td>{t.TanggalTransaksi}</td>
                    <td><b>{t.KodeKasus}</b></td>
                    <td>{t.NamaKasus}</td>
                    <td>{t.DeskripsiKasus}</td>
                    <td>{t.CatatanPelanggaran || '-'}</td>
                    <td>{t.NamaAdmin}<br /><small>{t.TanggalAdmin} • {t.JamAdmin}</small></td>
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