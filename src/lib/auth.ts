export type AdminSession = {
  KodeAdmin: string
  NamaAdmin: string
  LevelAdmin: string
  AsramaAdmin: string
}

export function getAdmin(): AdminSession | null {
  if (typeof window === 'undefined') return null
  const raw = localStorage.getItem('pelayananasrama_admin')
  if (!raw) return null
  try { return JSON.parse(raw) as AdminSession } catch { return null }
}

export function setAdmin(a: AdminSession) {
  localStorage.setItem('pelayananasrama_admin', JSON.stringify(a))
}

export function logoutAdmin() {
  localStorage.removeItem('pelayananasrama_admin')
  window.location.href = '/login'
}