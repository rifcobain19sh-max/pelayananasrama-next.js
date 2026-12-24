'use client'

import { useEffect, useState } from 'react'
import { getAdmin } from '@/lib/auth'

const API = process.env.NEXT_PUBLIC_API_URL || ''

export type StatusAksesMenu = 'loading' | 'boleh' | 'tidak'

// Cek centang menu per user ke backend.
// LevelAdmin tidak dipakai di sini, yang menentukan centang di Akses User.
export function useAksesMenu(kodeMenu: string): StatusAksesMenu {
  const [status, setStatus] = useState<StatusAksesMenu>('loading')

  useEffect(() => {
    let aktif = true
    const admin: any = getAdmin()
    const kodeAdmin = admin?.KodeAdmin || admin?.Username || ''
    if (!kodeAdmin) {
      setStatus('tidak')
      return
    }
    fetch(`${API}/api/menu/cek?kodeAdmin=${encodeURIComponent(kodeAdmin)}&kodeMenu=${encodeURIComponent(kodeMenu)}`)
      .then((r) => r.json())
      .then((d) => { if (aktif) setStatus(d?.boleh ? 'boleh' : 'tidak') })
      .catch(() => { if (aktif) setStatus('tidak') })
    return () => { aktif = false }
  }, [kodeMenu])

  return status
}
