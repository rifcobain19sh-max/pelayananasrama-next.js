'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getAdmin } from '@/lib/auth'
import TandaTanganSaya from '@/components/TandaTanganSaya'

const API = process.env.NEXT_PUBLIC_API_URL || ''

export default function GantiPassword() {
  const [kodeAdmin, setKodeAdmin] = useState('')
  const [namaAdmin, setNamaAdmin] = useState('')
  const [passwordLama, setPasswordLama] = useState('')
  const [passwordBaru, setPasswordBaru] = useState('')
  const [konfirmasi, setKonfirmasi] = useState('')
  const [pesan, setPesan] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const a: any = getAdmin()
    if (a) {
      setKodeAdmin(a.KodeAdmin || '')
      setNamaAdmin(a.NamaAdmin || '')
    }
  }, [])

  async function submit() {
    if (!passwordLama || !passwordBaru || !konfirmasi) { setPesan({ type: 'error', text: 'Semua kolom wajib diisi.' }); return }
    if (passwordBaru !== konfirmasi) { setPesan({ type: 'error', text: 'Password baru dan konfirmasi tidak sama.' }); return }
    setLoading(true); setPesan(null)
    try {
      const res = await fetch(`${API}/api/auth/ganti-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kodeAdmin, passwordLama, passwordBaru }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Gagal ganti password')
      setPesan({ type: 'success', text: 'Password berhasil diganti. Silakan login ulang dengan password baru.' })
      setPasswordLama(''); setPasswordBaru(''); setKonfirmasi('')
      setTimeout(() => router.replace('/login'), 1500)
    } catch (e: any) {
      setPesan({ type: 'error', text: e.message || 'Gagal ganti password' })
    } finally { setLoading(false) }
  }

  return (
    <div>
      <h1 className="page-title">Ganti Password &amp; Tanda Tangan</h1>
      <div className="card form-card" style={{ maxWidth: 480 }}>
        {pesan && <div className={pesan.type === 'success' ? 'alert alert-success' : 'alert alert-error'}>{pesan.text}</div>}
        <div className="form-group">
          <label>Admin yang Login</label>
          <input className="form-input" value={`${namaAdmin} (${kodeAdmin})`} disabled />
        </div>
        <div className="form-group">
          <label>Password Lama</label>
          <input type="password" className="form-input" value={passwordLama} onChange={(e) => setPasswordLama(e.target.value)} placeholder="Password lama" />
        </div>
        <div className="form-group">
          <label>Password Baru</label>
          <input type="password" className="form-input" value={passwordBaru} onChange={(e) => setPasswordBaru(e.target.value)} placeholder="Minimal 4 karakter" />
        </div>
        <div className="form-group">
          <label>Konfirmasi Password Baru</label>
          <input type="password" className="form-input" value={konfirmasi} onChange={(e) => setKonfirmasi(e.target.value)} placeholder="Ulangi password baru" />
        </div>
        <button className="btn btn-teal" onClick={submit} disabled={loading}>{loading ? 'Menyimpan...' : 'Simpan Password Baru'}</button>
      </div>
      <TandaTanganSaya />
    </div>
  )
}