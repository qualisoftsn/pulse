'use client'
import { useState } from 'react'
import { X, Copy, ExternalLink, CheckCircle2, Loader2, Zap } from 'lucide-react'
import { fetchAPI } from '@/lib/api'

const PLATFORM_LINKS = {
  linkedin:  { name: 'LinkedIn',  url: 'https://www.linkedin.com/feed/',          color: '#0A66C2' },
  facebook:  { name: 'Facebook',  url: 'https://www.facebook.com/',              color: '#1877F2' },
  instagram: { name: 'Instagram', url: 'https://www.instagram.com/',             color: '#E4405F' },
  tiktok:    { name: 'TikTok',    url: 'https://www.tiktok.com/upload',          color: '#000000' },
  youtube:   { name: 'YouTube',   url: 'https://studio.youtube.com/',            color: '#FF0000' },
  whatsapp:  { name: 'WhatsApp',  url: 'https://web.whatsapp.com/',              color: '#25D366' },
}

const CONTENT_MAP = {
  linkedin:  'linkedin_ceo_post',
  facebook:  'facebook_post',
  instagram: 'instagram_caption',
  tiktok:    'tiktok_reels_hook',
  youtube:   'youtube_description',
  whatsapp:  'linkedin_ceo_post',
}

export default function PublishModal({ post, onClose, onPublished, toast }) {
  const [publishingUrl, setPublishingUrl] = useState('')
  const [notes, setNotes] = useState('')
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(false)
  const [mode, setMode] = useState('manual')

  if (!post) return null

  const platform = PLATFORM_LINKS[post.platform] || { name: post.platform, url: '#', color: '#333' }
  const contentKey = CONTENT_MAP[post.platform] || 'core_topic'
  const content = post[contentKey] || post.core_topic || post.youtube_title || ''
  const isLinkedIn = post.platform === 'linkedin'

  const copyContent = async () => {
    try {
      await navigator.clipboard.writeText(content)
      setCopied(true)
      toast && toast('Contenu copie', 'success')
      setTimeout(() => setCopied(false), 2000)
    } catch (e) { toast && toast('Copie impossible', 'error') }
  }

  const openPlatform = () => window.open(platform.url, '_blank', 'noopener,noreferrer')

  const confirmPublish = async () => {
    setLoading(true)
    try {
      if (mode === 'auto' && isLinkedIn) {
        await fetchAPI(`/api/scheduled/${post.id}/publish-queue`, { method: 'POST' })
        toast && toast('Publication LinkedIn envoyee', 'success')
      } else {
        await fetchAPI(`/api/scheduled/${post.id}/publish`, {
          method: 'POST',
          body: JSON.stringify({ published_url: publishingUrl, notes }),
        })
        toast && toast(`${platform.name} publie avec succes`, 'success')
      }
      onPublished && onPublished(post.id)
      onClose()
    } catch (e) { toast && toast(e.message || 'Erreur', 'error') }
    finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div className="flex items-center gap-3">
            <span className="h-3 w-3 rounded-full" style={{ background: platform.color }}></span>
            <h2 className="text-lg font-bold text-[var(--qs-navy)]">Publication {platform.name}</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><X className="h-5 w-5" /></button>
        </div>

        <div className="px-6 py-5 space-y-5">
          {isLinkedIn && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm font-semibold text-blue-900 mb-2">Mode de publication</p>
              <div className="flex gap-3">
                <button onClick={() => setMode('manual')}
                  className={`flex-1 px-3 py-2 rounded-md text-sm font-medium border ${mode === 'manual' ? 'bg-white border-blue-500 text-blue-700' : 'bg-blue-50 border-blue-200 text-blue-600'}`}>
                  📋 Copier-coller
                </button>
                <button onClick={() => setMode('auto')}
                  className={`flex-1 px-3 py-2 rounded-md text-sm font-medium border flex items-center justify-center gap-1 ${mode === 'auto' ? 'bg-white border-blue-500 text-blue-700' : 'bg-blue-50 border-blue-200 text-blue-600'}`}>
                  <Zap className="h-3 w-3" /> Auto LinkedIn
                </button>
              </div>
              {mode === 'auto' && <p className="text-xs text-blue-600 mt-2">⚡ Publication via API LinkedIn (connexion requise)</p>}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-gray-500 uppercase">Contenu</label>
              <button onClick={copyContent} className="flex items-center gap-1 text-xs px-3 py-1 rounded-md text-white font-medium" style={{ background: copied ? '#16a34a' : '#0e2a47' }}>
                {copied ? <CheckCircle2 className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copied ? 'Copie !' : 'Copier'}
              </button>
            </div>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-sm text-gray-800 whitespace-pre-wrap max-h-60 overflow-y-auto">
              {content || <span className="text-gray-400">Aucun contenu</span>}
            </div>
          </div>

          {mode === 'manual' && (
            <>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase block mb-2">Ouvrir {platform.name}</label>
                <button onClick={openPlatform} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-white font-semibold" style={{ background: platform.color }}>
                  <ExternalLink className="h-4 w-4" /> Ouvrir {platform.name}
                </button>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase block mb-2">Lien de publication (optionnel)</label>
                <input type="url" value={publishingUrl} onChange={(e) => setPublishingUrl(e.target.value)}
                  placeholder={`https://${platform.name.toLowerCase()}.com/posts/...`}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase block mb-2">Notes</label>
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" />
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t bg-gray-50 rounded-b-xl">
          <button onClick={onClose} disabled={loading} className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md">Annuler</button>
          <button onClick={confirmPublish} disabled={loading}
            className="px-5 py-2 text-sm font-semibold text-white rounded-md flex items-center gap-2 disabled:opacity-50"
            style={{ background: '#0e2a47' }}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            {loading ? 'Envoi...' : (mode === 'auto' ? 'Publier automatiquement' : 'Confirmer')}
          </button>
        </div>
      </div>
    </div>
  )
}
