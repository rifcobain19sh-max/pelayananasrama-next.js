'use client'

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { getAdmin } from '@/lib/auth'
import { useAksesMenu } from '@/lib/akses'
import Toast, { type ToastData } from '@/components/Toast'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'
const ASRAMA_OPTIONS = ['Persahabatan', 'Al Madani', 'Al Musthafa', 'Al Fajr', 'Al Nur']
const UNIT_OPTIONS = [
  { nilai: 'TOKO', label: 'Toko' },
  { nilai: 'KANTIN', label: 'Kantin' },
  { nilai: 'CAFE_KITA', label: 'Cafe Kita' },
  { nilai: 'BARBERSHOP', label: 'Barbershop' },
  { nilai: 'KITCHEN', label: 'Kitchen' },
  { nilai: 'GARMENT', label: 'Garment' },
]

type Kamar = {
  kamar: string
  jumlahPelajar: number
  kodeWaliKamar: string | null
  namaWaliKamar: string | null
}

type WaliKamar = {
  kode: string
  nama: string
}

type Pelajar = {
  noinduk: string
  nama: string
  gender: string
  tingkat: string
  kelas: string
  kamar: string
  asrama: string
  urlFoto: string | null
  sumber: string
  saldoAkhir: number
  cadangan: number
  bisaDipakai: number
  terpakaiHariIni: number
  sisaBoleh: number
  statusKode: string
  statusSaldo: string
}

type HasilSimpan = {
  noDaftar: string
  jumlahSantri: number
  totalMaksimal: number
}

function tanggalHariIni() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function formatTanggal(tanggal: string) {
  const [y, m, d] = tanggal.split('-')
  if (!y || !m || !d) return tanggal || '-'
  return `${d}/${m}/${y}`
}

function formatUang(nilai: number | null | undefined) {
  const n = Number(nilai || 0)
  return `Rp ${n.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
}

function formatAngkaInput(nilai: string) {
  return nilai ? Number(nilai).toLocaleString('id-ID') : ''
}

function gayaStatus(kode: string): CSSProperties {
  if (kode === 'bisa-dipakai') return { background: '#DCFCE7', color: '#166534' }
  if (kode === 'tepat-cadangan') return { background: '#FEF3C7', color: '#92400E' }
  if (kode === 'belum-cukup') return { background: '#FFEDD5', color: '#9A3412' }
  if (kode === 'kosong-minus') return { background: '#FEE2E2', color: '#991B1B' }
  return { background: '#E2E8F0', color: '#475569' }
}

function FotoPelajar({ row }: { row: Pelajar }) {
  const [gagal, setGagal] = useState(false)
  const path = String(row.urlFoto || '').trim()
  const src = !path
    ? ''
    : path.startsWith('http://') || path.startsWith('https://')
      ? path
      : `${API}/${path.replace(/^\/+/, '')}`

  useEffect(() => { setGagal(false) }, [src])

  if (!src || gagal) {
    const inisial = row.nama.split(/\s+/).filter(Boolean).slice(0, 2).map((k) => k[0]).join('').toUpperCase()
    return (
      <div style={{
        width: 42, height: 42, flex: '0 0 42px', display: 'grid', placeItems: 'center',
        borderRadius: 10, background: '#E0F2F2', color: '#0B6B6B', fontWeight: 800, fontSize: 13,
      }}>
        {inisial || '?'}
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={row.nama}
      onError={() => setGagal(true)}
      style={{ width: 42, height: 42, flex: '0 0 42px', objectFit: 'cover', borderRadius: 10, background: '#F1F5F9' }}
    />
  )
}

export default function InputBelanjaPU() {
  const aksesHalaman = useAksesMenu('TRX_BELANJA_PU')
  const [admin, setAdmin] = useState<any>(null)
  const [adminSiap, setAdminSiap] = useState(false)
  const [tanggal, setTanggal] = useState(tanggalHariIni)
  const [jenisUnit, setJenisUnit] = useState('')
  const [asrama, setAsrama] = useState('')
  const [kamar, setKamar] = useState('')
  const [kamarList, setKamarList] = useState<Kamar[]>([])
  const [loadingKamar, setLoadingKamar] = useState(false)
  const [waliList, setWaliList] = useState<WaliKamar[]>([])
  const [kodeWaliKamar, setKodeWaliKamar] = useState('')
  const [pelajar, setPelajar] = useState<Pelajar[]>([])
  const [sudahMuat, setSudahMuat] = useState(false)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [nominal, setNominal] = useState<Record<string, string>>({})
  const [keterangan, setKeterangan] = useState<Record<string, string>>({})
  const [catatan, setCatatan] = useState('')
  const [saving, setSaving] = useState(false)
  const [hasil, setHasil] = useState<HasilSimpan | null>(null)
  const [toast, setToast] = useState<ToastData | null>(null)
  const tabelRef = useRef<HTMLDivElement | null>(null)

  const kodeAdmin = admin?.KodeAdmin || admin?.Username || ''
  const asramaLogin = admin?.AsramaAdmin || admin?.asramaAdmin || ''
  const asramaTerkunci = ASRAMA_OPTIONS.includes(asramaLogin)
  const labelUnit = UNIT_OPTIONS.find((u) => u.nilai === jenisUnit)?.label || ''
  const kamarTerpilih = kamarList.find((k) => k.kamar === kamar)

  function tampilToast(tipe: 'sukses' | 'error', pesan: string) {
    setToast({ id: Date.now(), tipe, pesan })
  }

  function bersihkanIsiKamar() {
    setPelajar([])
    setWaliList([])
    setKodeWaliKamar('')
    setNominal({})
    setKeterangan({})
    setCatatan('')
    setSudahMuat(false)
  }

  function ubahHeader() {
    bersihkanIsiKamar()
    setHasil(null)
  }

  useEffect(() => {
    setAdmin(getAdmin())
    setAdminSiap(true)
  }, [])

  useEffect(() => {
    if (!adminSiap) return
    if (asramaTerkunci) setAsrama(asramaLogin)
    else if (!asrama) setAsrama('Persahabatan')
  }, [adminSiap, asramaTerkunci, asramaLogin, asrama])

  useEffect(() => {
    if (aksesHalaman !== 'boleh' || !kodeAdmin || !asrama || !tanggal) return
    let aktif = true
    setLoadingKamar(true)
    const params = new URLSearchParams({ kodeAdmin, asrama, tanggal })
    fetch(`${API}/api/belanja-pu/kamar?${params.toString()}`)
      .then(async (r) => {
        const d = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error(d.error || 'Gagal mengambil daftar kamar')
        return d
      })
      .then((d) => {
        if (!aktif) return
        const data: Kamar[] = d.data || []
        setKamarList(data)
        setKamar((prev) => (data.some((x) => x.kamar === prev) ? prev : ''))
      })
      .catch((e: any) => {
        if (!aktif) return
        setKamarList([])
        tampilToast('error', e.message || 'Gagal mengambil daftar kamar')
      })
      .finally(() => { if (aktif) setLoadingKamar(false) })
    return () => { aktif = false }
  }, [aksesHalaman, kodeAdmin, asrama, tanggal])

  async function muatIsiKamar(scroll = true) {
    if (!jenisUnit) {
      tampilToast('error', 'Pilih unit dulu: Toko, Kantin, Cafe Kita, Barbershop, Kitchen, atau Garment.')
      return
    }
    if (!asrama || !kamar) {
      tampilToast('error', 'Pilih asrama dan kamar dulu.')
      return
    }
    setLoadingDetail(true)
    try {
      const params = new URLSearchParams({ kodeAdmin, asrama, kamar, tanggal, jenisUnit })
      const r = await fetch(`${API}/api/belanja-pu/kamar/detail?${params.toString()}`)
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error || 'Gagal mengambil isi kamar')
      setPelajar(d.data || [])
      const daftarWali: WaliKamar[] = d.daftarWaliKamar || (d.waliKamar ? [d.waliKamar] : [])
      setWaliList(daftarWali)
      setKodeWaliKamar(d.waliKamar?.kode || daftarWali[0]?.kode || '')
      setNominal({})
      setKeterangan({})
      setSudahMuat(true)
      if (scroll) {
        setTimeout(() => tabelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
      }
    } catch (e: any) {
      tampilToast('error', e.message || 'Gagal mengambil isi kamar')
    } finally {
      setLoadingDetail(false)
    }
  }

  const barisTerisi = useMemo(
    () => pelajar
      .map((p) => ({ ...p, nominal: Number(nominal[p.noinduk] || 0) }))
      .filter((p) => p.nominal > 0),
    [pelajar, nominal]
  )
  const totalMaksimal = barisTerisi.reduce((s, p) => s + p.nominal, 0)
  const adaMelebihi = barisTerisi.some((p) => p.nominal > Number(p.sisaBoleh || 0))

  function ubahNominal(noinduk: string, nilai: string) {
    const bersih = nilai.replace(/\D/g, '').replace(/^0+(?=\d)/, '')
    setNominal((prev) => ({ ...prev, [noinduk]: bersih }))
  }

  function nominalKeyDown(e: any, index: number) {
    if (e.key !== 'Enter') return
    e.preventDefault()
    for (let i = index + 1; i < pelajar.length; i++) {
      const next = document.querySelector<HTMLInputElement>(`input[data-nominal-index="${i}"]`)
      if (next && !next.disabled) {
        next.focus()
        next.select()
        break
      }
    }
  }

  async function simpan() {
    if (!sudahMuat) {
      tampilToast('error', 'Muat isi kamar dulu.')
      return
    }
    if (barisTerisi.length === 0) {
      tampilToast('error', 'Isi nominal maksimal belanja minimal untuk 1 pelajar.')
      return
    }
    if (adaMelebihi) {
      tampilToast('error', 'Ada nominal yang melebihi sisa boleh pelajar.')
      return
    }
    setSaving(true)
    try {
      const r = await fetch(`${API}/api/belanja-pu/simpan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kodeAdmin,
          tanggal,
          jenisUnit,
          asrama,
          kamar,
          kodeWaliKamar: kodeWaliKamar || undefined,
          catatan: catatan.trim() || undefined,
          items: barisTerisi.map((p) => ({
            noinduk: p.noinduk,
            maksimalBelanja: p.nominal,
            keterangan: (keterangan[p.noinduk] || '').trim() || undefined,
          })),
        }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error || 'Gagal menyimpan daftar belanja')
      setHasil({ noDaftar: d.noDaftar, jumlahSantri: d.jumlahSantri, totalMaksimal: d.totalMaksimal })
      tampilToast('sukses', `Daftar ${d.noDaftar} tersimpan untuk ${d.jumlahSantri} pelajar.`)
      setCatatan('')
      await muatIsiKamar(false)
    } catch (e: any) {
      tampilToast('error', e.message || 'Gagal menyimpan daftar belanja')
    } finally {
      setSaving(false)
    }
  }

  if (!adminSiap || aksesHalaman === 'loading') {
    return (
      <div>
        <h1 className="page-title">Input Belanja Pelayanan Umum</h1>
        <div className="card"><div className="empty">Memuat akses...</div></div>
      </div>
    )
  }

  if (aksesHalaman !== 'boleh') {
    return (
      <div>
        <h1 className="page-title">Input Belanja Pelayanan Umum</h1>
        <div className="card">
          <p style={{ color: '#B91C1C', fontWeight: 700, margin: 0 }}>
            Akses ditolak. Akun kamu belum diberi akses Input Belanja PU. Minta admin mencentang menu Input Belanja PU di Akses User.
          </p>
        </div>
      </div>
    )
  }

  const uangStyle: CSSProperties = { textAlign: 'right', whiteSpace: 'nowrap' }

  return (
    <div>
      <Toast toast={toast} onTutup={() => setToast(null)} />
      <h1 className="page-title">Input Belanja Pelayanan Umum</h1>
      <p style={{ color: '#6B7280', fontSize: 13.5, margin: '0 0 16px' }}>
        Buat daftar belanja per kamar untuk Toko, Kantin, Cafe Kita, Barbershop, Kitchen, atau Garment. Nominal tiap pelajar tidak boleh
        melebihi sisa boleh setelah cadangan dan daftar lain pada tanggal yang sama.
        {admin ? ` Petugas: ${admin.NamaAdmin || admin.namaAdmin || kodeAdmin} - ${admin.LevelAdmin || admin.levelAdmin || ''} - ${asramaLogin || ''}.` : ''}
      </p>

      {hasil && (
        <div style={{
          marginBottom: 16, borderRadius: 12, border: '1px solid #A7F3D0', background: '#ECFDF5',
          padding: '12px 14px', color: '#065F46', fontSize: 13.5,
        }}>
          Terakhir tersimpan: <b>{hasil.noDaftar}</b> - {hasil.jumlahSantri} pelajar - total maksimal <b>{formatUang(hasil.totalMaksimal)}</b>.
          Saldo di bawah sudah dimuat ulang, kamar yang sama bisa dibuatkan daftar unit lain.
        </div>
      )}

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Tanggal</label>
            <input
              type="date"
              className="form-input"
              value={tanggal}
              onChange={(e) => { setTanggal(e.target.value); ubahHeader() }}
            />
            <span style={{ display: 'block', marginTop: 4, fontSize: 12, color: '#64748B' }}>{formatTanggal(tanggal)}</span>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Unit</label>
            <select
              className="form-select"
              value={jenisUnit}
              onChange={(e) => { setJenisUnit(e.target.value); ubahHeader() }}
            >
              <option value="">Pilih Unit</option>
              {UNIT_OPTIONS.map((u) => <option key={u.nilai} value={u.nilai}>{u.label}</option>)}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Asrama</label>
            <select
              className="form-select"
              value={asrama}
              disabled={asramaTerkunci}
              onChange={(e) => { setAsrama(e.target.value); setKamar(''); setKamarList([]); ubahHeader() }}
            >
              {ASRAMA_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Kamar</label>
            <select
              className="form-select"
              value={kamar}
              disabled={loadingKamar || !asrama}
              onChange={(e) => { setKamar(e.target.value); ubahHeader() }}
            >
              <option value="">{loadingKamar ? 'Memuat kamar...' : 'Pilih Kamar'}</option>
              {kamarList.map((k) => (
                <option key={k.kamar} value={k.kamar}>
                  Kamar {k.kamar} ({k.jumlahPelajar} pelajar)
                </option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Wali Kamar</label>
            {waliList.length > 1 ? (
              <select className="form-select" value={kodeWaliKamar} onChange={(e) => setKodeWaliKamar(e.target.value)}>
                {waliList.map((w) => <option key={w.kode} value={w.kode}>{w.nama}</option>)}
              </select>
            ) : (
              <input
                className="form-input"
                readOnly
                value={waliList[0]?.nama || kamarTerpilih?.namaWaliKamar || ''}
                placeholder="Muat isi kamar dulu"
              />
            )}
          </div>
        </div>

        <div className="form-group" style={{ marginTop: 12, marginBottom: 0 }}>
          <label>Catatan Daftar (opsional)</label>
          <input
            className="form-input"
            value={catatan}
            maxLength={255}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="Contoh: daftar susulan dari wali kamar"
          />
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14, alignItems: 'center' }}>
          <button className="btn btn-navy" onClick={() => muatIsiKamar()} disabled={loadingDetail || loadingKamar}>
            {loadingDetail ? 'Memuat...' : 'Muat Isi Kamar'}
          </button>
          <span style={{ fontSize: 12.5, color: '#64748B' }}>
            {kamarTerpilih
              ? `Kamar ${kamarTerpilih.kamar}: ${kamarTerpilih.jumlahPelajar} pelajar${kamarTerpilih.namaWaliKamar ? ` - Wali: ${kamarTerpilih.namaWaliKamar}` : ''}`
              : 'Daftar kamar mengikuti asrama yang dipilih.'}
          </span>
        </div>
      </div>

      {!sudahMuat && (
        <div className="card">
          <div className="empty">Pilih tanggal, unit, asrama, dan kamar, lalu klik Muat Isi Kamar.</div>
        </div>
      )}

      {sudahMuat && (
        <div ref={tabelRef} className="card" style={{ scrollMarginTop: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 16 }}>Isi Kamar {kamar} - {labelUnit}</h2>
              <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#64748B' }}>
                Kosongkan nominal untuk pelajar yang tidak ikut daftar ini. Enter pindah ke nominal berikutnya.
              </p>
            </div>
            <div style={{ fontSize: 13.5, color: '#334155' }}>
              Terisi: <b>{barisTerisi.length}</b> dari {pelajar.length} pelajar - Total: <b>{formatUang(totalMaksimal)}</b>
            </div>
          </div>

          {pelajar.length === 0 ? (
            <div className="empty" style={{ marginTop: 14 }}>Tidak ada pelajar di kamar ini.</div>
          ) : (
            <div className="table-wrap" style={{ marginTop: 14 }}>
              <table className="table-admin" style={{ minWidth: 1180 }}>
                <thead>
                  <tr>
                    <th style={{ width: 44 }}>No</th>
                    <th>Pelajar</th>
                    <th style={uangStyle}>Saldo</th>
                    <th style={uangStyle}>Cadangan</th>
                    <th style={uangStyle}>Bisa Dipakai</th>
                    <th style={uangStyle}>Terpakai Hari Ini</th>
                    <th style={uangStyle}>Sisa Boleh</th>
                    <th>Status</th>
                    <th style={{ width: 170 }}>Maksimal Belanja</th>
                    <th style={{ width: 210 }}>Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  {pelajar.map((p, index) => {
                    const nilai = Number(nominal[p.noinduk] || 0)
                    const melebihi = nilai > Number(p.sisaBoleh || 0)
                    const tidakBisa = Number(p.sisaBoleh || 0) <= 0
                    return (
                      <tr key={p.noinduk}>
                        <td>{index + 1}</td>
                        <td>
                          <div style={{ display: 'flex', gap: 10, alignItems: 'center', minWidth: 210 }}>
                            <FotoPelajar row={p} />
                            <div>
                              <div style={{ fontWeight: 700 }}>{p.nama}</div>
                              <div style={{ fontSize: 12, color: '#64748B' }}>
                                {p.noinduk} - {p.tingkat} - {p.kelas}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td style={uangStyle}>{formatUang(p.saldoAkhir)}</td>
                        <td style={uangStyle}>{formatUang(p.cadangan)}</td>
                        <td style={uangStyle}>{formatUang(p.bisaDipakai)}</td>
                        <td style={{ ...uangStyle, fontWeight: p.terpakaiHariIni > 0 ? 700 : 400, color: p.terpakaiHariIni > 0 ? '#92400E' : undefined }}>
                          {formatUang(p.terpakaiHariIni)}
                        </td>
                        <td style={{ ...uangStyle, fontWeight: 800, color: tidakBisa ? '#991B1B' : '#166534' }}>
                          {formatUang(p.sisaBoleh)}
                        </td>
                        <td>
                          <span style={{
                            ...gayaStatus(p.statusKode),
                            display: 'inline-block', padding: '3px 8px', borderRadius: 999,
                            fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap',
                          }}>
                            {p.statusSaldo}
                          </span>
                        </td>
                        <td>
                          <input
                            type="text"
                            inputMode="numeric"
                            autoComplete="off"
                            className="form-input"
                            data-nominal-index={index}
                            value={formatAngkaInput(nominal[p.noinduk] || '')}
                            disabled={tidakBisa}
                            placeholder="0"
                            onChange={(e) => ubahNominal(p.noinduk, e.target.value)}
                            onKeyDown={(e) => nominalKeyDown(e, index)}
                            onFocus={(e) => e.currentTarget.select()}
                            style={{ textAlign: 'right', borderColor: melebihi ? '#DC2626' : undefined }}
                          />
                          {melebihi && (
                            <span style={{ display: 'block', marginTop: 4, fontSize: 11.5, color: '#B91C1C' }}>
                              Melebihi sisa boleh {formatUang(p.sisaBoleh)}
                            </span>
                          )}
                          {tidakBisa && !melebihi && (
                            <span style={{ display: 'block', marginTop: 4, fontSize: 11.5, color: '#64748B' }}>
                              Tidak bisa belanja
                            </span>
                          )}
                        </td>
                        <td>
                          <input
                            type="text"
                            className="form-input"
                            value={keterangan[p.noinduk] || ''}
                            disabled={tidakBisa}
                            maxLength={200}
                            placeholder="Opsional"
                            onChange={(e) => setKeterangan((prev) => ({ ...prev, [p.noinduk]: e.target.value }))}
                          />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'right', fontWeight: 800 }}>
                      Total maksimal belanja ({barisTerisi.length} pelajar)
                    </td>
                    <td style={{ ...uangStyle, fontWeight: 800 }}>{formatUang(totalMaksimal)}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}

          <div style={{
            display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap',
            alignItems: 'center', marginTop: 14,
          }}>
            <div style={{ fontSize: 13.5, color: '#334155' }}>
              {adaMelebihi
                ? <span style={{ color: '#B91C1C', fontWeight: 700 }}>Perbaiki nominal yang melebihi sisa boleh dulu.</span>
                : <>Siap simpan: <b>{barisTerisi.length} pelajar</b> - <b>{formatUang(totalMaksimal)}</b></>}
            </div>
            <button
              className="btn btn-teal"
              onClick={simpan}
              disabled={saving || loadingDetail || barisTerisi.length === 0 || adaMelebihi}
            >
              {saving ? 'Menyimpan...' : 'Simpan Daftar'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}