'use client'

import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { getAdmin } from '@/lib/auth'

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    if (pathname === '/login') { setChecked(true); return }
    if (!getAdmin()) { router.replace('/login'); return }
    setChecked(true)
  }, [pathname, router])

  if (!checked) return <div className="empty">Memuat...</div>
  return <>{children}</>
}