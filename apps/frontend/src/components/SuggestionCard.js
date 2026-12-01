'use client'
import { useState } from 'react'
import { fetchAPI } from '@/lib/api'
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import PlanifierModal from './PlanifierModal'

export default function SuggestionCard({ suggestion, onGenerated, toast }) {
  const [status, setStatus] = useState('idle')
  const [showPlanifier, setShowPlanifier] = useState(false)

  const handleGenerate = async () => {
    if (status === 'generating') return
    setStatus('generating')
    try {
      const core_topic = `${suggestion.category} : ${suggestion.title}. ${suggestion.description}`
      const speaker = 'Abdoulaye THIONGANE, CEO Qualisoft'
      await fetchAPI('/api/briefs/generate', {
        method: 'POST',
        body: JSON.stringify({ core_topic, speaker }),
      })
      setStatus('done')
      if (toast) toast('Brief envoyé à Qwen. Génération en cours...', 'success')
      if (onGenerated) onGenerated()
    } catch (err) {
      setStatus('error')
      if (toast) toast(err.message || 'Erreur', 'error')
      setTimeout(() => setStatus('idle'), 3000)
    }
  }

  return (
    <>
      <div className="border border-gray-200 rounded-lg p-3">
        <span className="text-xs font-semibold text-[var(--qs-navy)] uppercase">{suggestion.category}</span>
        <h3 className="font-medium text-gray-900 text-sm mt-1">{suggestion.title}</h3>
        <p className="text-xs text-gray-500 mt-1 line-clamp-2">{suggestion.description}</p>
        <div className="flex space-x-2 mt-3">
          <button onClick={handleGenerate} disabled={status === 'generating'}
            className={`text-xs text-white px-3 py-1.5 rounded flex items-center space-x-1 transition-colors ${
              status === 'done' ? 'bg-green-600' :
              status === 'error' ? 'bg-red-600' :
              'bg-[var(--qs-green)] hover:bg-[var(--qs-green-dark)] disabled:opacity-60'
            }`}>
            {status === 'generating' ? <><Loader2 className="h-3 w-3 animate-spin" /><span>Génération...</span></> :
             status === 'done' ? <><CheckCircle2 className="h-3 w-3" /><span>Généré</span></> :
             status === 'error' ? <><AlertCircle className="h-3 w-3" /><span>Réessayer</span></> :
             <span>Générer</span>}
          </button>
          <button onClick={() => setShowPlanifier(true)}
            className="text-xs bg-[var(--qs-navy)] text-white px-3 py-1.5 rounded hover:bg-[var(--qs-navy-light)]">
            Planifier
          </button>
        </div>
      </div>

      {showPlanifier && (
        <PlanifierModal
          suggestion={suggestion}
          onClose={() => setShowPlanifier(false)}
          onSuccess={onGenerated}
          toast={toast}
        />
      )}
    </>
  )
}
