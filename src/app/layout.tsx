import './globals.css'
import AppShell from '@/components/layout/AppShell'
import AuthGuard from '@/components/AuthGuard'

export const metadata = {
  title: 'Pelayanan Asrama',
  description: 'Aplikasi Web Pelayanan Asrama',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <AppShell>import AuthGuard from '@/components/AuthGuard'
...
<AuthGuard>{children}</AuthGuard></AppShell>
      </body>
    </html>
  )
}