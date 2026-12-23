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
  formatWaktu,
  hariIni,
  inputStyle,
  kodeDariAdmin,
  labelStyle,
  tdStyle,
  thStyle,
  tombolKedua,
  tombolUtama,
  type Izin,
  type ProfilGuru,
} from '@/lib/izin'

type TujuanRekom = {
  IdTujuan: number
  NamaTujuan: string
  Kategori: string
  Urutan: number
}

const PILIHAN_JAM = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
const PILIHAN_MENIT = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'))

function PilihJam24({
  value,
  onChange,
}: {
  value: string
  onChange: (v: string) => void
}) {
  const [jam = '07', menit = '00'] = value.split(':')
  const pilihanMenit = PILIHAN_MENIT.includes(menit)
    ? PILIHAN_MENIT
    : [...PILIHAN_MENIT, menit].sort()
  const gayaSelect = { ...inputStyle, flex: 1, minWidth: 0, textAlign: 'center' as const }
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <select
        aria-label="Jam"
        style={gayaSelect}
        value={jam}
        onChange={(e) => onChange(`${e.target.value}:${menit}`)}
      >
        {PILIHAN_JAM.map((j) => (
          <option key={j} value={j}>
            {j}
          </option>
        ))}
      </select>
      <strong>:</strong>
      <select
        aria-label="Menit"
        style={gayaSelect}
        value={menit}
        onChange={(e) => onChange(`${jam}:${e.target.value}`)}
      >
        {pilihanMenit.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
    </div>
  )
}

function PilihTanggal({
  value,
  onChange,
}: {
  value: string
  onChange: (v: string) => void
}) {
  const [tahun = '2026', bulan = '01', tanggal = '01'] = value.split('-')
  const jumlahHari = new Date(Number(tahun), Number(bulan), 0).getDate()
  const pilihanTanggal = Array.from({ length: jumlahHari }, (_, i) =>
    String(i + 1).padStart(2, '0')
  )
  const pilihanBulan = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'))
  const tahunIni = new Date().getFullYear()
  let pilihanTahun = [tahunIni - 1, tahunIni, tahunIni + 1, tahunIni + 2].map(String)
  if (!pilihanTahun.includes(tahun)) pilihanTahun = [...pilihanTahun, tahun].sort()
  const gayaSelect = { ...inputStyle, flex: 1, minWidth: 0, textAlign: 'center' as const }

  function ubah(tgl: string, bln: string, thn: string) {
    const maks = new Date(Number(thn), Number(bln), 0).getDate()
    const t = String(Math.min(Number(tgl), maks)).padStart(2, '0')
    onChange(`${thn}-${bln}-${t}`)
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <select
        aria-label="Tanggal"
        style={gayaSelect}
        value={tanggal}
        onChange={(e) => ubah(e.target.value, bulan, tahun)}
      >
        {pilihanTanggal.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>
      <strong>/</strong>
      <select
        aria-label="Bulan"
        style={gayaSelect}
        value={bulan}
        onChange={(e) => ubah(tanggal, e.target.value, tahun)}
      >
        {pilihanBulan.map((b) => (
          <option key={b} value={b}>
            {b}
          </option>
        ))}
      </select>
      <strong>/</strong>
      <select
        aria-label="Tahun"
        style={{ ...gayaSelect, flex: 1.4 }}
        value={tahun}
        onChange={(e) => ubah(tanggal, bulan, e.target.value)}
      >
        {pilihanTahun.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>
    </div>
  )
}

export default function AjuanIzinPage() {
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [guru, setGuru] = useState<ProfilGuru | null>(null)
  const [bolehAjuan, setBolehAjuan] = useState(false)
  const [loadingProfil, setLoadingProfil] = useState(true)

  const [tglBerangkat, setTglBerangkat] = useState(hariIni())
  const [jamBerangkat, setJamBerangkat] = useState('07:00')
  const [tglKembali, setTglKembali] = useState(hariIni())
  const [jamKembali, setJamKembali] = useState('17:00')
  const [tujuan, setTujuan] = useState('')
  const [daftarTujuan, setDaftarTujuan] = useState<TujuanRekom[]>([])
  const [loadingTujuan, setLoadingTujuan] = useState(false)
  const [keperluan, setKeperluan] = useState('')

  const [riwayat, setRiwayat] = useState<Izin[]>([])
  const [loadingRiwayat, setLoadingRiwayat] = useState(false)
  const [konfirmasi, setKonfirmasi] = useState(false)
  const [mengirim, setMengirim] = useState(false)
  const [error, setError] = useState('')
  const [sukses, setSukses] = useState('')
  const [detailId, setDetailId] = useState<number | null>(null)

  useEffect(() => {
    setKodeAdmin(kodeDariAdmin(getAdmin()))
  }, [])

  useEffect(() => {
    if (kodeAdmin) {
      muatProfil()
      muatRiwayat()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kodeAdmin])

  useEffect(() => {
    if (guru?.asrama) muatTujuan(guru.asrama)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guru?.asrama])

  async function muatProfil() {
    setLoadingProfil(true)
    try {
      const r = await fetch(`${API}/api/izin/profil?kodeAdmin=${encodeURIComponent(kodeAdmin)}`)
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || 'Gagal memuat profil')
      setGuru(hasil.guru || null)
      setBolehAjuan(!!hasil.bolehAjuan)
    } catch (e: any) {
      setError(e.message || 'Gagal memuat profil')
    } finally {
      setLoadingProfil(false)
    }
  }

  async function muatRiwayat() {
    setLoadingRiwayat(true)
    try {
      const r = await fetch(
        `${API}/api/izin/ajuan-saya?kodeAdmin=${encodeURIComponent(kodeAdmin)}&page=1&pageSize=50`
      )
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || 'Gagal memuat riwayat ajuan')
      setRiwayat(Array.isArray(hasil.data) ? hasil.data : [])
    } catch (e: any) {
      setError(e.message || 'Gagal memuat riwayat ajuan')
    } finally {
      setLoadingRiwayat(false)
    }
  }

  async function muatTujuan(asrama: string) {
    setLoadingTujuan(true)
    try {
      const r = await fetch(
        `${API}/api/rekom/tujuan?peruntukan=Guru&asrama=${encodeURIComponent(asrama)}`
      )
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || 'Gagal memuat daftar tujuan')
      setDaftarTujuan(Array.isArray(hasil) ? hasil : [])
    } catch (e: any) {
      setError(e.message || 'Gagal memuat daftar tujuan')
    } finally {
      setLoadingTujuan(false)
    }
  }

  function periksaForm(): string {
    if (!tglBerangkat) return 'Tanggal Berangkat wajib dipilih.'
    if (!jamBerangkat) return 'Jam Berangkat wajib diisi.'
    if (!tglKembali) return 'Tanggal Kembali wajib dipilih.'
    if (!jamKembali) return 'Jam Kembali wajib diisi.'
    if (`${tglKembali}T${jamKembali}` <= `${tglBerangkat}T${jamBerangkat}`) {
      return 'Waktu Kembali harus setelah waktu Berangkat.'
    }
    if (!tujuan.trim()) return 'Tujuan wajib dipilih.'
    if (!keperluan.trim()) return 'Keperluan wajib diisi.'
    return ''
  }

  function mintaKonfirmasi() {
    setError('')
    setSukses('')
    const masalah = periksaForm()
    if (masalah) {
      setError(masalah)
      return
    }
    setKonfirmasi(true)
  }

  async function kirimAjuan() {
    if (mengirim) return
    setMengirim(true)
    setError('')
    setSukses('')
    try {
      const r = await fetch(`${API}/api/izin/ajuan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kodeAdmin,
          tglBerangkat,
          jamBerangkat,
          tglKembali,
          jamKembali,
          tujuan: tujuan.trim(),
          keperluan: keperluan.trim(),
        }),
      })
      const hasil = await r.json()
      if (!r.ok) throw new Error(hasil.message || 'Gagal mengirim ajuan izin')
      const tahap1 = Array.isArray(hasil.daftarTahap) ? hasil.daftarTahap[0] : null
      setSukses(
        `Ajuan ${hasil.noIzin} terkirim, menunggu persetujuan${tahap1 ? ` ${tahap1.keteranganTahap}` : ''}.`
      )
      setKonfirmasi(false)
      setTujuan('')
      setKeperluan('')
      await muatRiwayat()
    } catch (e: any) {
      setError(e.message || 'Gagal mengirim ajuan izin')
      setKonfirmasi(false)
    } finally {
      setMengirim(false)
    }
  }

  const kelompokTujuan = Array.from(new Set(daftarTujuan.map((t) => t.Kategori))).map(
    (kategori) => ({
      kategori,
      daftar: daftarTujuan.filter((t) => t.Kategori === kategori),
    })
  )

  return (
    <main style={{ maxWidth: 1180, margin: '0 auto', padding: 24, color: '#0f172a' }}>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Ajuan Izin</h1>
        <p style={{ margin: 0, color: '#64748b' }}>Izin Keluar Kampus untuk guru Andalan, MBT, dan GSB.</p>
      </div>

      <PesanError pesan={error} />
      <PesanSukses pesan={sukses} />

      {loadingProfil && (
        <section style={cardStyle}>
          <p style={{ margin: 0, color: '#64748b' }}>Memuat profil...</p>
        </section>
      )}

      {!loadingProfil && !bolehAjuan && (
        <section style={{ ...cardStyle, background: '#fffbeb', borderColor: '#fde68a', color: '#92400e' }}>
          Akun ini belum terhubung ke data guru Andalan, MBT, atau GSB, jadi belum bisa mengajukan izin.
          Hubungi administrator asrama untuk menghubungkan akunnya.
        </section>
      )}

      {!loadingProfil && bolehAjuan && guru && (
        <>
          <section style={cardStyle}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                gap: 14,
                fontSize: 14,
              }}
            >
              <div>
                <div style={{ color: '#64748b', fontWeight: 700, fontSize: 12, textTransform: 'uppercase' }}>Nama</div>
                <strong>{guru.nama}</strong>
              </div>
              <div>
                <div style={{ color: '#64748b', fontWeight: 700, fontSize: 12, textTransform: 'uppercase' }}>Kategori</div>
                <strong>
                  {guru.kategori} ({guru.id})
                </strong>
              </div>
              <div>
                <div style={{ color: '#64748b', fontWeight: 700, fontSize: 12, textTransform: 'uppercase' }}>Asrama</div>
                <strong>
                  {guru.asrama} kamar {guru.kamar}
                </strong>
              </div>
              <div>
                <div style={{ color: '#64748b', fontWeight: 700, fontSize: 12, textTransform: 'uppercase' }}>
                  Tingkat / Kelas
                </div>
                <strong>
                  {guru.tingkat} / {guru.kelas}
                </strong>
              </div>
            </div>
          </section>

          <section style={cardStyle}>
            <h2 style={{ fontSize: 18, margin: '0 0 16px' }}>Form Izin Keluar Kampus</h2>
            <div style={{ display: 'grid', gap: 14 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
                <div style={{ flex: '1 1 300px', minWidth: 0 }}>
                  <label style={labelStyle}>Tanggal Berangkat</label>
                  <PilihTanggal value={tglBerangkat} onChange={setTglBerangkat} />
                </div>
                <div style={{ flex: '1 1 300px', minWidth: 0 }}>
                  <label style={labelStyle}>Jam Berangkat</label>
                  <PilihJam24 value={jamBerangkat} onChange={setJamBerangkat} />
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
                <div style={{ flex: '1 1 300px', minWidth: 0 }}>
                  <label style={labelStyle}>Tanggal Kembali</label>
                  <PilihTanggal value={tglKembali} onChange={setTglKembali} />
                </div>
                <div style={{ flex: '1 1 300px', minWidth: 0 }}>
                  <label style={labelStyle}>Jam Kembali</label>
                  <PilihJam24 value={jamKembali} onChange={setJamKembali} />
                </div>
              </div>
              <div>
                <label style={labelStyle}>Tujuan</label>
                <select
                  style={inputStyle}
                  value={tujuan}
                  onChange={(e) => setTujuan(e.target.value)}
                  disabled={loadingTujuan || daftarTujuan.length === 0}
                >
                  <option value="">
                    {loadingTujuan ? 'Memuat daftar tujuan...' : 'Pilih Tujuan'}
                  </option>
                  {kelompokTujuan.map((k) => (
                    <optgroup key={k.kategori} label={k.kategori}>
                      {k.daftar.map((t) => (
                        <option key={t.IdTujuan} value={t.NamaTujuan}>
                          {t.NamaTujuan}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            </div>
            <div style={{ marginTop: 14 }}>
              <label style={labelStyle}>Keperluan</label>
              <textarea
                style={{ ...inputStyle, minHeight: 90, resize: 'vertical' }}
                value={keperluan}
                onChange={(e) => setKeperluan(e.target.value)}
                placeholder="Tulis keperluan izin keluar kampus"
                maxLength={500}
              />
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
              <button
                type="button"
                style={{ ...tombolUtama, background: mengirim ? '#94a3b8' : '#15803d' }}
                onClick={mintaKonfirmasi}
                disabled={mengirim}
              >
                Kirim Ajuan Izin
              </button>
            </div>
          </section>
        </>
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
          <h2 style={{ fontSize: 18, margin: 0 }}>Riwayat Ajuan Saya</h2>
          <button type="button" style={tombolKedua} onClick={muatRiwayat} disabled={loadingRiwayat}>
            {loadingRiwayat ? 'Memuat...' : 'Muat Ulang'}
          </button>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: 900, borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle}>No Izin</th>
                <th style={thStyle}>Berangkat</th>
                <th style={thStyle}>Kembali</th>
                <th style={thStyle}>Tujuan</th>
                <th style={thStyle}>Status</th>
                <th style={thStyle}>Tahap</th>
                <th style={thStyle}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {riwayat.map((d) => (
                <tr key={d.idIzin}>
                  <td style={{ ...tdStyle, fontWeight: 800, whiteSpace: 'nowrap' }}>{d.noIzin}</td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{formatWaktu(d.tglBerangkat, d.jamBerangkat)}</td>
                  <td style={{ ...tdStyle, whiteSpace: 'nowrap' }}>{formatWaktu(d.tglKembali, d.jamKembali)}</td>
                  <td style={tdStyle}>{d.tujuan}</td>
                  <td style={tdStyle}>
                    <BadgeStatus status={d.status} />
                  </td>
                  <td style={tdStyle}>
                    {d.tahapDisetujui || 0}/{d.jumlahTahap || 0}
                    {d.status === 'Menunggu Persetujuan' && d.keteranganTahapAktif
                      ? `, menunggu ${d.keteranganTahapAktif}`
                      : ''}
                  </td>
                  <td style={tdStyle}>
                    <button
                      type="button"
                      style={{ ...tombolKedua, padding: '7px 14px', fontSize: 14 }}
                      onClick={() => setDetailId(d.idIzin)}
                    >
                      Detail
                    </button>
                  </td>
                </tr>
              ))}
              {!loadingRiwayat && riwayat.length === 0 && (
                <tr>
                  <td style={{ ...tdStyle, color: '#64748b' }} colSpan={7}>
                    Belum ada ajuan izin.
                  </td>
                </tr>
              )}
              {loadingRiwayat && (
                <tr>
                  <td style={{ ...tdStyle, color: '#64748b' }} colSpan={7}>
                    Memuat riwayat...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {konfirmasi && guru && (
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
          <div style={{ background: '#fff', borderRadius: 16, padding: 24, maxWidth: 480, width: '100%' }}>
            <h2 style={{ fontSize: 19, margin: '0 0 12px' }}>Kirim Ajuan Izin?</h2>
            <div style={{ fontSize: 14, color: '#334155', lineHeight: 1.7 }}>
              <div>
                <strong>{guru.nama}</strong> ({guru.kategori})
              </div>
              <div>Berangkat: {formatWaktu(tglBerangkat, jamBerangkat)}</div>
              <div>Kembali: {formatWaktu(tglKembali, jamKembali)}</div>
              <div>Tujuan: {tujuan.trim()}</div>
              <div>Keperluan: {keperluan.trim()}</div>
            </div>
            <p style={{ margin: '14px 0 18px', fontSize: 13, color: '#64748b', lineHeight: 1.6 }}>
              Ajuan yang sudah terkirim tidak bisa dibatalkan sendiri. Kalau ditolak, ajukan ulang.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button type="button" style={tombolKedua} onClick={() => setKonfirmasi(false)} disabled={mengirim}>
                Periksa Lagi
              </button>
              <button
                type="button"
                style={{ ...tombolUtama, background: mengirim ? '#94a3b8' : '#15803d' }}
                onClick={kirimAjuan}
                disabled={mengirim}
              >
                {mengirim ? 'Mengirim...' : 'Ya, Kirim Ajuan'}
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
