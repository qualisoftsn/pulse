'use client'
import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { fetchAPI } from '@/lib/api'
import { useRouter } from 'next/navigation'
import { Loader2, Trash2, Send, ExternalLink, Plus, ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react'
import PublishModal from '@/components/PublishModal'
import Toast from '@/components/Toast'

const PLATFORM_EMOJI = {
  linkedin: '💼', facebook: '📘', instagram: '📸', tiktok: '🎵', youtube: '▶️', whatsapp: '💬',
}
const PLATFORM_COLOR = {
  linkedin: '#0A66C2', facebook: '#1877F2', instagram: '#E4405F', tiktok: '#111111', youtube: '#FF0000', whatsapp: '#25D366',
}
const DAYS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']

function startOfWeek(ref) {
  const x = new Date(ref)
  x.setDate(x.getDate() - x.getDay())
  x.setHours(0, 0, 0, 0)
  return x
}
function sameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

export default function CalendrierPage() {
  const { token, loading: authLoading } = useAuth()
  const router = useRouter()
  const [posts, setPosts] = useState([])
  const [briefs, setBriefs] = useState([])
  const [loading, setLoading] = useState(true)
  const [weekOffset, setWeekOffset] = useState(0)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ brief_id: '', platform: 'linkedin', scheduled_at: '' })
  const [publishingPost, setPublishingPost] = useState(null)
  const [toast, setToast] = useState({ message: '', type: 'info' })

  const showToast = (message, type = 'info') => setToast({ message, type })

  useEffect(() => {
    if (!authLoading && !token) router.push('/login')
  }, [token, authLoading, router])

  useEffect(() => { if (token) loadScheduled() }, [token])

  const loadScheduled = async () => {
    try {
      const [s, b] = await Promise.all([
        fetchAPI('/api/scheduled'),
        fetchAPI('/api/briefs?status=draft'),
      ])
      setPosts(s.data || [])
      setBriefs(b.data || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await fetchAPI('/api/scheduled', {
        method: 'POST',
        body: JSON.stringify({ ...form, scheduled_at: new Date(form.scheduled_at).toISOString() }),
      })
      showToast('Publication planifiée', 'success')
      setShowForm(false)
      setForm({ brief_id: '', platform: 'linkedin', scheduled_at: '' })
      loadScheduled()
    } catch (err) { showToast(err.message || 'Erreur', 'error') }
    finally { setSaving(false) }
  }

  const handleDelete = async (id) => {
    if (!confirm('Supprimer ce post planifié ?')) return
    try {
      await fetchAPI(`/api/scheduled/${id}`, { method: 'DELETE' })
      showToast('Post supprimé', 'success')
      loadScheduled()
    } catch (e) { showToast(e.message || 'Erreur', 'error') }
  }

  const handlePublished = (postId) => {
    setPosts(prev => prev.map(p => p.id === postId ? { ...p, status: 'published', published_at: new Date().toISOString() } : p))
    loadScheduled()
  }

  const weekStart = startOfWeek(new Date(Date.now() + weekOffset * 7 * 86400000))
  const weekDays = DAYS.map((label, i) => {
    const d = new Date(weekStart)
    d.setDate(weekStart.getDate() + i)
    return { label, date: d }
  })

  if (authLoading || loading) {
    return <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-[var(--qs-green)]" />
    </div>
  }

  return (
    <>
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'info' })} />

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* En-tête */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--qs-navy)] flex items-center gap-2">
              <CalendarDays className="h-6 w-6" /> Calendrier Éditorial
            </h1>
            <p className="text-xs text-gray-500 mt-1">Calendrier &gt; Vue hebdomadaire</p>
          </div>
          <button onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white rounded-md"
            style={{ background: '#0e2a47' }}>
            <Plus className="h-4 w-4" /> Planifier
          </button>
        </div>

        {/* Navigation semaine */}
        <div className="qs-card p-3 mb-4 flex items-center justify-between">
          <button onClick={() => setWeekOffset(o => o - 1)} className="p-2 rounded-md hover:bg-gray-100 text-[var(--qs-navy)]">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="text-sm font-semibold text-[var(--qs-navy)] text-center">
            Semaine du {weekStart.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
          </div>
          <div className="flex items-center gap-1">
            {weekOffset !== 0 && (
              <button onClick={() => setWeekOffset(0)}
                className="text-xs px-3 py-1.5 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-50">
                Aujourd&apos;hui
              </button>
            )}
            <button onClick={() => setWeekOffset(o => o + 1)} className="p-2 rounded-md hover:bg-gray-100 text-[var(--qs-navy)]">
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Grille 7 jours */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {weekDays.map(({ label, date }) => {
            const dayPosts = posts.filter(p => sameDay(new Date(p.scheduled_at), date))
            const isToday = sameDay(date, new Date())
            return (
              <div key={label + date.toISOString()} className={`qs-card overflow-hidden ${isToday ? 'ring-2 ring-[var(--qs-green)]' : ''}`}>
                <div className="px-3 py-2 text-xs font-bold uppercase tracking-wide"
                  style={{ background: isToday ? '#0e2a47' : '#eef3f9', color: isToday ? '#ffffff' : '#0e2a47' }}>
                  {label} <span className="font-normal opacity-70">{date.getDate()}/{date.getMonth() + 1}</span>
                </div>
                <div className="p-2 space-y-2 min-h-[130px] bg-[#f8fafc]">
                  {dayPosts.length === 0 && <p className="text-xs text-gray-400 text-center py-6">—</p>}
                  {dayPosts.map(p => (
                    <div key={p.id} className={`rounded-lg border p-2 ${p.status === 'published' ? 'bg-green-50 border-green-300' : 'bg-white border-gray-200'}`}>
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="text-base">{PLATFORM_EMOJI[p.platform] || '📱'}</span>
                        <span className="text-[11px] font-semibold capitalize" style={{ color: PLATFORM_COLOR[p.platform] || '#333' }}>
                          {p.platform}
                        </span>
                        <span className="ml-auto text-[10px] text-gray-500">
                          {new Date(p.scheduled_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-xs text-gray-800 font-medium leading-snug mb-1.5" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {p.youtube_title || p.core_topic}
                      </p>
                      {p.status === 'published' ? (
                        <div className="flex items-center justify-between">
                          {p.published_url ? (
                            <a href={p.published_url} target="_blank" rel="noopener noreferrer"
                              className="flex items-center gap-1 text-[11px] font-semibold text-green-700 hover:underline">
                              <ExternalLink className="h-3 w-3" /> Voir la publication
                            </a>
                          ) : (
                            <span className="text-[11px] font-semibold text-green-700">✓ Publié</span>
                          )}
                          <button onClick={() => handleDelete(p.id)} className="text-red-400 hover:text-red-600">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between">
                          <button onClick={() => setPublishingPost(p)}
                            className="flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-white rounded"
                            style={{ background: '#0e2a47' }}>
                            <Send className="h-3 w-3" /> Publier
                          </button>
                          <button onClick={() => handleDelete(p.id)} className="text-red-400 hover:text-red-600">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        {/* Statistiques */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
          <div className="qs-card p-4">
            <p className="text-xs text-gray-500 uppercase">Planifiées</p>
            <p className="text-2xl font-bold text-[var(--qs-navy)]">{posts.filter(p => p.status === 'scheduled').length}</p>
          </div>
          <div className="qs-card p-4">
            <p className="text-xs text-gray-500 uppercase">Publiées</p>
            <p className="text-2xl font-bold text-green-600">{posts.filter(p => p.status === 'published').length}</p>
          </div>
          <div className="qs-card p-4">
            <p className="text-xs text-gray-500 uppercase">Cette semaine</p>
            <p className="text-2xl font-bold text-[var(--qs-navy)]">
              {posts.filter(p => { const d = new Date(p.scheduled_at); return d >= weekStart && d < new Date(weekStart.getTime() + 7 * 86400000) }).length}
            </p>
          </div>
          <div className="qs-card p-4">
            <p className="text-xs text-gray-500 uppercase">Total</p>
            <p className="text-2xl font-bold text-[var(--qs-navy)]">{posts.length}</p>
          </div>
        </div>
      </div>

      {/* Modal de planification */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[200] p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-[var(--qs-navy)] mb-4">Planifier une publication</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase block mb-1">Brief</label>
                <select required value={form.brief_id} onChange={e => setForm({ ...form, brief_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm">
                  <option value="">— Choisir un brief —</option>
                  {briefs.map(b => <option key={b.id} value={b.id}>{(b.core_topic || '').slice(0, 60)}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase block mb-1">Plateforme</label>
                <select value={form.platform} onChange={e => setForm({ ...form, platform: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm">
                  {Object.keys(PLATFORM_EMOJI).map(k => <option key={k} value={k}>{PLATFORM_EMOJI[k]} {k}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase block mb-1">Date & heure</label>
                <input type="datetime-local" required value={form.scheduled_at}
                  onChange={e => setForm({ ...form, scheduled_at: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)}
                  className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md">Annuler</button>
                <button type="submit" disabled={saving || !form.brief_id || !form.scheduled_at}
                  className="px-4 py-2 text-sm font-semibold text-white rounded-md disabled:opacity-50"
                  style={{ background: '#0e2a47' }}>
                  {saving ? 'Enregistrement...' : 'Planifier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de publication */}
      {publishingPost && (
        <PublishModal post={publishingPost} onClose={() => setPublishingPost(null)} onPublished={handlePublished} toast={showToast} />
      )}
    </>
  )
}
