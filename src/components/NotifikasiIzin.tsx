'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { getAdmin } from '@/lib/auth'
import {
  API,
  formatMenunggu,
  formatWaktu,
  inputStyle,
  kodeDariAdmin,
  tombolKedua,
  tombolUtama,
  type Izin,
} from '@/lib/izin'
import { aktifkanNotifikasi, izinNotifikasi, pastikanLangganan, pushDidukung } from '@/lib/push-izin'

type BarisPersetujuan = Izin & {
  idTahap: number
  urutanTahap: number
  keteranganTahap: string
  menungguMenit: number
}

const KUNCI_TUNDA_POPUP = 'izin-popup-tunda'
const KUNCI_TUNDA_BANNER = 'izin-banner-notifikasi-tunda'

// Popup persetujuan izin + banner aktifkan notifikasi.
// Dipasang sekali di layout, tampil di halaman mana pun setelah login.
export default function NotifikasiIzin() {
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [antrean, setAntrean] = useState<BarisPersetujuan[]>([])
  const [popupTampil, setPopupTampil] = useState(false)
  const [catatan, setCatatan] = useState<Record<number, string>>({})
  const [menindak, setMenindak] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [sukses, setSukses] = useState('')

  const [bannerTampil, setBannerTampil] = useState(false)
  const [mengaktifkan, setMengaktifkan] = useState(false)
  const [errorBanner, setErrorBanner] = useState('')

  const sedangMuat = useRef(false)

  const idDitunda = useCallback((): number[] => {
    try {
      const isi = JSON.parse(sessionStorage.getItem(KUNCI_TUNDA_POPUP) || '[]')
      return Array.isArray(isi) ? isi.map(Number) : []
    } catch (e) {
      return []
    }
  }, [])

  const muatAntrean = useCallback(async () => {
    if (!kodeAdmin || sedangMuat.current) return
    // Jangan ganggu saat sedang mengetik catatan di popup.
    if (popupTampil) return
    sedangMuat.current = true
    try {
      const r = await fetch(`${API}/api/izin/persetujuan?kodeAdmin=${encodeURIComponent(kodeAdmin)}`)
      const hasil = await r.json().catch(() => ({}))
      if (!r.ok) return
      const data: BarisPersetujuan[] = Array.isArray(hasil.data) ? hasil.data : []
      setAntrean(data)
      const ditunda = idDitunda()
      if (data.some((d) => !ditunda.includes(d.idTahap))) {
        setPopupTampil(true)
      }
    } catch (e) {
      // Diam saja, coba lagi putaran berikutnya.
    } finally {
      sedangMuat.current = false
    }
  }, [kodeAdmin, popupTampil, idDitunda])

  useEffect(() => {
    setKodeAdmin(kodeDariAdmin(getAdmin()))
  }, [])

  useEffect(() => {
    if (!kodeAdmin) return

    pastikanLangganan(kodeAdmin)
    muatAntrean()
    const timer = setInterval(muatAntrean, 60000)

    // Banner aktifkan notifikasi untuk guru dan pejabat.
    async function periksaBanner() {
      if (!pushDidukung()) return
      if (izinNotifikasi() !== 'default') return
      const tundaSampai = Number(localStorage.getItem(KUNCI_TUNDA_BANNER) || 0)
      if (Date.now() < tundaSampai) return
      try {
        const r = await fetch(`${API}/api/izin/profil?kodeAdmin=${encodeURIComponent(kodeAdmin)}`)
        const hasil = await r.json().catch(() => ({}))
        if (r.ok && (hasil.bolehAjuan || hasil.bolehPersetujuan)) setBannerTampil(true)
      } catch (e) {
        // Diam saja.
      }
    }
    periksaBanner()

    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kodeAdmin])

  function tundaPopup() {
    const semua = Array.from(new Set([...idDitunda(), ...antrean.map((d) => d.idTahap)]))
    sessionStorage.setItem(KUNCI_TUNDA_POPUP, JSON.stringify(semua))
    setPopupTampil(false)
    setError('')
    setSukses('')
  }

  async function tindak(baris: BarisPersetujuan, keputusan: 'Disetujui' | 'Ditolak') {
    if (menindak !== null) return
    const isiCatatan = (catatan[baris.idTahap] || '').trim()
    if (keputusan === 'Ditolak' && !isiCatatan) {
      setError(`Catatan penolakan untuk ${baris.noIzin} wajib diisi.`)
      return
    }
    setMenindak(baris.idTahap)
    setError('')
    setSukses('')
    try {
      const r = await fetch(`${API}/api/izin/tahap/${baris.idTahap}/tindak`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kodeAdmin, keputusan, catatan: isiCatatan }),
      })
      const hasil = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(hasil.message || 'Gagal menindak ajuan izin')
      const sisa = antrean.filter((d) => d.idTahap !== baris.idTahap)
      setAntrean(sisa)
      setSukses(
        hasil.statusIzin === 'Disetujui'
          ? `Ajuan ${hasil.noIzin} disetujui semua tahap.`
          : hasil.statusIzin === 'Ditolak'
            ? `Ajuan ${hasil.noIzin} ditolak, pemohon sudah dikabari.`
            : `Ajuan ${hasil.noIzin} disetujui, lanjut menunggu ${hasil.tahapBerikut?.keteranganTahap || 'tahap berikutnya'}.`
      )
      if (sisa.length === 0) {
        setTimeout(() => setPopupTampil(false), 1200)
      }
    } catch (e: any) {
      setError(e.message || 'Gagal menindak ajuan izin')
      // Mungkin sudah ditindak pejabat lain, segarkan antrean.
      const r = await fetch(`${API}/api/izin/persetujuan?kodeAdmin=${encodeURIComponent(kodeAdmin)}`).catch(() => null)
      if (r && r.ok) {
        const hasil = await r.json().catch(() => ({}))
        const data: BarisPersetujuan[] = Array.isArray(hasil.data) ? hasil.data : []
        setAntrean(data)
        if (data.length === 0) setTimeout(() => setPopupTampil(false), 1200)
      }
    } finally {
      setMenindak(null)
    }
  }

  async function aktifkan() {
    if (mengaktifkan) return
    setMengaktifkan(true)
    setErrorBanner('')
    try {
      await aktifkanNotifikasi(kodeAdmin)
      setBannerTampil(false)
    } catch (e: any) {
      setErrorBanner(e.message || 'Gagal mengaktifkan notifikasi')
    } finally {
      setMengaktifkan(false)
    }
  }

  function tundaBanner() {
    localStorage.setItem(KUNCI_TUNDA_BANNER, String(Date.now() + 7 * 24 * 60 * 60 * 1000))
    setBannerTampil(false)
  }

  return (
    <>
      {bannerTampil && !popupTampil && (
        <div
          style={{
            position: 'fixed',
            right: 16,
            bottom: 16,
            zIndex: 70,
            background: '#0b2a4a',
            color: '#fff',
            borderRadius: 16,
            padding: 18,
            maxWidth: 360,
            width: 'calc(100vw - 32px)',
            boxShadow: '0 18px 40px rgba(15, 23, 42, 0.35)',
          }}
        >
          <strong style={{ fontSize: 16 }}>Aktifkan Notifikasi Izin</strong>
          <p style={{ margin: '8px 0 14px', fontSize: 14, lineHeight: 1.6, color: '#dbeafe' }}>
            Ajuan izin baru dan hasil persetujuan langsung masuk ke perangkat ini, tidak perlu membuka aplikasi dulu.
          </p>
          {errorBanner && (
            <p style={{ margin: '0 0 12px', fontSize: 13, color: '#fecaca', lineHeight: 1.5 }}>{errorBanner}</p>
          )}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              style={{ ...tombolUtama, background: mengaktifkan ? '#94a3b8' : '#15803d' }}
              onClick={aktifkan}
              disabled={mengaktifkan}
            >
              {mengaktifkan ? 'Mengaktifkan...' : 'Aktifkan'}
            </button>
            <button
              type="button"
              style={{ ...tombolKedua, background: 'transparent', color: '#fff', borderColor: '#3b82f6' }}
              onClick={tundaBanner}
              disabled={mengaktifkan}
            >
              Nanti
            </button>
          </div>
        </div>
      )}

      {popupTampil && antrean.length > 0 && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            background: 'rgba(11, 42, 74, 0.88)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 20,
              padding: 24,
              maxWidth: 640,
              width: '100%',
              maxHeight: '92vh',
              overflowY: 'auto',
              color: '#0f172a',
            }}
          >
            <h2 style={{ fontSize: 22, margin: '0 0 6px' }}>Persetujuan Izin Menunggu ({antrean.length})</h2>
            <p style={{ margin: '0 0 16px', color: '#64748b', fontSize: 14 }}>
              Ajuan ini menunggu keputusan jabatan Anda. Setujui atau tolak langsung dari sini.
            </p>

            {error && (
              <div
                style={{
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#991b1b',
                  borderRadius: 12,
                  padding: '12px 14px',
                  marginBottom: 14,
                  fontSize: 14,
                }}
              >
                {error}
              </div>
            )}
            {sukses && (
              <div
                style={{
                  background: '#f0fdf4',
                  border: '1px solid #bbf7d0',
                  color: '#166534',
                  borderRadius: 12,
                  padding: '12px 14px',
                  marginBottom: 14,
                  fontSize: 14,
                }}
              >
                {sukses}
              </div>
            )}

            <div style={{ display: 'grid', gap: 14 }}>
              {antrean.map((d) => (
                <div key={d.idTahap} style={{ border: '1px solid #e2e8f0', borderRadius: 16, padding: 18 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: 16 }}>{d.namaGuru}</strong>
                    <span style={{ fontSize: 13, fontWeight: 800, color: d.menungguMenit >= 30 ? '#b91c1c' : '#64748b' }}>
                      Menunggu {formatMenunggu(d.menungguMenit)}
                    </span>
                  </div>
                  <div style={{ fontSize: 14, color: '#334155', lineHeight: 1.7, marginTop: 6 }}>
                    <div>
                      {d.noIzin} - {d.kategoriGuru}, {d.asrama} kamar {d.kamar}
                    </div>
                    <div>Berangkat: {formatWaktu(d.tglBerangkat, d.jamBerangkat)}</div>
                    <div>Kembali: {formatWaktu(d.tglKembali, d.jamKembali)}</div>
                    <div>Tujuan: {d.tujuan}</div>
                    <div>Keperluan: {d.keperluan}</div>
                    <div>Tahap: {d.keteranganTahap}</div>
                  </div>
                  <textarea
                    style={{ ...inputStyle, minHeight: 64, resize: 'vertical', marginTop: 12 }}
                    value={catatan[d.idTahap] || ''}
                    onChange={(e) => setCatatan((lama) => ({ ...lama, [d.idTahap]: e.target.value }))}
                    placeholder="Catatan, wajib bila menolak"
                    maxLength={500}
                  />
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
                    <button
                      type="button"
                      style={{ ...tombolUtama, background: menindak === d.idTahap ? '#94a3b8' : '#15803d', flex: 1 }}
                      onClick={() => tindak(d, 'Disetujui')}
                      disabled={menindak !== null}
                    >
                      {menindak === d.idTahap ? 'Memproses...' : 'Setujui'}
                    </button>
                    <button
                      type="button"
                      style={{ ...tombolUtama, background: menindak === d.idTahap ? '#94a3b8' : '#b91c1c', flex: 1 }}
                      onClick={() => tindak(d, 'Ditolak')}
                      disabled={menindak !== null}
                    >
                      Tolak
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 18 }}>
              <button type="button" style={tombolKedua} onClick={tundaPopup} disabled={menindak !== null}>
                Nanti Saja
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
