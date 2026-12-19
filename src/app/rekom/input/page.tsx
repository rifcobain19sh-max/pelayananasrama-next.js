'use client'

import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { getAdmin } from '@/lib/auth'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://api.pelayananasrama.my.id'

type Jenis = 'pendidik' | 'siswa' | 'khusus' | 'mudabbir'

type Orang = {
  Sumber: string
  Id: string
  Nama: string
  Gender: string | null
  Kamar: string | null
  Asrama: string | null
  Instansi: string | null
  Tingkat: string | null
  Kelas: string | null
  Asal: string | null
  Jabatan: string | null
  TipeId: string | null
}

type Manajer = {
  KodeManajer: string
  NamaManajer: string
  JabatanManajer: string
  InstansiManajer: string
}

type Mudabbir = {
  KodeMudabbir: string
  NamaMudabbir: string
  JabatanMudabbir: string
  AsramaMudabbir: string
}

const BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

function pad(n: number) {
  return String(n).padStart(2, '0')
}

function formatTanggalIndonesia(tanggal: string) {
  const [tahun, bulan, hari] = tanggal.split('-').map(Number)
  return `${pad(hari)} ${BULAN[bulan - 1]} ${tahun}`
}

function formatBerangkatKembali(nilai: string) {
  if (!nilai) return ''
  const [tanggal, jam] = nilai.split('T')
  return `${formatTanggalIndonesia(tanggal)} ${(jam || '').slice(0, 5).replace(':', '.')}`
}

export default function InputRekomPage() {
  const [jenis, setJenis] = useState<Jenis>('pendidik')
  const [idInput, setIdInput] = useState('')
  const [orangList, setOrangList] = useState<Orang[]>([])
  const [orang, setOrang] = useState<Orang | null>(null)
  const [manajerList, setManajerList] = useState<Manajer[]>([])
  const [mudabbirList, setMudabbirList] = useState<Mudabbir[]>([])
  const [pejabatKode, setPejabatKode] = useState('')
  const [validatorKode, setValidatorKode] = useState('')
  const [tujuan, setTujuan] = useState('')
  const [berangkat, setBerangkat] = useState('')
  const [kembali, setKembali] = useState('')
  const [ket, setKet] = useState('')
   const [namaAdmin, setNamaAdmin] = useState('')
  const [levelAdmin, setLevelAdmin] = useState('')
  const [asramaAdmin, setAsramaAdmin] = useState('')
  const bolehPendidik = ['creator', 'supervisor', 'administrator'].includes(levelAdmin)
  const [loadingCari, setLoadingCari] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [sukses, setSukses] = useState('')

  useEffect(() => {
    const a: any = getAdmin()
    if (a) {
      setNamaAdmin(a.NamaAdmin || '')
      const level = String(a.LevelAdmin || a.levelAdmin || '').trim().toLowerCase()
      setLevelAdmin(level)
      setAsramaAdmin(String(a.AsramaAdmin || a.asramaAdmin || '').trim())
      if (!['creator', 'supervisor', 'administrator'].includes(level)) {
        setJenis('siswa')
      }
    }

    fetch(`${API}/api/rekom/master`)
      .then(async (r) => {
        const data = await r.json()
        if (!r.ok) throw new Error(data.error || 'Gagal ambil master penanda tangan')
        setManajerList(data.manajer || [])
        setMudabbirList(data.mudabbir || [])
      })
      .catch((e) => setError(e.message))
  }, [])

  const formatRekom = useMemo(() => {
    if (!orang) return ''
    if (jenis === 'siswa') return 'Rekom Siswa'
    if (jenis === 'khusus') return 'Rekom Khusus'
    if (jenis === 'mudabbir') return 'Rekom Mudabbir'
    if ((orang.Kelas || '').toUpperCase() === 'ANDALAN') return 'Rekom Guru Andalan'
    return `Rekom Guru ${orang.Kelas || ''}-${orang.TipeId || ''}`
  }, [jenis, orang])

  const perluValidator = useMemo(() => {
    if (jenis !== 'pendidik' || !orang) return false
    const kelas = (orang.Kelas || '').toUpperCase()
    return kelas === 'MBT' || (kelas === 'GSB' && orang.TipeId === 'ID_GR')
  }, [jenis, orang])

  const tandaTangan = useMemo(() => {
    if (!orang) return ''
    if (jenis === 'siswa') return 'Mengikuti format Rekom Siswa'
    if (jenis === 'khusus') return 'Mudabbir / Wakil Mudabbir / Sekretaris Mudabbir'
    if (jenis === 'mudabbir') return 'Ketua MPAP'
    if ((orang.Kelas || '').toUpperCase() === 'ANDALAN') return 'Mudabbir'
    if ((orang.Kelas || '').toUpperCase() === 'GSB' && orang.TipeId === 'ID_GS') {
      return 'Mudabbir, Ketua MPAP'
    }
    return 'Mudabbir, Kepala Madrasah, Ketua MPAP'
  }, [jenis, orang])

  const mudabbirOptions = useMemo(() => {
    if (jenis === 'khusus') {
      const asramaKhusus =
        asramaAdmin && asramaAdmin !== 'Semua' ? asramaAdmin : orang?.Asrama || ''
      return mudabbirList.filter((m) => {
        const jabatan = (m.JabatanMudabbir || '').trim().toLowerCase()
        const jabatanBoleh = [
          'mudabbir',
          'wakil mudabbir',
          'sekretaris mudabbir',
        ].includes(jabatan)
        return jabatanBoleh && (!asramaKhusus || m.AsramaMudabbir === asramaKhusus)
      })
    }
    if (!orang) return mudabbirList
    const samaAsrama = mudabbirList.filter((m) => m.AsramaMudabbir === orang.Asrama)
    return samaAsrama.length ? samaAsrama : mudabbirList
  }, [mudabbirList, orang, jenis, asramaAdmin])

  const validatorOptions = useMemo(() => {
    const kepala = manajerList.filter((m) =>
      (m.JabatanManajer || '').toLowerCase().includes('kepala')
    )
    if (!orang) return kepala
    const samaTingkat = kepala.filter((m) => m.InstansiManajer === orang.Tingkat)
    return samaTingkat.length ? samaTingkat : kepala
  }, [manajerList, orang])

  useEffect(() => {
    if (!orang || (jenis !== 'pendidik' && jenis !== 'khusus')) return
    const pilihan =
      mudabbirOptions.find((m) => m.JabatanMudabbir === 'Mudabbir') || mudabbirOptions[0]
    setPejabatKode(pilihan ? pilihan.KodeMudabbir : '')
  }, [orang, jenis, mudabbirOptions])

  useEffect(() => {
    if (!orang || jenis !== 'pendidik' || !perluValidator) {
      setValidatorKode('')
      return
    }
    const pilihan =
      validatorOptions.find((m) => m.InstansiManajer === orang.Tingkat) || validatorOptions[0]
    setValidatorKode(pilihan ? pilihan.KodeManajer : '')
  }, [orang, jenis, perluValidator, validatorOptions])

  function gantiJenis(j: Jenis) {
    if (j !== 'siswa' && !bolehPendidik) {
      setError('Input Rekom Pendidik, Khusus, dan Mudabbir hanya untuk Creator, Supervisor, dan Administrator')
      return
    }
    setJenis(j)
    setIdInput('')
    setOrangList([])
    setOrang(null)
    setPejabatKode('')
    setValidatorKode('')
    setError('')
    setSukses('')
  }

  async function cariOrang() {
       const id = idInput.trim().toUpperCase()
    if (!id) {
      setError('ID wajib diisi')
      return
    }
    setLoadingCari(true)
    setError('')
    setSukses('')
    setOrang(null)
    setOrangList([])
    try {
      const endpointCari =
        jenis === 'mudabbir'
          ? `${API}/api/rekom/mudabbir/${encodeURIComponent(id)}`
          : `${API}/api/rekom/orang/${encodeURIComponent(id)}`
      const r = await fetch(endpointCari)
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || 'Data tidak ditemukan')

      const list: Orang[] = Array.isArray(data) ? data : [data]
      const cocok = list.filter((o) =>
        jenis === 'siswa'
          ? ['MI', 'MA'].includes(o.Sumber)
          : jenis === 'mudabbir'
            ? o.Sumber === 'MUDABBIR'
            : ['GURU', 'GSB', 'MBT'].includes(o.Sumber)
      )
      if (!cocok.length) {
        throw new Error(
          jenis === 'siswa'
            ? 'ID ini bukan data Siswa MI atau MA. Periksa lagi jenis rekomnya.'
            : jenis === 'mudabbir'
              ? 'ID ini tidak ada di TBL_DATA_MUDABBIR.'
              : 'ID ini bukan data Guru, GSB, atau MBT. Periksa lagi jenis rekomnya.'
        )
      }
      setOrangList(cocok)
      setOrang(cocok[0])
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoadingCari(false)
    }
  }

  async function simpan() {
    if (jenis !== 'siswa' && !bolehPendidik) {
      setError('Input Rekom Pendidik, Khusus, dan Mudabbir hanya untuk Creator, Supervisor, dan Administrator')
      return
    }
    if (!orang) {
      setError('Cari ID dulu sampai datanya muncul')
      return
    }
    if (!ket.trim()) {
           setError(jenis === 'mudabbir' ? 'Keperluan wajib diisi' : 'Keterangan wajib diisi')
      return
    }
     if (jenis !== 'siswa' && (!tujuan.trim() || !berangkat || !kembali)) {
      setError('Tujuan, Berangkat, dan Kembali wajib diisi')
      return
    }

    const pejabat = mudabbirList.find((m) => m.KodeMudabbir === pejabatKode)
    if ((jenis === 'pendidik' || jenis === 'khusus') && !pejabat) {
      setError('Penanda tangan Mudabbir wajib dipilih')
      return
    }
    const validator = manajerList.find((m) => m.KodeManajer === validatorKode)

    const now = new Date()
    const tglRekomDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
    const jam = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`

    setSaving(true)
    setError('')
    setSukses('')
    try {
      const r = await fetch(`${API}/api/rekom/${jenis}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tglRekomDate,
          noRekom: '',
          id: orang.Id,
          nama: orang.Nama,
          gender: orang.Gender || '',
          tingkat: orang.Tingkat || '',
          kelas: orang.Kelas || '',
          asal: orang.Asal || '',
          kamar: orang.Kamar || '',
          asrama: orang.Asrama || '',
          asramaAdmin:
            asramaAdmin && asramaAdmin !== 'Semua' ? asramaAdmin : orang.Asrama || '',
          instansi: orang.Instansi || '',
          tujuan: jenis !== 'siswa' ? tujuan.trim() : '',
          berangkat: jenis !== 'siswa' ? formatBerangkatKembali(berangkat) : '',
          kembali: jenis !== 'siswa' ? formatBerangkatKembali(kembali) : '',
          tglRekom: formatTanggalIndonesia(tglRekomDate),
          jamRekom: jenis !== 'siswa' ? jam.replace(/:/g, '.') : jam,
          ketRekom: ket.trim(),
          jabatan:
            jenis === 'pendidik' || jenis === 'khusus'
              ? pejabat?.JabatanMudabbir || ''
              : '',
          pejabat:
            jenis === 'pendidik' || jenis === 'khusus'
              ? pejabat?.NamaMudabbir || ''
              : '',
          validasi: jenis === 'pendidik' && validator ? 'Kepala Madrasah' : '',
          validator: jenis === 'pendidik' ? validator?.NamaManajer || '' : '',
          petugasRekom: namaAdmin,
        }),
      })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || 'Gagal menyimpan rekom')

      setSukses(`Rekom tersimpan dengan NoRekom ${data.noRekom}`)
      setIdInput('')
      setOrangList([])
      setOrang(null)
      setTujuan('')
      setBerangkat('')
      setKembali('')
      setKet('')
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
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

  function tanggalJam24(
    label: string,
    nilai: string,
    setNilai: (v: string) => void
  ) {
    const [tanggal = '', jamMenit = ''] = nilai.split('T')
    const [jam = '00', menit = '00'] = jamMenit.split(':')
    const ubah = (t: string, j: string, m: string) =>
      setNilai(t ? `${t}T${j}:${m}` : '')

    return (
      <div>
        <label style={labelStyle}>{label} (24 jam)</label>
        <input
          style={{ ...inputStyle, marginBottom: 8 }}
          type="date"
          value={tanggal}
          onChange={(e) => ubah(e.target.value, jam, menit)}
        />
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto 1fr',
            gap: 8,
            alignItems: 'center',
          }}
        >
          <select
            style={inputStyle}
            value={jam}
            onChange={(e) => ubah(tanggal, e.target.value, menit)}
          >
            {Array.from({ length: 24 }, (_, i) => pad(i)).map((j) => (
              <option key={j} value={j}>
                {j}
              </option>
            ))}
          </select>
          <span style={{ fontWeight: 800 }}>:</span>
          <select
            style={inputStyle}
            value={menit}
            onChange={(e) => ubah(tanggal, jam, e.target.value)}
          >
            {Array.from({ length: 60 }, (_, i) => pad(i)).map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>
    )
  }

  return (
    <main style={{ maxWidth: 980, margin: '0 auto', padding: 24, color: '#0f172a' }}>
      <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>Input Rekom</h1>
      <p style={{ margin: '0 0 20px', color: '#64748b' }}>
        Cari ID, periksa format suratnya, isi keperluan, lalu simpan. Nomor rekom dibuat otomatis.
      </p>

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
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
          {(['pendidik', 'siswa', 'khusus', 'mudabbir'] as Jenis[])
            .filter((j) => j === 'siswa' || bolehPendidik)
            .map((j) => (
            <button
              key={j}
              type="button"
              onClick={() => gantiJenis(j)}
              style={{
                padding: '10px 18px',
                borderRadius: 999,
                border: '1px solid #0b2a4a',
                background: jenis === j ? '#0b2a4a' : '#fff',
                color: jenis === j ? '#fff' : '#0b2a4a',
                fontWeight: 700,
                cursor: 'pointer',
                textTransform: 'capitalize',
              }}
            >
              {j === 'pendidik'
                ? 'Pendidik / Guru'
                : j === 'khusus'
                  ? 'Khusus'
                  : j === 'mudabbir'
                    ? 'Mudabbir'
                    : 'Siswa'}
            </button>
          ))}
        </div>

        <label style={labelStyle}>ID</label>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            style={{ ...inputStyle, flex: '1 1 260px' }}
            value={idInput}
            onChange={(e) => setIdInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') cariOrang()
            }}
            placeholder={
              jenis === 'mudabbir'
                ? 'Contoh GR1300485'
                : jenis === 'siswa'
                  ? 'Contoh D20230109'
                  : 'Contoh GR1300509 atau GS2000098'
            }
          />
          <button
            type="button"
            onClick={cariOrang}
            disabled={loadingCari}
            style={{
              padding: '10px 22px',
              borderRadius: 10,
              border: 'none',
              background: '#0e7490',
              color: '#fff',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {loadingCari ? 'Mencari...' : 'Cari'}
          </button>
        </div>

        {orangList.length > 1 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
            {orangList.map((o) => (
              <button
                key={`${o.Sumber}-${o.Id}`}
                type="button"
                onClick={() => setOrang(o)}
                style={{
                  padding: '8px 12px',
                  borderRadius: 999,
                  border: '1px solid #94a3b8',
                  background: orang?.Sumber === o.Sumber ? '#e0f2fe' : '#fff',
                  cursor: 'pointer',
                }}
              >
                {o.Sumber}: {o.Nama}
              </button>
            ))}
          </div>
        )}

        {orang && (
          <div style={{ marginTop: 18 }}>
            <div
              style={{
                display: 'inline-block',
                padding: '6px 12px',
                borderRadius: 999,
                background: '#ecfeff',
                color: '#155e75',
                fontWeight: 800,
                marginBottom: 14,
              }}
            >
              {formatRekom}
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: 14,
              }}
            >
              {[
                ['Nama', orang.Nama],
                ['ID / Sumber', `${orang.Id} / ${orang.Sumber}`],
                ['Tingkat / Kelas', `${orang.Tingkat || '-'} / ${orang.Kelas || '-'}`],
                ['Asrama / Kamar', `${orang.Asrama || '-'} / ${orang.Kamar || '-'}`],
                ['Instansi / Gender', `${orang.Instansi || '-'} / ${orang.Gender || '-'}`],
                jenis === 'mudabbir'
                  ? ['Jabatan / Asal', `${orang.Jabatan || '-'} / ${orang.Asal || '-'}`]
                  : ['Asal', orang.Asal || '-'],
                ['Tanda tangan', tandaTangan],
              ].map(([label, nilai]) => (
                <div key={label}>
                  <div style={labelStyle}>{label}</div>
                  <div style={{ fontWeight: 650 }}>{nilai}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <section style={cardStyle}>
        {jenis !== 'siswa' && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 14,
              marginBottom: 14,
            }}
          >
            <div>
              <label style={labelStyle}>Tujuan</label>
              <input
                style={inputStyle}
                value={tujuan}
                onChange={(e) => setTujuan(e.target.value)}
                placeholder="Contoh Balir"
              />
            </div>
            {tanggalJam24('Berangkat', berangkat, setBerangkat)}
            {tanggalJam24('Kembali', kembali, setKembali)}
          </div>
        )}

        <div style={{ marginBottom: jenis !== 'siswa' ? 14 : 0 }}>
          <label style={labelStyle}>{jenis === 'mudabbir' ? 'Keperluan' : 'Keterangan'}</label>
          <textarea
            style={{ ...inputStyle, minHeight: 92, resize: 'vertical' }}
            value={ket}
            onChange={(e) => setKet(e.target.value)}
            placeholder={jenis === 'mudabbir' ? 'Contoh Izin ke puskesmas' : 'Contoh Izin menghadiri munakahat'}
          />
        </div>

        {jenis === 'mudabbir' && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 12,
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              color: '#166534',
              fontWeight: 700,
            }}
          >
            Penanda tangan: Ketua MPAP, Dr. Ali Aminulloh, MPdI., M.E.
          </div>
        )}

        {(jenis === 'pendidik' || jenis === 'khusus') && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 14,
            }}
          >
            <div>
              <label style={labelStyle}>
                {jenis === 'khusus'
                  ? 'Mudabbir / Wakil / Sekretaris Mudabbir'
                  : 'Mudabbir / Wakil Mudabbir'}
              </label>
              <select
                style={inputStyle}
                value={pejabatKode}
                onChange={(e) => setPejabatKode(e.target.value)}
              >
                <option value="">Pilih penanda tangan</option>
                {mudabbirOptions.map((m) => (
                  <option key={m.KodeMudabbir} value={m.KodeMudabbir}>
                    {m.NamaMudabbir} - {m.JabatanMudabbir} - {m.AsramaMudabbir}
                  </option>
                ))}
              </select>
            </div>
            {jenis === 'pendidik' && (
              <div>
                <label style={labelStyle}>Kepala Madrasah</label>
                <select
                  style={inputStyle}
                  value={validatorKode}
                  onChange={(e) => setValidatorKode(e.target.value)}
                  disabled={!perluValidator}
                >
                  <option value="">
                    {perluValidator ? 'Kosong' : 'Tidak ada pada format ini'}
                  </option>
                  {validatorOptions.map((m) => (
                    <option key={m.KodeManajer} value={m.KodeManajer}>
                      {m.NamaManajer} - {m.JabatanManajer} - {m.InstansiManajer}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}
      </section>

      <section style={cardStyle}>
        <div style={labelStyle}>Petugas Rekom</div>
        <div style={{ fontWeight: 700, marginBottom: 16 }}>{namaAdmin || '-'}</div>
        <button
          type="button"
          onClick={simpan}
          disabled={saving || !orang}
          style={{
            width: '100%',
            padding: '13px 20px',
            borderRadius: 12,
            border: 'none',
            background: saving || !orang ? '#94a3b8' : '#0e7490',
            color: '#fff',
            fontSize: 15,
            fontWeight: 800,
            cursor: saving || !orang ? 'not-allowed' : 'pointer',
          }}
        >
          {saving ? 'Menyimpan...' : 'Simpan Rekom'}
        </button>
      </section>
    </main>
  )
}