import { API } from '@/lib/izin'

// Langganan push notifikasi izin guru.
// Backend: GET /api/izin/push/vapid-public-key,
// POST /api/izin/push/subscribe, POST /api/izin/push/unsubscribe.

export function pushDidukung(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  )
}

export function izinNotifikasi(): NotificationPermission | 'tidak-didukung' {
  if (!pushDidukung()) return 'tidak-didukung'
  return Notification.permission
}

function urlBase64KeUint8Array(base64: string): Uint8Array {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const b64 = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/')
  const mentah = window.atob(b64)
  const hasil = new Uint8Array(mentah.length)
  for (let i = 0; i < mentah.length; i++) hasil[i] = mentah.charCodeAt(i)
  return hasil
}

async function daftarServiceWorker(): Promise<ServiceWorkerRegistration> {
  const sudahAda = await navigator.serviceWorker.getRegistration('/')
  if (sudahAda && sudahAda.active?.scriptURL.endsWith('/sw.js')) return sudahAda
  return navigator.serviceWorker.register('/sw.js', { scope: '/' })
}

async function kirimLangganan(kodeAdmin: string, langganan: PushSubscription) {
  const r = await fetch(`${API}/api/izin/push/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      kodeAdmin,
      subscription: langganan.toJSON(),
      userAgent: navigator.userAgent,
    }),
  })
  const hasil = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(hasil.message || 'Gagal menyimpan langganan notifikasi')
}

// Aktifkan notifikasi di perangkat ini untuk akun yang login.
// Minta izin browser bila belum pernah ditanya.
export async function aktifkanNotifikasi(kodeAdmin: string): Promise<void> {
  if (!pushDidukung()) {
    throw new Error('Browser ini tidak mendukung notifikasi aplikasi. Pakai Chrome di Android.')
  }
  if (!kodeAdmin) throw new Error('Belum login.')

  const izin = await Notification.requestPermission()
  if (izin !== 'granted') {
    throw new Error('Izin notifikasi ditolak. Aktifkan lewat pengaturan situs di browser.')
  }

  const registrasi = await daftarServiceWorker()
  await navigator.serviceWorker.ready

  let langganan = await registrasi.pushManager.getSubscription()
  if (!langganan) {
    const r = await fetch(`${API}/api/izin/push/vapid-public-key`)
    const hasil = await r.json().catch(() => ({}))
    const publicKey = String(hasil.publicKey || '').trim()
    if (!publicKey) throw new Error('Kunci VAPID di server belum diisi.')
    langganan = await registrasi.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64KeUint8Array(publicKey) as unknown as BufferSource,
    })
  }

  await kirimLangganan(kodeAdmin, langganan)
}

// Kalau izin sudah granted, pastikan langganan perangkat ini
// terdaftar atas nama akun yang sedang login (perangkat bisa
// dipakai bergantian akun). Tidak menampilkan prompt apa pun.
export async function pastikanLangganan(kodeAdmin: string): Promise<void> {
  if (!pushDidukung() || !kodeAdmin) return
  if (Notification.permission !== 'granted') return
  try {
    await aktifkanNotifikasi(kodeAdmin)
  } catch (e) {
    // Diam saja, banner aktifkan yang akan menawarkan lagi.
  }
}

export async function matikanNotifikasi(kodeAdmin: string): Promise<void> {
  if (!pushDidukung()) return
  const registrasi = await navigator.serviceWorker.getRegistration('/')
  const langganan = registrasi ? await registrasi.pushManager.getSubscription() : null
  if (!langganan) return
  const endpoint = langganan.endpoint
  await langganan.unsubscribe()
  await fetch(`${API}/api/izin/push/unsubscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kodeAdmin, endpoint }),
  }).catch(() => {})
}
