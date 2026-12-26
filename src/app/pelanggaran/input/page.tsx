'use client'

import { useEffect, useRef, useState } from 'react'
import { getAdmin } from '@/lib/auth'

const API = process.env.NEXT_PUBLIC_API_URL || ''

type Siswa = {
  ID: string; Nama: string; Gender: string; Kamar: string;
  Asrama: string; Instansi: string; Tingkat: string; Kelas: string; Asal: string;
  url_foto?: string | null;
  WaliKamar?: string | null;
  WaliKelas?: string | null;
}
type Kasus = { KodeKasus: string; TipeKasus: string; NamaKasus: string }
type Detail = { IdDetail: number; KodeKasus: string; DeskripsiKasus: string }
type Item = { TipeKasus: string; KodeKasus: string; NamaKasus: string; DeskripsiKasus: string; CatatanPelanggaran: string }
type Tersimpan = {
  IDTrans: number
  NoTransaksi: string
  TanggalTransaksi: string
  ID?: string
  Nama?: string
  Kamar?: string
  Kelas?: string
  Asal?: string
  KodeKasus: string
  NamaKasus: string
  DeskripsiKasus: string
  CatatanPelanggaran: string
  NamaAdmin: string
  TanggalAdmin: string
  JamAdmin: string
  FotoPelanggaran?: string | null
  url_foto?: string | null
}
export default function InputPelanggaran() {
  const [tanggalKasus, setTanggalKasus] = useState('')
  const [tanggalKasusText, setTanggalKasusText] = useState('')
  const [id, setId] = useState('')
  const [siswa, setSiswa] = useState<Siswa | null>(null)
  const [fotoGagal, setFotoGagal] = useState(false)

  // ===== FOTO PELAJAR dari folder reload =====
  // siswa.url_foto isinya "reload/D20260058.jpg"
  // Kalau NULL, fallback ke endpoint /api/pelanggaran/siswa/:id/foto
  const fotoPelajar = siswa?.url_foto
    ? `${API}/${siswa.url_foto}`
    : siswa?.ID
      ? `${API}/api/pelanggaran/siswa/${siswa.ID}/foto`
      : ''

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
  const [fotoFile, setFotoFile] = useState<File | null>(null)
  const [fotoPreview, setFotoPreview] = useState('')
  const [uploadingFoto, setUploadingFoto] = useState(false)
  const galeriRef = useRef<HTMLInputElement>(null)
  const kameraRef = useRef<HTMLInputElement>(null)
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
      setFotoGagal(false)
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
    if (!deskripsi) { setPesan({ type: 'error', text: 'Pilih dulu deskripsi catatan pelajarnya.' }); return }
    const kasus = kasusList.find((k) => k.KodeKasus === kodeKasus)
    if (!kasus) return
    const duplikat = items.some((it) => it.KodeKasus === kodeKasus && it.DeskripsiKasus === deskripsi && it.CatatanPelanggaran === catatan)
    if (duplikat) { setPesan({ type: 'error', text: 'Kasus + deskripsi + catatan ini sudah ada di daftar.' }); return }
    setItems([...items, { TipeKasus: kasus.TipeKasus, KodeKasus: kasus.KodeKasus, NamaKasus: kasus.NamaKasus, DeskripsiKasus: deskripsi, CatatanPelanggaran: catatan }])
    setCatatan('')
    setPesan(null)
  }
  // Kompres otomatis: maks 1280px, jadi JPG 70%
  async function kompresFoto(file: File): Promise<File> {
    const img = new Image()
    const url = URL.createObjectURL(file)
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url })
    const max = 1280
    let w = img.naturalWidth, h = img.naturalHeight
    if (w > max || h > max) {
      const ratio = Math.min(max / w, max / h)
      w = Math.round(w * ratio); h = Math.round(h * ratio)
    }
    const canvas = document.createElement('canvas')
    canvas.width = w; canvas.height = h
    canvas.getContext('2d')?.drawImage(img, 0, 0, w, h)
    URL.revokeObjectURL(url)
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.7))
    if (!blob) return file
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' })
  }

  async function handlePilihFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    const kecil = await kompresFoto(f)
    setFotoFile(kecil)
    setFotoPreview(URL.createObjectURL(kecil))
    e.target.value = ''
  }

  function hapusFoto() { setFotoFile(null); setFotoPreview('') }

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
      const noList = (data.noTransaksi || []) as string[]
      setPesan({ type: 'success', text: `Berhasil disimpan — ${items.length} kasus. NoTransaksi: ${noList.join(', ')}` })
      // Upload foto kalau ada — 1 foto dipakai untuk semua NoTransaksi di 1x simpan ini
      if (fotoFile && noList.length) {
        setUploadingFoto(true)
        try {
          const fd = new FormData()
          fd.append('noTransaksiList', JSON.stringify(noList))
          fd.append('foto', fotoFile)
          await fetch(`${API}/api/pelanggaran/upload-foto`, { method: 'POST', body: fd })
        } catch {}
        finally { setUploadingFoto(false) }
      }
      setItems([]); setKodeKasus(''); setDeskripsi(''); setCatatan('')
      hapusFoto()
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

function kategoriLabel(kodeAtauTipe?: string | null) {
  const t = (kodeAtauTipe || '').toUpperCase()
  if (t.includes('KSR') || t.includes('RINGAN')) return 'Ringan'
  if (t.includes('KSS') || t.includes('SEDANG')) return 'Sedang'
  if (t.includes('KSB') || t.includes('BERAT')) return 'Berat'
  return kodeAtauTipe || '-'
}

  return (
    <div>
      <h1 className="page-title">Input Catatan Pelajar</h1>

      {pesan && <div className={pesan.type === 'success' ? 'alert alert-success' : 'alert alert-error'}>{pesan.text}</div>}

      {/* CARD 1: SANTRI */}
      <div className="card form-card">
        <h3 style={{ margin: '0 0 14px' }}>1. Data Santri</h3>
        <div className="form-grid">
          <div className="form-group">
            <label>No Induk</label>
            <div className="form-row">
              <input className="form-input" value={id} onChange={(e) => { setId(e.target.value); if (!e.target.value.trim()) { setSiswa(null); setFotoGagal(false) } }}
                onKeyDown={(e) => { if (e.key === 'Enter') cariSiswa() }}
                placeholder="Contoh: D20260058" />
              <button className="btn btn-navy btn-sm" onClick={cariSiswa} disabled={loadingSiswa}>
                {loadingSiswa ? 'Mencari...' : 'Cari'}
              </button>
            </div>
          </div>
          <div className="form-group">
            <label>Tanggal Catatan Pelajar</label>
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
          <div className="siswa-foto-wrap" style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
            <style>{`
              @media (max-width: 768px) {
                .siswa-foto-wrap { flex-direction: column !important; align-items: center !important; }
                .siswa-foto-wrap .siswa-foto-img { width: 100% !important; max-width: 340px; height: 400px !important; }
                .siswa-foto-wrap .siswa-card { width: 100% !important; flex: none !important; }
              }
            `}</style>
            {fotoPelajar && !fotoGagal ? (
              <img
                src={fotoPelajar}
                alt={siswa.Nama}
                className="siswa-foto-img"
                style={{ width: 140, height: 180, objectFit: 'cover', borderRadius: 10, border: '1px solid #E5E7EB', background: '#fff', flexShrink: 0 }}
                onError={() => setFotoGagal(true)}
              />
            ) : (
              <img
                src="/Icon_no_Foto.png"
                alt="Tidak ada foto"
                className="siswa-foto-img"
                style={{ width: 140, height: 180, objectFit: 'cover', borderRadius: 10, border: '1px solid #E5E7EB', background: '#fff', flexShrink: 0 }}
              />
            )}
            <div className="siswa-card" style={{ flex: 1 }}>
              <div className="siswa-item"><span>NO INDUK</span><b>{siswa.ID}</b></div>
              <div className="siswa-item"><span>NAMA</span><b>{siswa.Nama}</b></div>
              <div className="siswa-item"><span>TINGKAT / KELAS</span><b>{siswa.Tingkat} / {siswa.Kelas}</b></div>
              <div className="siswa-item"><span>ASRAMA / KAMAR</span><b>{siswa.Asrama} / {siswa.Kamar}</b></div>
              <div className="siswa-item"><span>INSTANSI</span><b>{siswa.Instansi}</b></div>
              <div className="siswa-item"><span>GENDER</span><b>{siswa.Gender}</b></div>
              <div className="siswa-item"><span>ASAL</span><b>{siswa.Asal}</b></div>
              <div className="siswa-item"><span>WALI KAMAR</span><b>{siswa.WaliKamar || '-'}</b></div>
              <div className="siswa-item"><span>WALI KELAS</span><b>{siswa.WaliKelas || '-'}</b></div>
            </div>
          </div>
        )}
      </div>

      {/* CARD 2: KASUS */}
      <div className="card form-card">
        <h3 style={{ margin: '0 0 14px' }}>2. Tambah Data Catatan Pelajar</h3>
        <div className="form-grid">
          <div className="form-group">
            <label>Pilih Jenis Catatan Pelajar</label>
            <select className="form-select" value={kodeKasus} onChange={(e) => setKodeKasus(e.target.value)}>
              <option value="">-- Pilih Jenis Catatan Pelajar --</option>
              {['Ringan', 'Sedang', 'Berat', 'Lainnya'].map((kategori) => {
                const list = kasusList.filter((k) => {
                  const kat = kategoriLabel(k.KodeKasus)
                  return kategori === 'Lainnya'
                    ? !['Ringan', 'Sedang', 'Berat'].includes(kat)
                    : kat === kategori
                })
                if (list.length === 0) return null
                return (
                  <optgroup key={kategori} label={`Kategori ${kategori}`}>
                    {list.map((k) => (
                      <option key={k.KodeKasus} value={k.KodeKasus}>{k.NamaKasus}</option>
                    ))}
                  </optgroup>
                )
              })}
            </select>
          </div>
          <div className="form-group">
           <label>Deskripsi Catatan Pelajar</label>
            <select className="form-select" value={deskripsi} onChange={(e) => setDeskripsi(e.target.value)} disabled={!kodeKasus}>
              <option value="">-- Pilih Deskripsi --</option>
              {detailList.map((d) => (
                <option key={d.IdDetail} value={d.DeskripsiKasus}>{d.DeskripsiKasus}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="form-group" style={{ marginTop: 12 }}>
          <label>Catatan</label>
          <textarea className="form-input" value={catatan} onChange={(e) => setCatatan(e.target.value)} rows={3} placeholder="Tulis detail kronologi catatan pelajar di sini, misal: ketahuan membawa HP saat jam belajar, HP disita, sudah dinasehati..." />
          <div style={{ fontSize: 12, color: '#6B7280', marginTop: 6 }}>Opsional, tapi disarankan diisi. Berlaku untuk 1 catatan pelajar yang ditambahkan.</div>
        </div>
        <button className="btn btn-teal" onClick={tambahItem}>+ Tambah ke Daftar</button>
      </div>

       {/* CARD FOTO: BUKTI (OPSIONAL) */}
      <div className="card form-card">
        <h3 style={{ margin: '0 0 6px' }}>Foto Bukti (Opsional)</h3>
        <p style={{ fontSize: 13, color: '#6B7280', margin: '0 0 14px' }}>Foto otomatis dikompres aplikasi jadi JPG maks 1280px. Boleh dikosongkan.</p>
        <input ref={galeriRef} type="file" accept="image/*" hidden onChange={handlePilihFoto} />
        <input ref={kameraRef} type="file" accept="image/*" capture="environment" hidden onChange={handlePilihFoto} />
        {fotoPreview ? (
          <div>
            <img src={fotoPreview} alt="Preview foto" style={{ width: '100%', maxHeight: 320, objectFit: 'cover', borderRadius: 10, border: '1px solid #E5E7EB' }} />
            <div style={{ fontSize: 13, color: '#6B7280', marginTop: 8 }}>
              {fotoFile?.name} • {fotoFile ? (fotoFile.size / 1024).toFixed(0) : 0} KB (sudah dikompres)
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-outline" onClick={() => galeriRef.current?.click()}>Ganti Foto</button>
              <button type="button" className="btn btn-outline" onClick={hapusFoto} style={{ color: '#DC2626' }}>Hapus Foto</button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-navy" onClick={() => galeriRef.current?.click()}>📁 Pilih dari Galeri</button>
            <button type="button" className="btn btn-teal" onClick={() => kameraRef.current?.click()}>📷 Buka Kamera</button>
          </div>
        )}
        {uploadingFoto && <div style={{ fontSize: 13, color: '#6B7280', marginTop: 10 }}>Mengupload foto...</div>}
      </div>

      {/* CARD 3: DAFTAR */}
      <div className="card form-card">
        <h3 style={{ margin: '0 0 14px' }}>3. Daftar Catatan Pelajar yang Akan Disimpan <span className="badge badge-teal" style={{ marginLeft: 8 }}>{items.length} kasus</span></h3>
        {items.length === 0 ? (
          <div className="empty">Belum ada catatan pelajar. Pilih Jenis Catatan Pelajar + deskripsi di atas, lalu klik Tambah.</div>
        ) : (
          <div className="table-wrap">
            <table className="table-admin">
                            <thead><tr><th>KATEGORI</th><th>JENIS CATATAN PELAJAR</th><th>DESKRIPSI</th><th>CATATAN</th><th></th></tr></thead>
              <tbody>
                {items.map((it, i) => (
                  <tr key={i}>
                    <td><span className={badgeClass(it.TipeKasus)}>{kategoriLabel(it.KodeKasus)}</span></td>
                    <td><b>{it.NamaKasus}</b></td>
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
          <button className="btn btn-teal" onClick={simpan} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan Catatan Pelajar'}</button>
          <button className="btn btn-outline" onClick={() => { setItems([]); setSiswa(null); setId(''); setKodeKasus(''); setDeskripsi(''); setCatatan(''); setTersimpan([]); hapusFoto() }}>Reset</button>
        </div>
      </div>

      
      {/* CARD 4: TERSIMPAN */}
      <div className="card form-card">
        <h3 style={{ margin: '0 0 14px' }}>
          4. Data Catatan Pelajar Tersimpan
          <span className="badge badge-teal" style={{ marginLeft: 8 }}>
            {tersimpan.length} data
          </span>
        </h3>

        {!siswa ? (
          <div className="empty">
            Cari santri dulu di atas, riwayat tersimpannya akan muncul di sini.
          </div>
        ) : loadingTersimpan ? (
          <div className="empty">Memuat data tersimpan...</div>
        ) : tersimpan.length === 0 ? (
          <div className="empty">
            Belum ada catatan pelajar tersimpan untuk santri ini.
          </div>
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
                {tersimpan.map((t) => (
                  <tr key={t.IDTrans}>
                    <td>
                      <b>{t.NoTransaksi}</b>
                    </td>

                    <td>{t.TanggalTransaksi}</td>

                    {/* IDENTITAS PELAJAR + FOTO PELAJAR DALAM SATU KOLOM */}
                    <td>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', minWidth: 220 }}>
                        {(t.url_foto ? `${API}/${t.url_foto}` : fotoPelajar) && (
                          <img
                            src={t.url_foto ? `${API}/${t.url_foto}` : fotoPelajar}
                            alt={t.Nama || siswa.Nama || 'Foto pelajar'}
                            style={{ width: 50, height: 65, objectFit: 'cover', borderRadius: 8, border: '1px solid #E5E7EB', background: '#fff', flexShrink: 0 }}
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                          />
                        )}
                        <div style={{ lineHeight: 1.7 }}>
                          <b style={{ fontSize: 14 }}>
                            {t.Nama || siswa.Nama || '-'}
                          </b>

                          <div style={{ fontSize: 12, color: '#64748B' }}>
                            ID: {t.ID || siswa.ID || '-'}
                          </div>

                          <div style={{ fontSize: 12, color: '#64748B' }}>
                            Kamar: {t.Kamar || siswa.Kamar || '-'}
                          </div>

                          <div style={{ fontSize: 12, color: '#64748B' }}>
                            Kelas: {t.Kelas || siswa.Kelas || '-'}
                          </div>

                          <div style={{ fontSize: 12, color: '#64748B' }}>
                            Asal: {t.Asal || siswa.Asal || '-'}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td>
                      <b>{t.NamaKasus}</b>
                      <br />
                      <span className={badgeClass(t.KodeKasus)} style={{ marginTop: 4, display: 'inline-block' }}>
                        {kategoriLabel(t.KodeKasus)}
                      </span>
                    </td>

                    <td>{t.DeskripsiKasus}</td>

                    <td>{t.CatatanPelanggaran || '-'}</td>

                    <td>
                      {t.FotoPelanggaran ? (
                        <a
                          href={`${API}${t.FotoPelanggaran}`}
                          target="_blank"
                          rel="noreferrer"
                          title="Klik untuk membuka foto"
                        >
                          <img
                            src={`${API}${t.FotoPelanggaran}`}
                            alt="Foto bukti"
                            style={{
                              width: 60,
                              height: 60,
                              objectFit: 'cover',
                              borderRadius: 8,
                              border: '1px solid #E5E7EB',
                              cursor: 'zoom-in'
                            }}
                          />
                        </a>
                      ) : (
                        <span style={{ color: '#9CA3AF' }}>-</span>
                      )}
                    </td>

                    <td>
                      {t.NamaAdmin}
                      <br />
                      <small>
                        {t.TanggalAdmin} • {t.JamAdmin}
                      </small>
                    </td>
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