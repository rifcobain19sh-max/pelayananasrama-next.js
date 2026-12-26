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
type Pengaturan = Record<Kategori, Record<JenisTahap, boolean>>

const PENGATURAN_AWAL: Pengaturan = {
  Andalan: { MUDABBIR: true, KEPALA: false, MPAP: false },
  MBT: { MUDABBIR: true, KEPALA: true, MPAP: true },
  GSB: { MUDABBIR: true, KEPALA: true, MPAP: true },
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

export default function PengaturanTahapIzin() {
  const [kodeLogin, setKodeLogin] = useState('')
  const [levelLogin, setLevelLogin] = useState('')
  const [siap, setSiap] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [pengaturan, setPengaturan] = useState<Pengaturan>(PENGATURAN_AWAL)
  const [toast, setToast] = useState<ToastData | null>(null)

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
        setPengaturan(normalisasiPengaturan(d.pengaturan))
      } catch (e: any) {
        tampilToast('error', e.message || 'Gagal memuat pengaturan tahap izin.')
      } finally {
        setLoading(false)
      }
    },
    [tampilToast]
  )

  useEffect(() => {
    if (siap && isCreator && kodeLogin) void muat(kodeLogin)
    if (siap && !isCreator) setLoading(false)
  }, [siap, isCreator, kodeLogin, muat])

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
      setPengaturan(normalisasiPengaturan(d.pengaturan || pengaturan))
      tampilToast('sukses', d.message || 'Pengaturan tahap izin tersimpan. Berlaku untuk ajuan baru.')
    } catch (e: any) {
      tampilToast('error', e.message || 'Gagal menyimpan pengaturan tahap izin.')
    } finally {
      setSaving(false)
    }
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
        Centang tahap yang harus dilalui setiap kategori guru. Perubahan hanya berlaku
        untuk ajuan baru, ajuan yang sedang berjalan tetap memakai tahap yang sudah terbentuk.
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