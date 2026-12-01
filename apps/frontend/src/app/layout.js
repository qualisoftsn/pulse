import './globals.css'
import { Inter } from 'next/font/google'
import { ClientShell } from '@/components/ClientShell'

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
  title: 'QS PULSE - Qualisoft',
  description: 'Gestion des Réseaux Sociaux',
}

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body className={inter.className}>
        <ClientShell>{children}</ClientShell>
      </body>
    </html>
  )
}
