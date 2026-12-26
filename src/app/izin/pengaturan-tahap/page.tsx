'use client'

import { useCallback, useEffect, useState } from 'react'
import { getAdmin } from '@/lib/auth'
import Toast, { type ToastData } from '@/components/Toast'

const API = process.env.NEXT_PUBLIC_API_URL || ''

const KATEGORI = ['Andalan', 'MBT', 'GSB'] as const
const TAHAP = [
  { jenis: 'MUDABBIR', label: 'Mudabbir', keterangan: 'Tahap 1' },
  { jenis: 'KEPALA', label: 'Kepala Madrasah', keterangan: 'Tahap 2' },
  { jenis: 'MPAP', label: 'MPAP', keterangan: 'Tahap 3' },
] as const

type Kategori = (typeof KATEGORI)[number]
type JenisTahap = (typeof TAHAP)[number]['jenis']
type PengaturanSatu = Record<JenisTahap, boolean>
type Pengaturan = Record<Kategori, PengaturanSatu>

type GuruPengaturan = {
  kategori: Kategori
  id: string
  nama: string
  asrama: string
  tingkat: string
  kelas: string
  kamar: string
  instansi: string
  kodeAdmin: string
  namaAdmin: string
  levelAdmin: string
  asramaAdmin: string
  khusus: boolean
  pengaturanKhusus: PengaturanSatu | null
  pengaturanEfektif: PengaturanSatu
  sumberPengaturan: string
  diubahOlehKhusus: string
  tglDiubahKhusus: string
}

const PENGATURAN_AWAL: Pengaturan = {
  Andalan: { MUDABBIR: true, KEPALA: false, MPAP: false },
  MBT: { MUDABBIR: true, KEPALA: true, MPAP: true },
  GSB: { MUDABBIR: true, KEPALA: false, MPAP: true },
}

function kodeDariAdmin(admin: any) {
  return String(
    admin?.KodeAdmin || admin?.kodeAdmin || admin?.Username || admin?.username || ''
  ).trim()
}

function normalisasiPengaturan(data: any): Pengaturan {
  const hasil: Pengaturan = JSON.parse(JSON.stringify(PENGATURAN_AWAL))
  for (const kategori of KATEGORI) {
    for (const tahap of TAHAP) {
      const nilai = data?.[kategori]?.[tahap.jenis]
      if (typeof nilai === 'boolean') hasil[kategori][tahap.jenis] = nilai
    }
  }
  return hasil
}

function normalisasiSatu(data: any): PengaturanSatu {
  return {
    MUDABBIR: data?.MUDABBIR === true,
    KEPALA: data?.KEPALA === true,
    MPAP: data?.MPAP === true,
  }
}

function ringkasanSatu(pengaturan: PengaturanSatu) {
  const aktif = TAHAP.filter((t) => pengaturan[t.jenis]).map((t) => t.label)
  return aktif.length ? aktif.join(' > ') : 'Tidak ada tahap aktif'
}

function mapGuruPengaturan(data: any): GuruPengaturan {
  const kategori = KATEGORI.includes(data?.kategori) ? data.kategori : 'Andalan'
  return {
    kategori,
    id: String(data?.id || ''),
    nama: String(data?.nama || ''),
    asrama: String(data?.asrama || ''),
    tingkat: String(data?.tingkat || ''),
    kelas: String(data?.kelas || ''),
    kamar: String(data?.kamar || ''),
    instansi: String(data?.instansi || ''),
    kodeAdmin: String(data?.kodeAdmin || ''),
    namaAdmin: String(data?.namaAdmin || ''),
    levelAdmin: String(data?.levelAdmin || ''),
    asramaAdmin: String(data?.asramaAdmin || ''),
    khusus: data?.khusus === true,
    pengaturanKhusus: data?.pengaturanKhusus
      ? normalisasiSatu(data.pengaturanKhusus)
      : null,
    pengaturanEfektif: normalisasiSatu(data?.pengaturanEfektif),
    sumberPengaturan: String(data?.sumberPengaturan || ''),
    diubahOlehKhusus: String(data?.diubahOlehKhusus || ''),
    tglDiubahKhusus: String(data?.tglDiubahKhusus || ''),
  }
}

export default function PengaturanTahapIzin() {
  const [kodeLogin, setKodeLogin] = useState('')
  const [levelLogin, setLevelLogin] = useState('')
  const [siap, setSiap] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [pengaturan, setPengaturan] = useState<Pengaturan>(PENGATURAN_AWAL)
  const [pengaturanTersimpan, setPengaturanTersimpan] =
    useState<Pengaturan>(PENGATURAN_AWAL)
  const [toast, setToast] = useState<ToastData | null>(null)

  const [cariGuru, setCariGuru] = useState('')
  const [kategoriCari, setKategoriCari] = useState<'' | Kategori>('')
  const [hasilGuru, setHasilGuru] = useState<GuruPengaturan[]>([])
  const [daftarKhusus, setDaftarKhusus] = useState<GuruPengaturan[]>([])
  const [guruDipilih, setGuruDipilih] = useState<GuruPengaturan | null>(null)
  const [modeGuru, setModeGuru] = useState<'global' | 'khusus'>('global')
  const [pengaturanGuru, setPengaturanGuru] = useState<PengaturanSatu>({
    MUDABBIR: true,
    KEPALA: false,
    MPAP: false,
  })
  const [loadingGuru, setLoadingGuru] = useState(false)
  const [loadingKhusus, setLoadingKhusus] = useState(false)
  const [savingGuru, setSavingGuru] = useState(false)
  const [sudahCariGuru, setSudahCariGuru] = useState(false)
  const [kunciKonfirmasiGlobal, setKunciKonfirmasiGlobal] = useState('')

  const tutupToast = useCallback(() => setToast(null), [])
  const tampilToast = useCallback((tipe: ToastData['tipe'], pesan: string) => {
    setToast({ id: Date.now(), tipe, pesan })
  }, [])

  const isCreator = levelLogin.trim().toUpperCase() === 'CREATOR'

  useEffect(() => {
    const admin: any = getAdmin()
    setKodeLogin(kodeDariAdmin(admin))
    setLevelLogin(String(admin?.LevelAdmin || admin?.levelAdmin || '').trim())
    setSiap(true)
  }, [])

  const muat = useCallback(
    async (kode: string) => {
      if (!kode) return
      setLoading(true)
      try {
        const r = await fetch(
          `${API}/api/izin/tahap-pengaturan?kodeAdmin=${encodeURIComponent(kode)}`
        )
        const d = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error(d.message || d.error || 'Gagal memuat pengaturan tahap izin.')
        const hasil = normalisasiPengaturan(d.pengaturan)
        setPengaturan(hasil)
        setPengaturanTersimpan(hasil)
      } catch (e: any) {
        tampilToast('error', e.message || 'Gagal memuat pengaturan tahap izin.')
      } finally {
        setLoading(false)
      }
    },
    [tampilToast]
  )

  const muatDaftarKhusus = useCallback(
    async (kode: string) => {
      if (!kode) return
      setLoadingKhusus(true)
      try {
        const params = new URLSearchParams({
          kodeAdmin: kode,
          hanyaKhusus: '1',
        })
        const r = await fetch(
          `${API}/api/izin/tahap-pengaturan/guru?${params.toString()}`
        )
        const d = await r.json().catch(() => ({}))
        if (!r.ok) {
          throw new Error(
            d.message || d.error || 'Gagal memuat daftar pengecualian tahap izin.'
          )
        }
        setDaftarKhusus(
          Array.isArray(d.daftar) ? d.daftar.map(mapGuruPengaturan) : []
        )
      } catch (e: any) {
        tampilToast(
          'error',
          e.message || 'Gagal memuat daftar pengecualian tahap izin.'
        )
      } finally {
        setLoadingKhusus(false)
      }
    },
    [tampilToast]
  )

  useEffect(() => {
    if (siap && isCreator && kodeLogin) {
      void muat(kodeLogin)
      void muatDaftarKhusus(kodeLogin)
    }
    if (siap && !isCreator) setLoading(false)
  }, [siap, isCreator, kodeLogin, muat, muatDaftarKhusus])

  function ubahCentang(kategori: Kategori, jenis: JenisTahap, aktif: boolean) {
    setPengaturan((lama) => ({
      ...lama,
      [kategori]: {
        ...lama[kategori],
        [jenis]: aktif,
      },
    }))
  }

  function ringkasan(kategori: Kategori) {
    const aktif = TAHAP.filter((t) => pengaturan[kategori][t.jenis]).map((t) => t.label)
    return aktif.length ? aktif.join(' → ') : 'Tidak ada tahap aktif'
  }

  async function simpan() {
    const kategoriKosong = KATEGORI.find(
      (kategori) => !TAHAP.some((t) => pengaturan[kategori][t.jenis])
    )
    if (kategoriKosong) {
      tampilToast('error', `Kategori ${kategoriKosong} wajib punya minimal satu tahap aktif.`)
      return
    }

    setSaving(true)
    try {
      const r = await fetch(`${API}/api/izin/tahap-pengaturan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kodeAdmin: kodeLogin, pengaturan }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.message || d.error || 'Gagal menyimpan pengaturan tahap izin.')
      const hasil = normalisasiPengaturan(d.pengaturan || pengaturan)
      setPengaturan(hasil)
      setPengaturanTersimpan(hasil)
      setHasilGuru([])
      setSudahCariGuru(false)
      setGuruDipilih(null)
      setKunciKonfirmasiGlobal('')
      void muatDaftarKhusus(kodeLogin)
      tampilToast('sukses', d.message || 'Pengaturan tahap izin tersimpan. Berlaku untuk ajuan baru.')
    } catch (e: any) {
      tampilToast('error', e.message || 'Gagal menyimpan pengaturan tahap izin.')
    } finally {
      setSaving(false)
    }
  }

  function pengaturanUmumGuru(guru: GuruPengaturan): PengaturanSatu {
    if (guru.kategori === 'GSB' && guru.id.toUpperCase().startsWith('GR')) {
      return { ...pengaturanTersimpan.MBT }
    }
    return { ...pengaturanTersimpan[guru.kategori] }
  }

  function sumberUmumGuru(guru: GuruPengaturan) {
    if (guru.kategori === 'GSB' && guru.id.toUpperCase().startsWith('GR')) {
      return 'GSB IdGSB berawalan GR mengikuti MBT'
    }
    return `Global ${guru.kategori}`
  }

  async function cariDaftarGuru() {
    const kata = cariGuru.trim()
    if (kata.length < 2 && !kategoriCari) {
      tampilToast(
        'error',
        'Isi minimal 2 huruf nama, IdGuru, atau KodeAdmin, atau pilih kategori guru.'
      )
      return
    }

    setLoadingGuru(true)
    setSudahCariGuru(true)
    try {
      const params = new URLSearchParams({ kodeAdmin: kodeLogin })
      if (kata) params.set('cari', kata)
      if (kategoriCari) params.set('kategori', kategoriCari)

      const r = await fetch(
        `${API}/api/izin/tahap-pengaturan/guru?${params.toString()}`
      )
      const d = await r.json().catch(() => ({}))
      if (!r.ok) {
        throw new Error(d.message || d.error || 'Gagal mencari data guru.')
      }

      setHasilGuru(
        Array.isArray(d.daftar) ? d.daftar.map(mapGuruPengaturan) : []
      )
    } catch (e: any) {
      setHasilGuru([])
      tampilToast('error', e.message || 'Gagal mencari data guru.')
    } finally {
      setLoadingGuru(false)
    }
  }

  function pilihGuru(guru: GuruPengaturan) {
    setGuruDipilih(guru)
    setModeGuru(guru.khusus ? 'khusus' : 'global')
    setPengaturanGuru(
      normalisasiSatu(
        guru.khusus ? guru.pengaturanKhusus : guru.pengaturanEfektif
      )
    )
    setKunciKonfirmasiGlobal('')
  }

  function ubahModeGuru(mode: 'global' | 'khusus') {
    setModeGuru(mode)
    if (mode === 'khusus' && guruDipilih) {
      setPengaturanGuru(
        normalisasiSatu(
          guruDipilih.khusus
            ? guruDipilih.pengaturanKhusus
            : guruDipilih.pengaturanEfektif
        )
      )
    }
  }

  function ubahCentangGuru(jenis: JenisTahap, aktif: boolean) {
    setPengaturanGuru((lama) => ({
      ...lama,
      [jenis]: aktif,
    }))
  }

  async function simpanModeGuru(
    guru: GuruPengaturan,
    mode: 'global' | 'khusus',
    pengaturanSatu: PengaturanSatu
  ) {
    if (savingGuru) return false

    setSavingGuru(true)
    try {
      const r = await fetch(`${API}/api/izin/tahap-pengaturan/guru`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kodeAdmin: kodeLogin,
          kategoriGuru: guru.kategori,
          idGuru: guru.id,
          mode,
          pengaturan: pengaturanSatu,
        }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) {
        throw new Error(
          d.message || d.error || 'Gagal menyimpan pengaturan guru.'
        )
      }

      const guruBaru = mapGuruPengaturan(d.guru)
      setHasilGuru((lama) =>
        lama.map((x) =>
          x.kategori === guruBaru.kategori && x.id === guruBaru.id
            ? guruBaru
            : x
        )
      )

      if (
        guruDipilih?.kategori === guruBaru.kategori &&
        guruDipilih.id === guruBaru.id
      ) {
        setGuruDipilih(guruBaru)
        setModeGuru(guruBaru.khusus ? 'khusus' : 'global')
        setPengaturanGuru(
          normalisasiSatu(
            guruBaru.khusus
              ? guruBaru.pengaturanKhusus
              : guruBaru.pengaturanEfektif
          )
        )
      }

      setKunciKonfirmasiGlobal('')
      await muatDaftarKhusus(kodeLogin)
      tampilToast(
        'sukses',
        d.message || 'Pengaturan guru tersimpan. Berlaku untuk ajuan baru.'
      )
      return true
    } catch (e: any) {
      tampilToast('error', e.message || 'Gagal menyimpan pengaturan guru.')
      return false
    } finally {
      setSavingGuru(false)
    }
  }

  async function simpanGuruDipilih() {
    if (!guruDipilih) return

    if (
      modeGuru === 'khusus' &&
      !TAHAP.some((t) => pengaturanGuru[t.jenis])
    ) {
      tampilToast(
        'error',
        'Pengaturan khusus wajib punya minimal satu tahap aktif.'
      )
      return
    }

    await simpanModeGuru(guruDipilih, modeGuru, pengaturanGuru)
  }

  async function kembalikanKeUmum(guru: GuruPengaturan) {
    const kunci = `${guru.kategori}:${guru.id}`
    if (kunciKonfirmasiGlobal !== kunci) {
      setKunciKonfirmasiGlobal(kunci)
      return
    }

    await simpanModeGuru(guru, 'global', guru.pengaturanEfektif)
  }

  if (!siap || (isCreator && loading && !kodeLogin)) {
    return (
      <div className="card">
        <p>Memeriksa akses...</p>
      </div>
    )
  }

  if (!isCreator) {
    return (
      <div className="card">
        <h3>Akses Ditolak</h3>
        <p>Pengaturan tahap persetujuan izin hanya untuk Creator.</p>
      </div>
    )
  }

  return (
    <div>
      <Toast toast={toast} onTutup={tutupToast} />

      <h2 style={{ marginBottom: 6 }}>Tahap Persetujuan Izin</h2>
      <p style={{ color: '#6B7280', marginTop: 0, lineHeight: 1.55 }}>
        Centang tahap umum yang harus dilalui setiap kategori guru. GSB dengan IdGSB
        berawalan GR mengikuti pengaturan MBT, sedangkan pengecualian per IdGuru di bawah
        mengalahkan aturan umum. Perubahan hanya berlaku untuk ajuan baru, ajuan yang
        sedang berjalan tetap memakai tahap yang sudah terbentuk.
      </p>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 760 }}>
            <thead>
              <tr style={{ background: '#f8fafc' }}>
                <th style={gayaKepalaKiri}>Kategori Guru</th>
                {TAHAP.map((t) => (
                  <th key={t.jenis} style={gayaKepalaTengah}>
                    <div>{t.label}</div>
                    <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>
                      {t.keterangan}
                    </div>
                  </th>
                ))}
                <th style={gayaKepalaKiri}>Rantai Aktif</th>
              </tr>
            </thead>
            <tbody>
              {KATEGORI.map((kategori) => {
                const adaAktif = TAHAP.some((t) => pengaturan[kategori][t.jenis])
                return (
                  <tr key={kategori}>
                    <td style={{ ...gayaSelKiri, fontWeight: 800 }}>{kategori}</td>
                    {TAHAP.map((t) => (
                      <td key={t.jenis} style={gayaSelTengah}>
                        <input
                          type="checkbox"
                          checked={pengaturan[kategori][t.jenis]}
                          disabled={loading || saving}
                          onChange={(e) => ubahCentang(kategori, t.jenis, e.target.checked)}
                          aria-label={`${kategori} tahap ${t.label}`}
                          style={{
                            width: 21,
                            height: 21,
                            accentColor: '#16a34a',
                            cursor: loading || saving ? 'not-allowed' : 'pointer',
                          }}
                        />
                      </td>
                    ))}
                    <td
                      style={{
                        ...gayaSelKiri,
                        color: adaAktif ? '#334155' : '#dc2626',
                        fontWeight: adaAktif ? 600 : 800,
                      }}
                    >
                      {ringkasan(kategori)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 12,
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: 16,
            borderTop: '1px solid #e2e8f0',
          }}
        >
          <div style={{ color: '#64748b', fontSize: 13, lineHeight: 1.5 }}>
            Urutan tahap tetap. Setiap kategori wajib punya minimal satu tahap aktif.
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => void muat(kodeLogin)}
              disabled={loading || saving}
              style={gayaTombolKedua}
            >
              Muat Ulang
            </button>
            <button
              type="button"
              onClick={() => void simpan()}
              disabled={loading || saving}
              style={gayaTombolUtama}
            >
              {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
            </button>
          </div>
        </div>
      </div>

      <h3 style={{ marginTop: 28, marginBottom: 6 }}>Pengecualian per Guru</h3>
      <p style={{ color: '#6B7280', marginTop: 0, lineHeight: 1.55 }}>
        Cari guru berdasarkan nama, IdGuru, atau KodeAdmin. Pengaturan khusus melekat
        pada IdGuru, jadi tetap berlaku walaupun akun loginnya diganti.
      </p>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 10,
            padding: 16,
            borderBottom: '1px solid #e2e8f0',
          }}
        >
          <input
            type="text"
            value={cariGuru}
            onChange={(e) => setCariGuru(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void cariDaftarGuru()
            }}
            placeholder="Nama guru, IdGuru, atau KodeAdmin"
            style={{ ...gayaInput, flex: '1 1 280px' }}
          />
          <select
            value={kategoriCari}
            onChange={(e) => setKategoriCari(e.target.value as '' | Kategori)}
            style={gayaSelect}
          >
            <option value="">Semua Kategori</option>
            {KATEGORI.map((kategori) => (
              <option key={kategori} value={kategori}>
                {kategori}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void cariDaftarGuru()}
            disabled={loadingGuru || savingGuru}
            style={gayaTombolUtama}
          >
            {loadingGuru ? 'Mencari...' : 'Cari Guru'}
          </button>
        </div>

        {!sudahCariGuru ? (
          <p style={{ padding: 16, margin: 0, color: '#64748b' }}>
            Hasil pencarian akan tampil di sini, maksimal 50 guru.
          </p>
        ) : loadingGuru ? (
          <p style={{ padding: 16, margin: 0, color: '#64748b' }}>
            Mencari data guru...
          </p>
        ) : hasilGuru.length === 0 ? (
          <p style={{ padding: 16, margin: 0, color: '#64748b' }}>
            Guru tidak ditemukan.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 980 }}>
              <thead>
                <tr style={{ background: '#f8fafc' }}>
                  <th style={gayaKepalaKiri}>Guru</th>
                  <th style={gayaKepalaKiri}>Kategori / IdGuru</th>
                  <th style={gayaKepalaKiri}>Asrama / Tingkat</th>
                  <th style={gayaKepalaKiri}>Akun</th>
                  <th style={gayaKepalaKiri}>Tahap Berlaku</th>
                  <th style={gayaKepalaKiri}>Sumber</th>
                  <th style={gayaKepalaTengah}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {hasilGuru.map((guru) => {
                  const dipilih =
                    guruDipilih?.kategori === guru.kategori &&
                    guruDipilih.id === guru.id
                  return (
                    <tr
                      key={`${guru.kategori}:${guru.id}:${guru.kodeAdmin}`}
                      style={{ background: dipilih ? '#f0fdf4' : '#fff' }}
                    >
                      <td style={gayaSelKiri}>
                        <div style={{ fontWeight: 800 }}>{guru.nama || '-'}</div>
                        {guru.khusus && (
                          <span style={gayaBadgeKhusus}>Pengaturan Khusus</span>
                        )}
                      </td>
                      <td style={gayaSelKiri}>
                        <div style={{ fontWeight: 700 }}>{guru.kategori}</div>
                        <div style={{ color: '#64748b', fontSize: 12 }}>{guru.id}</div>
                      </td>
                      <td style={gayaSelKiri}>
                        {[
                          guru.asrama,
                          guru.tingkat,
                          guru.kelas,
                          guru.kamar ? `Kamar ${guru.kamar}` : '',
                        ]
                          .filter(Boolean)
                          .join(' - ') || '-'}
                      </td>
                      <td style={gayaSelKiri}>
                        {guru.kodeAdmin ? (
                          <>
                            <div style={{ fontWeight: 700 }}>{guru.kodeAdmin}</div>
                            <div style={{ color: '#64748b', fontSize: 12 }}>
                              {guru.levelAdmin}
                            </div>
                          </>
                        ) : (
                          <span style={{ color: '#94a3b8' }}>Belum terhubung</span>
                        )}
                      </td>
                      <td style={{ ...gayaSelKiri, fontWeight: 700 }}>
                        {ringkasanSatu(guru.pengaturanEfektif)}
                      </td>
                      <td style={gayaSelKiri}>{guru.sumberPengaturan}</td>
                      <td style={gayaSelTengah}>
                        <button
                          type="button"
                          onClick={() => pilihGuru(guru)}
                          disabled={dipilih || savingGuru}
                          style={dipilih ? gayaTombolKecilKedua : gayaTombolKecil}
                        >
                          {dipilih ? 'Dipilih' : 'Pilih'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {guruDipilih && (
          <div
            id="panel-pengecualian-guru"
            style={{
              padding: 16,
              borderTop: '1px solid #e2e8f0',
              background: '#f8fafc',
            }}
          >
            <div style={{ fontWeight: 900, fontSize: 16 }}>
              Atur {guruDipilih.nama}
            </div>
            <div style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>
              {guruDipilih.kategori} - {guruDipilih.id}
              {guruDipilih.asrama ? ` - ${guruDipilih.asrama}` : ''}
              {guruDipilih.tingkat ? ` - ${guruDipilih.tingkat}` : ''}
              {guruDipilih.kodeAdmin ? ` - Akun ${guruDipilih.kodeAdmin}` : ''}
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 12,
                marginTop: 16,
              }}
            >
              <label style={gayaLabelPilihan}>
                <input
                  type="radio"
                  name="modeGuru"
                  checked={modeGuru === 'global'}
                  onChange={() => ubahModeGuru('global')}
                  disabled={savingGuru}
                  style={{ width: 18, height: 18, accentColor: '#16a34a' }}
                />
                <span>
                  <strong>Ikuti aturan umum</strong>
                  <span style={{ display: 'block', color: '#64748b', fontSize: 12, marginTop: 2 }}>
                    {sumberUmumGuru(guruDipilih)}: {' '}
                    {ringkasanSatu(pengaturanUmumGuru(guruDipilih))}
                  </span>
                </span>
              </label>

              <label style={gayaLabelPilihan}>
                <input
                  type="radio"
                  name="modeGuru"
                  checked={modeGuru === 'khusus'}
                  onChange={() => ubahModeGuru('khusus')}
                  disabled={savingGuru}
                  style={{ width: 18, height: 18, accentColor: '#16a34a' }}
                />
                <span>
                  <strong>Khusus per IdGuru</strong>
                  <span style={{ display: 'block', color: '#64748b', fontSize: 12, marginTop: 2 }}>
                    Tidak mengikuti perubahan aturan umum.
                  </span>
                </span>
              </label>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 12,
                marginTop: 16,
              }}
            >
              {TAHAP.map((t) => (
                <label
                  key={t.jenis}
                  style={{
                    ...gayaCentangGuru,
                    opacity: modeGuru === 'global' ? 0.55 : 1,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={
                      modeGuru === 'global'
                        ? pengaturanUmumGuru(guruDipilih)[t.jenis]
                        : pengaturanGuru[t.jenis]
                    }
                    disabled={modeGuru === 'global' || savingGuru}
                    onChange={(e) => ubahCentangGuru(t.jenis, e.target.checked)}
                    style={{ width: 20, height: 20, accentColor: '#16a34a' }}
                  />
                  <span>
                    <strong>{t.label}</strong>
                    <span style={{ display: 'block', color: '#64748b', fontSize: 12 }}>
                      {t.keterangan}
                    </span>
                  </span>
                </label>
              ))}
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 12,
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: 16,
              }}
            >
              <div style={{ color: '#475569', fontSize: 13, lineHeight: 1.5 }}>
                Tahap yang akan berlaku: {' '}
                <strong>
                  {modeGuru === 'global'
                    ? ringkasanSatu(pengaturanUmumGuru(guruDipilih))
                    : ringkasanSatu(pengaturanGuru)}
                </strong>
                <div>
                  Aturan umum mengikuti pengaturan global yang sudah tersimpan.
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    setGuruDipilih(null)
                    setKunciKonfirmasiGlobal('')
                  }}
                  disabled={savingGuru}
                  style={gayaTombolKedua}
                >
                  Batalkan Pilihan
                </button>
                <button
                  type="button"
                  onClick={() => void simpanGuruDipilih()}
                  disabled={savingGuru}
                  style={gayaTombolUtama}
                >
                  {savingGuru ? 'Menyimpan...' : 'Simpan Pengaturan Guru'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          marginTop: 28,
        }}
      >
        <div>
          <h3 style={{ marginTop: 0, marginBottom: 6 }}>
            Daftar Pengecualian Aktif
          </h3>
          <p style={{ color: '#6B7280', marginTop: 0, lineHeight: 1.55 }}>
            Guru di daftar ini tidak mengikuti aturan umum kategorinya.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void muatDaftarKhusus(kodeLogin)}
          disabled={loadingKhusus || savingGuru}
          style={gayaTombolKedua}
        >
          {loadingKhusus ? 'Memuat...' : 'Muat Ulang'}
        </button>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loadingKhusus && daftarKhusus.length === 0 ? (
          <p style={{ padding: 16, margin: 0, color: '#64748b' }}>
            Memuat daftar pengecualian...
          </p>
        ) : daftarKhusus.length === 0 ? (
          <p style={{ padding: 16, margin: 0, color: '#64748b' }}>
            Belum ada pengecualian per IdGuru. Semua guru mengikuti aturan umum,
            termasuk GSB berawalan GR yang mengikuti MBT.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 920 }}>
              <thead>
                <tr style={{ background: '#f8fafc' }}>
                  <th style={gayaKepalaKiri}>Guru</th>
                  <th style={gayaKepalaKiri}>Kategori / IdGuru</th>
                  <th style={gayaKepalaKiri}>Asrama / Tingkat</th>
                  <th style={gayaKepalaKiri}>Tahap Khusus</th>
                  <th style={gayaKepalaKiri}>Terakhir Diubah</th>
                  <th style={gayaKepalaTengah}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {daftarKhusus.map((guru) => {
                  const kunci = `${guru.kategori}:${guru.id}`
                  const mintaKonfirmasi = kunciKonfirmasiGlobal === kunci
                  return (
                    <tr key={kunci}>
                      <td style={{ ...gayaSelKiri, fontWeight: 800 }}>
                        {guru.nama || '-'}
                      </td>
                      <td style={gayaSelKiri}>
                        <div style={{ fontWeight: 700 }}>{guru.kategori}</div>
                        <div style={{ color: '#64748b', fontSize: 12 }}>{guru.id}</div>
                      </td>
                      <td style={gayaSelKiri}>
                        {[guru.asrama, guru.tingkat, guru.kelas]
                          .filter(Boolean)
                          .join(' - ') || '-'}
                      </td>
                      <td style={{ ...gayaSelKiri, fontWeight: 700 }}>
                        {ringkasanSatu(guru.pengaturanEfektif)}
                      </td>
                      <td style={gayaSelKiri}>
                        <div>{guru.diubahOlehKhusus || '-'}</div>
                        <div style={{ color: '#64748b', fontSize: 12 }}>
                          {guru.tglDiubahKhusus || '-'}
                        </div>
                      </td>
                      <td style={gayaSelTengah}>
                        <div
                          style={{
                            display: 'flex',
                            gap: 8,
                            justifyContent: 'center',
                            flexWrap: 'wrap',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              pilihGuru(guru)
                              window.setTimeout(() => {
                                document
                                  .getElementById('panel-pengecualian-guru')
                                  ?.scrollIntoView({
                                    behavior: 'smooth',
                                    block: 'center',
                                  })
                              }, 50)
                            }}
                            disabled={savingGuru}
                            style={gayaTombolKecil}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void kembalikanKeUmum(guru)}
                            disabled={savingGuru}
                            style={gayaTombolBahaya}
                          >
                            {mintaKonfirmasi
                              ? 'Yakin Kembalikan?'
                              : 'Kembalikan ke Umum'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

const gayaKepalaKiri: React.CSSProperties = {
  textAlign: 'left',
  padding: '14px 16px',
  borderBottom: '1px solid #e2e8f0',
  color: '#0f172a',
  fontSize: 14,
}

const gayaKepalaTengah: React.CSSProperties = {
  ...gayaKepalaKiri,
  textAlign: 'center',
}

const gayaSelKiri: React.CSSProperties = {
  textAlign: 'left',
  padding: '15px 16px',
  borderBottom: '1px solid #eef2f7',
  color: '#0f172a',
  fontSize: 14,
}

const gayaSelTengah: React.CSSProperties = {
  ...gayaSelKiri,
  textAlign: 'center',
}

const gayaTombolUtama: React.CSSProperties = {
  border: 'none',
  borderRadius: 10,
  padding: '10px 16px',
  background: '#16a34a',
  color: '#fff',
  fontWeight: 800,
  cursor: 'pointer',
}

const gayaTombolKedua: React.CSSProperties = {
  border: '1px solid #cbd5e1',
  borderRadius: 10,
  padding: '10px 16px',
  background: '#fff',
  color: '#334155',
  fontWeight: 700,
  cursor: 'pointer',
}

const gayaInput: React.CSSProperties = {
  border: '1px solid #cbd5e1',
  borderRadius: 10,
  padding: '10px 12px',
  fontSize: 14,
  color: '#0f172a',
  background: '#fff',
  outline: 'none',
}

const gayaSelect: React.CSSProperties = {
  ...gayaInput,
  minWidth: 180,
  cursor: 'pointer',
}

const gayaTombolKecil: React.CSSProperties = {
  border: 'none',
  borderRadius: 9,
  padding: '8px 12px',
  background: '#16a34a',
  color: '#fff',
  fontWeight: 800,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
}

const gayaTombolKecilKedua: React.CSSProperties = {
  border: '1px solid #cbd5e1',
  borderRadius: 9,
  padding: '8px 12px',
  background: '#e2e8f0',
  color: '#475569',
  fontWeight: 800,
  cursor: 'not-allowed',
  whiteSpace: 'nowrap',
}

const gayaTombolBahaya: React.CSSProperties = {
  border: '1px solid #fecaca',
  borderRadius: 9,
  padding: '8px 12px',
  background: '#fff',
  color: '#dc2626',
  fontWeight: 800,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
}

const gayaBadgeKhusus: React.CSSProperties = {
  display: 'inline-block',
  marginTop: 5,
  padding: '2px 8px',
  borderRadius: 999,
  background: '#fef3c7',
  color: '#92400e',
  fontSize: 11,
  fontWeight: 800,
}

const gayaLabelPilihan: React.CSSProperties = {
  display: 'flex',
  gap: 10,
  alignItems: 'flex-start',
  flex: '1 1 280px',
  padding: 12,
  border: '1px solid #cbd5e1',
  borderRadius: 12,
  background: '#fff',
  cursor: 'pointer',
}

const gayaCentangGuru: React.CSSProperties = {
  display: 'flex',
  gap: 10,
  alignItems: 'center',
  flex: '1 1 180px',
  padding: 12,
  border: '1px solid #cbd5e1',
  borderRadius: 12,
  background: '#fff',
  cursor: 'pointer',
}