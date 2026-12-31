'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { setAdmin } from '@/lib/auth'

const API = process.env.NEXT_PUBLIC_API_URL || ''

export default function LoginPage() {
  const router = useRouter()
  const [kode, setKode] = useState('')
  const [pass, setPass] = useState('')
  const [tampilPassword, setTampilPassword] = useState(false)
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
      // Guard DB-driven: cek menu dari /api/menu, bukan dari LevelAdmin
      const kodeAdmin = admin?.KodeAdmin || admin?.kodeAdmin || ''
      try {
        const menuRes = await fetch(`${API}/api/menu?kodeAdmin=${encodeURIComponent(kodeAdmin)}`)
        const menus = await menuRes.json()
        const codes = Array.isArray(menus) ? menus.map((m: any) => m.KodeMenu) : []
        if (codes.includes('WEB_DASHBOARD')) {
          router.replace('/')
        } else if (codes.includes('TRX_KESISWAAN_INPUT')) {
          router.replace('/pelanggaran/input')
        } else if (menus[0]?.Route) {
          router.replace(menus[0].Route)
        } else {
          router.replace('/pelanggaran/input')
        }
      } catch {
        router.replace('/')
      }
    } catch (err: any) {
      setError(err.message)
    } finally { setLoading(false) }
  }

  return (
    <>
      <style>{`
        .login-wrap { min-height: 100vh; display: flex; background-image: url(/login-bg.jpg); background-size: cover; background-position: center; }
        .login-left { flex: 1; background: rgba(15,42,74,0.82); color: #fff; display: flex; flex-direction: column; justify-content: center; padding: 0 60px; }
        .login-right { width: 520px; background: #fff; display: flex; align-items: center; justify-content: center; padding: 40px; }
        .login-badges { display: flex; gap: 12px; margin-top: 28px; }
        @media (max-width: 768px) {
          .login-wrap { flex-direction: column; background: #0F2A4A; }
          .login-left { padding: 32px 24px 24px; text-align: center; align-items: center; background: rgba(15,42,74,0.65); }
          .login-left-title { font-size: 28px !important; }
          .login-desc { display: none; }
          .login-badges { display: none; }
          .login-right { width: 100%; padding: 28px 20px; box-sizing: border-box; border-radius: 20px 20px 0 0; margin-top: -16px; }
        }
      `}</style>

      <div className="login-wrap">
        {/* KIRI - BRANDING */}
        <div className="login-left">
          <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: 2, color: '#5EEAD4', marginBottom: 8 }}>
            APLIKASI PELAYANAN ASRAMA{' '}
            <span style={{ color: '#fbbf24' }}>2027</span>
          </div>
          <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 3, color: '#FDE68A', marginBottom: 20 }}>MA'HAD AL-ZAYTUN</div>
          <div className="login-left-title" style={{ fontSize: 38, fontWeight: 800, lineHeight: 1.2 }}>Selamat Datang,<br />Pembimbing Asrama</div>
          <div className="login-desc" style={{ fontSize: 17, lineHeight: 1.7, color: '#CBD5E1', marginTop: 18, maxWidth: 520 }}>
            Kelola kesehatan, catatan pelajar, rekomendasi dan perizinan, laundry, titipan, bakti lingkungan, serta sarana prasarana dalam satu sistem terpadu. Setiap data tercatat rapi, mudah ditelusuri, dan hanya dapat diakses sesuai kewenangan asrama masing-masing.
          </div>
          <div className="login-badges" style={{ flexWrap: 'wrap' }}>
            <span style={{ background: 'rgba(255,255,255,0.15)', padding: '8px 14px', borderRadius: 20, fontSize: 14 }}>✓ Kesehatan & Perizinan</span>
            <span style={{ background: 'rgba(255,255,255,0.15)', padding: '8px 14px', borderRadius: 20, fontSize: 14 }}>✓ Catatan & Rekomendasi</span>
            <span style={{ background: 'rgba(255,255,255,0.15)', padding: '8px 14px', borderRadius: 20, fontSize: 14 }}>✓ Laundry & Titipan</span>
            <span style={{ background: 'rgba(255,255,255,0.15)', padding: '8px 14px', borderRadius: 20, fontSize: 14 }}>✓ Laporan Rekap Terpadu</span>
          </div>
        </div>

        {/* KANAN - FORM */}
        <div className="login-right">
          <form onSubmit={handleLogin} style={{ width: '100%', maxWidth: 400 }}>
            <div style={{ textAlign: 'center', marginBottom: 28 }}>
              <div style={{ width: 64, height: 64, borderRadius: 16, background: '#0F2A4A', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 800, margin: '0 auto 14px' }}>◆</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: '#0F2A4A' }}>Masuk User</div>
              <div style={{ fontSize: 16, color: '#6B7280', marginTop: 6 }}>Silakan masuk dengan Kode User Anda</div>
            </div>

            <label style={{ fontSize: 16, fontWeight: 700, color: '#0F2A4A' }}>Kode User</label>
            <input value={kode} onChange={(e) => setKode(e.target.value)} placeholder="Contoh: syarif" style={{ width: '100%', fontSize: 17, padding: '14px 16px', borderRadius: 10, border: '1px solid #CBD5E1', background: '#EFF6FF', margin: '8px 0 20px', boxSizing: 'border-box' }} />

            <label style={{ fontSize: 16, fontWeight: 700, color: '#0F2A4A' }}>Password</label>
            <div style={{ position: 'relative', margin: '8px 0 8px' }}>
              <input
                type={tampilPassword ? 'text' : 'password'}
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                style={{
                  width: '100%',
                  fontSize: 17,
                  padding: '14px 54px 14px 16px',
                  borderRadius: 10,
                  border: '1px solid #CBD5E1',
                  background: '#EFF6FF',
                  boxSizing: 'border-box',
                }}
              />
              <button
                type="button"
                onClick={() => setTampilPassword((lama) => !lama)}
                aria-label={tampilPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                title={tampilPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                style={{
                  position: 'absolute',
                  right: 7,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 40,
                  height: 40,
                  border: 'none',
                  borderRadius: 8,
                  background: 'transparent',
                  color: '#64748B',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  padding: 0,
                  fontSize: 20,
                  lineHeight: 1,
                }}
              >
                {tampilPassword ? '🙈' : '👁️'}
              </button>
            </div>

            {error && <div style={{ fontSize: 15, color: '#DC2626', margin: '8px 0' }}>{error}</div>}

            <button type="submit" disabled={loading} style={{ width: '100%', background: '#0F766E', color: '#fff', fontSize: 18, fontWeight: 800, padding: '14px', border: 'none', borderRadius: 10, cursor: 'pointer', marginTop: 16 }}>{loading ? 'Memuat...' : 'Masuk →'}</button>
          </form>
        </div>
      </div>
    </>
  )
}