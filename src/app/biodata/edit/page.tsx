
'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { getAdmin } from '@/lib/auth'
import { cetakBiodata, type BiodataDaftar } from '@/lib/biodata'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'
const LEVEL_BOLEH = ['creator', 'supervisor', 'administrator']
const TAB = ['Data Pelajar', 'Ayah Kandung', 'Ibu Kandung', 'Asal Sekolah'] as const
type NamaTab = (typeof TAB)[number]
type Nilai = string | number | boolean | null

function normalisasiNis(nilai: string) {
  return nilai.trim().toUpperCase().replace(/^D(?=\d)/, '')
}

function kunciNormal(kunci: string) {
  return kunci.toLowerCase().replace(/[^a-z0-9]/g, '')
}

function tabDariKunci(kunci: string): NamaTab {
  const k = kunciNormal(kunci)
  if (k.includes('ayah')) return 'Ayah Kandung'
  if (k.includes('ibu')) return 'Ibu Kandung'
  if (
    k.includes('sekolah') ||
    k.includes('ijazah') ||
    k.includes('tahunlulus') ||
    k.includes('asalsekolah')
  ) {
    return 'Asal Sekolah'
  }
  return 'Data Pelajar'
}

function labelDariKunci(kunci: string) {
  const bersih = kunci
    .replace(/_/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()
  return bersih
    .split(' ')
    .map((kata) => {
      const atas = kata.toUpperCase()
      if (['NIS', 'NIK', 'KK', 'HP', 'RT', 'RW', 'ID'].includes(atas)) return atas
      return kata.charAt(0).toUpperCase() + kata.slice(1)
    })
    .join(' ')
}

function nilaiUntukInput(kunci: string, nilai: Nilai): Nilai {
  if (typeof nilai === 'string' && kunciNormal(kunci).includes('tanggal')) {
    const cocok = nilai.match(/^\d{4}-\d{2}-\d{2}/)
    if (cocok) return cocok[0]
  }
  return nilai
}

export default function EditBiodataPage() {
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [levelAdmin, setLevelAdmin] = useState('')
  const [aksesSiap, setAksesSiap] = useState(false)

  const [nisInput, setNisInput] = useState('')
  const [nisAktif, setNisAktif] = useState('')
  const [form, setForm] = useState<Record<string, Nilai>>({})
  const [awal, setAwal] = useState<Record<string, Nilai>>({})
  const [tabAktif, setTabAktif] = useState<NamaTab>('Data Pelajar')
  const [loading, setLoading] = useState(false)
  const [menyimpan, setMenyimpan] = useState(false)
  const [mencetak, setMencetak] = useState(false)
  const [error, setError] = useState('')
  const [sukses, setSukses] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const sudahAutoCari = useRef(false)

  const boleh = LEVEL_BOLEH.includes(levelAdmin)
  const adaData = Object.keys(form).length > 0
  const berubah = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(awal),
    [form, awal]
  )

  const fieldPerTab = useMemo(() => {
    const hasil: Record<NamaTab, string[]> = {
      'Data Pelajar': [],
      'Ayah Kandung': [],
      'Ibu Kandung': [],
      'Asal Sekolah': [],
    }
    Object.keys(form).forEach((kunci) => {
      const k = kunciNormal(kunci)
      if (['nis', 'id', 'createdat', 'updatedat', 'tanggalinput', 'tanggalupdate'].includes(k)) {
        return
      }
      hasil[tabDariKunci(kunci)].push(kunci)
    })
    return hasil
  }, [form])

  useEffect(() => {
    const a: any = getAdmin()
    if (a) {
      setKodeAdmin(
        String(a.KodeAdmin || a.kodeAdmin || a.Kode || a.kode || a.Username || a.username || '').trim()
      )
      setLevelAdmin(String(a.LevelAdmin || a.levelAdmin || '').trim().toLowerCase())
    }
    const nisDariUrl = new URLSearchParams(window.location.search).get('nis') || ''
    if (nisDariUrl) setNisInput(normalisasiNis(nisDariUrl))
    setAksesSiap(true)
  }, [])

  useEffect(() => {
    if (!aksesSiap || !boleh || sudahAutoCari.current) return
    if (nisInput) {
      sudahAutoCari.current = true
      cari(nisInput)
    } else {
      inputRef.current?.focus()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aksesSiap, boleh, kodeAdmin])

  async function cari(nisMentah?: string) {
    const nis = normalisasiNis(nisMentah ?? nisInput)
    if (!nis) {
      setError('Ketik NIS dulu')
      inputRef.current?.focus()
      return
    }
    if (!kodeAdmin) {
      setError('KodeAdmin login tidak terbaca, coba logout lalu login lagi')
      return
    }
    if (loading) return

    setLoading(true)
    setError('')
    setSukses('')
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 15000)
    try {
      const r = await fetch(
        `${API}/api/biodata/detail/${encodeURIComponent(nis)}?kodeAdmin=${encodeURIComponent(kodeAdmin)}`,
        { signal: controller.signal }
      )
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || 'Gagal memuat detail biodata')
      const objek = data && typeof data === 'object' && !Array.isArray(data) ? data : null
      if (!objek || !Object.keys(objek).length) {
        throw new Error(`NIS ${nis} tidak ditemukan di biodata`)
      }
      const bersih: Record<string, Nilai> = {}
      Object.entries(objek).forEach(([kunci, nilai]) => {
        bersih[kunci] = nilaiUntukInput(kunci, nilai as Nilai)
      })
      setForm(bersih)
      setAwal(bersih)
      setNisAktif(nis)
      setNisInput(nis)
      setTabAktif('Data Pelajar')
    } catch (e: any) {
      setForm({})
      setAwal({})
      setNisAktif('')
      setError(
        e?.name === 'AbortError'
          ? 'Server terlalu lama menjawab (lebih dari 15 detik) saat memuat detail biodata.'
          : e.message
      )
    } finally {
      window.clearTimeout(timer)
      setLoading(false)
    }
  }

  function ubah(kunci: string, nilai: Nilai) {
    setForm((lama) => ({ ...lama, [kunci]: nilai }))
    setSukses('')
  }

  async function simpan() {
    if (!nisAktif || !adaData || menyimpan) return
    setMenyimpan(true)
    setError('')
    setSukses('')
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 20000)
    try {
      const dataKirim: Record<string, Nilai> = {}
      Object.entries(form).forEach(([kunci, nilai]) => {
        if (typeof awal[kunci] === 'number' && typeof nilai === 'string') {
          dataKirim[kunci] = nilai.trim() === '' ? null : Number(nilai)
        } else {
          dataKirim[kunci] = nilai
        }
      })
      const r = await fetch(
        `${API}/api/biodata/detail/${encodeURIComponent(nisAktif)}?kodeAdmin=${encodeURIComponent(kodeAdmin)}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kodeAdmin, data: dataKirim }),
          signal: controller.signal,
        }
      )
      const hasil = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(hasil.error || 'Gagal menyimpan biodata')
      setAwal(form)
      setSukses(`Biodata NIS ${nisAktif} berhasil disimpan.`)
    } catch (e: any) {
      setError(
        e?.name === 'AbortError'
          ? 'Server terlalu lama menjawab (lebih dari 20 detik) saat menyimpan.'
          : e.message
      )
    } finally {
      window.clearTimeout(timer)
      setMenyimpan(false)
    }
  }

  async function cetakSatu() {
    if (!nisAktif || mencetak) return
    if (berubah) {
      setError('Ada perubahan yang belum disimpan. Klik Simpan Perubahan dulu, baru cetak.')
      return
    }
    setMencetak(true)
    setError('')
    setSukses('')
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 15000)
    try {
      const params = new URLSearchParams({ kodeAdmin, q: nisAktif })
      const r = await fetch(`${API}/api/biodata/daftar?${params.toString()}`, {
        signal: controller.signal,
      })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || 'Gagal menyiapkan cetak biodata')
      const list: BiodataDaftar[] = Array.isArray(data) ? data : []
      const cocok =
        list.find((x) => String(x.nis).trim().toUpperCase() === nisAktif) || null
      if (!cocok) throw new Error(`NIS ${nisAktif} tidak ditemukan untuk dicetak`)
      if (!cetakBiodata([cocok], API)) {
        throw new Error('Gagal membuka cetak biodata')
      }
    } catch (e: any) {
      setError(
        e?.name === 'AbortError'
          ? 'Server terlalu lama menjawab (lebih dari 15 detik) saat menyiapkan cetak.'
          : e.message
      )
    } finally {
      window.clearTimeout(timer)
      setMencetak(false)
    }
  }

  const inputStyle: CSSProperties = {
    width: '100%',
    padding: '11px 12px',
    border: '1px solid #cbd5e1',
    borderRadius: 10,
    fontSize: 14,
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
  const tombolUtama: CSSProperties = {
    padding: '12px 20px',
    borderRadius: 10,
    border: 'none',
    background: '#0b2a4a',
    color: '#fff',
    fontWeight: 800,
    cursor: 'pointer',
  }
  const tombolSimpan: CSSProperties = {
    padding: '12px 22px',
    borderRadius: 10,
    border: 'none',
    background: '#0e7490',
    color: '#fff',
    fontWeight: 800,
    cursor: 'pointer',
  }
  const tombolKedua: CSSProperties = {
    padding: '12px 20px',
    borderRadius: 10,
    border: '1px solid #cbd5e1',
    background: '#fff',
    color: '#475569',
    fontWeight: 800,
    cursor: 'pointer',
    textDecoration: 'none',
    display: 'inline-block',
  }

  if (aksesSiap && !boleh) {
    return (
      <main style={{ maxWidth: 1080, margin: '0 auto', padding: 24, color: '#0f172a' }}>
        <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Edit Biodata</h1>
        <div style={{ ...cardStyle, background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}>
          Halaman Biodata hanya untuk Creator, Supervisor, dan Administrator.
        </div>
      </main>
    )
  }

  return (
    <main style={{ maxWidth: 1080, margin: '0 auto', padding: 24, color: '#0f172a' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 16,
          flexWrap: 'wrap',
          marginBottom: 20,
        }}
      >
        <div>
          <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Edit Biodata</h1>
          <p style={{ margin: 0, color: '#64748b' }}>
            Cari NIS, perbaiki datanya di 4 tab, lalu klik Simpan. NIS tidak bisa diubah.
          </p>
        </div>
        <Link href="/biodata/daftar" style={tombolKedua}>
          Input Cetak Biodata
        </Link>
      </div>

      {error && (
        <div style={{ ...cardStyle, background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}>
          {error}
        </div>
      )}
      {sukses && (
        <div style={{ ...cardStyle, background: '#f0fdf4', borderColor: '#bbf7d0', color: '#166534' }}>
          {sukses}
        </div>
      )}

      <section style={cardStyle}>
        <label style={labelStyle}>NIS</label>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            ref={inputRef}
            style={{ ...inputStyle, flex: '1 1 280px', fontSize: 16, padding: '12px 14px' }}
            value={nisInput}
            onChange={(e) => setNisInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') cari()
            }}
            placeholder="Contoh 20240002"
            inputMode="numeric"
          />
          <button
            type="button"
            style={{ ...tombolUtama, background: loading ? '#94a3b8' : '#0b2a4a' }}
            onClick={() => cari()}
            disabled={loading}
          >
            {loading ? 'Memuat...' : 'Cari NIS'}
          </button>
        </div>
      </section>

      {adaData && (
        <section style={cardStyle}>
          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginBottom: 18 }}>
            <div
              style={{
                width: 96,
                height: 128,
                borderRadius: 10,
                background: '#f1f5f9',
                border: '1px solid #e2e8f0',
                overflow: 'hidden',
                flex: '0 0 auto',
              }}
            >
              <img
                key={nisAktif}
                src={`${API}/reload/${encodeURIComponent(nisAktif)}.jpg`}
                alt=""
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                onError={(e) => {
                  const img = e.currentTarget
                  if (!img.dataset.coba) {
                    img.dataset.coba = '1'
                    img.src = `${API}/reload/D${encodeURIComponent(nisAktif)}.jpg`
                  } else {
                    img.style.display = 'none'
                  }
                }}
              />
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 850 }}>
                {String(form.Nama || form.nama || '-')}
              </div>
              <div style={{ color: '#64748b', marginTop: 4 }}>NIS {nisAktif}</div>
              <div style={{ color: berubah ? '#b45309' : '#64748b', marginTop: 8, fontWeight: 700 }}>
                {berubah ? 'Ada perubahan yang belum disimpan' : 'Belum ada perubahan'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
            {TAB.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setTabAktif(tab)}
                style={{
                  padding: '10px 16px',
                  borderRadius: 999,
                  border: tabAktif === tab ? '1px solid #0b2a4a' : '1px solid #cbd5e1',
                  background: tabAktif === tab ? '#0b2a4a' : '#fff',
                  color: tabAktif === tab ? '#fff' : '#334155',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {tab} ({fieldPerTab[tab].length})
              </button>
            ))}
          </div>

          {fieldPerTab[tabAktif].length === 0 ? (
            <div style={{ color: '#64748b', padding: '18px 0' }}>
              Tidak ada kolom {tabAktif.toLowerCase()} pada data ini.
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: 16,
              }}
            >
              {fieldPerTab[tabAktif].map((kunci) => {
                const nilai = form[kunci]
                const k = kunciNormal(kunci)
                const panjang =
                  k.includes('alamat') || k.includes('keterangan') || k.includes('catatan')
                return (
                  <div key={kunci} style={panjang ? { gridColumn: '1 / -1' } : undefined}>
                    <label style={labelStyle}>{labelDariKunci(kunci)}</label>
                    {typeof nilai === 'boolean' ? (
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: '11px 12px',
                          border: '1px solid #cbd5e1',
                          borderRadius: 10,
                          background: '#fff',
                          fontWeight: 700,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={nilai}
                          onChange={(e) => ubah(kunci, e.target.checked)}
                        />
                        {nilai ? 'Ya' : 'Tidak'}
                      </label>
                    ) : panjang ? (
                      <textarea
                        style={{ ...inputStyle, minHeight: 82, resize: 'vertical' }}
                        value={nilai == null ? '' : String(nilai)}
                        onChange={(e) => ubah(kunci, e.target.value)}
                      />
                    ) : (
                      <input
                        style={inputStyle}
                        type={k.includes('tanggal') ? 'date' : 'text'}
                        value={nilai == null ? '' : String(nilai)}
                        onChange={(e) => ubah(kunci, e.target.value)}
                      />
                    )}
                  </div>
                )
              })}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 22 }}>
            <button
              type="button"
              style={{
                ...tombolSimpan,
                background: menyimpan || !berubah ? '#94a3b8' : '#0e7490',
                cursor: menyimpan || !berubah ? 'not-allowed' : 'pointer',
              }}
              onClick={simpan}
              disabled={menyimpan || !berubah}
            >
              {menyimpan ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
            <button
              type="button"
              style={{
                ...tombolUtama,
                background: mencetak ? '#94a3b8' : '#0b2a4a',
                cursor: mencetak ? 'not-allowed' : 'pointer',
              }}
              onClick={cetakSatu}
              disabled={mencetak}
            >
              {mencetak ? 'Menyiapkan Cetak...' : 'Cetak Biodata Ini'}
            </button>
            <button
              type="button"
              style={tombolKedua}
              onClick={() => {
                setForm(awal)
                setSukses('')
              }}
              disabled={!berubah || menyimpan}
            >
              Batalkan Perubahan
            </button>
          </div>
        </section>
      )}
    </main>
  )
}

