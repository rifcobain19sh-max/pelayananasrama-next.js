'use client'

import Link from 'next/link'
import { useEffect, useState, type CSSProperties } from 'react'
import { getAdmin } from '@/lib/auth'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'

type Jenis = { idSarpra: number; jenis: string; jumlahStandar: number | null }
type Kategori = { kategori: string; jenis: Jenis[] }
type Kamar = { kamar: string; jumlah: number }

const WARNA_KONDISI: Record<string, { bg: string; teks: string; border: string }> = {
  Baik: { bg: '#dcfce7', teks: '#166534', border: '#86efac' },
  'Rusak Ringan': { bg: '#fef9c3', teks: '#854d0e', border: '#fde047' },
  'Rusak Berat': { bg: '#ffedd5', teks: '#9a3412', border: '#fdba74' },
  'Mati/Tidak Berfungsi': { bg: '#fee2e2', teks: '#991b1b', border: '#fca5a5' },
  Hilang: { bg: '#e0e7ff', teks: '#3730a3', border: '#a5b4fc' },
}

function hariIni() {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

// Kompres foto di HP sebelum upload, sama semangatnya kayak pelanggaran
async function kompresFoto(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file)
    const maks = 1280
    const skala = Math.min(1, maks / Math.max(bitmap.width, bitmap.height))
    if (skala === 1 && file.size < 400 * 1024) return file
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * skala)
    canvas.height = Math.round(bitmap.height * skala)
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.82)
    )
    if (!blob) return file
    return new File([blob], 'foto-sarpra.jpg', { type: 'image/jpeg' })
  } catch {
    return file
  }
}

export default function InputSarpraPage() {
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [namaAdmin, setNamaAdmin] = useState('')
  const [levelAdmin, setLevelAdmin] = useState('')

  const [asrama, setAsrama] = useState('')
  const [daftarAsrama, setDaftarAsrama] = useState<string[]>([])
  const [tingkatList, setTingkatList] = useState<string[]>([])
  const [kategoriList, setKategoriList] = useState<Kategori[]>([])
  const [kondisiList, setKondisiList] = useState<string[]>([])
  const [kamarList, setKamarList] = useState<Kamar[]>([])
  const [loadingKamar, setLoadingKamar] = useState(false)

  const [tanggal, setTanggal] = useState(hariIni())
  const [tingkat, setTingkat] = useState('')
  const [kamar, setKamar] = useState('')
  const [kategori, setKategori] = useState('')
  const [idSarpra, setIdSarpra] = useState('')
  const [kondisi, setKondisi] = useState('')
  const [jumlah, setJumlah] = useState('1')
  const [catatan, setCatatan] = useState('')
  const [foto, setFoto] = useState<File | null>(null)
  const [fotoPreview, setFotoPreview] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sukses, setSukses] = useState('')

  const jenisList = kategoriList.find((k) => k.kategori === kategori)?.jenis || []
  const jenisTerpilih = jenisList.find((j) => String(j.idSarpra) === idSarpra)

  useEffect(() => {
    const a: any = getAdmin()
    if (a) {
      setKodeAdmin(
        String(a.KodeAdmin || a.kodeAdmin || a.Kode || a.kode || a.Username || a.username || '').trim()
      )
      setNamaAdmin(String(a.NamaAdmin || a.namaAdmin || '').trim())
      setLevelAdmin(String(a.LevelAdmin || a.levelAdmin || '').trim())
    }
  }, [])

  useEffect(() => {
    if (kodeAdmin) muatOpsi('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kodeAdmin])

  async function muatOpsi(asramaPilihan: string) {
    setError('')
    try {
      const params = new URLSearchParams({ kodeAdmin })
      if (asramaPilihan) params.set('asrama', asramaPilihan)
      const r = await fetch(`${API}/api/sarpra/filter-options?${params.toString()}`)
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || hasil.error || 'Gagal memuat pilihan SARPRA')
      setDaftarAsrama(Array.isArray(hasil.daftarAsrama) ? hasil.daftarAsrama : [])
      setTingkatList(Array.isArray(hasil.tingkat) ? hasil.tingkat : [])
      setKategoriList(Array.isArray(hasil.kategori) ? hasil.kategori : [])
      setKondisiList(Array.isArray(hasil.kondisi) ? hasil.kondisi : [])
      setAsrama(hasil.asrama || '')
      setTingkat('')
      setKamar('')
      setKamarList([])
    } catch (e: any) {
      setError(e.message || 'Gagal memuat pilihan SARPRA')
    }
  }

  async function muatKamar(tingkatAktif: string) {
    if (!asrama || !tingkatAktif) {
      setKamarList([])
      return
    }
    setLoadingKamar(true)
    try {
      const params = new URLSearchParams({ kodeAdmin, asrama, tingkat: tingkatAktif })
      const r = await fetch(`${API}/api/sarpra/kamar?${params.toString()}`)
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || hasil.error || 'Gagal memuat kamar')
      setKamarList(Array.isArray(hasil.data) ? hasil.data : [])
    } catch (e: any) {
      setKamarList([])
      setError(e.message || 'Gagal memuat kamar')
    } finally {
      setLoadingKamar(false)
    }
  }

  function gantiTingkat(nilai: string) {
    setTingkat(nilai)
    setKamar('')
    muatKamar(nilai)
  }

  function gantiKategori(nilai: string) {
    setKategori(nilai)
    setIdSarpra('')
    setJumlah('1')
  }

  async function pilihFoto(file: File | null) {
    setFoto(null)
    setFotoPreview('')
    if (!file) return
    const hasil = await kompresFoto(file)
    setFoto(hasil)
    setFotoPreview(URL.createObjectURL(hasil))
  }

  async function simpan() {
    setError('')
    setSukses('')
    if (!asrama) return setError('Pilih asrama dulu.')
    if (!tanggal) return setError('Tanggal laporan wajib diisi.')
    if (!tingkat) return setError('Pilih tingkat dulu.')
    if (!kamar) return setError('Pilih kamar dulu.')
    if (!kategori) return setError('Pilih kategori dulu, misal Ruang Tidur.')
    if (!idSarpra) return setError('Pilih jenis barang dulu, misal Lampu Neon.')
    if (!kondisi) return setError('Pilih kondisi barang dulu.')
    const jml = parseInt(jumlah, 10)
    if (!jml || jml < 1) return setError('Jumlah minimal 1.')
    if (jenisTerpilih?.jumlahStandar != null && jml > jenisTerpilih.jumlahStandar) {
      return setError(
        `Jumlah ${jenisTerpilih.jenis} melebihi standar per kamar (${jenisTerpilih.jumlahStandar}).`
      )
    }

    setLoading(true)
    try {
      const form = new FormData()
      form.set('kodeAdmin', kodeAdmin)
      form.set('asrama', asrama)
      form.set('tanggal', tanggal)
      form.set('tingkat', tingkat)
      form.set('kamar', kamar)
      form.set('idSarpra', idSarpra)
      form.set('kondisi', kondisi)
      form.set('jumlah', String(jml))
      form.set('catatan', catatan.trim())
      if (foto) form.set('foto', foto)

      const r = await fetch(`${API}/api/sarpra/laporan`, { method: 'POST', body: form })
      const hasil = await r.json().catch(() => null)
      if (!r.ok) throw new Error(hasil?.message || hasil?.error || 'Gagal menyimpan laporan')

      setSukses(
        `Laporan ${hasil.noLaporan} tersimpan: ${kategori} - ${jenisTerpilih?.jenis || ''} ` +
          `(${kondisi} x${jml}) di ${asrama} ${tingkat} Kamar ${kamar}.`
      )
      // Lokasi dipertahankan buat input berikutnya, isi laporan dikosongkan
      setIdSarpra('')
      setKondisi('')
      setJumlah('1')
      setCatatan('')
      setFoto(null)
      setFotoPreview('')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (e: any) {
      setError(e.message || 'Gagal menyimpan laporan')
    } finally {
      setLoading(false)
    }
  }

  const inputStyle: CSSProperties = {
    width: '100%',
    padding: '11px 13px',
    border: '1px solid #cbd5e1',
    borderRadius: 10,
    fontSize: 15,
    background: '#fff',
    boxSizing: 'border-box',
  }
  const labelStyle: CSSProperties = {
    display: 'block',
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 0.4,
    color: '#475569',
    marginBottom: 6,
    textTransform: 'uppercase',
  }
  const cardStyle: CSSProperties = {
    background: '#fff',
    border: '1px solid #e2e8f0',
    borderRadius: 16,
    padding: 20,
    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.06)',
    marginBottom: 16,
  }
  const gridStyle: CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: 14,
  }

  return (
    <main style={{ maxWidth: 900, margin: '0 auto', padding: 24, color: '#0f172a' }}>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Input Laporan SARPRA</h1>
        <p style={{ margin: 0, color: '#64748b' }}>
          Laporkan kondisi sarana prasarana kamar. Petugas penginput tercatat otomatis
          {namaAdmin ? `: ${namaAdmin}${levelAdmin ? ` (${levelAdmin})` : ''}` : ''}.
        </p>
      </div>

      {error && (
        <div style={{ ...cardStyle, background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}>
          {error}
        </div>
      )}
      {sukses && (
        <div style={{ ...cardStyle, background: '#f0fdf4', borderColor: '#bbf7d0', color: '#166534' }}>
          <div style={{ fontWeight: 800, marginBottom: 6 }}>{sukses}</div>
          <Link href="/sarpra/daftar" style={{ color: '#166534', fontWeight: 800 }}>
            Lihat di Daftar Laporan
          </Link>
        </div>
      )}

      <section style={cardStyle}>
        <h2 style={{ fontSize: 18, margin: '0 0 14px' }}>Lokasi</h2>
        <div style={gridStyle}>
          <div>
            <label style={labelStyle}>Asrama</label>
            {daftarAsrama.length > 0 ? (
              <select style={inputStyle} value={asrama} onChange={(e) => muatOpsi(e.target.value)}>
                <option value="">Pilih Asrama</option>
                {daftarAsrama.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            ) : (
              <input style={{ ...inputStyle, background: '#f1f5f9', fontWeight: 800 }} value={asrama} readOnly />
            )}
          </div>
          <div>
            <label style={labelStyle}>Tanggal Laporan</label>
            <input type="date" style={inputStyle} value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
          </div>
          <div>
            <label style={labelStyle}>Tingkat</label>
            <select
              style={inputStyle}
              value={tingkat}
              onChange={(e) => gantiTingkat(e.target.value)}
              disabled={!asrama}
            >
              <option value="">{asrama ? 'Pilih Tingkat' : 'Pilih asrama dulu'}</option>
              {tingkatList.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Kamar</label>
            <select style={inputStyle} value={kamar} onChange={(e) => setKamar(e.target.value)} disabled={!tingkat}>
              <option value="">
                {!tingkat ? 'Pilih tingkat dulu' : loadingKamar ? 'Memuat kamar...' : 'Pilih Kamar'}
              </option>
              {kamarList.map((k) => (
                <option key={k.kamar} value={k.kamar}>
                  Kamar {k.kamar} ({k.jumlah} santri)
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section style={cardStyle}>
        <h2 style={{ fontSize: 18, margin: '0 0 14px' }}>Barang yang Dilaporkan</h2>
        <div style={gridStyle}>
          <div>
            <label style={labelStyle}>Kategori</label>
            <select style={inputStyle} value={kategori} onChange={(e) => gantiKategori(e.target.value)}>
              <option value="">Pilih Kategori</option>
              {kategoriList.map((k) => (
                <option key={k.kategori} value={k.kategori}>
                  {k.kategori} ({k.jenis.length} jenis)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Jenis Barang</label>
            <select
              style={inputStyle}
              value={idSarpra}
              onChange={(e) => setIdSarpra(e.target.value)}
              disabled={!kategori}
            >
              <option value="">{kategori ? 'Pilih Jenis Barang' : 'Pilih kategori dulu'}</option>
              {jenisList.map((j) => (
                <option key={j.idSarpra} value={j.idSarpra}>
                  {j.jenis}{j.jumlahStandar != null ? ` (standar ${j.jumlahStandar}/kamar)` : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Jumlah</label>
            <input
              type="number"
              min={1}
              max={jenisTerpilih?.jumlahStandar ?? undefined}
              style={inputStyle}
              value={jumlah}
              onChange={(e) => setJumlah(e.target.value)}
            />
            {jenisTerpilih?.jumlahStandar != null && (
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 5 }}>
                Standar {jenisTerpilih.jenis} di kamar ini {jenisTerpilih.jumlahStandar}.
              </div>
            )}
          </div>
        </div>

        <div style={{ marginTop: 18 }}>
          <label style={labelStyle}>Kondisi</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {kondisiList.map((k) => {
              const warna = WARNA_KONDISI[k] || { bg: '#f1f5f9', teks: '#334155', border: '#cbd5e1' }
              const aktif = kondisi === k
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKondisi(k)}
                  style={{
                    padding: '10px 16px',
                    borderRadius: 999,
                    border: `2px solid ${aktif ? warna.teks : warna.border}`,
                    background: warna.bg,
                    color: warna.teks,
                    fontWeight: 800,
                    fontSize: 14,
                    cursor: 'pointer',
                    opacity: kondisi && !aktif ? 0.55 : 1,
                  }}
                >
                  {k}
                </button>
              )
            })}
          </div>
        </div>

        <div style={{ marginTop: 18 }}>
          <label style={labelStyle}>Catatan Laporan</label>
          <textarea
            style={{ ...inputStyle, minHeight: 90, resize: 'vertical' }}
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="Misal: lampu neon sebelah pintu mati total, sudah dicoba ganti starter tetap tidak menyala"
            maxLength={500}
          />
        </div>

        <div style={{ marginTop: 18 }}>
          <label style={labelStyle}>Foto (Opsional)</label>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            style={inputStyle}
            onChange={(e) => pilihFoto(e.target.files?.[0] || null)}
          />
          {fotoPreview && (
            <div style={{ marginTop: 12 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={fotoPreview}
                alt="Foto kondisi barang"
                style={{ maxWidth: 320, width: '100%', borderRadius: 12, border: '1px solid #e2e8f0' }}
              />
              <div>
                <button
                  type="button"
                  onClick={() => pilihFoto(null)}
                  style={{
                    marginTop: 8,
                    padding: '8px 14px',
                    borderRadius: 9,
                    border: '1px solid #fecaca',
                    background: '#fef2f2',
                    color: '#b91c1c',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Hapus Foto
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={simpan}
          disabled={loading}
          style={{
            padding: '13px 26px',
            borderRadius: 11,
            border: 'none',
            background: loading ? '#94a3b8' : '#0b2a4a',
            color: '#fff',
            fontWeight: 800,
            fontSize: 15,
            cursor: 'pointer',
          }}
        >
          {loading ? 'Menyimpan...' : 'Simpan Laporan'}
        </button>
        <Link
          href="/sarpra/daftar"
          style={{
            padding: '13px 22px',
            borderRadius: 11,
            border: '1px solid #cbd5e1',
            background: '#fff',
            color: '#475569',
            fontWeight: 800,
            textDecoration: 'none',
          }}
        >
          Daftar Laporan
        </Link>
      </div>
    </main>
  )
}
