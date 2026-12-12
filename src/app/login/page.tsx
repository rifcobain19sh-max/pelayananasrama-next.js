'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { setAdmin } from '@/lib/auth'

const API = process.env.NEXT_PUBLIC_API_URL || ''

export default function LoginPage() {
  const router = useRouter()
  const [kode, setKode] = useState('')
  const [pass, setPass] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch(`${API}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kodeAdmin: kode, passwordAdmin: pass }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Login gagal')
      const admin = data.admin || data
      setAdmin(admin)
      const lvl = (admin?.LevelAdmin || '').toUpperCase()
      if (['CREATOR', 'SUPERVISOR', 'ADMINISTRATOR'].includes(lvl)) {
        router.replace('/')
      } else {
        router.replace('/pelanggaran/input')
      }
    } catch (err: any) {
      setError(err.message)
    } finally { setLoading(false) }
  }

  return (
    <div style={{ maxWidth: 420, margin: '60px auto' }}>
      <div className="card">
        <h1 className="page-title" style={{ textAlign: 'center' }}>Pelayanan Asrama</h1>
        <p className="page-subtitle" style={{ textAlign: 'center' }}>Login Admin — pakai Kode Admin dari TBL_ADMIN</p>
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="form-group">
  <label>Kode Admin</label>
  <input className="form-input" value={kode} onChange={(e) => setKode(e.target.value)} placeholder="Contoh: ADM001" required />
</div>
<div className="form-group">
  <label>Password</label>
  <input className="form-input" type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="PasswordAdmin" required />
</div>
          {error && <div style={{ color: '#DC2626', fontSize: 13 }}>{error}</div>}
          <button className="btn btn-teal" disabled={loading}>{loading ? 'Memeriksa...' : 'Masuk'}</button>
        </form>
      </div>
    </div>
  )
}