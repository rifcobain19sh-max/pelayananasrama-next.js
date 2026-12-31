'use client'

import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { getAdmin } from '@/lib/auth'
import { useAksesMenu } from '@/lib/akses'
import Toast, { type ToastData } from '@/components/Toast'

const API = process.env.NEXT_PUBLIC_API_URL || ''
const TAHUN_OPTIONS = Array.from({ length: 8 }, (_, i) => 2024 + i)

type CadanganRow = {
  idCadangan: string | null
  asrama: string
  tingkat: string
  jumlahPelajar: number
  nominalCadangan: number | null
  keterangan: string | null
  status: string | null
  diubahOleh: string | null
  diubahPada: string | null
  terdaftar: boolean
}

type CadanganResponse = {
  tahun: number
  semester: number
  ringkasan: {
    jumlahKombinasi: number
    jumlahTerdaftar: number
    jumlahBelumDiatur: number
    totalPelajar: number
  }
  data: CadanganRow[]
}

type EditRow = {
  nominal: string
  keterangan: string
}

type Konfirmasi = {
  judul: string
  pesan: string
  labelTombol: string
  warnaTombol: string
  aksi: () => void | Promise<void>
}

function kunciRow(row: CadanganRow) {
  return `${row.asrama.toLowerCase()}|${row.tingkat.toLowerCase()}`
}

function hanyaDigit(nilai: string) {
  return nilai.replace(/\D/g, '')
}

function formatAngka(nilai: number | null | undefined) {
  return new Intl.NumberFormat('id-ID').format(Number(nilai) || 0)
}

function formatRupiah(nilai: number | null | undefined) {
  if (nilai === null || nilai === undefined) return '-'
  const angka = Number(nilai) || 0
  const adaSen = Math.abs(angka - Math.round(angka)) > 0.000001
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: adaSen ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(angka)
}

function formatTanggalWaktu(iso: string | null | undefined) {
  if (!iso) return '-'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

function periodeBerikutnya(tahun: number, semester: number) {
  return semester === 1 ? { tahun, semester: 2 } : { tahun: tahun + 1, semester: 1 }
}

function gayaStatus(row: CadanganRow): CSSProperties {
  if (!row.terdaftar) return { background: '#FFEDD5', color: '#9A3412' }
  if (String(row.status || '').toLowerCase() === 'terkunci') return { background: '#FEE2E2', color: '#991B1B' }
  return { background: '#DCFCE7', color: '#166534' }
}

export default function CadanganTabungan() {
  const sekarang = new Date()
  const tahunAwal = sekarang.getFullYear()
  const semesterAwal = sekarang.getMonth() < 6 ? 1 : 2
  const berikutnya = periodeBerikutnya(tahunAwal, semesterAwal)

  const [tahun, setTahun] = useState(tahunAwal)
  const [semester, setSemester] = useState(semesterAwal)
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [levelLogin, setLevelLogin] = useState('')
  const [asramaLogin, setAsramaLogin] = useState('')
  const [adminSiap, setAdminSiap] = useState(false)

  const [data, setData] = useState<CadanganResponse | null>(null)
  const [edits, setEdits] = useState<Record<string, EditRow>>({})
  const [filterAsrama, setFilterAsrama] = useState('')
  const [alasan, setAlasan] = useState('')
  const [nominalMassal, setNominalMassal] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState<ToastData | null>(null)
  const [konfirmasi, setKonfirmasi] = useState<Konfirmasi | null>(null)

  const [dariTahun, setDariTahun] = useState(tahunAwal)
  const [dariSemester, setDariSemester] = useState(semesterAwal)
  const [keTahun, setKeTahun] = useState(berikutnya.tahun)
  const [keSemester, setKeSemester] = useState(berikutnya.semester)
  const [menyalin, setMenyalin] = useState(false)

  const aksesHalaman = useAksesMenu('CADANGAN_TABUNGAN')
  const canAccess = aksesHalaman === 'boleh'
  const bolehKelola = ['CREATOR', 'SUPERVISOR', 'ADMINISTRATOR'].includes(levelLogin.toUpperCase())

  function tampilToast(tipe: 'sukses' | 'error', pesan: string) {
    setToast({ id: Date.now(), tipe, pesan })
  }

  useEffect(() => {
    const a: any = getAdmin()
    if (a) {
      setKodeAdmin(a.KodeAdmin || a.Username || '')
      setLevelLogin(a.LevelAdmin || '')
      setAsramaLogin(String(a.AsramaAdmin || '').replace(/-/g, ' '))
    }
    setAdminSiap(true)
  }, [])

  const load = useCallback(async () => {
    if (!kodeAdmin || !canAccess) return
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ kodeAdmin, tahun: String(tahun), semester: String(semester) })
      const r = await fetch(`${API}/api/tabungan/cadangan?${params.toString()}`)
      const d: CadanganResponse = await r.json().catch(() => ({} as CadanganResponse))
      if (!r.ok) throw new Error((d as any).error || (d as any).message || 'Gagal memuat cadangan tabungan')
      setData(d)
      setEdits(Object.fromEntries(d.data.map((row) => [
        kunciRow(row),
        {
          nominal: row.nominalCadangan === null ? '' : String(Math.trunc(row.nominalCadangan)),
          keterangan: row.keterangan || '',
        },
      ])))
    } catch (e: any) {
      setData(null)
      setEdits({})
      setError(e.message || 'Gagal memuat cadangan tabungan')
    }
    setLoading(false)
  }, [kodeAdmin, canAccess, tahun, semester])

  useEffect(() => { load() }, [load])

  const rows = data?.data || []

  const dirtyRows = useMemo(() => rows.filter((row) => {
    const edit = edits[kunciRow(row)]
    if (!edit) return false
    const nominalBaru = edit.nominal === '' ? null : Number(edit.nominal)
    const keteranganBaru = edit.keterangan.trim() || null
    return nominalBaru !== row.nominalCadangan || keteranganBaru !== (row.keterangan || null)
  }), [rows, edits])

  const adaNominalBerubah = dirtyRows.some((row) => {
    const edit = edits[kunciRow(row)]
    return row.terdaftar && edit && Number(edit.nominal || 0) !== row.nominalCadangan
  })

  const asramaOptions = useMemo(
    () => Array.from(new Set(rows.map((row) => row.asrama))).sort((a, b) => a.localeCompare(b, 'id')),
    [rows]
  )

  const rowsTampil = useMemo(
    () => rows.filter((row) => !filterAsrama || row.asrama === filterAsrama),
    [rows, filterAsrama]
  )

  const grupAsrama = useMemo(() => {
    const grup = new Map<string, CadanganRow[]>()
    for (const row of rowsTampil) {
      const daftar = grup.get(row.asrama) || []
      daftar.push(row)
      grup.set(row.asrama, daftar)
    }
    return Array.from(grup.entries())
  }, [rowsTampil])

  const estimasiTertahan = useMemo(() => rows.reduce((total, row) => {
    const edit = edits[kunciRow(row)]
    const nominal = edit && edit.nominal !== '' ? Number(edit.nominal) : row.nominalCadangan
    return total + (nominal === null || nominal === undefined ? 0 : nominal * row.jumlahPelajar)
  }, 0), [rows, edits])

  function ubahPeriode(tahunBaru: number, semesterBaru: number) {
    if (tahunBaru === tahun && semesterBaru === semester) return
    if (dirtyRows.length === 0) {
      setTahun(tahunBaru)
      setSemester(semesterBaru)
      return
    }
    setKonfirmasi({
      judul: 'Buang perubahan yang belum disimpan?',
      pesan: `Ada ${dirtyRows.length} baris cadangan yang sudah diubah tapi belum disimpan. Pindah periode akan membuang perubahan itu.`,
      labelTombol: 'Buang dan Pindah',
      warnaTombol: '#8B0000',
      aksi: () => {
        setKonfirmasi(null)
        setAlasan('')
        setTahun(tahunBaru)
        setSemester(semesterBaru)
      },
    })
  }

  function terapkanMassal() {
    if (!nominalMassal) {
      tampilToast('error', 'Isi nominal massal dulu.')
      return
    }
    setEdits((lama) => {
      const baru = { ...lama }
      for (const row of rowsTampil) {
        if (String(row.status || '').toLowerCase() === 'terkunci') continue
        const kunci = kunciRow(row)
        baru[kunci] = { nominal: nominalMassal, keterangan: baru[kunci]?.keterangan || '' }
      }
      return baru
    })
    tampilToast('sukses', `Nominal ${formatRupiah(Number(nominalMassal))} diterapkan ke ${rowsTampil.length} baris yang tampil. Belum tersimpan.`)
  }

  async function simpan() {
    if (dirtyRows.length === 0 || saving) return

    for (const row of dirtyRows) {
      const edit = edits[kunciRow(row)]
      if (!edit || edit.nominal === '') {
        tampilToast('error', `Nominal ${row.asrama} ${row.tingkat} tidak boleh kosong.`)
        return
      }
      if (edit.keterangan.trim().length > 255) {
        tampilToast('error', `Keterangan ${row.asrama} ${row.tingkat} maksimal 255 karakter.`)
        return
      }
    }
    if (alasan.trim().length > 255) {
      tampilToast('error', 'Alasan maksimal 255 karakter.')
      return
    }
    if (adaNominalBerubah && !alasan.trim()) {
      tampilToast('error', 'Isi alasan perubahan nominal untuk catatan log cadangan.')
      return
    }

    setSaving(true)
    try {
      const r = await fetch(`${API}/api/tabungan/cadangan/simpan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kodeAdmin,
          tahun,
          semester,
          alasan: alasan.trim(),
          items: dirtyRows.map((row) => {
            const edit = edits[kunciRow(row)]
            return {
              asrama: row.asrama,
              tingkat: row.tingkat,
              nominalCadangan: Number(edit.nominal),
              keterangan: edit.keterangan.trim(),
            }
          }),
        }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error || d.message || 'Gagal menyimpan cadangan')
      tampilToast('sukses', `Cadangan tersimpan. Baru ${formatAngka(d.baru)}, diubah ${formatAngka(d.diubah)}, tidak berubah ${formatAngka(d.tidakBerubah)}.`)
      setAlasan('')
      await load()
    } catch (e: any) {
      tampilToast('error', e.message || 'Gagal menyimpan cadangan')
    }
    setSaving(false)
  }

  async function salin() {
    if (menyalin) return
    setMenyalin(true)
    try {
      const r = await fetch(`${API}/api/tabungan/cadangan/salin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kodeAdmin, dariTahun, dariSemester, keTahun, keSemester }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error || d.message || 'Gagal menyalin cadangan')
      setKonfirmasi(null)
      tampilToast('sukses', Number(d.tersalin) > 0
        ? `${formatAngka(d.tersalin)} kombinasi cadangan tersalin ke ${keTahun} Semester ${keSemester}.`
        : 'Tidak ada yang tersalin. Kombinasi tujuan kemungkinan sudah terdaftar semua.')
      if (keTahun === tahun && keSemester === semester) await load()
    } catch (e: any) {
      tampilToast('error', e.message || 'Gagal menyalin cadangan')
    }
    setMenyalin(false)
  }

  function mintaSalin() {
    if (dariTahun === keTahun && dariSemester === keSemester) {
      tampilToast('error', 'Periode asal dan tujuan tidak boleh sama.')
      return
    }
    setKonfirmasi({
      judul: 'Salin cadangan antarperiode?',
      pesan: `Cadangan ${dariTahun} Semester ${dariSemester} akan disalin ke ${keTahun} Semester ${keSemester}. Kombinasi yang sudah ada di tujuan tidak ditimpa.`,
      labelTombol: 'Salin Cadangan',
      warnaTombol: '#0F766E',
      aksi: salin,
    })
  }

  if (!adminSiap || aksesHalaman === 'loading') {
    return (
      <div>
        <h1 className="page-title">Cadangan Tabungan</h1>
        <div className="card"><div className="empty">Memuat akses...</div></div>
      </div>
    )
  }

  if (!canAccess) {
    return (
      <div>
        <h1 className="page-title">Cadangan Tabungan</h1>
        <div className="card">
          <p style={{ color: '#B91C1C', fontWeight: 700, margin: 0 }}>
            Akses ditolak. Akun kamu belum diberi akses Cadangan Tabungan. Minta admin mencentang menu Cadangan Tabungan di Akses User.
          </p>
        </div>
      </div>
    )
  }

  const ringkasan = data?.ringkasan
  const uangStyle: CSSProperties = { textAlign: 'right', whiteSpace: 'nowrap' }

  return (
    <div>
      <Toast toast={toast} onTutup={() => setToast(null)} />
      <h1 className="page-title">Cadangan Tabungan</h1>
      <p style={{ color: '#6B7280', fontSize: 13.5, margin: '0 0 16px' }}>
        Nominal cadangan tertahan per asrama dan tingkat untuk tiap semester kalender.
        Saldo di atas nominal ini yang tampil sebagai bisa dipakai di Laporan Tabungan.
        {asramaLogin && asramaLogin !== 'Semua' ? ` Kamu hanya melihat asrama ${asramaLogin}.` : ''}
        {!bolehKelola ? ' Level akun kamu hanya bisa melihat, tidak mengubah.' : ''}
      </p>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Tahun</label>
            <select className="form-select" value={tahun} onChange={(e) => ubahPeriode(Number(e.target.value), semester)}>
              {TAHUN_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Semester</label>
            <select className="form-select" value={semester} onChange={(e) => ubahPeriode(tahun, Number(e.target.value))}>
              <option value={1}>Semester 1 (Jan-Jun)</option>
              <option value={2}>Semester 2 (Jul-Des)</option>
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Tampil Asrama</label>
            <select className="form-select" value={filterAsrama} onChange={(e) => setFilterAsrama(e.target.value)}>
              <option value="">Semua Asrama</option>
              {asramaOptions.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Nominal Massal</label>
            <input
              className="form-input"
              inputMode="numeric"
              placeholder="Contoh: 200.000"
              value={nominalMassal ? formatAngka(Number(nominalMassal)) : ''}
              disabled={!bolehKelola}
              onChange={(e) => setNominalMassal(hanyaDigit(e.target.value))}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14, alignItems: 'center' }}>
          <button className="btn btn-outline" onClick={terapkanMassal} disabled={!bolehKelola || loading}>
            Terapkan ke yang Tampil
          </button>
          <button className="btn btn-outline" onClick={load} disabled={loading}>
            {loading ? 'Memuat...' : 'Muat Ulang'}
          </button>
          <Link className="btn btn-navy" href="/laporan/tabungan">Ke Laporan Tabungan</Link>
          <span style={{ color: dirtyRows.length > 0 ? '#9A3412' : '#6B7280', fontSize: 12.5, fontWeight: dirtyRows.length > 0 ? 700 : 400 }}>
            {dirtyRows.length > 0 ? `${dirtyRows.length} baris berubah, belum disimpan.` : 'Tidak ada perubahan yang belum disimpan.'}
          </span>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {ringkasan && (
        <div className="stat-mini">
          <div className="card card-navy">
            <div className="card-label">KOMBINASI</div>
            <div className="card-value">{formatAngka(ringkasan.jumlahKombinasi)}</div>
            <div className="card-desc">{formatAngka(ringkasan.totalPelajar)} pelajar aktif</div>
          </div>
          <div className="card card-teal">
            <div className="card-label">SUDAH DIATUR</div>
            <div className="card-value">{formatAngka(ringkasan.jumlahTerdaftar)}</div>
            <div className="card-desc">Periode {tahun} Semester {semester}</div>
          </div>
          <div className="card card-navy">
            <div className="card-label">BELUM DIATUR</div>
            <div className="card-value">{formatAngka(ringkasan.jumlahBelumDiatur)}</div>
            <div className="card-desc">Kombinasi yang ada pelajarnya</div>
          </div>
          <div className="card card-teal">
            <div className="card-label">ESTIMASI TERTAHAN</div>
            <div className="card-value" style={{ fontSize: 22 }}>{formatRupiah(estimasiTertahan)}</div>
            <div className="card-desc">Nominal cadangan x jumlah pelajar</div>
          </div>
        </div>
      )}

      {bolehKelola && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div className="form-group" style={{ marginBottom: 0, flex: 1, minWidth: 260 }}>
              <label>Alasan Perubahan Nominal</label>
              <input
                className="form-input"
                maxLength={255}
                placeholder="Wajib kalau nominal yang sudah terdaftar diubah, contoh: keputusan mudabbir semester ini"
                value={alasan}
                onChange={(e) => setAlasan(e.target.value)}
              />
            </div>
            <button className="btn btn-teal" onClick={simpan} disabled={saving || dirtyRows.length === 0}>
              {saving ? 'Menyimpan...' : `Simpan ${dirtyRows.length} Perubahan`}
            </button>
          </div>
        </div>
      )}

      {loading && !data ? (
        <div className="card"><div className="empty">Memuat cadangan...</div></div>
      ) : grupAsrama.length === 0 ? (
        <div className="card"><div className="empty">Tidak ada kombinasi asrama dan tingkat pada periode ini.</div></div>
      ) : grupAsrama.map(([asrama, daftar]) => {
        const totalPelajar = daftar.reduce((total, row) => total + row.jumlahPelajar, 0)
        const totalEstimasi = daftar.reduce((total, row) => {
          const edit = edits[kunciRow(row)]
          const nominal = edit && edit.nominal !== '' ? Number(edit.nominal) : row.nominalCadangan
          return total + (nominal === null || nominal === undefined ? 0 : nominal * row.jumlahPelajar)
        }, 0)
        return (
          <div className="card" key={asrama} style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <b style={{ fontSize: 16 }}>{asrama}</b>
              <span style={{ color: '#6B7280', fontSize: 12.5 }}>
                {formatAngka(totalPelajar)} pelajar | Estimasi tertahan {formatRupiah(totalEstimasi)}
              </span>
            </div>
            <div className="table-wrap">
              <table className="table-admin" style={{ minWidth: 980 }}>
                <thead>
                  <tr>
                    <th>TINGKAT</th>
                    <th style={uangStyle}>PELAJAR</th>
                    <th style={{ ...uangStyle, minWidth: 170 }}>NOMINAL CADANGAN</th>
                    <th style={{ minWidth: 240 }}>KETERANGAN</th>
                    <th>STATUS</th>
                    <th>TERAKHIR DIUBAH</th>
                  </tr>
                </thead>
                <tbody>
                  {daftar.map((row) => {
                    const kunci = kunciRow(row)
                    const edit = edits[kunci] || { nominal: '', keterangan: '' }
                    const terkunci = String(row.status || '').toLowerCase() === 'terkunci'
                    const berubah = dirtyRows.some((d) => kunciRow(d) === kunci)
                    return (
                      <tr key={kunci} style={berubah ? { background: '#FFFBEB' } : undefined}>
                        <td>
                          <b>{row.tingkat}</b>
                          {berubah && <div style={{ color: '#9A3412', fontSize: 11.5, fontWeight: 700 }}>Berubah</div>}
                        </td>
                        <td style={uangStyle}>{formatAngka(row.jumlahPelajar)}</td>
                        <td>
                          <input
                            className="form-input"
                            inputMode="numeric"
                            placeholder="Belum diatur"
                            value={edit.nominal ? formatAngka(Number(edit.nominal)) : ''}
                            disabled={!bolehKelola || terkunci}
                            onChange={(e) => setEdits((lama) => ({
                              ...lama,
                              [kunci]: { ...edit, nominal: hanyaDigit(e.target.value) },
                            }))}
                            style={{ textAlign: 'right', fontWeight: 700 }}
                          />
                        </td>
                        <td>
                          <input
                            className="form-input"
                            maxLength={255}
                            placeholder="Keterangan"
                            value={edit.keterangan}
                            disabled={!bolehKelola || terkunci}
                            onChange={(e) => setEdits((lama) => ({
                              ...lama,
                              [kunci]: { ...edit, keterangan: e.target.value },
                            }))}
                          />
                        </td>
                        <td>
                          <span className="badge" style={gayaStatus(row)}>
                            {row.terdaftar ? row.status || 'Aktif' : 'Belum Diatur'}
                          </span>
                        </td>
                        <td>
                          {row.diubahOleh || '-'}
                          <div style={{ color: '#6B7280', fontSize: 12 }}>{formatTanggalWaktu(row.diubahPada)}</div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      })}

      {bolehKelola && (
        <div className="card">
          <b>Salin Cadangan Antarperiode</b>
          <p style={{ color: '#6B7280', fontSize: 12.5, margin: '4px 0 14px' }}>
            Untuk menyiapkan semester berikutnya. Kombinasi yang sudah ada di periode tujuan tidak ditimpa,
            jadi aman dijalankan sebelum nominal tujuan diatur satu per satu.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, alignItems: 'end' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Dari Tahun</label>
              <select className="form-select" value={dariTahun} onChange={(e) => setDariTahun(Number(e.target.value))}>
                {TAHUN_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Dari Semester</label>
              <select className="form-select" value={dariSemester} onChange={(e) => setDariSemester(Number(e.target.value))}>
                <option value={1}>Semester 1</option>
                <option value={2}>Semester 2</option>
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Ke Tahun</label>
              <select className="form-select" value={keTahun} onChange={(e) => setKeTahun(Number(e.target.value))}>
                {TAHUN_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Ke Semester</label>
              <select className="form-select" value={keSemester} onChange={(e) => setKeSemester(Number(e.target.value))}>
                <option value={1}>Semester 1</option>
                <option value={2}>Semester 2</option>
              </select>
            </div>
            <button className="btn btn-teal" onClick={mintaSalin} disabled={menyalin}>
              {menyalin ? 'Menyalin...' : 'Salin Cadangan'}
            </button>
          </div>
        </div>
      )}

      {konfirmasi && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 120, padding: 16 }}
          onClick={() => { if (!menyalin) setKonfirmasi(null) }}
        >
          <div className="card" style={{ width: '100%', maxWidth: 480, margin: 0 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 10px' }}>{konfirmasi.judul}</h3>
            <p style={{ color: '#475569', fontSize: 13.5, lineHeight: 1.55, margin: '0 0 18px' }}>{konfirmasi.pesan}</p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button className="btn btn-outline" disabled={menyalin} onClick={() => setKonfirmasi(null)}>Batal</button>
              <button
                className="btn"
                style={{ background: konfirmasi.warnaTombol, color: '#fff' }}
                disabled={menyalin}
                onClick={() => konfirmasi.aksi()}
              >
                {menyalin ? 'Memproses...' : konfirmasi.labelTombol}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}