'use client'

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type PointerEvent,
} from 'react'
import { getAdmin } from '@/lib/auth'
import Toast, { type ToastData } from '@/components/Toast'

const API = process.env.NEXT_PUBLIC_API_URL || ''

type DataTTD = {
  kodeAdmin: string
  namaAdmin: string
  levelAdmin: string
  asramaAdmin: string
  fileTTD: string | null
  url: string | null
  ttdUpdatedAt: string | null
  ttdUpdatedBy: string | null
}

const tombolKedua: CSSProperties = {
  background: '#e2e8f0',
  color: '#0f172a',
  border: '1px solid #cbd5e1',
}

const tombolHapus: CSSProperties = {
  background: '#fff',
  color: '#dc2626',
  border: '1px solid #fecaca',
}

export default function TandaTanganSaya() {
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [namaAdmin, setNamaAdmin] = useState('')
  const [data, setData] = useState<DataTTD | null>(null)
  const [loadingData, setLoadingData] = useState(false)
  const [menyimpan, setMenyimpan] = useState(false)
  const [pinACC, setPinACC] = useState('')
  const [adaCoretan, setAdaCoretan] = useState(false)
  const [filePilihan, setFilePilihan] = useState<File | null>(null)
  const [pratinjauFile, setPratinjauFile] = useState('')
  const [toast, setToast] = useState<ToastData | null>(null)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const menggambarRef = useRef(false)
  const titikTerakhirRef = useRef<{ x: number; y: number } | null>(null)

  const tampilToast = useCallback((pesan: string, tipe: 'sukses' | 'error' = 'sukses') => {
    setToast({ id: Date.now(), tipe, pesan })
  }, [])

  const tutupToast = useCallback(() => setToast(null), [])

  const muatTTD = useCallback(async (kode: string) => {
    setLoadingData(true)
    try {
      const res = await fetch(
        `${API}/api/admin/ttd/${encodeURIComponent(kode)}?kodeAdmin=${encodeURIComponent(kode)}`
      )
      const hasil = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(hasil.message || 'Gagal memuat tanda tangan.')
      setData(hasil)
    } catch (e: any) {
      tampilToast(e.message || 'Gagal memuat tanda tangan.', 'error')
    } finally {
      setLoadingData(false)
    }
  }, [tampilToast])

  useEffect(() => {
    const a: any = getAdmin()
    if (a?.KodeAdmin) {
      setKodeAdmin(a.KodeAdmin)
      setNamaAdmin(a.NamaAdmin || '')
      void muatTTD(a.KodeAdmin)
    }
  }, [muatTTD])

  useEffect(() => {
    return () => {
      if (pratinjauFile) URL.revokeObjectURL(pratinjauFile)
    }
  }, [pratinjauFile])

  function posisi(e: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    }
  }

  function mulaiGambar(e: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current
    if (!canvas) return
    e.preventDefault()
    canvas.setPointerCapture(e.pointerId)

    const titik = posisi(e)
    menggambarRef.current = true
    titikTerakhirRef.current = titik

    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = '#111827'
      ctx.beginPath()
      ctx.arc(titik.x, titik.y, 3, 0, Math.PI * 2)
      ctx.fill()
    }
    setAdaCoretan(true)
  }

  function gambar(e: PointerEvent<HTMLCanvasElement>) {
    if (!menggambarRef.current) return
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    const terakhir = titikTerakhirRef.current
    if (!canvas || !ctx || !terakhir) return

    e.preventDefault()
    const titik = posisi(e)
    ctx.strokeStyle = '#111827'
    ctx.lineWidth = 6
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(terakhir.x, terakhir.y)
    ctx.lineTo(titik.x, titik.y)
    ctx.stroke()

    titikTerakhirRef.current = titik
    setAdaCoretan(true)
  }

  function selesaiGambar() {
    menggambarRef.current = false
    titikTerakhirRef.current = null
  }

  function bersihkanCanvas() {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height)
    setAdaCoretan(false)
    selesaiGambar()
  }

  function pilihFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    if (!['image/png', 'image/jpeg', 'image/jpg'].includes(file.type)) {
      tampilToast('File tanda tangan hanya boleh PNG atau JPG.', 'error')
      e.target.value = ''
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      tampilToast('File tanda tangan maksimal 2 MB.', 'error')
      e.target.value = ''
      return
    }

    setFilePilihan(file)
    setPratinjauFile(URL.createObjectURL(file))
  }

  async function kirimFile(file: File | Blob, namaFile: string) {
    if (!kodeAdmin) {
      tampilToast('Kode admin tidak ditemukan, coba login ulang.', 'error')
      return
    }

    setMenyimpan(true)
    try {
      const formData = new FormData()
      formData.append('kodeAdmin', kodeAdmin)
      formData.append('kodeTarget', kodeAdmin)
      formData.append('pinACC', pinACC.trim())
      formData.append('ttd', file, namaFile)

      const res = await fetch(`${API}/api/admin/ttd/upload`, {
        method: 'POST',
        body: formData,
      })
      const hasil = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(hasil.message || 'Gagal menyimpan tanda tangan.')

      setData(hasil)
      setPinACC('')
      setFilePilihan(null)
      setPratinjauFile('')
      if (fileInputRef.current) fileInputRef.current.value = ''
      bersihkanCanvas()
      tampilToast(hasil.message || 'Tanda tangan berhasil disimpan.')
    } catch (e: any) {
      tampilToast(e.message || 'Gagal menyimpan tanda tangan.', 'error')
    } finally {
      setMenyimpan(false)
    }
  }

  async function buatBlobCanvasTerpotong(): Promise<Blob | null> {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return null

    const gambarCanvas = ctx.getImageData(0, 0, canvas.width, canvas.height)
    let minX = canvas.width
    let minY = canvas.height
    let maxX = -1
    let maxY = -1

    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const alpha = gambarCanvas.data[(y * canvas.width + x) * 4 + 3]
        if (alpha > 0) {
          if (x < minX) minX = x
          if (y < minY) minY = y
          if (x > maxX) maxX = x
          if (y > maxY) maxY = y
        }
      }
    }

    if (maxX < 0 || maxY < 0) return null

    const pad = 24
    minX = Math.max(0, minX - pad)
    minY = Math.max(0, minY - pad)
    maxX = Math.min(canvas.width - 1, maxX + pad)
    maxY = Math.min(canvas.height - 1, maxY + pad)

    const lebar = maxX - minX + 1
    const tinggi = maxY - minY + 1
    const hasil = document.createElement('canvas')
    hasil.width = lebar
    hasil.height = tinggi

    const hasilCtx = hasil.getContext('2d')
    if (!hasilCtx) return null
    hasilCtx.drawImage(canvas, minX, minY, lebar, tinggi, 0, 0, lebar, tinggi)

    return new Promise<Blob | null>((resolve) => hasil.toBlob(resolve, 'image/png'))
  }

  async function simpanGambar() {
    if (!adaCoretan) {
      tampilToast('Gambar tanda tangan dulu di kotak canvas.', 'error')
      return
    }
    const blob = await buatBlobCanvasTerpotong()
    if (!blob) {
      tampilToast('Canvas tanda tangan masih kosong.', 'error')
      return
    }
    await kirimFile(blob, 'tanda-tangan.png')
  }

  async function simpanFile() {
    if (!filePilihan) {
      tampilToast('Pilih file tanda tangan dulu.', 'error')
      return
    }
    await kirimFile(filePilihan, filePilihan.name)
  }

  async function hapusTTD() {
    if (!data?.url) {
      tampilToast('Belum ada tanda tangan aktif.', 'error')
      return
    }
    if (!window.confirm('Hapus tanda tangan aktif? Surat lama yang sudah memakai snapshot tanda tangan tidak berubah.')) {
      return
    }

    setMenyimpan(true)
    try {
      const res = await fetch(`${API}/api/admin/ttd/hapus`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kodeAdmin,
          kodeTarget: kodeAdmin,
          pinACC: pinACC.trim(),
        }),
      })
      const hasil = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(hasil.message || 'Gagal mengosongkan tanda tangan.')

      setData(hasil)
      setPinACC('')
      tampilToast(hasil.message || 'Tanda tangan aktif berhasil dikosongkan.')
    } catch (e: any) {
      tampilToast(e.message || 'Gagal mengosongkan tanda tangan.', 'error')
    } finally {
      setMenyimpan(false)
    }
  }

  const urlAktif = data?.url
    ? `${API}${data.url}?v=${encodeURIComponent(data.ttdUpdatedAt || data.fileTTD || '')}`
    : ''

  return (
    <div className="card form-card" style={{ maxWidth: 760, marginTop: 20 }}>
      <Toast toast={toast} onTutup={tutupToast} />

      <h2 style={{ margin: '0 0 6px', fontSize: 20 }}>Tanda Tangan Digital Saya</h2>
      <p style={{ margin: '0 0 16px', color: '#64748b', fontSize: 13.5, lineHeight: 1.5 }}>
        Tanda tangan ini dipakai saat kamu menyetujui izin. Gambar langsung di canvas atau unggah PNG transparan.
      </p>

      <div className="form-group">
        <label>Tanda Tangan Aktif</label>
        <div
          style={{
            minHeight: 118,
            border: '1px dashed #cbd5e1',
            borderRadius: 12,
            background: '#fff',
            display: 'grid',
            placeItems: 'center',
            padding: 14,
          }}
        >
          {loadingData ? (
            <span style={{ color: '#64748b', fontSize: 13 }}>Memuat tanda tangan...</span>
          ) : urlAktif ? (
            <img
              src={urlAktif}
              alt="Tanda tangan aktif"
              style={{ maxWidth: '100%', maxHeight: 100, objectFit: 'contain' }}
            />
          ) : (
            <span style={{ color: '#64748b', fontSize: 13 }}>Belum ada tanda tangan aktif.</span>
          )}
        </div>
        <div style={{ marginTop: 8, color: '#64748b', fontSize: 12.5, lineHeight: 1.5 }}>
          {data
            ? `${data.namaAdmin} (${data.kodeAdmin}) - ${data.levelAdmin} - Asrama ${data.asramaAdmin}`
            : namaAdmin}
          <br />
          Terakhir diubah:{' '}
          {data?.ttdUpdatedAt
            ? new Date(data.ttdUpdatedAt).toLocaleString('id-ID')
            : '-'}
          {data?.ttdUpdatedBy ? ` oleh ${data.ttdUpdatedBy}` : ''}
        </div>
      </div>

      <div className="form-group">
        <label>Gambar Tanda Tangan Baru</label>
        <canvas
          ref={canvasRef}
          width={900}
          height={320}
          onPointerDown={mulaiGambar}
          onPointerMove={gambar}
          onPointerUp={selesaiGambar}
          onPointerCancel={selesaiGambar}
          style={{
            width: '100%',
            aspectRatio: '900 / 320',
            display: 'block',
            background: '#fff',
            border: '1px solid #cbd5e1',
            borderRadius: 12,
            cursor: 'crosshair',
            touchAction: 'none',
          }}
        />
        <div style={{ marginTop: 6, color: '#64748b', fontSize: 12.5 }}>
          Gambar agak besar memenuhi kotak. Ruang kosong di tepi akan dipotong otomatis saat disimpan.
        </div>
      </div>

      <div className="form-group">
        <label>Atau Unggah File Tanda Tangan</label>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg"
          className="form-input"
          onChange={pilihFile}
        />
        <div style={{ marginTop: 6, color: '#64748b', fontSize: 12.5 }}>
          PNG transparan paling baik untuk cetak. JPG berlatar putih juga bisa, maksimal 2 MB.
        </div>
        {pratinjauFile && (
          <div
            style={{
              marginTop: 10,
              minHeight: 96,
              border: '1px solid #e2e8f0',
              borderRadius: 12,
              background: '#fff',
              display: 'grid',
              placeItems: 'center',
              padding: 12,
            }}
          >
            <img
              src={pratinjauFile}
              alt="Pratinjau file tanda tangan"
              style={{ maxWidth: '100%', maxHeight: 90, objectFit: 'contain' }}
            />
          </div>
        )}
      </div>

      <div className="form-group" style={{ maxWidth: 340 }}>
        <label>PIN ACC</label>
        <input
          type="password"
          className="form-input"
          value={pinACC}
          onChange={(e) => setPinACC(e.target.value)}
          placeholder="PIN ACC kamu"
          autoComplete="off"
        />
        <div style={{ marginTop: 6, color: '#64748b', fontSize: 12.5 }}>
          Wajib diisi benar jika PIN ACC akunmu sudah diatur.
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <button
          type="button"
          className="btn btn-teal"
          onClick={simpanGambar}
          disabled={menyimpan || loadingData}
        >
          {menyimpan ? 'Menyimpan...' : 'Simpan Gambar'}
        </button>
        <button
          type="button"
          className="btn"
          style={tombolKedua}
          onClick={simpanFile}
          disabled={menyimpan || loadingData || !filePilihan}
        >
          Simpan File Pilihan
        </button>
        <button
          type="button"
          className="btn"
          style={tombolKedua}
          onClick={bersihkanCanvas}
          disabled={menyimpan}
        >
          Bersihkan Canvas
        </button>
        <button
          type="button"
          className="btn"
          style={tombolHapus}
          onClick={hapusTTD}
          disabled={menyimpan || loadingData || !data?.url}
        >
          Hapus Tanda Tangan Aktif
        </button>
      </div>
    </div>
  )
}