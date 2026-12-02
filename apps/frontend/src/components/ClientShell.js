'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import NotificationsDropdown from '@/components/NotificationsDropdown'
import Footer from '@/components/Footer'

const NAV = [
  { href: '/dashboard', label: 'Tableau de Bord' },
  { href: '/calendrier', label: 'Calendrier Éditorial' },
  { href: '/bibliotheque', label: 'Bibliothèque de Contenus' },
  { href: '/analytics', label: 'Performances & Analytics' },
  { href: '/profil', label: 'Profil' },
]

const PUBLIC_ROUTES = ['/', '/login']

export function ClientShell({ children }) {
  const { user } = useAuth()
  const pathname = usePathname()

  if (PUBLIC_ROUTES.includes(pathname)) {
    return <>{children}</>
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#e8eef5' }}>
      {/* NAVBAR — couleurs inline (infaillibles) */}
      <header style={{ background: '#0e2a47' }} className="sticky top-0 z-50 shadow-md">
        <div className="max-w-[1400px] mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <Link href="/dashboard" className="flex items-center space-x-2 flex-shrink-0">
            <span
              className="h-8 w-8 rounded-full flex items-center justify-center font-extrabold text-sm"
              style={{ background: '#22c55e', color: '#ffffff' }}
            >
              QS
            </span>
            <span className="font-extrabold tracking-widest text-lg" style={{ color: '#ffffff' }}>
              PULSE
            </span>
          </Link>

          <nav className="hidden lg:flex items-center space-x-1 overflow-x-auto">
            {NAV.map((item) => {
              const active = pathname === item.href || pathname.startsWith(item.href + '/')
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="px-3 py-1.5 rounded-md text-sm font-semibold whitespace-nowrap transition-colors"
                  style={{
                    color: active ? '#ffffff' : '#cfe0f0',
                    background: active ? '#17406b' : 'transparent',
                  }}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>

          <div className="flex items-center space-x-3 flex-shrink-0">
            <span className="text-sm font-semibold hidden md:block" style={{ color: '#ffffff' }}>
              {user?.firstName} {user?.lastName?.toUpperCase()}
            </span>
            <span
              className="h-8 w-8 rounded-full flex items-center justify-center text-sm font-bold"
              style={{ background: '#22c55e', color: '#ffffff' }}
            >
              {user?.firstName?.[0] || 'U'}
            </span>
            <NotificationsDropdown />
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 py-6">{children}</main>
      <Footer />
    </div>
  )
}

export default ClientShell
