'use client'

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { getAdmin } from '@/lib/auth'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'
const DAFTAR_ASRAMA = ['Persahabatan', 'Al Madani', 'Al Musthafa', 'Al Fajr', 'Al Nur']
const LEVEL_BOLEH = ['creator', 'supervisor', 'administrator']

const angkaFmt = new Intl.NumberFormat('id-ID')
const fmt = (v: any) => angkaFmt.format(Number(v || 0))
const rupiah = (v: any) => (v === null || v === undefined ? '-' : `Rp. ${fmt(v)},-`)

function formatTanggalLocal(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function geserHari(d: Date, jumlah: number) {
  const x = new Date(d)
  x.setDate(x.getDate() + jumlah)
  return x
}

function hitungPreset(preset: string) {
  const kini = new Date()
  const sampai = formatTanggalLocal(kini)
  if (preset === 'hari') return { dari: sampai, sampai }
  if (preset === '7') return { dari: formatTanggalLocal(geserHari(kini, -6)), sampai }
  if (preset === '30') return { dari: formatTanggalLocal(geserHari(kini, -29)), sampai }
  if (preset === '90') return { dari: formatTanggalLocal(geserHari(kini, -89)), sampai }
  const awalBulan = new Date(kini.getFullYear(), kini.getMonth(), 1)
  return { dari: formatTanggalLocal(awalBulan), sampai }
}

function tanggalIndo(iso: string) {
  if (!iso) return '-'
  return new Date(`${iso}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function persenTeks(r: any) {
  if (!r) return '-'
  if (r.persen === null || r.persen === undefined) return r.total > 0 ? 'baru' : '-'
  const tanda = r.persen > 0 ? '+' : ''
  return `${tanda}${String(r.persen).replace('.', ',')}%`
}

function selisihTeks(r: any) {
  if (!r) return '-'
  const tanda = r.selisih > 0 ? '+' : ''
  return `${tanda}${fmt(r.selisih)}`
}

const gayaKartu: CSSProperties = {
  background: '#fff',
  border: '1px solid #e2e8f0',
  borderRadius: 12,
  padding: 16,
  boxShadow: '0 1px 2px rgba(15,23,42,0.04)',
}

function Bagian({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <section style={{ marginTop: 28 }}>
      <h2 style={{ fontSize: 20, margin: '0 0 12px', color: '#0f172a' }}>{judul}</h2>
      {children}
    </section>
  )
}

function KartuModul({ judul, data, detail }: any) {
  return (
    <div style={gayaKartu}>
      <div style={{ fontSize: 13, fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>
        {judul}
      </div>
      <div style={{ fontSize: 32, fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>
        {fmt(data?.total)}
      </div>
      <div style={{ fontSize: 13, color: '#64748b' }}>
        Sebelumnya {fmt(data?.sebelumnya)} ({selisihTeks(data)} / {persenTeks(data)})
      </div>
      {detail ? (
        <div style={{ fontSize: 13, color: '#334155', marginTop: 8 }}>{detail}</div>
      ) : null}
    </div>
  )
}

function TabelSederhana({ judul, headers, rows, kolomAngka = [], footer }: any) {
  return (
    <div style={{ ...gayaKartu, padding: 0, overflow: 'hidden' }}>
      <div style={{ padding: '12px 16px', fontWeight: 700, color: '#0f172a' }}>{judul}</div>
      {rows.length === 0 ? (
        <div style={{ padding: '0 16px 16px', color: '#64748b', fontSize: 14 }}>
          Tidak ada data pada periode ini.
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr>
                {headers.map((h: string, i: number) => (
                  <th
                    key={i}
                    style={{
                      textAlign: kolomAngka.includes(i) ? 'right' : 'left',
                      padding: '8px 12px',
                      background: '#f1f5f9',
                      color: '#334155',
                      borderTop: '1px solid #e2e8f0',
                      borderBottom: '1px solid #e2e8f0',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row: any[], ri: number) => (
                <tr key={ri}>
                  {row.map((cell: any, ci: number) => (
                    <td
                      key={ci}
                      style={{
                        textAlign: kolomAngka.includes(ci) ? 'right' : 'left',
                        padding: '7px 12px',
                        borderBottom: '1px solid #f1f5f9',
                        color: '#1e293b',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {typeof cell === 'number' ? fmt(cell) : cell}
                    </td>
                  ))}
                </tr>
              ))}
              {footer ? (
                <tr>
                  {footer.map((cell: any, ci: number) => (
                    <td
                      key={ci}
                      style={{
                        textAlign: kolomAngka.includes(ci) ? 'right' : 'left',
                        padding: '8px 12px',
                        background: '#f8fafc',
                        fontWeight: 800,
                        color: '#0f172a',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {typeof cell === 'number' ? fmt(cell) : cell}
                    </td>
                  ))}
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default function LaporanRekapPage() {
  const [adminSiap, setAdminSiap] = useState(false)
  const [bolehAkses, setBolehAkses] = useState(false)
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [namaAdmin, setNamaAdmin] = useState('')
  const [levelAdmin, setLevelAdmin] = useState('')
  const [asramaAdmin, setAsramaAdmin] = useState('')

  const [presetAktif, setPresetAktif] = useState('bulan')
  const [dari, setDari] = useState(() => hitungPreset('bulan').dari)
  const [sampai, setSampai] = useState(() => hitungPreset('bulan').sampai)
  const [asramaPilih, setAsramaPilih] = useState('')

  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function muat(kode: string, d: string, s: string, asrama: string) {
    if (!kode) {
      setError('Kode admin tidak ditemukan di sesi login. Silakan login ulang.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ kodeAdmin: kode, dari: d, sampai: s })
      if (asrama) params.set('asrama', asrama)
      const res = await fetch(`${API}/api/laporan/rekap?${params.toString()}`, {
        cache: 'no-store',
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error || `Gagal memuat laporan (${res.status})`)
      setData(json)
    } catch (e: any) {
      setError(e.message || 'Gagal memuat laporan')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const a: any = getAdmin()
    if (!a) {
      setAdminSiap(true)
      setError('Sesi login tidak ditemukan. Silakan login ulang.')
      return
    }
    const level = String(a.LevelAdmin || a.levelAdmin || '').trim().toLowerCase()
    const kode = String(a.KodeAdmin || a.kodeAdmin || a.Kode || '').trim()
    setNamaAdmin(a.NamaAdmin || a.namaAdmin || '')
    setLevelAdmin(level)
    setAsramaAdmin(String(a.AsramaAdmin || a.asramaAdmin || '').trim())
    setKodeAdmin(kode)
    const boleh = LEVEL_BOLEH.includes(level)
    setBolehAkses(boleh)
    setAdminSiap(true)
    if (boleh) {
      const awal = hitungPreset('bulan')
      setDari(awal.dari)
      setSampai(awal.sampai)
      muat(kode, awal.dari, awal.sampai, '')
    }
  }, [])

  function pilihPreset(preset: string) {
    const p = hitungPreset(preset)
    setPresetAktif(preset)
    setDari(p.dari)
    setSampai(p.sampai)
    muat(kodeAdmin, p.dari, p.sampai, asramaPilih)
  }

  function tampilkanCustom() {
    setPresetAktif('custom')
    muat(kodeAdmin, dari, sampai, asramaPilih)
  }

  function gantiAsrama(v: string) {
    setAsramaPilih(v)
    muat(kodeAdmin, dari, sampai, v)
  }

  const bolehPilihAsrama = levelAdmin === 'creator' || asramaAdmin === 'Semua'

  const gayaTombolPreset = (aktif: boolean): CSSProperties => ({
    padding: '8px 14px',
    borderRadius: 999,
    border: aktif ? '1px solid #047857' : '1px solid #cbd5e1',
    background: aktif ? '#047857' : '#fff',
    color: aktif ? '#fff' : '#334155',
    fontWeight: 700,
    fontSize: 14,
    cursor: 'pointer',
  })

  const gayaInput: CSSProperties = {
    padding: '8px 10px',
    borderRadius: 8,
    border: '1px solid #cbd5e1',
    fontSize: 14,
    background: '#fff',
    color: '#0f172a',
  }

  if (adminSiap && !bolehAkses) {
    return (
      <div style={{ maxWidth: 900, margin: '0 auto', padding: 16 }}>
        <div style={gayaKartu}>
          <h1 style={{ fontSize: 22, marginTop: 0 }}>Laporan Rekap</h1>
          <p style={{ color: '#b91c1c', fontWeight: 700 }}>
            Akses ditolak. Laporan rekap hanya untuk Creator, Supervisor, dan Administrator.
          </p>
          {error ? <p style={{ color: '#64748b' }}>{error}</p> : null}
        </div>
      </div>
    )
  }

  const r = data?.ringkasan
  const p = data?.penghuni
  const d = data?.detail

  const asramaRekom: string[] = d
    ? Array.from(new Set(d.rekom.perAsrama.map((x: any) => x.Asrama)))
    : []
  const rowsRekomPerAsrama = asramaRekom.map((asrama) => {
    const ambil = (jenis: string) =>
      Number(
        d.rekom.perAsrama.find((x: any) => x.Asrama === asrama && x.Jenis === jenis)?.Total || 0
      )
    const siswa = ambil('Siswa')
    const pendidik = ambil('Pendidik')
    const khusus = ambil('Khusus')
    const mudabbir = ambil('Mudabbir')
    return [asrama, siswa, pendidik, khusus, mudabbir, siswa + pendidik + khusus + mudabbir]
  })

  const tren: any[] = data?.tren || []
  const trenMaks = Math.max(1, ...tren.map((x: any) => Number(x.total || 0)))

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: 16 }}>
      <h1 style={{ fontSize: 26, margin: '4px 0 4px', color: '#0f172a' }}>Laporan Rekap</h1>
      <p style={{ margin: '0 0 16px', color: '#64748b' }}>
        Rekap semua modul untuk mudabbir dan yayasan, lengkap dengan data penghuni dan pembanding
        periode sebelumnya.
      </p>

      <div style={gayaKartu}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          <button style={gayaTombolPreset(presetAktif === 'hari')} onClick={() => pilihPreset('hari')}>
            Hari Ini
          </button>
          <button style={gayaTombolPreset(presetAktif === '7')} onClick={() => pilihPreset('7')}>
            7 Hari
          </button>
          <button style={gayaTombolPreset(presetAktif === '30')} onClick={() => pilihPreset('30')}>
            30 Hari
          </button>
          <button style={gayaTombolPreset(presetAktif === 'bulan')} onClick={() => pilihPreset('bulan')}>
            Bulan Ini
          </button>
          <button style={gayaTombolPreset(presetAktif === '90')} onClick={() => pilihPreset('90')}>
            90 Hari
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'end' }}>
          <label style={{ display: 'grid', gap: 4, fontSize: 13, fontWeight: 700, color: '#475569' }}>
            Dari
            <input
              type="date"
              value={dari}
              onChange={(e) => setDari(e.target.value)}
              style={gayaInput}
            />
          </label>
          <label style={{ display: 'grid', gap: 4, fontSize: 13, fontWeight: 700, color: '#475569' }}>
            Sampai
            <input
              type="date"
              value={sampai}
              onChange={(e) => setSampai(e.target.value)}
              style={gayaInput}
            />
          </label>
          {bolehPilihAsrama ? (
            <label style={{ display: 'grid', gap: 4, fontSize: 13, fontWeight: 700, color: '#475569' }}>
              Asrama
              <select
                value={asramaPilih}
                onChange={(e) => gantiAsrama(e.target.value)}
                style={gayaInput}
              >
                <option value="">Semua Asrama</option>
                {DAFTAR_ASRAMA.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <div style={{ fontSize: 14, color: '#334155', paddingBottom: 9 }}>
              Asrama: <strong>{data?.scope?.asrama || asramaAdmin || '-'}</strong>
            </div>
          )}
          <button
            onClick={tampilkanCustom}
            style={{
              padding: '9px 18px',
              borderRadius: 8,
              border: '1px solid #047857',
              background: '#047857',
              color: '#fff',
              fontWeight: 800,
              fontSize: 14,
              cursor: 'pointer',
            }}
          >
            Tampilkan
          </button>
          {loading ? <span style={{ color: '#64748b', paddingBottom: 9 }}>Memuat...</span> : null}
        </div>

        {data ? (
          <div style={{ marginTop: 14, fontSize: 14, color: '#334155', lineHeight: 1.7 }}>
            <div>
              Periode: <strong>{tanggalIndo(data.periode.dari)}</strong> sampai{' '}
              <strong>{tanggalIndo(data.periode.sampai)}</strong> ({fmt(data.periode.hari)} hari)
            </div>
            <div>
              Pembanding: {tanggalIndo(data.periode.pembanding.dari)} sampai{' '}
              {tanggalIndo(data.periode.pembanding.sampai)}
            </div>
            <div>
              Cakupan: <strong>{data.scope.asrama}</strong> | Penyusun:{' '}
              {data.scope.namaAdmin || namaAdmin}
            </div>
          </div>
        ) : null}
      </div>

      {error ? (
        <div
          style={{
            marginTop: 16,
            padding: 14,
            borderRadius: 10,
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            fontWeight: 700,
          }}
        >
          {error}
        </div>
      ) : null}

      {data && r && p && d ? (
        <>
          <Bagian judul="Ringkasan Periode">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: 12,
              }}
            >
              <KartuModul
                judul="Kesehatan Harian"
                data={r.kesehatan}
                detail={`MI ${fmt(r.kesehatan.mi)} | MTs ${fmt(r.kesehatan.mts)} | MA ${fmt(r.kesehatan.ma)}`}
              />
              <KartuModul
                judul="Ajuan Berobat"
                data={r.ajuan}
                detail={`MI ${fmt(r.ajuan.mi)} | MTs ${fmt(r.ajuan.mts)} | MA ${fmt(r.ajuan.ma)}`}
              />
              <KartuModul
                judul="Suket Berobat"
                data={r.suket}
                detail={`MI ${fmt(r.suket.mi)} | MTs ${fmt(r.suket.mts)} | MA ${fmt(r.suket.ma)}`}
              />
              <KartuModul
                judul="Catatan Pelajar"
                data={r.catatan}
                detail={`Ringan ${fmt(r.catatan.ringan)} | Sedang ${fmt(r.catatan.sedang)} | Berat ${fmt(r.catatan.berat)}`}
              />
              <KartuModul
                judul="Rekomendasi"
                data={r.rekom}
                detail={`Siswa ${fmt(r.rekom.siswa)} | Pendidik ${fmt(r.rekom.pendidik)} | Khusus ${fmt(r.rekom.khusus)} | Mudabbir ${fmt(r.rekom.mudabbir)}`}
              />
              <KartuModul
                judul="Laundry"
                data={r.laundry}
                detail={`Santri ${fmt(r.laundry.santri)} | Kamar ${fmt(r.laundry.kamar)} | Pakaian ${fmt(r.laundry.pakaian)} | Pendapatan ${rupiah(r.laundry.pendapatan)}`}
              />
              <KartuModul
                judul="Titipan Uang"
                data={r.titipanUang}
                detail={`Nominal ${rupiah(r.titipanUang.nominal)} | Sebelumnya ${rupiah(r.titipanUang.nominalSebelumnya)}`}
              />
              <KartuModul
                judul="Titipan Barang"
                data={r.titipanBarang}
                detail={`Santri ${fmt(r.titipanBarang.santri)}`}
              />
            </div>
          </Bagian>

          <Bagian judul="Bab 1. Data Penghuni">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: 12,
                marginBottom: 12,
              }}
            >
              <div style={gayaKartu}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#475569' }}>TOTAL SANTRI</div>
                <div style={{ fontSize: 32, fontWeight: 800 }}>{fmt(p.santri.total)}</div>
                <div style={{ fontSize: 13, color: '#64748b' }}>
                  Laki-laki {fmt(p.santri.lakiLaki)} | Perempuan {fmt(p.santri.perempuan)}
                </div>
              </div>
              <div style={gayaKartu}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#475569' }}>TOTAL PENDIDIK</div>
                <div style={{ fontSize: 32, fontWeight: 800 }}>{fmt(p.pendidik.total)}</div>
                <div style={{ fontSize: 13, color: '#64748b' }}>
                  Laki-laki {fmt(p.pendidik.lakiLaki)} | Perempuan {fmt(p.pendidik.perempuan)}
                </div>
              </div>
              <div style={gayaKartu}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#475569' }}>
                  RASIO SANTRI : PENDIDIK
                </div>
                <div style={{ fontSize: 32, fontWeight: 800 }}>
                  {p.rasioSantriPendidik === null
                    ? '-'
                    : `${String(p.rasioSantriPendidik).replace('.', ',')} : 1`}
                </div>
                <div style={{ fontSize: 13, color: '#64748b' }}>Berdasarkan penghuni aktif</div>
              </div>
            </div>

            <div style={{ display: 'grid', gap: 12 }}>
              <TabelSederhana
                judul="Santri per Asrama"
                headers={['Asrama', 'Laki-laki', 'Perempuan', 'MI', 'MTs', 'MA', 'Total']}
                kolomAngka={[1, 2, 3, 4, 5, 6]}
                rows={p.santri.perAsrama.map((x: any) => [
                  x.Asrama, x.LakiLaki, x.Perempuan, x.MI, x.MTs, x.MA, x.Total,
                ])}
                footer={['Total', p.santri.lakiLaki, p.santri.perempuan,
                  p.santri.perJenjang.find((x: any) => x.Jenjang === 'MI')?.Total || 0,
                  p.santri.perJenjang.find((x: any) => x.Jenjang === 'MTs')?.Total || 0,
                  p.santri.perJenjang.find((x: any) => x.Jenjang === 'MA')?.Total || 0,
                  p.santri.total]}
              />
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                  gap: 12,
                }}
              >
                <TabelSederhana
                  judul="Santri per Jenjang"
                  headers={['Jenjang', 'Laki-laki', 'Perempuan', 'Total']}
                  kolomAngka={[1, 2, 3]}
                  rows={p.santri.perJenjang.map((x: any) => [
                    x.Jenjang, x.LakiLaki, x.Perempuan, x.Total,
                  ])}
                  footer={['Total', p.santri.lakiLaki, p.santri.perempuan, p.santri.total]}
                />
                <TabelSederhana
                  judul="Pendidik per Unsur"
                  headers={['Unsur', 'Laki-laki', 'Perempuan', 'Total']}
                  kolomAngka={[1, 2, 3]}
                  rows={p.pendidik.perUnsur.map((x: any) => [
                    x.Unsur, x.LakiLaki, x.Perempuan, x.Total,
                  ])}
                  footer={['Total', p.pendidik.lakiLaki, p.pendidik.perempuan, p.pendidik.total]}
                />
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                  gap: 12,
                }}
              >
                <TabelSederhana
                  judul="Santri per Tingkat"
                  headers={['Tingkat', 'Jenjang', 'Laki-laki', 'Perempuan', 'Total']}
                  kolomAngka={[2, 3, 4]}
                  rows={p.santri.perTingkat.map((x: any) => [
                    x.Tingkat, x.Jenjang, x.LakiLaki, x.Perempuan, x.Total,
                  ])}
                  footer={['Total', '', p.santri.lakiLaki, p.santri.perempuan, p.santri.total]}
                />
                <TabelSederhana
                  judul="Santri per Asal / Koordinator"
                  headers={['Asal', 'Laki-laki', 'Perempuan', 'Total']}
                  kolomAngka={[1, 2, 3]}
                  rows={p.santri.perAsal.map((x: any) => [
                    x.Asal, x.LakiLaki, x.Perempuan, x.Total,
                  ])}
                  footer={['Total', p.santri.lakiLaki, p.santri.perempuan, p.santri.total]}
                />
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                  gap: 12,
                }}
              >
                <TabelSederhana
                  judul="Pendidik per Tingkat"
                  headers={['Tingkat', 'Laki-laki', 'Perempuan', 'Total']}
                  kolomAngka={[1, 2, 3]}
                  rows={p.pendidik.perTingkat.map((x: any) => [
                    x.Tingkat, x.LakiLaki, x.Perempuan, x.Total,
                  ])}
                  footer={['Total', p.pendidik.lakiLaki, p.pendidik.perempuan, p.pendidik.total]}
                />
                <TabelSederhana
                  judul="Pendidik per Asrama"
                  headers={['Asrama', 'Andalan', 'MBT', 'GSB', 'Total']}
                  kolomAngka={[1, 2, 3, 4]}
                  rows={p.pendidik.perAsrama.map((x: any) => [
                    x.Asrama, x.Andalan, x.MBT, x.GSB, x.Total,
                  ])}
                  footer={['Total',
                    p.pendidik.perUnsur.find((x: any) => x.Unsur === 'Andalan')?.Total || 0,
                    p.pendidik.perUnsur.find((x: any) => x.Unsur === 'MBT')?.Total || 0,
                    p.pendidik.perUnsur.find((x: any) => x.Unsur === 'GSB')?.Total || 0,
                    p.pendidik.total]}
                />
              </div>
              <details>
                <summary style={{ cursor: 'pointer', fontWeight: 700, color: '#334155' }}>
                  Rincian santri per rombel ({fmt(p.santri.perRombel.length)} rombel)
                </summary>
                <div style={{ marginTop: 10 }}>
                  <TabelSederhana
                    judul="Santri per Rombel"
                    headers={['Tingkat', 'Jenjang', 'Rombel', 'Laki-laki', 'Perempuan', 'Total']}
                    kolomAngka={[3, 4, 5]}
                    rows={p.santri.perRombel.map((x: any) => [
                      x.Tingkat, x.Jenjang, x.Kelas, x.LakiLaki, x.Perempuan, x.Total,
                    ])}
                    footer={['Total', '', '', p.santri.lakiLaki, p.santri.perempuan, p.santri.total]}
                  />
                </div>
              </details>
            </div>
          </Bagian>

          <Bagian judul="Bab 2. Kesehatan, Ajuan, dan Suket">
            <div style={{ display: 'grid', gap: 12 }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                  gap: 12,
                }}
              >
                <TabelSederhana
                  judul="Kesehatan per Asrama"
                  headers={['Asrama', 'MI', 'MTs', 'MA', 'Total']}
                  kolomAngka={[1, 2, 3, 4]}
                  rows={d.kesehatan.perAsrama.map((x: any) => [
                    x.Asrama, x.MI, x.MTs, x.MA, x.Total,
                  ])}
                />
                <TabelSederhana
                  judul="Jenis Sakit Terbanyak"
                  headers={['No', 'Jenis Sakit', 'Total']}
                  kolomAngka={[0, 2]}
                  rows={d.kesehatan.jenisTerbanyak.map((x: any, i: number) => [
                    i + 1, x.JenisSakit, x.Total,
                  ])}
                />
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                  gap: 12,
                }}
              >
                <TabelSederhana
                  judul="Ajuan Berobat per Asrama"
                  headers={['Asrama', 'MI', 'MTs', 'MA', 'Total']}
                  kolomAngka={[1, 2, 3, 4]}
                  rows={d.ajuan.perAsrama.map((x: any) => [
                    x.Asrama, x.MI, x.MTs, x.MA, x.Total,
                  ])}
                />
                <TabelSederhana
                  judul="Tujuan Ajuan Terbanyak"
                  headers={['No', 'Tujuan', 'Total']}
                  kolomAngka={[0, 2]}
                  rows={d.ajuan.tujuanTerbanyak.map((x: any, i: number) => [
                    i + 1, x.TujuanAjuan, x.Total,
                  ])}
                />
              </div>
              <TabelSederhana
                judul="Suket Berobat per Asrama"
                headers={['Asrama', 'MI', 'MTs', 'MA', 'Total']}
                kolomAngka={[1, 2, 3, 4]}
                rows={d.suket.perAsrama.map((x: any) => [
                  x.Asrama, x.MI, x.MTs, x.MA, x.Total,
                ])}
              />
            </div>
          </Bagian>

          <Bagian judul="Bab 3. Catatan Pelajar dan Rekomendasi">
            <div style={{ display: 'grid', gap: 12 }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                  gap: 12,
                }}
              >
                <TabelSederhana
                  judul="Catatan per Asrama"
                  headers={['Asrama', 'Ringan', 'Sedang', 'Berat', 'Total']}
                  kolomAngka={[1, 2, 3, 4]}
                  rows={d.catatan.perAsrama.map((x: any) => [
                    x.Asrama, x.Ringan, x.Sedang, x.Berat, x.Total,
                  ])}
                />
                <TabelSederhana
                  judul="Kasus Terbanyak"
                  headers={['No', 'Kode', 'Kasus', 'Total']}
                  kolomAngka={[0, 3]}
                  rows={d.catatan.kasusTerbanyak.map((x: any, i: number) => [
                    i + 1, x.KodeKasus, x.NamaKasus, x.Total,
                  ])}
                />
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                  gap: 12,
                }}
              >
                <TabelSederhana
                  judul="Rekomendasi per Asrama"
                  headers={['Asrama', 'Siswa', 'Pendidik', 'Khusus', 'Mudabbir', 'Total']}
                  kolomAngka={[1, 2, 3, 4, 5]}
                  rows={rowsRekomPerAsrama}
                />
                <TabelSederhana
                  judul="Tujuan Rekomendasi Terbanyak"
                  headers={['No', 'Tujuan', 'Total']}
                  kolomAngka={[0, 2]}
                  rows={d.rekom.tujuanTerbanyak.map((x: any, i: number) => [
                    i + 1, x.Tujuan, x.Total,
                  ])}
                />
              </div>
            </div>
          </Bagian>

          <Bagian judul="Bab 4. Laundry dan Titipan">
            <div style={{ display: 'grid', gap: 12 }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                  gap: 12,
                }}
              >
                <TabelSederhana
                  judul="Laundry per Status"
                  headers={['Status', 'Transaksi', 'Santri', 'Pakaian', 'Pendapatan']}
                  kolomAngka={[1, 2, 3, 4]}
                  rows={d.laundry.status.map((x: any) => [
                    x.Status, x.Transaksi, x.Santri, x.Pakaian, rupiah(x.Pendapatan),
                  ])}
                />
                <TabelSederhana
                  judul="Jenis Pakaian Terbanyak"
                  headers={['No', 'Jenis', 'Jumlah', 'Pendapatan']}
                  kolomAngka={[0, 2, 3]}
                  rows={d.laundry.jenisTerbanyak.map((x: any, i: number) => [
                    i + 1, x.Jenis, x.Jumlah, rupiah(x.Pendapatan),
                  ])}
                />
              </div>
              <TabelSederhana
                judul="Kamar Laundry Terbanyak"
                headers={['Kamar', 'Transaksi', 'Santri', 'Pakaian', 'Pendapatan']}
                kolomAngka={[1, 2, 3, 4]}
                rows={d.laundry.kamarTerbanyak.map((x: any) => [
                  x.Kamar, x.Transaksi, x.Santri, x.Pakaian, rupiah(x.Pendapatan),
                ])}
              />
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                  gap: 12,
                }}
              >
                <TabelSederhana
                  judul="Titipan Uang per Asrama"
                  headers={['Asrama', 'Transaksi', 'Nominal']}
                  kolomAngka={[1, 2]}
                  rows={d.titipanUang.perAsrama.map((x: any) => [
                    x.Asrama, x.Transaksi, rupiah(x.Nominal),
                  ])}
                />
                <TabelSederhana
                  judul="Titipan Barang per Asrama"
                  headers={['Asrama', 'Transaksi', 'Santri']}
                  kolomAngka={[1, 2]}
                  rows={d.titipanBarang.perAsrama.map((x: any) => [
                    x.Asrama, x.Transaksi, x.Santri,
                  ])}
                />
              </div>
            </div>
          </Bagian>

          <Bagian judul="Tren Harian Semua Modul">
            <div style={gayaKartu}>
              {tren.length <= 1 ? (
                <div style={{ color: '#64748b' }}>
                  Periode satu hari, total kejadian {fmt(tren[0]?.total)}.
                </div>
              ) : (
                <>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-end',
                      gap: 3,
                      height: 150,
                      overflowX: 'auto',
                      paddingTop: 8,
                    }}
                  >
                    {tren.map((x: any) => (
                      <div
                        key={x.tanggal}
                        title={`${tanggalIndo(x.tanggal)}: ${fmt(x.total)} kejadian`}
                        style={{
                          flex: '1 0 10px',
                          height: `${Math.max(3, (Number(x.total || 0) / trenMaks) * 130)}px`,
                          background: '#047857',
                          borderRadius: '4px 4px 0 0',
                          minWidth: 10,
                        }}
                      />
                    ))}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 12,
                      color: '#64748b',
                      marginTop: 6,
                    }}
                  >
                    <span>{tren[0]?.label}</span>
                    <span>Total tertinggi {fmt(trenMaks)} per hari</span>
                    <span>{tren[tren.length - 1]?.label}</span>
                  </div>
                </>
              )}
            </div>
          </Bagian>
        </>
      ) : null}
    </div>
  )
}