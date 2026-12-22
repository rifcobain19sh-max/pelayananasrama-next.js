
'use client'

import Link from 'next/link'
import { useEffect, useState, type CSSProperties } from 'react'
import { getAdmin } from '@/lib/auth'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'
const LEVEL_BOLEH_HAPUS = ['creator', 'supervisor', 'administrator']
const PAGE_SIZE = 50

type Baris = {
  Tanggal: string
  TglBalingDate: string
  Id: string
  Nama: string
  Gender: string
  Tingkat: string
  Kelas: string
  Asal: string
  Kamar: string
  Asrama: string
  Instansi: string
  Tugas: string
  Status: string
  Petugas: string
  Keterangan: string
}

type Ringkasan = { total: number; hadir: number; izin: number; sakit: number; belum: number }
type RekapKamar = { kamar: string; sudah: number; belum: number }
type Kamar = { kamar: string; jumlah: number }

function hariIni() {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function escapeHtml(nilai: unknown) {
  return String(nilai ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export default function DaftarBaktiLingkunganPage() {
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [levelAdmin, setLevelAdmin] = useState('')
  const [asramaAdmin, setAsramaAdmin] = useState('')

  const [asrama, setAsrama] = useState('')
  const [daftarAsrama, setDaftarAsrama] = useState<string[]>([])
  const [tingkatList, setTingkatList] = useState<string[]>([])
  const [tugasList, setTugasList] = useState<string[]>([])
  const [kamarList, setKamarList] = useState<Kamar[]>([])
  const [loadingKamar, setLoadingKamar] = useState(false)

  const [dari, setDari] = useState(hariIni())
  const [sampai, setSampai] = useState(hariIni())
  const [tingkat, setTingkat] = useState('')
  const [kamar, setKamar] = useState('')
  const [tugas, setTugas] = useState('')
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const [data, setData] = useState<Baris[]>([])
  const [total, setTotal] = useState(0)
  const [ringkasan, setRingkasan] = useState<Ringkasan | null>(null)
  const [rekapKamar, setRekapKamar] = useState<RekapKamar[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sukses, setSukses] = useState('')

  const bolehHapus = LEVEL_BOLEH_HAPUS.includes(levelAdmin)
  const totalHalaman = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const belumDiHalaman = data.filter((d) => d.Status !== 'Hadir')

  useEffect(() => {
    const a: any = getAdmin()
    if (a) {
      setKodeAdmin(
        String(a.KodeAdmin || a.kodeAdmin || a.Kode || a.kode || a.Username || a.username || '').trim()
      )
      setLevelAdmin(String(a.LevelAdmin || a.levelAdmin || '').trim().toLowerCase())
      setAsramaAdmin(String(a.AsramaAdmin || a.asramaAdmin || '').trim())
    }
  }, [])

  useEffect(() => {
    if (kodeAdmin) muatOpsi('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kodeAdmin])

  async function muatOpsi(asramaPilihan: string) {
    try {
      const params = new URLSearchParams({ kodeAdmin })
      if (asramaPilihan) params.set('asrama', asramaPilihan)
      const r = await fetch(`${API}/api/baling/filter-options?${params.toString()}`)
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || hasil.error || 'Gagal memuat pilihan filter')
      setDaftarAsrama(Array.isArray(hasil.daftarAsrama) ? hasil.daftarAsrama : [])
      setTingkatList(Array.isArray(hasil.tingkat) ? hasil.tingkat : [])
      setTugasList(Array.isArray(hasil.tugas) ? hasil.tugas : [])
      const asramaAktif = hasil.asrama || ''
      setAsrama(asramaAktif)
      setKamar('')
      if (asramaAktif) {
        muatKamar('', asramaAktif)
        muatDaftar(1, asramaAktif, '')
      }
    } catch (e: any) {
      setError(e.message || 'Gagal memuat pilihan filter')
    }
  }

  async function muatKamar(tingkatAktif: string, asramaAktif = asrama) {
    if (!asramaAktif) {
      setKamarList([])
      return
    }
    setLoadingKamar(true)
    try {
      const params = new URLSearchParams({ kodeAdmin, asrama: asramaAktif })
      if (tingkatAktif) params.set('tingkat', tingkatAktif)
      const r = await fetch(`${API}/api/baling/kamar?${params.toString()}`)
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

  async function muatDaftar(halaman: number, asramaAktif = asrama, kamarAktif = kamar) {
    if (!asramaAktif) return
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({
        kodeAdmin,
        asrama: asramaAktif,
        dari,
        sampai,
        page: String(halaman),
        pageSize: String(PAGE_SIZE),
      })
      if (tingkat) params.set('tingkat', tingkat)
      if (kamarAktif.trim()) params.set('kamar', kamarAktif.trim())
      if (tugas) params.set('tugas', tugas)
      if (status) params.set('status', status)
      if (search.trim()) params.set('search', search.trim())

      const r = await fetch(`${API}/api/baling/daftar?${params.toString()}`)
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || hasil.error || 'Gagal memuat daftar bakti lingkungan')
      setData(Array.isArray(hasil.data) ? hasil.data : [])
      setTotal(Number(hasil.total || 0))
      setRingkasan(hasil.ringkasan || null)
      setRekapKamar(Array.isArray(hasil.rekapKamar) ? hasil.rekapKamar : [])
      setPage(halaman)
    } catch (e: any) {
      setError(e.message || 'Gagal memuat daftar bakti lingkungan')
    } finally {
      setLoading(false)
    }
  }

  function gantiAsrama(nilai: string) {
    setAsrama(nilai)
    setTingkat('')
    setKamar('')
    setKamarList([])
    setTugas('')
    setData([])
    setTotal(0)
    setRingkasan(null)
    setRekapKamar([])
    setSukses('')
    if (nilai) muatOpsi(nilai)
  }

  async function hapus(baris: Baris) {
    const alasan = window.prompt(
      `Hapus presensi ${baris.Nama} (${baris.Tugas}, ${baris.Tanggal})?\nTulis alasannya:`
    )
    if (!alasan || !alasan.trim()) return
    setError('')
    setSukses('')
    try {
      const r = await fetch(`${API}/api/baling/hapus`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kodeAdmin,
          asrama: baris.Asrama || asrama,
          tanggal: String(baris.TglBalingDate || '').slice(0, 10),
          id: baris.Id,
          tugas: baris.Tugas,
          alasan: alasan.trim(),
        }),
      })
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || hasil.error || 'Gagal menghapus presensi')
      setSukses(`Presensi ${baris.Nama} terhapus.`)
      muatDaftar(page)
    } catch (e: any) {
      setError(e.message || 'Gagal menghapus presensi')
    }
  }

  function exportCsv() {
    if (!data.length) {
      setError('Tidak ada data di halaman ini untuk diexport.')
      return
    }
    const kolom = ['Tanggal', 'Id', 'Nama', 'Tingkat', 'Kelas', 'Kamar', 'Asrama', 'Tugas', 'Status', 'Keterangan', 'Petugas']
    const isi = [
      kolom.join(';'),
      ...data.map((d) =>
        kolom
          .map((k) => `"${String((d as any)[k] ?? '').replace(/"/g, '""')}"`)
          .join(';')
      ),
    ].join('\n')
    const blob = new Blob(['\ufeff' + isi], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `bakti-lingkungan-${asrama}-${dari}-sd-${sampai}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  function cetak() {
    if (!data.length) {
      setError('Tidak ada data di halaman ini untuk dicetak.')
      return
    }
    const jendela = window.open('', '_blank')
    if (!jendela) {
      setError('Jendela cetak diblokir browser. Izinkan pop-up untuk halaman ini.')
      return
    }
    const barisRekap = rekapKamar
      .map(
        (r) =>
          `<tr><td>${escapeHtml(r.kamar)}</td><td style="text-align:center">${r.sudah}</td><td style="text-align:center">${r.belum}</td></tr>`
      )
      .join('')
    const barisData = data
      .map(
        (d, i) =>
          `<tr><td>${(page - 1) * PAGE_SIZE + i + 1}</td><td>${escapeHtml(d.Tanggal)}</td><td>${escapeHtml(d.Id)}</td><td>${escapeHtml(d.Nama)}</td><td>${escapeHtml(d.Tingkat)}</td><td>${escapeHtml(d.Kamar)}</td><td>${escapeHtml(d.Tugas)}</td><td>${escapeHtml(d.Status)}</td><td>${escapeHtml(d.Keterangan)}</td><td>${escapeHtml(d.Petugas)}</td></tr>`
      )
      .join('')
    jendela.document.write(`<!doctype html><html><head><title>Laporan Bakti Lingkungan</title>
      <style>
        body{font-family:Arial,sans-serif;color:#0f172a;margin:24px}
        h1{font-size:20px;margin:0 0 4px} p{margin:0 0 14px;color:#475569;font-size:13px}
        table{width:100%;border-collapse:collapse;font-size:12px;margin-bottom:20px}
        th{background:#0b2a4a;color:#fff;text-align:left;padding:7px 8px}
        td{border-bottom:1px solid #e2e8f0;padding:6px 8px}
        h2{font-size:15px;margin:18px 0 8px}
      </style></head><body>
      <h1>Laporan Bakti Lingkungan ${escapeHtml(asrama)}</h1>
      <p>Periode ${escapeHtml(dari)} s.d. ${escapeHtml(sampai)}${tingkat ? `, ${escapeHtml(tingkat)}` : ''}${kamar ? `, Kamar ${escapeHtml(kamar)}` : ''}${tugas ? `, ${escapeHtml(tugas)}` : ''}.
      Total ${ringkasan?.total || 0}, Hadir ${ringkasan?.hadir || 0}, Izin ${ringkasan?.izin || 0}, Sakit ${ringkasan?.sakit || 0}, Belum ${ringkasan?.belum || 0}.</p>
      <h2>Rekap per Kamar</h2>
      <table><thead><tr><th>Kamar</th><th>Sudah Tugas</th><th>Belum Tugas</th></tr></thead><tbody>${barisRekap}</tbody></table>
      <h2>Daftar Presensi</h2>
      <table><thead><tr><th>No</th><th>Tanggal</th><th>No. Induk</th><th>Nama</th><th>Tingkat</th><th>Kamar</th><th>Tugas</th><th>Status</th><th>Keterangan</th><th>Petugas</th></tr></thead>
      <tbody>${barisData}</tbody></table>
      <script>window.onload=function(){window.print()}</script>
      </body></html>`)
    jendela.document.close()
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
  const thStyle: CSSProperties = {
    textAlign: 'left',
    padding: '11px 12px',
    background: '#0b2a4a',
    color: '#fff',
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
  }
  const tdStyle: CSSProperties = {
    padding: '10px 12px',
    borderBottom: '1px solid #e2e8f0',
    verticalAlign: 'middle',
    fontSize: 14,
  }
  const tombolUtama: CSSProperties = {
    padding: '11px 18px',
    borderRadius: 10,
    border: 'none',
    background: '#0b2a4a',
    color: '#fff',
    fontWeight: 800,
    cursor: 'pointer',
  }
  const tombolKedua: CSSProperties = {
    padding: '11px 18px',
    borderRadius: 10,
    border: '1px solid #cbd5e1',
    background: '#fff',
    color: '#475569',
    fontWeight: 800,
    cursor: 'pointer',
  }

  function badgeStatus(nilai: string) {
    const warna =
      nilai === 'Hadir'
        ? { background: '#dcfce7', color: '#166534' }
        : nilai === 'Izin'
          ? { background: '#fef9c3', color: '#854d0e' }
          : nilai === 'Sakit'
            ? { background: '#fee2e2', color: '#991b1b' }
            : { background: '#f1f5f9', color: '#475569' }
    return (
      <span
        style={{
          display: 'inline-block',
          padding: '4px 10px',
          borderRadius: 999,
          fontSize: 12,
          fontWeight: 800,
          whiteSpace: 'nowrap',
          ...warna,
        }}
      >
        {nilai === '-' ? '- Belum' : nilai}
      </span>
    )
  }

  const kartuRingkas = [
    { label: 'Total', nilai: ringkasan?.total || 0, warna: '#0b2a4a' },
    { label: 'Hadir', nilai: ringkasan?.hadir || 0, warna: '#15803d' },
    { label: 'Izin', nilai: ringkasan?.izin || 0, warna: '#a16207' },
    { label: 'Sakit', nilai: ringkasan?.sakit || 0, warna: '#b91c1c' },
    { label: 'Belum', nilai: ringkasan?.belum || 0, warna: '#64748b' },
  ]

  return (
    <main style={{ maxWidth: 1180, margin: '0 auto', padding: 24, color: '#0f172a' }}>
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
          <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Daftar Bakti Lingkungan</h1>
          <p style={{ margin: 0, color: '#64748b' }}>
            Presensi bakti lingkungan{asrama ? ` ${asrama}` : ''}, rekap per kamar, dan yang belum tugas.
            {asramaAdmin && asramaAdmin !== 'Semua' ? ` Asrama login: ${asramaAdmin}.` : ''}
          </p>
        </div>
        <Link
          href="/bakti-lingkungan/input"
          style={{
            padding: '10px 18px',
            borderRadius: 10,
            background: '#15803d',
            color: '#fff',
            fontWeight: 800,
            textDecoration: 'none',
          }}
        >
          Input Bakti Lingkungan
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
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 14,
          }}
        >
          {daftarAsrama.length > 0 && (
            <div>
              <label style={labelStyle}>Asrama</label>
              <select style={inputStyle} value={asrama} onChange={(e) => gantiAsrama(e.target.value)}>
                <option value="">-- Pilih Asrama --</option>
                {daftarAsrama.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label style={labelStyle}>Dari Tanggal</label>
            <input type="date" style={inputStyle} value={dari} onChange={(e) => setDari(e.target.value)} />
          </div>
          <div>
            <label style={labelStyle}>Sampai Tanggal</label>
            <input type="date" style={inputStyle} value={sampai} onChange={(e) => setSampai(e.target.value)} />
          </div>
          <div>
            <label style={labelStyle}>Tingkat</label>
            <select style={inputStyle} value={tingkat} onChange={(e) => gantiTingkat(e.target.value)}>
              <option value="">Semua Tingkat</option>
              {tingkatList.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Kamar</label>
            <select
              style={inputStyle}
              value={kamar}
              onChange={(e) => setKamar(e.target.value)}
              disabled={!asrama || loadingKamar}
            >
              <option value="">{loadingKamar ? 'Memuat kamar...' : 'Semua Kamar'}</option>
              {kamarList.map((k) => (
                <option key={k.kamar} value={k.kamar}>
                  {k.kamar} ({k.jumlah} santri)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Tugas</label>
            <select style={inputStyle} value={tugas} onChange={(e) => setTugas(e.target.value)}>
              <option value="">Semua Tugas</option>
              {tugasList.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Status</label>
            <select style={inputStyle} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Semua Status</option>
              <option value="Hadir">Hadir</option>
              <option value="Izin">Izin</option>
              <option value="Sakit">Sakit</option>
              <option value="-">- Belum</option>
            </select>
          </div>
          <div>
            <label style={labelStyle}>Cari Nama / No. Induk</label>
            <input
              style={inputStyle}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') muatDaftar(1)
              }}
              placeholder="Ketik lalu Enter"
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
          <button
            type="button"
            style={{ ...tombolUtama, background: loading ? '#94a3b8' : '#0b2a4a' }}
            onClick={() => muatDaftar(1)}
            disabled={loading || !asrama}
          >
            {loading ? 'Memuat...' : 'Tampilkan'}
          </button>
          <button type="button" style={tombolKedua} onClick={cetak} disabled={!data.length}>
            Cetak
          </button>
          <button type="button" style={tombolKedua} onClick={exportCsv} disabled={!data.length}>
            Export CSV
          </button>
        </div>
      </section>

      {ringkasan && (
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
            gap: 12,
            marginBottom: 16,
          }}
        >
          {kartuRingkas.map((k) => (
            <div key={k.label} style={{ ...cardStyle, marginBottom: 0, padding: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 0.4, color: '#64748b', textTransform: 'uppercase' }}>
                {k.label}
              </div>
              <div style={{ fontSize: 30, fontWeight: 900, color: k.warna }}>{k.nilai}</div>
            </div>
          ))}
        </section>
      )}

      {rekapKamar.length > 0 && (
        <section style={cardStyle}>
          <h2 style={{ fontSize: 18, margin: '0 0 6px' }}>Rekap per Kamar</h2>
          <p style={{ margin: '0 0 14px', color: '#64748b', fontSize: 14 }}>
            Sudah Tugas yang Hadir, Belum Tugas yang Sakit, Izin, atau masih kosong.
            Klik nomor kamar untuk menyaring daftar ke kamar itu.
          </p>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', minWidth: 420, borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={thStyle}>Kamar</th>
                  <th style={thStyle}>Sudah Tugas</th>
                  <th style={thStyle}>Belum Tugas</th>
                </tr>
              </thead>
              <tbody>
                {rekapKamar.map((r) => (
                  <tr key={r.kamar}>
                    <td style={tdStyle}>
                      <button
                        type="button"
                        onClick={() => {
                          setKamar(r.kamar)
                          muatDaftar(1, asrama, r.kamar)
                        }}
                        style={{
                          border: 'none',
                          background: 'none',
                          padding: 0,
                          fontWeight: 800,
                          color: '#0e7490',
                          cursor: 'pointer',
                          fontSize: 14,
                        }}
                      >
                        {r.kamar}
                      </button>
                    </td>
                    <td style={{ ...tdStyle, color: '#166534', fontWeight: 800 }}>{r.sudah}</td>
                    <td style={{ ...tdStyle, color: r.belum ? '#991b1b' : '#475569', fontWeight: 800 }}>{r.belum}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section style={cardStyle}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
            marginBottom: 14,
          }}
        >
          <div>
            <h2 style={{ fontSize: 18, margin: '0 0 4px' }}>Data Presensi</h2>
            <p style={{ margin: 0, color: '#64748b', fontSize: 14 }}>
              {total} baris sesuai filter. Di halaman ini {belumDiHalaman.length} belum Hadir.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              style={tombolKedua}
              onClick={() => muatDaftar(page - 1)}
              disabled={loading || page <= 1}
            >
              Sebelumnya
            </button>
            <span style={{ fontSize: 14, color: '#475569', fontWeight: 700 }}>
              Halaman {page} dari {totalHalaman}
            </span>
            <button
              type="button"
              style={tombolKedua}
              onClick={() => muatDaftar(page + 1)}
              disabled={loading || page >= totalHalaman}
            >
              Berikutnya
            </button>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: 980, borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle}>No</th>
                <th style={thStyle}>Tanggal</th>
                <th style={thStyle}>Nama</th>
                <th style={thStyle}>Tingkat / Kamar</th>
                <th style={thStyle}>Tugas</th>
                <th style={thStyle}>Status</th>
                <th style={thStyle}>Keterangan</th>
                <th style={thStyle}>Petugas</th>
                {bolehHapus && <th style={thStyle}>Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {data.map((d, i) => (
                <tr key={`${d.TglBalingDate}-${d.Id}-${d.Tugas}-${i}`} style={{ background: i % 2 ? '#f8fafc' : '#fff' }}>
                  <td style={tdStyle}>{(page - 1) * PAGE_SIZE + i + 1}</td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{d.Tanggal}</td>
                  <td style={tdStyle}>
                    <div style={{ fontWeight: 800 }}>{d.Nama}</div>
                    <div style={{ color: '#64748b', fontSize: 12 }}>{d.Id}</div>
                  </td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>
                    {d.Tingkat} / {d.Kamar}
                  </td>
                  <td style={tdStyle}>{d.Tugas}</td>
                  <td style={tdStyle}>{badgeStatus(d.Status)}</td>
                  <td style={tdStyle}>{d.Keterangan && d.Keterangan !== '-' ? d.Keterangan : '-'}</td>
                  <td style={tdStyle}>{d.Petugas || '-'}</td>
                  {bolehHapus && (
                    <td style={tdStyle}>
                      <button
                        type="button"
                        onClick={() => hapus(d)}
                        style={{
                          padding: '8px 12px',
                          borderRadius: 8,
                          border: '1px solid #fecaca',
                          background: '#fef2f2',
                          color: '#991b1b',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        Hapus
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {!loading && data.length === 0 && (
                <tr>
                  <td style={{ ...tdStyle, color: '#64748b' }} colSpan={bolehHapus ? 9 : 8}>
                    {asrama
                      ? 'Tidak ada presensi bakti lingkungan pada filter ini.'
                      : 'Pilih asrama dulu untuk menampilkan data.'}
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td style={{ ...tdStyle, color: '#64748b' }} colSpan={bolehHapus ? 9 : 8}>
                    Memuat data...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}

