'use client'
import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '@/context/AuthContext'
import { fetchAPI } from '@/lib/api'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { TrendingUp, Calendar, Zap, Target, Share2, Loader2, FileText, ArrowRight, Activity } from 'lucide-react'
import SuggestionCard from '@/components/SuggestionCard'
import Toast from '@/components/Toast'
import ActivityFeed from '@/components/ActivityFeed'

export default function DashboardPage() {
  const { user, token, loading: authLoading } = useAuth()
  const router = useRouter()
  const [data, setData] = useState(null)
  const [briefs, setBriefs] = useState([])
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState({ message: '', type: 'info' })

  useEffect(() => {
    if (!authLoading && !token) router.push('/login')
  }, [token, authLoading, router])

  useEffect(() => { if (token) loadAll() }, [token])

  useEffect(() => {
    if (!token) return
    const interval = setInterval(loadAll, 10000)
    return () => clearInterval(interval)
  }, [token])

  const loadAll = async () => {
    const results = await Promise.allSettled([
      fetchAPI('/api/dashboard'),
      fetchAPI('/api/briefs'),
      fetchAPI('/api/activity?limit=10'),
    ])
    if (results[0].status === 'fulfilled') setData(results[0].value.data)
    if (results[1].status === 'fulfilled') setBriefs(results[1].value.data || [])
    if (results[2].status === 'fulfilled') setActivities(results[2].value.data || [])
    setLoading(false)
  }

  const showToast = useCallback((message, type) => setToast({ message, type }), [])

  if (authLoading || !user || loading) {
    return <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-[var(--qs-green)]" />
    </div>
  }

  const stats = data?.stats || {}
  const campaigns = data?.campaigns || []
  const suggestions = data?.suggestions || []
  const social = data?.social || []
  const scheduled = data?.scheduled || []


  const statusColors = {
    draft: 'bg-gray-100 text-gray-700',
    pending: 'bg-yellow-100 text-yellow-800',
    approved: 'bg-green-100 text-green-800',
    published: 'bg-blue-100 text-blue-800',
    archived: 'bg-orange-100 text-orange-800',
    failed: 'bg-red-100 text-red-800',
  }

  return (
    <>
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'info' })} />
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[var(--qs-navy)]">Gestion des Réseaux Sociaux</h1>
          <p className="text-gray-600 mt-1">Tableau de Bord &gt; Vue d&apos;Ensemble</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Widget 0 : Briefs Récents (NOUVEAU) */}
          <div className="qs-card">
            <h2 className="text-lg font-bold text-gray-900 mb-4">
              <FileText className="inline h-5 w-5 mr-2 text-[var(--qs-green)]" />
              Mes Briefs Récents
            </h2>
            {briefs.length === 0 ? (
              <div className="text-center py-8 text-gray-400 text-sm">Aucun brief. Cliquez "Générer" ci-contre.</div>
            ) : (
              <ul className="space-y-2">
                {briefs.slice(0, 5).map((b) => (
                  <li key={b.id}>
                    <Link href={`/briefs/${b.id}`} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 group">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--qs-navy)] truncate">{b.youtube_title || b.core_topic}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[b.status] || "bg-gray-100 text-gray-700"}`}>{b.status}</span>
                      </div>
                      <ArrowRight className="h-4 w-4 text-gray-400 group-hover:text-[var(--qs-green)]" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>


          {/* Widget 1 : Calendrier */}
          <div className="qs-card">
            <h2 className="text-lg font-bold text-gray-900 mb-4">
              <Calendar className="inline h-5 w-5 mr-2 text-[var(--qs-navy)]" />
              Prochaines Publications
            </h2>
            {scheduled.length === 0 ? (
              <div className="text-center py-8 text-gray-400 text-sm">Aucun post planifié</div>
            ) : (
              <div className="space-y-2">
                {scheduled.slice(0, 5).map((s) => (
                  <Link key={s.id} href={s.brief_id ? `/briefs/${s.brief_id}` : '#'} className="flex items-center space-x-2 p-2 bg-gray-50 rounded hover:bg-gray-100 group">
                    <span className="text-xs font-mono">{new Date(s.scheduled_at).toLocaleDateString('fr-FR')}</span>
                    <span className="text-xs uppercase bg-[var(--qs-navy)] text-white px-1.5 py-0.5 rounded">{s.platform}</span>
                    <span className="text-sm truncate flex-1">{s.youtube_title || s.core_topic}</span>
                    {s.brief_id && <span className="text-xs text-gray-400 group-hover:text-[var(--qs-green)]">→</span>}
                  </Link>
                ))}
              </div>
            )}
          </div>

                    {/* Widget 2 : Activité Réelle (données base) */}
          <div className="qs-card">
            <h2 className="text-lg font-bold text-gray-900 mb-4">
              <TrendingUp className="inline h-5 w-5 mr-2 text-[var(--qs-green)]" />
              Activité Réelle
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-[var(--qs-green)] text-white rounded-lg p-4">
                <div className="text-sm opacity-90">Briefs générés</div>
                <div className="text-3xl font-bold">{stats.total_briefs || 0}</div>
              </div>
              <div className="bg-[var(--qs-navy)] text-white rounded-lg p-4">
                <div className="text-sm opacity-90">Posts planifiés</div>
                <div className="text-3xl font-bold">{stats.scheduled_posts || 0}</div>
              </div>
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="text-sm text-gray-600">Plateformes connectées</div>
                <div className="text-2xl font-bold text-gray-900">{stats.platforms_connected || 0}</div>
              </div>
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="text-sm text-gray-600">Abonnés réels</div>
                <div className="text-2xl font-bold text-gray-900">{(stats.total_followers || 0).toLocaleString()}</div>
              </div>
            </div>
            <p className="text-xs text-gray-400 mt-3">📊 Chiffres calculés en temps réel depuis votre base de données.</p>
          </div>

          {/* Widget 3 : Suggestions IA */}
          <div className="qs-card">
            <h2 className="text-lg font-bold text-gray-900 mb-4">
              <Zap className="inline h-5 w-5 mr-2 text-[var(--qs-green)]" />
              Suggestions de Contenu (AI)
            </h2>
            <div className="space-y-3">
              {suggestions.map((s) => (
                <SuggestionCard key={s.id} suggestion={s} onGenerated={loadAll} toast={showToast} />
              ))}
            </div>
          </div>

          {/* Widget 4 : Campagnes */}
          <div className="qs-card lg:col-span-2">
            <h2 className="text-lg font-bold text-gray-900 mb-4">
              <Target className="inline h-5 w-5 mr-2 text-[var(--qs-navy)]" />
              État des Campagnes
            </h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2 font-medium text-gray-600">Campagne</th>
                  <th className="text-left py-2 font-medium text-gray-600">Progress</th>
                  <th className="text-left py-2 font-medium text-gray-600">Status</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((c) => (
                  <tr key={c.id} className="border-b border-gray-100">
                    <td className="py-3 font-medium text-gray-900">{c.name}</td>
                    <td className="py-3">
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div className="bg-[var(--qs-navy)] h-2 rounded-full" style={{width: `${c.progress}%`}}></div>
                      </div>
                    </td>
                    <td className="py-3"><span className="qs-badge-active">{c.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Widget 5 : Réseaux */}
          <div className="qs-card">
            <h2 className="text-lg font-bold text-gray-900 mb-4">
              <Share2 className="inline h-5 w-5 mr-2 text-[var(--qs-green)]" />
              Vos Réseaux Sociaux
            </h2>
            <div className="space-y-3">
              {social.map((s) => (
                <div key={s.platform} className="flex items-center space-x-3 p-2 border border-gray-100 rounded-lg">
                  <div className="h-10 w-10 rounded-lg bg-gray-100 flex items-center justify-center text-xl">
                    {s.platform === 'linkedin' && '💼'}
                    {s.platform === 'facebook' && '📘'}
                    {s.platform === 'instagram' && '📷'}
                    {s.platform === 'tiktok' && '🎵'}
                    {s.platform === 'youtube' && '▶️'}
                    {s.platform === 'whatsapp' && '💬'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm text-gray-900 capitalize">{s.platform}</div>
                    <div className="text-xs text-gray-500 truncate">{s.account_handle}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-gray-900">{s.followers_count}</div>
                    <div className={`text-xs ${s.connected ? 'text-green-600' : 'text-red-500'}`}>
                      {s.connected ? '● Connecté' : '○ Déconnecté'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Widget 6 : Activité Récente (NOUVEAU) */}
          <div className="qs-card lg:col-span-3">
            <h2 className="text-lg font-bold text-gray-900 mb-4">
              <Activity className="inline h-5 w-5 mr-2 text-[var(--qs-green)]" />
              Activité Récente
            </h2>
            <ActivityFeed activities={activities} />
          </div>

        </div>
      </div>
    </>
  )
}
