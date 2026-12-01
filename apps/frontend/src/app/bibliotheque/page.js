'use client'
import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { fetchAPI } from '@/lib/api'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Loader2, FileText, Search, Filter } from 'lucide-react'

const STATUS_FILTERS = [
  { value: '', label: 'Tous' },
  { value: 'draft', label: 'Brouillons' },
  { value: 'approved', label: 'Approuvés' },
  { value: 'published', label: 'Publiés' },
  { value: 'archived', label: 'Archivés' },
]

export default function BibliothequePage() {
  const { user, token, loading: authLoading } = useAuth()
  const router = useRouter()
  const [briefs, setBriefs] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  useEffect(() => {
    if (!authLoading && !token) router.push('/login')
  }, [token, authLoading, router])

  useEffect(() => { if (token) loadBriefs() }, [token, statusFilter])

  const loadBriefs = async () => {
    try {
      const url = statusFilter ? `/api/briefs?status=${statusFilter}` : '/api/briefs'
      const r = await fetchAPI(url)
      setBriefs(r.data || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  if (authLoading || !user || loading) {
    return <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-[var(--qs-green)]" />
    </div>
  }

  const filtered = briefs.filter(b =>
    (b.core_topic || '').toLowerCase().includes(search.toLowerCase()) ||
    (b.youtube_title || '').toLowerCase().includes(search.toLowerCase())
  )

  const statusColors = {
    draft: 'bg-gray-100 text-gray-800',
    approved: 'bg-green-100 text-green-800',
    published: 'bg-blue-100 text-blue-800',
    archived: 'bg-yellow-100 text-yellow-800',
    pending: 'bg-yellow-100 text-yellow-800',
    failed: 'bg-red-100 text-red-800',
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[var(--qs-navy)]">Bibliothèque de Contenus</h1>
        <p className="text-gray-600 mt-1">{briefs.length} brief(s) au total</p>
      </div>

      {/* Compteurs par statut */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        {[
          { label: 'Tous', value: briefs.length, color: 'bg-gray-100 text-gray-900' },
          { label: 'Brouillons', value: briefs.filter(b => b.status === 'draft').length, color: 'bg-gray-200 text-gray-800' },
          { label: 'Approuvés', value: briefs.filter(b => b.status === 'approved').length, color: 'bg-green-100 text-green-800' },
          { label: 'Publiés', value: briefs.filter(b => b.status === 'published').length, color: 'bg-blue-100 text-blue-800' },
          { label: 'Archivés', value: briefs.filter(b => b.status === 'archived').length, color: 'bg-orange-100 text-orange-800' },
        ].map((c) => (
          <div key={c.label} className={`rounded-lg p-3 text-center ${c.color}`}>
            <div className="text-2xl font-bold">{c.value}</div>
            <div className="text-xs font-medium">{c.label}</div>
          </div>
        ))}
      </div>

      {/* Filtres */}
      <div className="qs-card mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <input type="text" placeholder="Rechercher un brief..." value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md" />
          </div>
          <div className="flex items-center space-x-2">
            <Filter className="h-4 w-4 text-gray-500" />
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md">
              {STATUS_FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Liste */}
      {filtered.length === 0 ? (
        <div className="qs-card text-center py-12">
          <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900">Aucun brief trouvé</h3>
          <p className="text-gray-500 mt-2">Générez un nouveau brief depuis le dashboard.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filtered.map((b) => (
            <Link key={b.id} href={`/briefs/${b.id}`}
              className="qs-card hover:shadow-md transition-shadow block">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[b.status] || 'bg-gray-100'}`}>
                      {b.status}
                    </span>
                    <span className="text-xs text-gray-500">{new Date(b.created_at).toLocaleDateString('fr-FR')}</span>
                  </div>
                  <h3 className="font-medium text-[var(--qs-navy)] truncate">{b.youtube_title || b.core_topic}</h3>
                  <p className="text-sm text-gray-600 mt-1 line-clamp-2">{b.core_topic}</p>
                  {b.generation_duration_ms && (
                    <p className="text-xs text-gray-400 mt-2">⏱ {(b.generation_duration_ms/1000).toFixed(1)}s • {b.ai_model_used}</p>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
