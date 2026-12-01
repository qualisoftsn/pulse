'use client'
import { useState } from 'react'
import { fetchAPI } from '@/lib/api'
import { X, Calendar, Loader2 } from 'lucide-react'

const PLATFORMS = [
  { value: 'linkedin', label: 'LinkedIn', emoji: '💼' },
  { value: 'facebook', label: 'Facebook', emoji: '📘' },
  { value: 'instagram', label: 'Instagram', emoji: '📷' },
  { value: 'tiktok', label: 'TikTok', emoji: '🎵' },
  { value: 'youtube', label: 'YouTube', emoji: '▶️' },
  { value: 'whatsapp', label: 'WhatsApp', emoji: '💬' },
]

export default function PlanifierModal({ suggestion, briefId, onClose, onSuccess, toast }) {
  const [platform, setPlatform] = useState('linkedin')
  const [scheduledAt, setScheduledAt] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const endpoint = suggestion?.id ? '/api/scheduled/from-suggestion' : '/api/scheduled'
      const body = suggestion?.id
        ? { suggestion_id: suggestion.id, platform, scheduled_at: scheduledAt }
        : { brief_id: briefId, platform, scheduled_at: scheduledAt }

      await fetchAPI(endpoint, { method: 'POST', body: JSON.stringify(body) })
      if (toast) toast('Post planifié avec succès ✓', 'success')
      if (onSuccess) onSuccess()
      onClose()
    } catch (err) {
      if (toast) toast(err.message || 'Erreur', 'error')
    } finally {
      setLoading(false)
    }
  }

  const now = new Date()
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
  const minDate = now.toISOString().slice(0, 16)

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-bold text-gray-900">Planifier un post</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {suggestion && (
            <div className="bg-gray-50 rounded-lg p-3">
              <span className="text-xs font-semibold text-[var(--qs-navy)] uppercase">{suggestion.category}</span>
              <p className="text-sm font-medium text-gray-900 mt-1">{suggestion.title}</p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Plateforme</label>
            <div className="grid grid-cols-3 gap-2">
              {PLATFORMS.map((p) => (
                <button key={p.value} type="button"
                  onClick={() => setPlatform(p.value)}
                  className={`flex items-center justify-center space-x-1 p-2 rounded-lg border text-sm transition-colors ${
                    platform === p.value
                      ? 'border-[var(--qs-green)] bg-green-50 text-[var(--qs-green)]'
                      : 'border-gray-200 hover:bg-gray-50'
                  }`}>
                  <span>{p.emoji}</span>
                  <span>{p.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date et heure</label>
            <input type="datetime-local" required min={minDate} value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md" />
          </div>

          <div className="flex justify-end space-x-3 pt-2">
            <button type="button" onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-md text-sm hover:bg-gray-50">
              Annuler
            </button>
            <button type="submit" disabled={loading || !scheduledAt}
              className="flex items-center space-x-2 px-4 py-2 bg-[var(--qs-green)] text-white rounded-md text-sm hover:bg-[var(--qs-green-dark)] disabled:opacity-50">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calendar className="h-4 w-4" />}
              <span>{loading ? 'Planification...' : 'Planifier'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
