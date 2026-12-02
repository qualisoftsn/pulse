'use client'
import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { fetchAPI } from '@/lib/api'
import { useRouter } from 'next/navigation'
import { Loader2, User, Building2, CreditCard, Shield, Globe, CheckCircle, XCircle, Pencil, Plus } from 'lucide-react'
import ChangePasswordForm from '@/components/ChangePasswordForm'
import Toast from '@/components/Toast'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://pulse.qualisoft.sn'
const PLATFORMS = ['linkedin', 'facebook', 'instagram', 'tiktok', 'youtube', 'whatsapp']
const OAUTH_PLATFORMS = ['linkedin', 'facebook', 'instagram', 'whatsapp'] // Plateformes avec OAuth automatique

export default function ProfilPage() {
  const { user, token, loading: authLoading, logout } = useAuth()
  const router = useRouter()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [socialConnections, setSocialConnections] = useState([])
  const [toast, setToast] = useState({ message: '', type: 'info' })
  const [connecting, setConnecting] = useState(null) // platform en cours

  const showToast = (message, type = 'info') => setToast({ message, type })

  useEffect(() => {
    if (!authLoading && !token) router.push('/login')
  }, [token, authLoading, router])

  useEffect(() => {
    if (token) { loadProfile(); loadSocialConnections() }
  }, [token])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const st = params.get('linkedin')
    if (st === 'connected') { showToast('LinkedIn connecte avec succes', 'success'); loadSocialConnections() }
    else if (st === 'error') { showToast('Echec connexion LinkedIn: ' + (params.get('msg') || ''), 'error') }
    else if (st === 'meta_connected') { showToast('Facebook et Instagram connectes avec succes', 'success'); loadSocialConnections() }
    else if (st === 'meta_error') { showToast('Echec Meta: ' + (params.get('msg') || ''), 'error') }
    else if (st === 'whatsapp_connected') { showToast('WhatsApp Business connecte avec succes', 'success'); loadSocialConnections() }
    else if (st === 'whatsapp_error') { showToast('Echec WhatsApp: ' + (params.get('msg') || ''), 'error') }
    if (st) { window.history.replaceState({}, '', '/profil') }
  }, [])

  const loadProfile = async () => {
    try {
      const r = await fetchAPI('/api/analytics/profile')
      setProfile(r.data)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  const loadSocialConnections = async () => {
    try {
      const r = await fetchAPI('/api/social/connections')
      setSocialConnections(r.data || [])
    } catch (e) { console.error(e) }
  }

  const connectSocial = async (platform) => {
    // Si OAuth disponible, rediriger vers LinkedIn
    if (OAUTH_PLATFORMS.includes(platform)) {
      const route = platform === 'facebook' || platform === 'instagram' ? 'meta' : platform;
      window.location.href = `${API}/api/oauth/${route}?token=${token}`
      return
    }

    setConnecting(platform)
    const handle = prompt(`Handle ou nom du compte ${platform} (ex: @qualisoft) :`)
    setConnecting(null)
    if (!handle) return
    try {
      await fetchAPI('/api/social/connect', {
        method: 'POST',
        body: JSON.stringify({ platform, account_handle: handle, account_name: handle }),
      })
      showToast(`${platform} connecté avec succès`, 'success')
      loadSocialConnections()
    } catch (e) {
      showToast(e.message || 'Échec de la connexion', 'error')
    }
  }

  const updateSocial = async (conn) => {
    const handle = prompt(`Nouveau handle pour ${conn.platform} :`, conn.account_handle)
    if (!handle || handle === conn.account_handle) return
    try {
      await fetchAPI(`/api/social/${conn.id}`, {
        method: 'PUT',
        body: JSON.stringify({ account_handle: handle, account_name: handle }),
      })
      showToast(`${conn.platform} mis à jour`, 'success')
      loadSocialConnections()
    } catch (e) {
      showToast(e.message || 'Échec de la mise à jour', 'error')
    }
  }

  const disconnectSocial = async (id, platform) => {
    if (!confirm(`Déconnecter ${platform} ?`)) return
    try {
      await fetchAPI(`/api/social/${id}`, { method: 'DELETE' })
      showToast(`${platform} déconnecté`, 'success')
      loadSocialConnections()
    } catch (e) {
      showToast(e.message || 'Échec', 'error')
    }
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
    <>
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'info' })} />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[var(--qs-navy)]">Profil</h1>
          <p className="text-gray-600 mt-1">Vos informations et paramètres</p>
        </div>

        <div className="space-y-6">
          {/* Utilisateur */}
          <div className="qs-card p-6">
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
          <div className="qs-card p-6">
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
          <div className="qs-card p-6">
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
            <p className="text-xs text-gray-500 mt-3">
              Changer de plan : <a href="/abonnement" className="text-[var(--qs-green)] font-semibold hover:underline">Voir les abonnements →</a>
            </p>
          </div>

          {/* Réseaux sociaux */}
          <div className="qs-card p-6">
            <h2 className="text-lg font-bold text-[var(--qs-navy)] mb-4 flex items-center">
              <Globe className="h-5 w-5 mr-2" /> Mes réseaux sociaux
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {PLATFORMS.map((platform) => {
                const conn = socialConnections.find((c) => c.platform === platform)
                const isConnected = conn?.connected
                const isConnecting = connecting === platform
                return (
                  <div
                    key={platform}
                    className={`border rounded-lg p-3 ${isConnected ? 'border-green-300 bg-green-50' : 'border-gray-200 bg-gray-50'}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold capitalize">{platform}</span>
                      {isConnected
                        ? <CheckCircle className="h-4 w-4 text-green-600" />
                        : <XCircle className="h-4 w-4 text-gray-400" />}
                    </div>
                    {isConnected ? (
                      <div>
                        <p className="text-xs text-gray-600 truncate mb-2">{conn.account_handle || conn.account_name}</p>
                        <div className="flex gap-2">
                          <button
                            onClick={() => updateSocial(conn)}
                            className="flex-1 text-xs text-white px-2 py-1 rounded flex items-center justify-center gap-1"
                            style={{ background: '#0e2a47' }}
                            title="Modifier le handle"
                          >
                            <Pencil className="h-3 w-3" /> Modifier
                          </button>
                          <button
                            onClick={() => disconnectSocial(conn.id, platform)}
                            className="flex-1 text-xs text-red-600 border border-red-200 px-2 py-1 rounded hover:bg-red-50"
                          >
                            Déconnecter
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => connectSocial(platform)}
                        disabled={isConnecting}
                        className="w-full mt-2 text-xs text-white px-3 py-1.5 rounded flex items-center justify-center gap-1 disabled:opacity-50"
                        style={{ background: '#0e2a47' }}
                      >
                        {isConnecting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
                        {isConnecting ? '...' : 'Connecter'}
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
            <p className="text-xs text-gray-500 mt-3">
              💡 Les comptes connectés alimentent le widget &quot;Vos Réseaux Sociaux&quot; du tableau de bord.
            </p>
          </div>

          {/* Sécurité */}
          <div className="qs-card p-6">
            <h2 className="text-lg font-bold text-[var(--qs-navy)] mb-4 flex items-center">
              <Shield className="h-5 w-5 mr-2" /> Sécurité
            </h2>
            <div className="flex flex-col md:flex-row gap-3">
              <div className="max-w-lg">
                <ChangePasswordForm toast={showToast} />
              </div>
              <button
                onClick={logout}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 self-start"
              >
                Se déconnecter
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
