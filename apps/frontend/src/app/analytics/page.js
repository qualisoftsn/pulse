'use client'
import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { fetchAPI } from '@/lib/api'
import { useRouter } from 'next/navigation'
import { Loader2, TrendingUp, FileText, Users } from 'lucide-react'

const PLATFORM_EMOJI = { linkedin: '💼', facebook: '📘', instagram: '📷', tiktok: '🎵', youtube: '▶️', whatsapp: '💬' }

export default function AnalyticsPage() {
  const { user, token, loading: authLoading } = useAuth()
  const router = useRouter()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!authLoading && !token) router.push('/login')
  }, [token, authLoading, router])

  useEffect(() => { if (token) loadStats() }, [token])

  const loadStats = async () => {
    try {
      const r = await fetchAPI('/api/analytics/stats')
      setStats(r.data)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  if (authLoading || !user || loading) {
    return <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-[var(--qs-green)]" />
    </div>
  }

  const briefsStats = stats?.briefs || []
  const platforms = stats?.platforms || []
  const metrics = stats?.metrics || []
  const latest = metrics[0] || {}

  const totalBriefs = briefsStats.reduce((sum, b) => sum + parseInt(b.count), 0)
  const totalFollowers = platforms.reduce((sum, p) => sum + (p.followers_count || 0), 0)

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[var(--qs-navy)]">Performances & Analytics</h1>
        <p className="text-gray-600 mt-1">Vue d'ensemble de votre activité</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="qs-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Impressions (30j)</span>
            <TrendingUp className="h-5 w-5 text-[var(--qs-green)]" />
          </div>
          <div className="text-3xl font-bold text-[var(--qs-navy)]">{latest.impressions || 0}</div>
          <div className="text-sm text-[var(--qs-green)] mt-1">+{latest.growth_impressions || 0}%</div>
        </div>
        <div className="qs-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Engagement</span>
            <TrendingUp className="h-5 w-5 text-[var(--qs-green)]" />
          </div>
          <div className="text-3xl font-bold text-[var(--qs-navy)]">{latest.engagement_rate || 0}%</div>
          <div className="text-sm text-[var(--qs-green)] mt-1">+{latest.growth_engagement || 0}%</div>
        </div>
        <div className="qs-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Briefs générés</span>
            <FileText className="h-5 w-5 text-[var(--qs-navy)]" />
          </div>
          <div className="text-3xl font-bold text-[var(--qs-navy)]">{totalBriefs}</div>
          <div className="text-sm text-gray-500 mt-1">Tous statuts confondus</div>
        </div>
        <div className="qs-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Followers totaux</span>
            <Users className="h-5 w-5 text-[var(--qs-green)]" />
          </div>
          <div className="text-3xl font-bold text-[var(--qs-navy)]">{totalFollowers.toLocaleString()}</div>
          <div className="text-sm text-gray-500 mt-1">{platforms.length} plateforme(s)</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Répartition des briefs */}
        <div className="qs-card">
          <h2 className="text-lg font-bold text-[var(--qs-navy)] mb-4">Répartition des briefs</h2>
          {briefsStats.length === 0 ? (
            <p className="text-gray-500 text-center py-8">Aucun brief généré</p>
          ) : (
            <div className="space-y-3">
              {briefsStats.map((b) => {
                const pct = totalBriefs > 0 ? (b.count / totalBriefs) * 100 : 0
                return (
                  <div key={b.status}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="capitalize font-medium">{b.status}</span>
                      <span className="text-gray-600">{b.count} ({pct.toFixed(0)}%)</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-[var(--qs-navy)] h-2 rounded-full" style={{width: `${pct}%`}}></div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Plateformes sociales */}
        <div className="qs-card">
          <h2 className="text-lg font-bold text-[var(--qs-navy)] mb-4">Plateformes sociales</h2>
          {platforms.length === 0 ? (
            <p className="text-gray-500 text-center py-8">Aucune plateforme connectée</p>
          ) : (
            <div className="space-y-3">
              {platforms.map((p) => (
                <div key={p.platform} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <span className="text-2xl">{PLATFORM_EMOJI[p.platform] || '📱'}</span>
                    <div>
                      <div className="font-medium capitalize">{p.platform}</div>
                      <div className={`text-xs ${p.connected ? 'text-green-600' : 'text-red-500'}`}>
                        {p.connected ? '● Connecté' : '○ Déconnecté'}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-[var(--qs-navy)]">{p.followers_count?.toLocaleString() || 0}</div>
                    <div className="text-xs text-gray-500">followers</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
