
'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { getAdmin } from '@/lib/auth'
import { type SantriTitipan } from '@/lib/titipan-uang'
import { cetakBuktiTitipanBarang, type TitipanBarang } from '@/lib/titipan-barang'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'

export default function InputTitipanBarangPage() {
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [namaAdmin, setNamaAdmin] = useState('')
  const [levelAdmin, setLevelAdmin] = useState('')
  const [asramaAdmin, setAsramaAdmin] = useState('')
  const [aksesSiap, setAksesSiap] = useState(false)

  const [q, setQ] = useState('')
  const [hasil, setHasil] = useState<SantriTitipan[]>([])
  const [santri, setSantri] = useState<SantriTitipan | null>(null)
  const [keterangan, setKeterangan] = useState('')
  const [tersimpan, setTersimpan] = useState<TitipanBarang | null>(null)

  const [loadingCari, setLoadingCari] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [sukses, setSukses] = useState('')
  const inputCariRef = useRef<HTMLInputElement>(null)

  const boleh = ['creator', 'supervisor', 'administrator', 'operator'].includes(levelAdmin)

  useEffect(() => {
    const a: any = getAdmin()
    if (a) {
      setKodeAdmin(
        String(a.KodeAdmin || a.kodeAdmin || a.Kode || a.kode || a.Username || a.username || '').trim()
      )
      setNamaAdmin(a.NamaAdmin || a.namaAdmin || '')
      setLevelAdmin(String(a.LevelAdmin || a.levelAdmin || '').trim().toLowerCase())
      setAsramaAdmin(String(a.AsramaAdmin || a.asramaAdmin || '').trim())
    }
    setAksesSiap(true)
  }, [])

  async function cariSantri() {
    const kata = q.trim()
    if (kata.length < 3) {
      setError('Ketik minimal 3 huruf nama atau ID santri')
      return
    }
    if (!kodeAdmin) {
      setError('KodeAdmin login tidak terbaca, coba logout lalu login lagi')
      return
    }
    setLoadingCari(true)
    setError('')
    setSukses('')
    setHasil([])
    setSantri(null)
    try {
      const r = await fetch(
        `${API}/api/titipan-barang/cari?q=${encodeURIComponent(kata)}&kodeAdmin=${encodeURIComponent(kodeAdmin)}`
      )
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || 'Gagal cari santri')
      const list: SantriTitipan[] = Array.isArray(data) ? data : []
      setHasil(list)
      if (list.length === 1) setSantri(list[0])
      if (!list.length) setError('Santri tidak ditemukan di asrama kamu')
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoadingCari(false)
    }
  }

  async function simpan() {
    if (!santri) {
      setError('Cari dan pilih santri dulu')
      return
    }
    if (!keterangan.trim()) {
      setError('Keterangan barang wajib diisi')
      return
    }
    setSaving(true)
    setError('')
    setSukses('')
    try {
      const r = await fetch(`${API}/api/titipan-barang`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kodeAdmin, idSantri: santri.ID, keterangan: keterangan.trim() }),
      })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || 'Gagal simpan titipan')
      setTersimpan(data)
      setSukses(`Titipan tersimpan dengan nomor ${data.NoBarang}. Klik Print Bukti untuk mencetak.`)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  function resetSemua() {
    setQ('')
    setHasil([])
    setSantri(null)
    setKeterangan('')
    setTersimpan(null)
    setError('')
    setSukses('')
    window.setTimeout(() => inputCariRef.current?.focus(), 50)
  }

  function printBukti() {
    if (!tersimpan) return
    const berhasil = cetakBuktiTitipanBarang(tersimpan)
    if (!berhasil) {
      setError('Popup cetak diblokir browser. Izinkan popup untuk halaman ini lalu klik Print lagi.')
      return
    }
    resetSemua()
  }

  const inputStyle: CSSProperties = {
    width: '100%',
    padding: '10px 12px',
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

  return (
    <main style={{ maxWidth: 980, margin: '0 auto', padding: 24, color: '#0f172a' }}>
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
          <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Input Titipan Barang</h1>
          <p style={{ margin: 0, color: '#64748b' }}>
            Catat barang titipan santri dan cetak bukti serah terima.
            {namaAdmin ? ` Petugas: ${namaAdmin}` : ''}
            {asramaAdmin ? ` · ${asramaAdmin}` : ''}
          </p>
        </div>
        <Link
          href="/titipan-barang/daftar"
          style={{
            padding: '10px 18px',
            borderRadius: 10,
            border: '1px solid #0e7490',
            color: '#0e7490',
            fontWeight: 800,
            textDecoration: 'none',
            background: '#fff',
          }}
        >
          Daftar Titipan
        </Link>
      </div>

      {aksesSiap && levelAdmin && !boleh && (
        <div style={{ ...cardStyle, background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}>
          Input Titipan Barang hanya untuk Creator, Supervisor, Administrator, dan Operator.
        </div>
      )}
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
        <label style={labelStyle}>Cari Santri (Nama / No. Induk)</label>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            ref={inputCariRef}
            style={{ ...inputStyle, flex: '1 1 280px' }}
            value={q}
            disabled={!!tersimpan}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') cariSantri()
            }}
            placeholder="Contoh Raziq atau D20220144"
          />
          <button
            type="button"
            onClick={cariSantri}
            disabled={loadingCari || !!tersimpan}
            style={{
              padding: '11px 22px',
              borderRadius: 10,
              border: 'none',
              background: loadingCari || tersimpan ? '#94a3b8' : '#0b2a4a',
              color: '#fff',
              fontWeight: 800,
              cursor: loadingCari || tersimpan ? 'not-allowed' : 'pointer',
            }}
          >
            {loadingCari ? 'Mencari...' : 'Cari'}
          </button>
        </div>

        {hasil.length > 1 && (
          <div style={{ display: 'grid', gap: 8, marginTop: 14 }}>
            {hasil.map((s) => (
              <button
                key={`${s.Sumber}-${s.ID}`}
                type="button"
                onClick={() => setSantri(s)}
                style={{
                  textAlign: 'left',
                  padding: '10px 14px',
                  borderRadius: 10,
                  border: santri?.ID === s.ID ? '2px solid #0e7490' : '1px solid #e2e8f0',
                  background: santri?.ID === s.ID ? '#ecfeff' : '#fff',
                  cursor: 'pointer',
                  fontSize: 14,
                }}
              >
                <span style={{ fontWeight: 800 }}>{s.Nama}</span>
                <span style={{ color: '#64748b' }}>
                  {' '}· {s.ID} · {s.Tingkat} ({s.Kelas}) · Kamar {s.Kamar} {s.Asrama}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {santri && (
        <section style={cardStyle}>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            {santri.UrlFoto && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={santri.UrlFoto.startsWith('http') ? santri.UrlFoto : `${API}/${santri.UrlFoto}`}
                alt={santri.Nama}
                width={92}
                height={118}
                style={{ objectFit: 'cover', borderRadius: 10, border: '1px solid #e2e8f0' }}
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                }}
              />
            )}
            <div
              style={{
                flex: '1 1 320px',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                gap: 14,
              }}
            >
              {[
                ['Nama', santri.Nama],
                ['No. Induk', santri.ID],
                ['L/P', santri.Gender],
                ['Kelas', `${santri.Tingkat || '-'} ( ${santri.Kelas || '-'} )`],
                ['Kamar', `${santri.Kamar || '-'} ${santri.Asrama || ''}`],
                ['Koordinator', santri.Asal],
              ].map(([label, nilai]) => (
                <div key={label}>
                  <div style={labelStyle}>{label}</div>
                  <div style={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{nilai || '-'}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ marginTop: 18, maxWidth: 640 }}>
            <label style={labelStyle}>Keterangan Barang</label>
            <textarea
              style={{ ...inputStyle, minHeight: 84, resize: 'vertical' }}
              disabled={!!tersimpan}
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Contoh Menitipkan laptop merk Asus Vivobook dengan kelengkapan mouse, kabel, dan charger"
            />
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 20 }}>
            <button
              type="button"
              onClick={simpan}
              disabled={saving || !!tersimpan || !keterangan.trim()}
              style={{
                padding: '12px 26px',
                borderRadius: 10,
                border: 'none',
                background: saving || tersimpan || !keterangan.trim() ? '#94a3b8' : '#07823a',
                color: '#fff',
                fontWeight: 800,
                cursor: saving || tersimpan || !keterangan.trim() ? 'not-allowed' : 'pointer',
              }}
            >
              {saving ? 'Menyimpan...' : tersimpan ? `Tersimpan ${tersimpan.NoBarang}` : 'Simpan Titipan'}
            </button>
            <button
              type="button"
              onClick={printBukti}
              disabled={!tersimpan}
              style={{
                padding: '12px 26px',
                borderRadius: 10,
                border: 'none',
                background: tersimpan ? '#0e7490' : '#cbd5e1',
                color: '#fff',
                fontWeight: 800,
                cursor: tersimpan ? 'pointer' : 'not-allowed',
              }}
            >
              Print Bukti
            </button>
            {tersimpan && (
              <button
                type="button"
                onClick={resetSemua}
                style={{
                  padding: '12px 22px',
                  borderRadius: 10,
                  border: '1px solid #cbd5e1',
                  background: '#fff',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                Input Baru
              </button>
            )}
          </div>
        </section>
      )}
    </main>
  )
}

