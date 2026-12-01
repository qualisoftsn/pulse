'use client'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import Link from 'next/link'
import Logo from './Logo'

const NAV = [
  { href: '/dashboard', label: 'Tableau de Bord' },
  { href: '/calendrier', label: 'Calendrier Éditorial' },
  { href: '/bibliotheque', label: 'Bibliothèque de Contenus' },
  { href: '/analytics', label: 'Performances & Analytics' },
  { href: '/profil', label: 'Profil' },
]

function Header({ user, onLogout }) {
  return (
    <header className="bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between">
        <div className="flex items-center space-x-6">
          <Link href="/dashboard">
            <Logo height={48} />
          </Link>
          <nav className="hidden md:flex items-center space-x-1">
            {NAV.map((i) => (
              <Link key={i.href} href={i.href}
                className="px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-[var(--qs-navy)] transition-colors">
                {i.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center space-x-4">
          <div className="h-9 w-9 rounded-full bg-[var(--qs-green)] flex items-center justify-center text-white font-bold">
            {user?.firstName?.[0] || 'A'}
          </div>
          <button onClick={onLogout}
            className="px-3 py-1.5 border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50">
            Déconnexion
          </button>
        </div>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="bg-white border-t border-gray-200 mt-12">
      <div className="max-w-7xl mx-auto px-4 py-6 text-center">
        <div className="flex justify-center mb-3">
          <Logo height={36} />
        </div>
        <p className="text-sm text-gray-600">
          📞 +221 77 441 09 02 | ✉️ abdoulayethiongane@gmail.com | 🌐 qualisoft.sn
        </p>
        <p className="text-sm text-gray-600 mt-1">Dakar, Sénégal – Zone UEMOA</p>
      </div>
    </footer>
  )
}

function ShellContent({ children }) {
  const { user, logout } = useAuth()
  if (!user) return <>{children}</>
  return (
    <div className="min-h-screen flex flex-col bg-[var(--qs-bg)]">
      <Header user={user} onLogout={logout} />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}

export function ClientShell({ children }) {
  return (
    <AuthProvider>
      <ShellContent>{children}</ShellContent>
    </AuthProvider>
  )
}
