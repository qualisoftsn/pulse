'use client'
import { useState } from 'react'
import { fetchAPI } from '@/lib/api'
import { jsPDF } from 'jspdf'
import { Copy, Check, Calendar, FileText, Download, ThumbsUp, Archive, Loader2, ArrowLeft, Send } from 'lucide-react'
import Link from 'next/link'

export default function BriefDetail({ brief: initialBrief, onBack, onStatusChange, toast, showPlanifier }) {
  const [brief, setBrief] = useState(initialBrief)
  const [copied, setCopied] = useState('')
  const [updating, setUpdating] = useState('')
  const [exporting, setExporting] = useState('')

  const copyToClipboard = async (text, field) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(field)
      if (toast) toast('Copié ✓', 'success')
      setTimeout(() => setCopied(''), 2000)
    } catch (e) { if (toast) toast('Erreur de copie', 'error') }
  }

  const updateStatus = async (status) => {
    setUpdating(status)
    try {
      const r = await fetchAPI(`/api/briefs/${brief.id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      })
      setBrief(r.data)
      if (onStatusChange) onStatusChange(status)
      const labels = { approved: 'Brief approuvé ✓', published: 'Brief publié ✓', archived: 'Brief archivé ✓' }
      if (toast) toast(labels[status] || 'Statut mis à jour', 'success')
    } catch (e) {
      if (toast) toast(e.message || 'Erreur', 'error')
    } finally {
      setUpdating('')
    }
  }

  const exportMarkdown = () => {
    setExporting('md')
    const md = `# Brief - ${brief.core_topic}\n\nIntervenant: ${brief.speaker}\n\n## YouTube\n${brief.youtube_title}\n\n${brief.youtube_description}\n\n## Script\n${brief.junior_shooting_script}\n\n## TikTok\n${brief.tiktok_reels_hook}\n\n## LinkedIn\n${brief.linkedin_ceo_post}`
    const blob = new Blob([md], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `brief_${brief.id.slice(0,8)}.md`
    a.click()
    setExporting('')
    if (toast) toast('Export Markdown ✓', 'success')
  }

  const exportPDF = () => {
    setExporting('pdf')
    const doc = new jsPDF()
    doc.setFontSize(16)
    doc.text('BRIEF QUALISOFT PULSE', 15, 20)
    doc.setFontSize(12)
    doc.text(brief.core_topic || '', 15, 30)
    doc.setFontSize(10)
    doc.text(`Intervenant: ${brief.speaker || ''}`, 15, 40)
    doc.text(`Statut: ${brief.status}`, 15, 50)
    doc.save(`brief_${brief.id.slice(0,8)}.pdf`)
    setExporting('')
    if (toast) toast('Export PDF ✓', 'success')
  }

  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-800',
    draft: 'bg-gray-100 text-gray-800',
    approved: 'bg-green-100 text-green-800',
    published: 'bg-blue-100 text-blue-800',
    archived: 'bg-orange-100 text-orange-800',
    failed: 'bg-red-100 text-red-800',
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <Link href="/dashboard" className="flex items-center space-x-2 text-[var(--qs-navy)] hover:underline">
          <ArrowLeft className="h-4 w-4" /><span>Retour au dashboard</span>
        </Link>
        <div className="flex space-x-2">
          <button onClick={exportMarkdown} disabled={exporting === 'md'}
            className="flex items-center space-x-1 px-3 py-2 bg-gray-100 rounded-md text-sm hover:bg-gray-200 disabled:opacity-50">
            {exporting === 'md' ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
            <span>Markdown</span>
          </button>
          <button onClick={exportPDF} disabled={exporting === 'pdf'}
            className="flex items-center space-x-1 px-3 py-2 bg-gray-100 rounded-md text-sm hover:bg-gray-200 disabled:opacity-50">
            {exporting === 'pdf' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            <span>PDF</span>
          <button onClick={showPlanifier} className="flex items-center space-x-1 px-3 py-2 bg-[var(--qs-navy)] text-white rounded-md text-sm hover:bg-[var(--qs-navy-light)]">
            <Calendar className="h-4 w-4" />
            <span>Planifier</span>
          </button>
          </button>
          <button onClick={showPlanifier} className="flex items-center space-x-1 px-3 py-2 bg-[var(--qs-navy)] text-white rounded-md text-sm hover:bg-[var(--qs-navy-light)]">
            <Calendar className="h-4 w-4" />
            <span>Planifier</span>
          </button>
        </div>
      </div>

      <div className="qs-card mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[brief.status] || 'bg-gray-100'}`}>
            {brief.status || 'draft'}
          </span>
          <span className="text-xs text-gray-500">{new Date(brief.created_at).toLocaleString('fr-FR')}</span>
        </div>
        <h1 className="text-2xl font-bold text-[var(--qs-navy)]">{brief.core_topic || 'Sans titre'}</h1>
        <p className="text-sm text-gray-600 mt-1">Intervenant : {brief.speaker || 'Non spécifié'}</p>
      </div>

      <div className="qs-card mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-[var(--qs-navy)]">📺 YouTube</h2>
          <button onClick={() => copyToClipboard(`${brief.youtube_title || ''}\n\n${brief.youtube_description || ''}`, 'yt')}
            className="flex items-center space-x-1 text-xs px-2 py-1 bg-gray-100 rounded hover:bg-gray-200">
            {copied === 'yt' ? <><Check className="h-3 w-3" /><span>Copié</span></> : <><Copy className="h-3 w-3" /><span>Copier</span></>}
          </button>
        </div>
        <p className="text-base font-medium text-gray-900">{brief.youtube_title || 'N/A'}</p>
        <p className="text-sm text-gray-700 mt-2 whitespace-pre-wrap">{brief.youtube_description || 'N/A'}</p>
      </div>

      <div className="qs-card mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-[var(--qs-navy)]">🎬 Script Junior</h2>
          <button onClick={() => copyToClipboard(brief.junior_shooting_script || '', 'script')}
            className="flex items-center space-x-1 text-xs px-2 py-1 bg-gray-100 rounded hover:bg-gray-200">
            {copied === 'script' ? <><Check className="h-3 w-3" /><span>Copié</span></> : <><Copy className="h-3 w-3" /><span>Copier</span></>}
          </button>
        </div>
        <div className="bg-gray-50 rounded-lg p-4 font-mono text-sm whitespace-pre-wrap">{brief.junior_shooting_script || 'N/A'}</div>
      </div>

      <div className="qs-card mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-[var(--qs-navy)]">🎣 TikTok/Reels</h2>
          <button onClick={() => copyToClipboard(brief.tiktok_reels_hook || '', 'tiktok')}
            className="flex items-center space-x-1 text-xs px-2 py-1 bg-gray-100 rounded hover:bg-gray-200">
            {copied === 'tiktok' ? <><Check className="h-3 w-3" /><span>Copié</span></> : <><Copy className="h-3 w-3" /><span>Copier</span></>}
          </button>
        </div>
        <p className="text-base font-medium">{brief.tiktok_reels_hook || 'N/A'}</p>
      </div>

      <div className="qs-card mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-[var(--qs-navy)]">💼 LinkedIn</h2>
          <button onClick={() => copyToClipboard(brief.linkedin_ceo_post || '', 'linkedin')}
            className="flex items-center space-x-1 text-xs px-2 py-1 bg-gray-100 rounded hover:bg-gray-200">
            {copied === 'linkedin' ? <><Check className="h-3 w-3" /><span>Copié</span></> : <><Copy className="h-3 w-3" /><span>Copier</span></>}
          </button>
        </div>
        <p className="text-sm text-gray-700 whitespace-pre-wrap">{brief.linkedin_ceo_post || 'N/A'}</p>
      </div>

      {/* BOUTONS D'ACTION - TRÈS VISIBLES */}
      <div className="qs-card mb-6 border-2 border-[var(--qs-navy)] bg-gradient-to-r from-blue-50 to-green-50">
        <h2 className="text-lg font-bold text-[var(--qs-navy)] mb-4">⚡ Actions sur le brief</h2>
        <div className="flex flex-wrap gap-3">
          <button onClick={() => updateStatus('approved')}
            disabled={updating !== '' || brief.status === 'approved'}
            className="flex items-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-md transition-all">
            {updating === 'approved' ? <Loader2 className="h-5 w-5 animate-spin" /> : <ThumbsUp className="h-5 w-5" />}
            <span className="text-base">{brief.status === 'approved' ? 'Approuvé ✓' : 'Approuver'}</span>
          </button>

          <button onClick={() => updateStatus('published')}
            disabled={updating !== '' || brief.status === 'published'}
            className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-md transition-all">
            {updating === 'published' ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
            <span className="text-base">{brief.status === 'published' ? 'Publié ✓' : 'Publier'}</span>
          </button>

          <button onClick={() => updateStatus('archived')}
            disabled={updating !== '' || brief.status === 'archived'}
            className="flex items-center space-x-2 px-6 py-3 bg-gray-700 text-white rounded-lg font-semibold hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed shadow-md transition-all">
            {updating === 'archived' ? <Loader2 className="h-5 w-5 animate-spin" /> : <Archive className="h-5 w-5" />}
            <span className="text-base">{brief.status === 'archived' ? 'Archivé ✓' : 'Archiver'}</span>
          </button>
        </div>
        {updating && <p className="text-sm text-gray-600 mt-3 italic">Mise à jour en cours...</p>}
      </div>
    </div>
  )
}
