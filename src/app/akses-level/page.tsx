'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getAdmin } from '@/lib/auth'

const API = process.env.NEXT_PUBLIC_API_URL || ''
const LEVELS = ['Creator', 'Supervisor', 'Administrator', 'Operator', 'Piket', 'Kontributor']

export default function AksesLevel() {
  const router = useRouter()
  const [level, setLevel] = useState('Kontributor')
  const [menus, setMenus] = useState<any[]>([])
  const [aksesMap, setAksesMap] = useState<Record<number, boolean>>({})
  const [jmlUser, setJmlUser] = useState(0)
  const [terapkan, setTerapkan] = useState(true)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    const a: any = getAdmin()
    // Halaman ini cuma Creator
    if (!a || (a.LevelAdmin || '').toUpperCase() !== 'CREATOR') {
      router.replace('/')
      return
    }
    load(level)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function load(lvl: string) {
    setLoading(true)
    setMsg('')
    try {
      const r = await fetch(`${API}/api/admin/level-akses?level=${encodeURIComponent(lvl)}`)
      const d = await r.json()
      setMenus(d.menus || [])
      const map: Record<number, boolean> = {}
      ;(d.akses || []).forEach((x: any) => { map[x.IDMenu] = !!x.Boleh })
      setAksesMap(map)
      setJmlUser(d.jmlUser || 0)
    } catch { setMenus([]) }
    finally { setLoading(false) }
  }

  function pilihLevel(lvl: string) {
    setLevel(lvl)
    load(lvl)
  }

  async function simpan() {
    setSaving(true)
    setMsg('')
    try {
      const a: any = getAdmin()
      const akses = menus.map((m) => ({ IDMenu: m.IDMenu, Boleh: !!aksesMap[m.IDMenu] }))
      const r = await fetch(`${API}/api/admin/level-akses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ levelAdmin: level, akses, terapkanKeUser: terapkan, requesterKodeAdmin: a?.KodeAdmin || a?.kodeAdmin || '' }),
      })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || 'Gagal simpan')
      setMsg(`✅ Tersimpan untuk level ${level}${terapkan ? ` + diterapkan ke ${jmlUser} user di level ini` : ' (hanya template, user lama belum berubah)'}`)
    } catch (e: any) { setMsg(`❌ ${e.message}`) }
    finally { setSaving(false) }
  }

  const aktif = menus.filter((m) => aksesMap[m.IDMenu]).length

  return (
    <div>
      <h1 className="page-title">Akses Level</h1>
      <p style={{ color: '#6B7280', marginTop: -8 }}>Hanya Creator. Atur menu per level sekali, berlaku untuk semua user di level itu.</p>

      <div className="card form-card">
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'end' }}>
          <div className="form-group" style={{ minWidth: 220 }}>
            <label>Pilih Level</label>
            <select className="form-select" value={level} onChange={(e) => pilihLevel(e.target.value)}>
              {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div style={{ fontSize: 14, paddingBottom: 12 }}>
            <b>{jmlUser}</b> user di level <b>{level}</b> • <b>{aktif}</b> / {menus.length} menu aktif
          </div>
        </div>

        <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12, fontSize: 14, cursor: 'pointer' }}>
          <input type="checkbox" checked={terapkan} onChange={(e) => setTerapkan(e.target.checked)} />
          Terapkan juga ke semua user di level {level} yang sudah ada (recommended, dicentang)
        </label>
        {!terapkan && <div style={{ fontSize: 13, color: '#D97706', marginTop: 6 }}>⚠️ Kalau tidak dicentang, hanya template level yang berubah. User lama baru kena pas dibuat user baru / pas level-nya diganti.</div>}

        {loading ? <div className="empty" style={{ marginTop: 16 }}>Memuat...</div> : (
          <div className="table-wrap" style={{ marginTop: 16 }}>
            <table className="table-admin">
              <thead><tr><th style={{ width: 50 }}>✓</th><th>KATEGORI</th><th>NAMA MENU</th><th>ROUTE</th></tr></thead>
              <tbody>
                {menus.map((m) => (
                  <tr key={m.IDMenu}>
                    <td>
                      <input
                        type="checkbox"
                        checked={!!aksesMap[m.IDMenu]}
                        onChange={(e) => setAksesMap((p) => ({ ...p, [m.IDMenu]: e.target.checked }))}
                        style={{ width: 18, height: 18, cursor: 'pointer' }}
                      />
                    </td>
                    <td>{m.Kategori}</td>
                    <td><b>{m.NamaMenu}</b><div style={{ fontSize: 12, color: '#64748B' }}>{m.KodeMenu}</div></td>
                    <td style={{ fontSize: 13 }}>{m.Route}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {msg && <div style={{ marginTop: 14, fontSize: 14 }}>{msg}</div>}

        <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
          <button className="btn btn-teal" onClick={simpan} disabled={saving || loading}>{saving ? 'Menyimpan...' : 'Simpan Akses Level'}</button>
          <button className="btn btn-outline" onClick={() => load(level)}>Reset</button>
        </div>
      </div>

      <div className="card" style={{ fontSize: 13, color: '#6B7280' }}>
        <b>Cara pakai:</b> Pilih <b>Kontributor</b> -&gt; centang <b>Daftar Catatan Pelajar</b> -&gt; pastikan <b>Terapkan juga...</b> dicentang -&gt; Simpan. Semua user Kontributor langsung bisa buka Daftar, tanpa ganti kode. Mau ngurangin Piket / Operator, tinggal uncentang Daftar-nya.
      </div>
    </div>
  )
}