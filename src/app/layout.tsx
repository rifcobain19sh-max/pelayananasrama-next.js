import './globals.css'
import AppShell from '@/components/layout/AppShell'

export const metadata = {
  title: 'Pelayanan Asrama',
  description: 'Aplikasi Web Pelayanan Asrama',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  )
}