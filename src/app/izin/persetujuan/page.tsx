'use client'

import { useEffect, useState } from 'react'
import { getAdmin } from '@/lib/auth'
import {
  API,
  BadgeStatus,
  DetailIzinModal,
  PesanError,
  PesanSukses,
  cardStyle,
  formatMenunggu,
  formatWaktu,
  inputStyle,
  kodeDariAdmin,
  labelStyle,
  tdStyle,
  thStyle,
  tombolKedua,
  tombolUtama,
  type Izin,
  type Pejabat,
} from '@/lib/izin'

type BarisPersetujuan = Izin & {
  idTahap: number
  urutanTahap: number
  jenisTahap: string
  keteranganTahap: string
  asramaAtauInstansi: string
  tglMulaiTahap: string
  menungguMenit: number
}

export default function PersetujuanIzinPage() {
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [pejabat, setPejabat] = useState<Pejabat[]>([])
  const [data, setData] = useState<BarisPersetujuan[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sukses, setSukses] = useState('')
  const [detailId, setDetailId] = useState<number | null>(null)

  const [barisTindak, setBarisTindak] = useState<BarisPersetujuan | null>(null)
  const [keputusan, setKeputusan] = useState<'Disetujui' | 'Ditolak'>('Disetujui')
  const [catatan, setCatatan] = useState('')
  const [menindak, setMenindak] = useState(false)

  useEffect(() => {
    setKodeAdmin(kodeDariAdmin(getAdmin()))
  }, [])

  useEffect(() => {
    if (!kodeAdmin) return
    muat()
    const timer = setInterval(() => muat(true), 60000)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kodeAdmin])

  async function muat(diam = false) {
    if (!diam) setLoading(true)
    try {
      const r = await fetch(`${API}/api/izin/persetujuan?kodeAdmin=${encodeURIComponent(kodeAdmin)}`)
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || 'Gagal memuat daftar persetujuan')
      setPejabat(Array.isArray(hasil.pejabat) ? hasil.pejabat : [])
      setData(Array.isArray(hasil.data) ? hasil.data : [])
      if (!diam) setError('')
    } catch (e: any) {
      if (!diam) setError(e.message || 'Gagal memuat daftar persetujuan')
    } finally {
      if (!diam) setLoading(false)
    }
  }

  function bukaTindak(baris: BarisPersetujuan, pilihan: 'Disetujui' | 'Ditolak') {
    setBarisTindak(baris)
    setKeputusan(pilihan)
    setCatatan('')
    setError('')
    setSukses('')
  }

  async function tindak() {
    if (!barisTindak || menindak) return
    if (keputusan === 'Ditolak' && !catatan.trim()) {
      setError('Catatan penolakan wajib diisi.')
      return
    }
    setMenindak(true)
    setError('')
    setSukses('')
    try {
      const r = await fetch(`${API}/api/izin/tahap/${barisTindak.idTahap}/tindak`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kodeAdmin, keputusan, catatan: catatan.trim() }),
      })
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || 'Gagal menindak ajuan izin')
      if (hasil.statusIzin === 'Disetujui') {
        setSukses(`Ajuan ${hasil.noIzin} disetujui semua tahap.`)
      } else if (hasil.statusIzin === 'Ditolak') {
        setSukses(`Ajuan ${hasil.noIzin} ditolak, pemohon sudah dikabari.`)
      } else {
        setSukses(
          `Ajuan ${hasil.noIzin} disetujui, lanjut menunggu ${hasil.tahapBerikut?.keteranganTahap || 'tahap berikutnya'}.`
        )
      }
      setBarisTindak(null)
      await muat(true)
    } catch (e: any) {
      setError(e.message || 'Gagal menindak ajuan izin')
      setBarisTindak(null)
      await muat(true)
    } finally {
      setMenindak(false)
    }
  }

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
          <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Persetujuan Izin</h1>
          <p style={{ margin: 0, color: '#64748b' }}>
            {pejabat.length
              ? pejabat.map((p) => `${p.jabatan} ${p.asramaAtauInstansi}`).join(', ')
              : 'Ajuan yang menunggu persetujuan jabatan akun ini.'}
          </p>
        </div>
        <button type="button" style={tombolKedua} onClick={() => muat()} disabled={loading}>
          {loading ? 'Memuat...' : 'Muat Ulang'}
        </button>
      </div>

      <PesanError pesan={error} />
      <PesanSukses pesan={sukses} />

      <section style={cardStyle}>
        <h2 style={{ fontSize: 18, margin: '0 0 6px' }}>Menunggu Persetujuan ({data.length})</h2>
        <p style={{ margin: '0 0 14px', color: '#64748b', fontSize: 14 }}>
          Paling lama menunggu di atas. Daftar diperbarui otomatis tiap 1 menit.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: 1080, borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle}>No Izin</th>
                <th style={thStyle}>Nama Guru</th>
                <th style={thStyle}>Berangkat</th>
                <th style={thStyle}>Kembali</th>
                <th style={thStyle}>Tujuan / Keperluan</th>
                <th style={thStyle}>Tahap</th>
                <th style={thStyle}>Menunggu</th>
                <th style={thStyle}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.idTahap}>
                  <td style={{ ...tdStyle, fontWeight: 800, whiteSpace: 'nowrap' }}>{d.noIzin}</td>
                  <td style={tdStyle}>
                    <strong>{d.namaGuru}</strong>
                    <div style={{ color: '#64748b', fontSize: 13 }}>
                      {d.kategoriGuru}, {d.asrama} kamar {d.kamar}
                    </div>
                  </td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{formatWaktu(d.tglBerangkat, d.jamBerangkat)}</td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{formatWaktu(d.tglKembali, d.jamKembali)}</td>
                  <td style={tdStyle}>
                    <strong>{d.tujuan}</strong>
                    <div style={{ color: '#64748b', fontSize: 13 }}>{d.keperluan}</div>
                  </td>
                  <td style={tdStyle}>
                    {d.urutanTahap}/{d.jumlahTahap || 0} {d.keteranganTahap}
                  </td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap', color: d.menungguMenit >= 30 ? '#b91c1c' : '#334155', fontWeight: 700 }}>
                    {formatMenunggu(d.menungguMenit)}
                  </td>
                  <td style={tdStyle}>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        style={{ ...tombolUtama, padding: '7px 14px', fontSize: 14, background: '#15803d' }}
                        onClick={() => bukaTindak(d, 'Disetujui')}
                      >
                        Setujui
                      </button>
                      <button
                        type="button"
                        style={{ ...tombolUtama, padding: '7px 14px', fontSize: 14, background: '#b91c1c' }}
                        onClick={() => bukaTindak(d, 'Ditolak')}
                      >
                        Tolak
                      </button>
                      <button
                        type="button"
                        style={{ ...tombolKedua, padding: '7px 14px', fontSize: 14 }}
                        onClick={() => setDetailId(d.idIzin)}
                      >
                        Detail
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && data.length === 0 && (
                <tr>
                  <td style={{ ...tdStyle, color: '#64748b' }} colSpan={8}>
                    Tidak ada ajuan yang menunggu persetujuan.
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td style={{ ...tdStyle, color: '#64748b' }} colSpan={8}>
                    Memuat daftar persetujuan...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {barisTindak && (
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
          <div style={{ background: '#fff', borderRadius: 16, padding: 24, maxWidth: 500, width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <h2 style={{ fontSize: 19, margin: '0 0 12px' }}>
                {keputusan === 'Disetujui' ? 'Setujui Ajuan Izin?' : 'Tolak Ajuan Izin?'}
              </h2>
              <BadgeStatus status={keputusan} />
            </div>
            <div style={{ fontSize: 14, color: '#334155', lineHeight: 1.7 }}>
              <div>
                <strong>{barisTindak.namaGuru}</strong> ({barisTindak.kategoriGuru}), {barisTindak.noIzin}
              </div>
              <div>Berangkat: {formatWaktu(barisTindak.tglBerangkat, barisTindak.jamBerangkat)}</div>
              <div>Kembali: {formatWaktu(barisTindak.tglKembali, barisTindak.jamKembali)}</div>
              <div>Tujuan: {barisTindak.tujuan}</div>
              <div>Keperluan: {barisTindak.keperluan}</div>
              <div>Tahap: {barisTindak.keteranganTahap}</div>
            </div>
            <div style={{ marginTop: 16 }}>
              <label style={labelStyle}>
                Catatan {keputusan === 'Ditolak' ? '(wajib)' : '(boleh kosong)'}
              </label>
              <textarea
                style={{ ...inputStyle, minHeight: 80, resize: 'vertical' }}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder={
                  keputusan === 'Ditolak' ? 'Alasan penolakan, dikirim ke pemohon' : 'Catatan persetujuan bila ada'
                }
                maxLength={500}
              />
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap', marginTop: 18 }}>
              <button type="button" style={tombolKedua} onClick={() => setBarisTindak(null)} disabled={menindak}>
                Batal
              </button>
              <button
                type="button"
                style={{
                  ...tombolUtama,
                  background: menindak ? '#94a3b8' : keputusan === 'Disetujui' ? '#15803d' : '#b91c1c',
                }}
                onClick={tindak}
                disabled={menindak}
              >
                {menindak ? 'Memproses...' : keputusan === 'Disetujui' ? 'Ya, Setujui' : 'Ya, Tolak'}
              </button>
            </div>
          </div>
        </div>
      )}

      {detailId !== null && (
        <DetailIzinModal idIzin={detailId} kodeAdmin={kodeAdmin} onClose={() => setDetailId(null)} />
      )}
    </main>
  )
}
