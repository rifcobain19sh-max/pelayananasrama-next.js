'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { getAdmin } from '@/lib/auth'
import {
  TINGKAT_LIST,
  cardStyle,
  cetakBelumKembali,
  formatAngka,
  formatTanggal,
  formatTanggalJam,
  hariIni,
  inputStyle,
  labelStyle,
  tdStyle,
  thStyle,
  tombolKedua,
  tombolUtama,
  warnaStatusKembali,
  type BarisKembali,
  type RingkasanKembali,
} from '@/lib/kembali-laundry'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'

export default function InputKembaliLaundryPage() {
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [namaAdmin, setNamaAdmin] = useState('')

  const [tingkat, setTingkat] = useState('')
  const [tanggal, setTanggal] = useState(hariIni())
  const [tglKembali, setTglKembali] = useState(hariIni())
  const [idNota, setIdNota] = useState('')

  const [data, setData] = useState<BarisKembali[]>([])
  const [ringkasan, setRingkasan] = useState<RingkasanKembali | null>(null)
  const [terakhir, setTerakhir] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingSimpan, setLoadingSimpan] = useState(false)
  const [loadingCetak, setLoadingCetak] = useState(false)
  const [error, setError] = useState('')
  const [sukses, setSukses] = useState('')
  const [barisBatal, setBarisBatal] = useState<BarisKembali | null>(null)
  const [loadingBatal, setLoadingBatal] = useState(false)

  const idNotaRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const a: any = getAdmin()
    if (a) {
      setKodeAdmin(
        String(a.KodeAdmin || a.kodeAdmin || a.Kode || a.kode || a.Username || a.username || '').trim()
      )
      setNamaAdmin(String(a.NamaAdmin || a.namaAdmin || '').trim())
    }
  }, [])

  useEffect(() => {
    if (kodeAdmin && tingkat && tanggal) muat()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kodeAdmin, tingkat, tanggal])

  async function muat() {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ kodeAdmin, tingkat, tanggal })
      const r = await fetch(`${API}/api/kembali-laundry/load?${params.toString()}`)
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || hasil.error || 'Gagal memuat data laundry')
      setData(Array.isArray(hasil.data) ? hasil.data : [])
      setRingkasan(hasil.ringkasan || null)
      setTimeout(() => idNotaRef.current?.focus(), 60)
    } catch (e: any) {
      setError(e.message || 'Gagal memuat data laundry')
    } finally {
      setLoading(false)
    }
  }

  async function konfirmasi(e: FormEvent) {
    e.preventDefault()
    if (loadingSimpan) return
    if (!tingkat) {
      setError('Pilih Tingkat dulu.')
      return
    }
    if (!idNota.trim()) {
      setError('ID Nota masih kosong.')
      idNotaRef.current?.focus()
      return
    }
    setLoadingSimpan(true)
    setError('')
    setSukses('')
    try {
      const r = await fetch(`${API}/api/kembali-laundry/konfirmasi`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kodeAdmin, tingkat, tanggal, idNota: idNota.trim(), tglKembali }),
      })
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || hasil.error || 'Gagal menyimpan konfirmasi kembali')
      const noTransaksi = hasil.data?.NoTransaksi || idNota.trim()
      setTerakhir(noTransaksi)
      setSukses(
        hasil.sudahSebelumnya
          ? `Nota ${noTransaksi} sudah pernah dikonfirmasi, data kembali ditimpa dengan yang baru.`
          : `Nota ${noTransaksi} sudah dikonfirmasi kembali.`
      )
      setIdNota('')
      await muat()
    } catch (e: any) {
      setError(e.message || 'Gagal menyimpan konfirmasi kembali')
      idNotaRef.current?.select()
    } finally {
      setLoadingSimpan(false)
    }
  }

  async function batalkan() {
    if (!barisBatal || loadingBatal) return
    setLoadingBatal(true)
    setError('')
    setSukses('')
    try {
      const r = await fetch(`${API}/api/kembali-laundry/batal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kodeAdmin, noTransaksi: barisBatal.NoTransaksi }),
      })
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || hasil.error || 'Gagal membatalkan konfirmasi kembali')
      setSukses(`Konfirmasi nota ${barisBatal.NoTransaksi} dibatalkan, statusnya kembali Belum.`)
      setBarisBatal(null)
      await muat()
    } catch (e: any) {
      setError(e.message || 'Gagal membatalkan konfirmasi kembali')
    } finally {
      setLoadingBatal(false)
    }
  }

  async function cetak() {
    if (!tingkat || loadingCetak) {
      if (!tingkat) setError('Pilih Tingkat dulu untuk cetak Belum Kembali.')
      return
    }
    setLoadingCetak(true)
    setError('')
    setSukses('')
    try {
      const params = new URLSearchParams({ kodeAdmin, tingkat, tanggal })
      const r = await fetch(`${API}/api/kembali-laundry/cetak-belum?${params.toString()}`)
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || hasil.error || 'Gagal mengambil data belum kembali')
      const rows: BarisKembali[] = Array.isArray(hasil.data) ? hasil.data : []
      if (!rows.length) {
        setSukses(`Tidak ada nota Belum Kembali pada ${tingkat} tanggal ${formatTanggal(tanggal)}. Semua sudah kembali.`)
        return
      }
      cetakBelumKembali(rows, { ...(hasil.info || {}), tingkat, tanggalTransaksi: tanggal, namaAdmin })
      setSukses(`Laporan Belum Kembali disiapkan, ${rows.length} nota.`)
    } catch (e: any) {
      setError(e.message || 'Gagal menyiapkan cetakan')
    } finally {
      setLoadingCetak(false)
    }
  }

  function badgeStatus(status: string) {
    return (
      <span
        style={{
          display: 'inline-block',
          padding: '4px 12px',
          borderRadius: 999,
          fontSize: 12,
          fontWeight: 800,
          whiteSpace: 'nowrap',
          ...warnaStatusKembali(status),
        }}
      >
        {status}
      </span>
    )
  }

  const persenSudah = ringkasan?.total ? Math.round((ringkasan.sudah / ringkasan.total) * 100) : 0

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
          <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Input Kembali Laundry</h1>
          <p style={{ margin: 0, color: '#64748b' }}>
            Konfirmasi nota laundry yang kembali setelah dicuci, per Tingkat dan Tanggal Transaksi.
          </p>
        </div>
        <Link
          href="/kembali-laundry/daftar"
          style={{
            padding: '10px 18px',
            borderRadius: 10,
            background: '#0b2a4a',
            color: '#fff',
            fontWeight: 800,
            textDecoration: 'none',
          }}
        >
          Daftar Kembali Laundry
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
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 14,
          }}
        >
          <div>
            <label style={labelStyle}>Tingkat</label>
            <select
              style={inputStyle}
              value={tingkat}
              onChange={(e) => {
                setTingkat(e.target.value)
                setData([])
                setRingkasan(null)
                setTerakhir('')
                setSukses('')
              }}
            >
              <option value="">-- Pilih Tingkat --</option>
              {TINGKAT_LIST.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Tanggal Transaksi</label>
            <input
              type="date"
              style={inputStyle}
              value={tanggal}
              onChange={(e) => {
                setTanggal(e.target.value)
                setTerakhir('')
                setSukses('')
              }}
            />
          </div>
          <div>
            <label style={labelStyle}>Tanggal Kembali</label>
            <input
              type="date"
              style={inputStyle}
              value={tglKembali}
              onChange={(e) => setTglKembali(e.target.value)}
            />
          </div>
          <div>
            <label style={labelStyle}>Admin Kembali</label>
            <input style={{ ...inputStyle, background: '#f8fafc' }} value={namaAdmin || '-'} readOnly />
          </div>
        </div>

        <form
          onSubmit={konfirmasi}
          style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18, alignItems: 'flex-end' }}
        >
          <div style={{ flex: '1 1 220px' }}>
            <label style={labelStyle}>ID Nota</label>
            <input
              ref={idNotaRef}
              style={{ ...inputStyle, fontSize: 20, fontWeight: 800, letterSpacing: 1 }}
              value={idNota}
              onChange={(e) => setIdNota(e.target.value)}
              placeholder="Contoh: 12522"
              inputMode="numeric"
              autoComplete="off"
              disabled={!tingkat}
            />
          </div>
          <button
            type="submit"
            style={{ ...tombolUtama, background: loadingSimpan ? '#94a3b8' : '#15803d', padding: '14px 22px' }}
            disabled={loadingSimpan || !tingkat}
          >
            {loadingSimpan ? 'Menyimpan...' : 'Simpan'}
          </button>
          <button
            type="button"
            style={{ ...tombolKedua, padding: '14px 22px' }}
            onClick={cetak}
            disabled={loadingCetak || !tingkat}
          >
            {loadingCetak ? 'Menyiapkan Cetak...' : 'Cetak Belum Kembali'}
          </button>
        </form>
        <p style={{ margin: '10px 0 0', color: '#64748b', fontSize: 13 }}>
          Ketik angka depan No Transaksi sebelum garis miring, lalu Enter. Kotak ID Nota langsung
          kosong dan fokus lagi untuk nota berikutnya.
        </p>
      </section>

      {ringkasan && (
        <section style={cardStyle}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
              gap: 12,
              marginBottom: 14,
            }}
          >
            {[
              { label: 'Total Nota', nilai: ringkasan.total, warna: '#0b2a4a' },
              { label: 'Sudah Kembali', nilai: ringkasan.sudah, warna: '#15803d' },
              { label: 'Belum Kembali', nilai: ringkasan.belum, warna: '#b91c1c' },
              { label: 'Pakaian Belum', nilai: ringkasan.belumPakaian || 0, warna: '#b45309' },
            ].map((k) => (
              <div key={k.label}>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 800,
                    letterSpacing: 0.4,
                    color: '#64748b',
                    textTransform: 'uppercase',
                  }}
                >
                  {k.label}
                </div>
                <div style={{ fontSize: 30, fontWeight: 900, color: k.warna }}>{formatAngka(k.nilai)}</div>
              </div>
            ))}
          </div>
          <div style={{ height: 12, borderRadius: 999, background: '#fee2e2', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${persenSudah}%`, background: '#15803d' }} />
          </div>
          <p style={{ margin: '8px 0 0', color: '#64748b', fontSize: 13 }}>
            {tingkat} tanggal {formatTanggal(tanggal)}: {ringkasan.sudah} dari {ringkasan.total} nota
            sudah kembali ({persenSudah}%).
          </p>
        </section>
      )}

      <section style={cardStyle}>
        <h2 style={{ fontSize: 18, margin: '0 0 14px' }}>
          Data Nota{tingkat ? ` ${tingkat}` : ''}
          {tingkat && tanggal ? ` · ${formatTanggal(tanggal)}` : ''}
        </h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: 1080, borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle}>No Transaksi</th>
                <th style={thStyle}>Kamar</th>
                <th style={thStyle}>No Tas</th>
                <th style={thStyle}>Pakaian</th>
                <th style={thStyle}>Total Harga</th>
                <th style={thStyle}>Jenis</th>
                <th style={thStyle}>ID Kembali</th>
                <th style={thStyle}>Tanggal Kembali</th>
                <th style={thStyle}>Admin</th>
                <th style={thStyle}>Konfirmasi</th>
                <th style={thStyle}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr
                  key={d.NoTransaksi}
                  style={{ background: d.NoTransaksi === terakhir ? '#f0fdf4' : undefined }}
                >
                  <td style={{ ...tdStyle, fontWeight: 800, whiteSpace: 'nowrap' }}>{d.NoTransaksi}</td>
                  <td style={tdStyle}>{d.KamarMI}</td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{d.NoTas}</td>
                  <td style={tdStyle}>{formatAngka(d.JumlahPakaian)}</td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{formatAngka(d.TotalHargaPakaian)}</td>
                  <td style={tdStyle}>{d.StatusLaundry}</td>
                  <td style={tdStyle}>{d.IdKembali || '-'}</td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{formatTanggalJam(d.TglKembali)}</td>
                  <td style={tdStyle}>{d.AdminKembali || '-'}</td>
                  <td style={tdStyle}>{badgeStatus(d.StatusKembali)}</td>
                  <td style={tdStyle}>
                    {d.StatusKembali === 'Sudah' ? (
                      <button
                        type="button"
                        onClick={() => setBarisBatal(d)}
                        style={{
                          padding: '8px 12px',
                          borderRadius: 8,
                          border: '1px solid #fecaca',
                          background: '#fef2f2',
                          color: '#991b1b',
                          fontWeight: 800,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        Batalkan
                      </button>
                    ) : (
                      '-'
                    )}
                  </td>
                </tr>
              ))}
              {!loading && data.length === 0 && (
                <tr>
                  <td style={{ ...tdStyle, color: '#64748b' }} colSpan={11}>
                    {tingkat
                      ? 'Tidak ada nota laundry pada tingkat dan tanggal transaksi ini.'
                      : 'Pilih Tingkat dulu, data nota langsung tampil.'}
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td style={{ ...tdStyle, color: '#64748b' }} colSpan={11}>
                    Memuat data...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {barisBatal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 60,
          }}
        >
          <div style={{ background: '#fff', borderRadius: 16, padding: 24, maxWidth: 440, width: '100%' }}>
            <h2 style={{ fontSize: 19, margin: '0 0 8px' }}>Batalkan Konfirmasi Kembali?</h2>
            <p style={{ margin: '0 0 18px', color: '#475569', lineHeight: 1.6 }}>
              Nota <strong>{barisBatal.NoTransaksi}</strong> kamar {barisBatal.KamarMI} {barisBatal.NoTas}{' '}
              akan kembali berstatus <strong>Belum</strong>. Tanggal kembali dan admin kembali dikosongkan.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button type="button" style={tombolKedua} onClick={() => setBarisBatal(null)} disabled={loadingBatal}>
                Tidak
              </button>
              <button
                type="button"
                style={{ ...tombolUtama, background: loadingBatal ? '#94a3b8' : '#b91c1c' }}
                onClick={batalkan}
                disabled={loadingBatal}
              >
                {loadingBatal ? 'Membatalkan...' : 'Ya, Batalkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
