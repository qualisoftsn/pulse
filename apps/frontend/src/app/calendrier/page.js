'use client'
import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { fetchAPI } from '@/lib/api'
import { useRouter } from 'next/navigation'
import { Loader2, Calendar, Plus, Trash2 } from 'lucide-react'

const PLATFORMS = ['linkedin', 'facebook', 'instagram', 'tiktok', 'youtube', 'whatsapp']
const PLATFORM_EMOJI = { linkedin: '💼', facebook: '📘', instagram: '📷', tiktok: '🎵', youtube: '▶️', whatsapp: '💬' }

export default function CalendrierPage() {
  const { user, token, loading: authLoading } = useAuth()
  const router = useRouter()
  const [posts, setPosts] = useState([])
  const [briefs, setBriefs] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ brief_id: '', platform: 'linkedin', scheduled_at: '' })

  useEffect(() => {
    if (!authLoading && !token) router.push('/login')
  }, [token, authLoading, router])

  useEffect(() => { if (token) loadData() }, [token])

  const loadData = async () => {
    try {
      const [p, b] = await Promise.all([
        fetchAPI('/api/scheduled'),
        fetchAPI('/api/briefs?status=draft'),
      ])
      setPosts(p.data || [])
      setBriefs(b.data || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await fetchAPI('/api/scheduled', {
        method: 'POST',
        body: JSON.stringify(form),
      })
      setShowForm(false)
      setForm({ brief_id: '', platform: 'linkedin', scheduled_at: '' })
      await loadData()
    } catch (err) { alert(err.message) }
  }

  const handleDelete = async (id) => {
    if (!confirm('Supprimer ce post planifié ?')) return
    try {
      await fetchAPI(`/api/scheduled/${id}`, { method: 'DELETE' })
      await loadData()
    } catch (err) { alert(err.message) }
  }

  if (authLoading || !user || loading) {
    return <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-[var(--qs-green)]" />
    </div>
  }

  // Grouper par jour
  const grouped = posts.reduce((acc, p) => {
    const day = new Date(p.scheduled_at).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
    if (!acc[day]) acc[day] = []
    acc[day].push(p)
    return acc
  }, {})

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-[var(--qs-navy)]">Calendrier Éditorial</h1>
          <p className="text-gray-600 mt-1">{posts.length} post(s) planifié(s)</p>
        </div>
        <button onClick={() => setShowForm(true)}
          className="flex items-center space-x-2 bg-[var(--qs-green)] text-white px-4 py-2 rounded-md hover:bg-[var(--qs-green-dark)]">
          <Plus className="h-4 w-4" /><span>Nouveau post</span>
        </button>
      </div>

      {posts.length === 0 ? (
        <div className="qs-card text-center py-12">
          <Calendar className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900">Aucun post planifié</h3>
          <p className="text-gray-500 mt-2">Cliquez sur "Nouveau post" pour planifier votre premier contenu.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([day, items]) => (
            <div key={day} className="qs-card">
              <h2 className="text-lg font-bold text-[var(--qs-navy)] capitalize mb-4">{day}</h2>
              <div className="space-y-2">
                {items.map((p) => (
                  <div key={p.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl">{PLATFORM_EMOJI[p.platform] || '📱'}</span>
                      <div>
                        <p className="font-medium text-gray-900">{p.youtube_title || p.core_topic}</p>
                        <p className="text-xs text-gray-500 capitalize">{p.platform} • {new Date(p.scheduled_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</p>
                      </div>
                    </div>
                    <button onClick={() => handleDelete(p.id)} className="text-red-500 hover:text-red-700">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full mx-4">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Planifier un post</h3>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Brief</label>
                <select required value={form.brief_id} onChange={(e) => setForm({...form, brief_id: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md">
                  <option value="">-- Choisir un brief --</option>
                  {briefs.map((b) => <option key={b.id} value={b.id}>{b.core_topic.slice(0, 60)}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Plateforme</label>
                <select required value={form.platform} onChange={(e) => setForm({...form, platform: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md">
                  {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date et heure</label>
                <input type="datetime-local" required value={form.scheduled_at}
                  onChange={(e) => setForm({...form, scheduled_at: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md" />
              </div>
              <div className="flex justify-end space-x-3">
                <button type="button" onClick={() => setShowForm(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm">Annuler</button>
                <button type="submit" className="px-4 py-2 bg-[var(--qs-green)] text-white rounded-md text-sm">Planifier</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
