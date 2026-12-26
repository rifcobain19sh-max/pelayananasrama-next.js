'use client'
import { useEffect, useState } from 'react'
import { getAdmin } from '@/lib/auth'
import { useAksesMenu } from '@/lib/akses'

const API = process.env.NEXT_PUBLIC_API_URL || ''
const LEVELS = ['Creator', 'Supervisor', 'Administrator', 'Operator', 'Piket', 'Kontributor']

function getAllowedLevels(levelLogin: string) {
  const u = (levelLogin || '').trim().toUpperCase()
  if (u === 'CREATOR') return LEVELS
  if (u === 'SUPERVISOR') return ['Administrator', 'Operator', 'Piket', 'Kontributor']
  if (u === 'ADMINISTRATOR') return ['Operator', 'Piket', 'Kontributor']
  if (u === 'OPERATOR') return ['Piket', 'Kontributor']
  if (u === 'PIKET') return ['Kontributor']
  return []
}

export default function AksesLevel() {
  const [level, setLevel] = useState('Kontributor')
  const [menus, setMenus] = useState<any[]>([])
  const [aksesMap, setAksesMap] = useState<Record<number, boolean>>({})
  const [jmlUser, setJmlUser] = useState(0)
  const [terapkan, setTerapkan] = useState(true)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [kodeLogin, setKodeLogin] = useState('')
  const [levelLogin, setLevelLogin] = useState('')
  const [asramaLogin, setAsramaLogin] = useState('')
  const [siapLogin, setSiapLogin] = useState(false)
  const [levelBoleh, setLevelBoleh] = useState<string[]>([])

  const aksesHalaman = useAksesMenu('MASTER_AKSES_LEVEL')
  const allowedLevels = getAllowedLevels(levelLogin)
  const pilihanLevel = levelBoleh.length ? levelBoleh : allowedLevels
  const isCreator = levelLogin.trim().toUpperCase() === 'CREATOR'

  useEffect(() => {
    const a: any = getAdmin()
    if (a) {
      setKodeLogin(String(a.KodeAdmin || a.kodeAdmin || a.Username || a.username || '').trim())
      setLevelLogin(String(a.LevelAdmin || a.levelAdmin || '').trim())
      setAsramaLogin(String(a.AsramaAdmin || a.asramaAdmin || '').trim())
    }
    setSiapLogin(true)
  }, [])

  useEffect(() => {
    if (!kodeLogin || aksesHalaman !== 'boleh' || !allowedLevels.length) return
    const lvl = allowedLevels.includes(level) ? level : allowedLevels[0]
    if (lvl !== level) setLevel(lvl)
    load(lvl, kodeLogin)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kodeLogin, aksesHalaman, levelLogin])

  async function load(lvl: string, kode = kodeLogin) {
    if (!kode) return
    setLoading(true)
    setMsg('')
    try {
      const r = await fetch(`${API}/api/admin/level-akses?kodeReq=${encodeURIComponent(kode)}&level=${encodeURIComponent(lvl)}`)
      const d = await r.json()
      if (!r.ok) throw new Error(d.message || d.error || 'Gagal memuat Akses Level')
      setMenus(d.menus || [])
      const map: Record<number, boolean> = {}
      ;(d.akses || []).forEach((x: any) => { map[x.IDMenu] = !!x.Boleh })
      setAksesMap(map)
      setJmlUser(d.jmlUser || 0)
      setLevelBoleh(Array.isArray(d.levelBoleh) ? d.levelBoleh : [])
    } catch (e: any) {
      setMenus([])
      setMsg(e.message || 'Gagal memuat Akses Level')
    }
    finally { setLoading(false) }
  }

  function pilihLevel(lvl: string) {
    if (!pilihanLevel.includes(lvl)) return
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
        body: JSON.stringify({
          levelAdmin: level,
          akses,
          terapkanKeUser: terapkan,
          kodeReq: kodeLogin,
          requesterKodeAdmin: a?.KodeAdmin || a?.kodeAdmin || kodeLogin,
        }),
      })
      const d = await r.json()
      if (!r.ok) throw new Error(d.message || d.error || 'Gagal simpan')
      setMsg(`✅ Tersimpan untuk level ${level}${terapkan ? ` + diterapkan ke ${jmlUser} user di level ini` : ' (hanya template, user lama belum berubah)'}`)
    } catch (e: any) { setMsg(`❌ ${e.message}`) }
    finally { setSaving(false) }
  }

  const aktif = menus.filter((m) => aksesMap[m.IDMenu]).length

  if (!siapLogin || aksesHalaman === 'loading') {
    return <div className="card"><p>Memeriksa akses...</p></div>
  }

  if (aksesHalaman === 'tidak') {
    return (
      <div className="card">
        <h3>Akses Ditolak</h3>
        <p>Akun kamu belum diberi akses Akses Level. Minta admin mencentang menu Akses Level di Akses User.</p>
      </div>
    )
  }

  if (!allowedLevels.length) {
    return (
      <div className="card">
        <h3>Tidak Ada Level Bawahan</h3>
        <p>Level {levelLogin || 'kamu'} tidak mempunyai level di bawahnya untuk diatur.</p>
      </div>
    )
  }

  return (
    <div>
      <h1 className="page-title">Akses Level</h1>
      <p style={{ color: '#6B7280', marginTop: -8 }}>
        {isCreator
          ? 'Atur menu per level sekali. Template berlaku untuk user baru, penerapan ke user lama menyentuh semua asrama.'
          : `Kamu hanya bisa mengatur level di bawah ${levelLogin}. Template level berlaku global, tetapi penerapan ke user lama hanya asrama ${asramaLogin}.`}
      </p>

      <div className="card form-card">
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'end' }}>
          <div className="form-group" style={{ minWidth: 220 }}>
            <label>Pilih Level</label>
            <select className="form-select" value={level} onChange={(e) => pilihLevel(e.target.value)}>
              {pilihanLevel.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div style={{ fontSize: 14, paddingBottom: 12 }}>
            <b>{jmlUser}</b> user di level <b>{level}</b> • <b>{aktif}</b> / {menus.length} menu aktif
          </div>
        </div>

        <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12, fontSize: 14, cursor: 'pointer' }}>
          <input type="checkbox" checked={terapkan} onChange={(e) => setTerapkan(e.target.checked)} />
          Terapkan juga ke {jmlUser} user level {level} yang sudah ada{isCreator ? '' : ` di asrama ${asramaLogin}`} (recommended, dicentang)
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