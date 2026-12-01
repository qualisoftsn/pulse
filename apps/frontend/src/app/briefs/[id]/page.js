'use client'
import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '@/context/AuthContext'
import { fetchAPI } from '@/lib/api'
import { useRouter, useParams } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import BriefDetail from '@/components/BriefDetail'
import Toast from '@/components/Toast'
import PlanifierModal from '@/components/PlanifierModal'

export default function BriefPage() {
  const { user, token, loading: authLoading } = useAuth()
  const router = useRouter()
  const params = useParams()
  const [brief, setBrief] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState({ message: '', type: 'info' })
  const [showPlanifier, setShowPlanifier] = useState(false)

  useEffect(() => {
    if (!authLoading && !token) router.push('/login')
  }, [token, authLoading, router])

  useEffect(() => {
    if (token && params?.id) loadBrief()
  }, [token, params?.id])

  const loadBrief = async () => {
    try {
      const r = await fetchAPI(`/api/briefs/${params.id}`)
      setBrief(r.data)
    } catch (e) {
      setError(e.message || 'Brief non trouvé')
    } finally {
      setLoading(false)
    }
  }

  const showToast = useCallback((message, type) => {
    setToast({ message, type })
  }, [])

  if (authLoading || !user || loading) {
    return <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-[var(--qs-green)]" />
    </div>
  }

  if (error || !brief) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || 'Brief non trouvé'}</p>
          <button onClick={() => router.push('/dashboard')} className="qs-btn-primary">
            Retour au dashboard
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'info' })} />
      <BriefDetail
        brief={brief}
        onBack={() => router.push('/dashboard')}
        onStatusChange={(s) => setBrief({...brief, status: s})}
        toast={showToast}
        showPlanifier={() => setShowPlanifier(true)}
      />
      {showPlanifier && (
        <PlanifierModal
          briefId={brief.id}
          onClose={() => setShowPlanifier(false)}
          onSuccess={() => { loadBrief(); showToast('Post planifié ✓', 'success'); }}
          toast={showToast}
        />
      )}
    </>
  )
}
