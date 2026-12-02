'use client'
import { useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { fetchAPI } from '@/lib/api'
import { useRouter } from 'next/navigation'
import Image from 'next/image'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const router = useRouter()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const response = await fetchAPI('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })

      // DEBUG console (visible F12)
      console.log('[LOGIN] Réponse API:', response)

      // Format API : { success, token, user } — PAS response.data
      const user = response.user || response.data?.user
      const token = response.token || response.data?.token

      if (!user || !token) {
        throw new Error('Réponse API invalide : token ou user manquant')
      }

      // login() dans AuthContext stocke le token + fait router.push('/dashboard')
      login(user, token)
    } catch (err) {
      console.error('[LOGIN] Erreur:', err)
      setError(err.message || 'Échec de la connexion')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--qs-bg)] py-12 px-4">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-xl shadow-lg">
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <Image src="/logo-qualisoft.svg" alt="Qualisoft" width={280} height={78} priority />
          </div>
          <p className="text-sm text-gray-600">Connectez-vous à votre espace</p>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">{error}</div>}
          <div className="rounded-md shadow-sm space-y-4">
            <input id="email" type="email" required className="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:ring-[var(--qs-green)] focus:border-[var(--qs-green)]" placeholder="Adresse email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input id="password" type="password" required className="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:ring-[var(--qs-green)] focus:border-[var(--qs-green)]" placeholder="Mot de passe" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <button type="submit" disabled={loading} className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-[var(--qs-navy)] hover:bg-[var(--qs-navy-light)] disabled:opacity-50">
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>
      </div>
    </div>
  )
}
