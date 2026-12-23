import './globals.css'
import AppShell from '@/components/layout/AppShell'
import AuthGuard from '@/components/AuthGuard'
import NotifikasiIzin from '@/components/NotifikasiIzin'

export const metadata = {
  title: 'Pelayanan Asrama',
  description: 'Aplikasi Web Pelayanan Asrama',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <AppShell>
<AuthGuard>{children}</AuthGuard></AppShell>
<NotifikasiIzin />
      </body>
    </html>
  )
}