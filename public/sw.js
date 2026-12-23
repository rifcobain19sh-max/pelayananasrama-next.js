// Service worker Pelayanan Asrama: menerima push notifikasi izin guru.
// Kalau nanti ada fitur offline/PWA lain, handler-nya ditambahkan di file ini.

self.addEventListener('install', (event) => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch (e) {
    data = { title: 'Pelayanan Asrama', body: event.data ? event.data.text() : '' }
  }

  const title = data.title || 'Pelayanan Asrama'
  const options = {
    body: data.body || '',
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    tag: data.idTahap ? `izin-tahap-${data.idTahap}` : 'izin',
    renotify: true,
    data: {
      url: data.url || '/',
      idIzin: data.idIzin || null,
      idTahap: data.idTahap || null,
    },
  }

  event.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || '/'

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((daftarKlien) => {
        for (const klien of daftarKlien) {
          if ('focus' in klien) {
            klien.navigate(url)
            return klien.focus()
          }
        }
        return self.clients.openWindow(url)
      })
  )
})
