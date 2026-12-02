'use client'
import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { fetchAPI } from '@/lib/api'
import { useRouter } from 'next/navigation'
import { Loader2, User, Building2, CreditCard, Shield } from 'lucide-react'
import ChangePasswordForm from '@/components/ChangePasswordForm'

export default function ProfilPage() {
  const { user, token, loading: authLoading, logout } = useAuth()
  const router = useRouter()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!authLoading && !token) router.push('/login')
  }, [token, authLoading, router])

  useEffect(() => { if (token) loadProfile() }, [token])

  const loadProfile = async () => {
    try {
      const r = await fetchAPI('/api/analytics/profile')
      setProfile(r.data)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  if (authLoading || !user || loading) {
    return <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-[var(--qs-green)]" />
    </div>
  }

  if (!profile) {
    return <div className="min-h-screen flex items-center justify-center text-gray-500">Chargement...</div>
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[var(--qs-navy)]">Profil</h1>
        <p className="text-gray-600 mt-1">Vos informations et paramètres</p>
      </div>

      <div className="space-y-6">
        {/* Utilisateur */}
        <div className="qs-card">
          <h2 className="text-lg font-bold text-[var(--qs-navy)] mb-4 flex items-center">
            <User className="h-5 w-5 mr-2" /> Informations personnelles
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase">Nom complet</label>
              <p className="text-base font-medium text-gray-900">{profile.first_name} {profile.last_name}</p>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase">Email</label>
              <p className="text-base text-gray-900">{profile.email}</p>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase">Rôle</label>
              <p className="text-base text-gray-900 capitalize">{profile.role}</p>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase">Membre depuis</label>
              <p className="text-base text-gray-900">{new Date(profile.created_at).toLocaleDateString('fr-FR')}</p>
            </div>
          </div>
        </div>

        {/* Entreprise */}
        <div className="qs-card">
          <h2 className="text-lg font-bold text-[var(--qs-navy)] mb-4 flex items-center">
            <Building2 className="h-5 w-5 mr-2" /> Entreprise
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase">Nom</label>
              <p className="text-base font-medium text-gray-900">{profile.tenant_name}</p>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase">Secteur</label>
              <p className="text-base text-gray-900 capitalize">{profile.industry || 'Non spécifié'}</p>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase">Email</label>
              <p className="text-base text-gray-900">{profile.tenant_email || '-'}</p>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase">Téléphone</label>
              <p className="text-base text-gray-900">{profile.tenant_phone || '-'}</p>
            </div>
            {profile.website && (
              <div className="md:col-span-2">
                <label className="text-xs font-semibold text-gray-500 uppercase">Site web</label>
                <p className="text-base text-[var(--qs-green)]">{profile.website}</p>
              </div>
            )}
          </div>
        </div>

        {/* Abonnement */}
        <div className="qs-card">
          <h2 className="text-lg font-bold text-[var(--qs-navy)] mb-4 flex items-center">
            <CreditCard className="h-5 w-5 mr-2" /> Abonnement
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-[var(--qs-navy)] text-white rounded-lg p-4">
              <div className="text-sm opacity-90">Plan actuel</div>
              <div className="text-2xl font-bold">{profile.plan_name || 'Starter'}</div>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="text-sm text-gray-600">Prix mensuel</div>
              <div className="text-2xl font-bold text-gray-900">{(profile.price_monthly || 0).toLocaleString()} FCFA</div>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="text-sm text-gray-600">Briefs / mois</div>
              <div className="text-2xl font-bold text-gray-900">{profile.briefs_per_month || 8}</div>
            </div>
          </div>
        </div>

        {/* Sécurité */}
        <div className="qs-card">
          <h2 className="text-lg font-bold text-[var(--qs-navy)] mb-4 flex items-center">
            <Shield className="h-5 w-5 mr-2" /> Sécurité
          </h2>
          <div className="flex flex-col md:flex-row gap-3">
            <div className="max-w-lg">
              <ChangePasswordForm toast={showToast} />
            </div>
            <button onClick={logout}
              className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700">
              Se déconnecter
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
