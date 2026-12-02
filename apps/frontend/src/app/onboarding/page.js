'use client'
import { useState, useEffect } from 'react'
import { Loader2, ShieldCheck, Users, Plus, Pencil, Trash2, Play, KeyRound, LogOut, CheckCircle2, AlertTriangle, X } from 'lucide-react'
import Toast from '@/components/Toast'

const API = process.env.NEXT_PUBLIC_API_URL || 'https://pulse.qualisoft.sn'
const PLANS = ['starter', 'business', 'enterprise', 'agency']
const INDUSTRIES = ['education', 'sante', 'logistique', 'commerce', 'tech', 'autre']

const emptyForm = {
  nom: '', slug: '', industry: 'education', email_admin: '',
  first_name: '', last_name: '', phone: '', plan: 'starter', password_temp: 'Pulse@2026!',
}

export default function OnboardingPage() {
  const [token, setToken] = useState(null)
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    const t = localStorage.getItem('pulse_master_token')
    const u = localStorage.getItem('pulse_master_user')
    if (t && u) { setToken(t); setUser(JSON.parse(u)) }
    setChecking(false)
  }, [])

  if (checking) {
    return <div className="min-h-screen flex items-center justify-center" style={{ background: '#e8eef5' }}>
      <Loader2 className="h-8 w-8 animate-spin" style={{ color: '#22c55e' }} />
    </div>
  }

  return (
    <div className="min-h-screen" style={{ background: '#e8eef5' }}>
      {token ? <AdminView token={token} user={user} onLogout={() => {
        localStorage.removeItem('pulse_master_token')
        localStorage.removeItem('pulse_master_user')
        setToken(null); setUser(null)
      }} /> : <LoginView onSuccess={(t, u) => { setToken(t); setUser(u) }} />}
    </div>
  )
}

/* ─────────── LOGIN MASTER ─────────── */
function LoginView({ onSuccess }) {
  const [email, setEmail] = useState('admin@qualisoft.sn')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      const r = await fetch(`${API}/api/onboarding/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const d = await r.json()
      if (!d.success) throw new Error(d.message || 'Connexion refusée')
      localStorage.setItem('pulse_master_token', d.data.token)
      localStorage.setItem('pulse_master_user', JSON.stringify(d.data.user))
      onSuccess(d.data.token, d.data.user)
    } catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8">
        <div className="text-center mb-6">
          <span className="inline-flex h-14 w-14 rounded-full items-center justify-center mb-3" style={{ background: '#0e2a47' }}>
            <ShieldCheck className="h-7 w-7 text-white" />
          </span>
          <h1 className="text-2xl font-extrabold" style={{ color: '#0e2a47' }}>Onboarding Qualisoft</h1>
          <p className="text-sm text-gray-500 mt-1">Accès réservé à l&apos;administrateur MASTER</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">{error}</div>}
          <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" placeholder="Email administrateur" />
          <input type="password" required value={password} onChange={e => setPassword(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" placeholder="Mot de passe master" />
          <button type="submit" disabled={loading}
            className="w-full py-2.5 rounded-md text-white font-semibold text-sm disabled:opacity-50"
            style={{ background: '#0e2a47' }}>
            {loading ? 'Vérification...' : 'Se connecter'}
          </button>
        </form>
      </div>
    </div>
  )
}

/* ─────────── ADMIN ONBOARDING ─────────── */
function AdminView({ token, user, onLogout }) {
  const [pmeList, setPmeList] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editIndex, setEditIndex] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [report, setReport] = useState(null)
  const [showPwd, setShowPwd] = useState(false)
  const [toast, setToast] = useState({ message: '', type: 'info' })

  const showToast = (message, type = 'info') => setToast({ message, type })
  const authHeaders = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }

  const load = async () => {
    try {
      const r = await fetch(`${API}/api/onboarding/pme`, { headers: authHeaders })
      const d = await r.json()
      if (d.success) setPmeList(d.data || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

  const savePme = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = { ...form, slug: form.slug || slugify(form.nom) }
      const r = await fetch(
        editIndex !== null ? `${API}/api/onboarding/pme/${editIndex}` : `${API}/api/onboarding/pme`,
        { method: editIndex !== null ? 'PUT' : 'POST', headers: authHeaders, body: JSON.stringify(payload) }
      )
      const d = await r.json()
      if (!d.success) throw new Error(d.message)
      
      // Si c'est un ajout (pas une modif), créer aussi en base automatiquement
      if (editIndex === null) {
        try {
          const gen = await fetch(`${API}/api/onboarding/generate`, { method: 'POST', headers: authHeaders })
          const genData = await gen.json()
          if (genData.success && genData.data.created.includes(payload.slug)) {
            showToast(`PME ajoutée et créée en base (${payload.slug})`, 'success')
          } else {
            showToast('PME ajoutée au fichier', 'success')
          }
        } catch (genErr) {
          showToast('PME ajoutée au fichier (génération auto échouée)', 'info')
        }
      } else {
        showToast('PME modifiée', 'success')
      }
      
      setForm(emptyForm); setEditIndex(null); load()
    } catch (err) { showToast(err.message, 'error') }
    finally { setSaving(false) }
  }

  const editPme = (pme, idx) => { setForm(pme); setEditIndex(idx) }

  const deletePme = async (idx, slug) => {
    if (!confirm(`Retirer ${slug} du fichier d&apos;onboarding ?`)) return
    try {
      const r = await fetch(`${API}/api/onboarding/pme/${idx}`, { method: 'DELETE', headers: authHeaders })
      const d = await r.json()
      if (!d.success) throw new Error(d.message)
      showToast('PME retirée', 'success'); load()
    } catch (e) { showToast(e.message, 'error') }
  }

  const generate = async () => {
    if (!confirm('Onboarder toutes les PMEs du fichier en base de données ?')) return
    setGenerating(true)
    try {
      const r = await fetch(`${API}/api/onboarding/generate`, { method: 'POST', headers: authHeaders })
      const d = await r.json()
      if (!d.success) throw new Error(d.message)
      setReport(d.data)
      showToast('Onboarding exécuté', 'success')
    } catch (e) { showToast(e.message, 'error') }
    finally { setGenerating(false) }
  }

  return (
    <>
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'info' })} />

      {/* Header */}
      <header className="sticky top-0 z-40 shadow-md" style={{ background: '#0e2a47' }}>
        <div className="max-w-[1400px] mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-8 w-8 rounded-full flex items-center justify-center font-extrabold text-sm" style={{ background: '#22c55e', color: '#fff' }}>QS</span>
            <span className="text-white font-extrabold tracking-widest">ONBOARDING</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-white text-sm font-semibold hidden md:block">{user.firstName} {user.lastName?.toUpperCase()}</span>
            <button onClick={() => setShowPwd(true)} className="text-xs text-white/80 hover:text-white flex items-center gap-1 border border-white/20 rounded px-2 py-1">
              <KeyRound className="h-3.5 w-3.5" /> Mot de passe
            </button>
            <button onClick={onLogout} className="text-xs text-white/80 hover:text-white flex items-center gap-1 border border-white/20 rounded px-2 py-1">
              <LogOut className="h-3.5 w-3.5" /> Quitter
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-[1400px] mx-auto px-4 py-8 space-y-6">

        {/* Formulaire PME */}
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-lg font-bold mb-4 flex items-center gap-2" style={{ color: '#0e2a47' }}>
            <Users className="h-5 w-5" /> {editIndex !== null ? 'Modifier la PME' : 'Nouvelle PME cliente'}
          </h2>
          <form onSubmit={savePme} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input required placeholder="Nom de l'établissement *" value={form.nom}
              onChange={e => setForm({ ...form, nom: e.target.value, slug: form.slug || slugify(e.target.value) })}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm" />
            <input placeholder="slug (auto)" value={form.slug}
              onChange={e => setForm({ ...form, slug: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm" />
            <select value={form.industry} onChange={e => setForm({ ...form, industry: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm">
              {INDUSTRIES.map(i => <option key={i} value={i}>{i}</option>)}
            </select>
            <input required type="email" placeholder="Email admin *" value={form.email_admin}
              onChange={e => setForm({ ...form, email_admin: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm" />
            <input placeholder="Prénom" value={form.first_name}
              onChange={e => setForm({ ...form, first_name: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm" />
            <input placeholder="Nom" value={form.last_name}
              onChange={e => setForm({ ...form, last_name: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm" />
            <input placeholder="Téléphone (+221...)" value={form.phone}
              onChange={e => setForm({ ...form, phone: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm" />
            <select value={form.plan} onChange={e => setForm({ ...form, plan: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm">
              {PLANS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
            <input placeholder="Mot de passe temporaire" value={form.password_temp}
              onChange={e => setForm({ ...form, password_temp: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm" />
            <div className="md:col-span-3 flex gap-3">
              <button type="submit" disabled={saving}
                className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white rounded-md disabled:opacity-50"
                style={{ background: '#0e2a47' }}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                {editIndex !== null ? 'Enregistrer les modifications' : 'Ajouter au fichier'}
              </button>
              {editIndex !== null && (
                <button type="button" onClick={() => { setForm(emptyForm); setEditIndex(null) }}
                  className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-md">Annuler</button>
              )}
            </div>
          </form>
        </div>

        {/* Liste des PMEs */}
        <div className="bg-white rounded-xl shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold" style={{ color: '#0e2a47' }}>
              Fichier d&apos;onboarding <span className="text-sm font-normal text-gray-500">({pmeList.length} PME)</span>
            </h2>
            <button onClick={generate} disabled={generating || pmeList.length === 0}
              className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white rounded-md disabled:opacity-50"
              style={{ background: '#22c55e' }}>
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              Générer &amp; Onboarder
            </button>
          </div>

          {loading ? <p className="text-sm text-gray-500">Chargement...</p> : pmeList.length === 0 ? (
            <p className="text-sm text-gray-500">Aucune PME en préparation — ajoutez-en une ci-dessus.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase text-gray-500 border-b">
                    <th className="py-2 pr-2">Nom</th><th className="py-2 pr-2">Slug</th>
                    <th className="py-2 pr-2">Plan</th><th className="py-2 pr-2">Email</th>
                    <th className="py-2 pr-2">Secteur</th><th className="py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pmeList.map((pme, idx) => (
                    <tr key={idx} className="border-b last:border-b-0 hover:bg-gray-50">
                      <td className="py-2 pr-2 font-medium text-gray-900">{pme.nom}</td>
                      <td className="py-2 pr-2 text-gray-600">{pme.slug}</td>
                      <td className="py-2 pr-2"><span className="px-2 py-0.5 rounded-full text-xs font-semibold capitalize" style={{ background: '#e8eef5', color: '#0e2a47' }}>{pme.plan}</span></td>
                      <td className="py-2 pr-2 text-gray-600">{pme.email_admin}</td>
                      <td className="py-2 pr-2 text-gray-600 capitalize">{pme.industry}</td>
                      <td className="py-2">
                        <div className="flex gap-2">
                          <button onClick={() => editPme(pme, idx)} className="text-[var(--qs-navy)] hover:underline"><Pencil className="h-4 w-4" /></button>
                          <button onClick={() => deletePme(idx, pme.slug)} className="text-red-500 hover:text-red-700"><Trash2 className="h-4 w-4" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {report && (
            <div className="mt-4 border rounded-lg p-4 space-y-1 text-sm" style={{ background: '#f0fdf4', borderColor: '#86efac' }}>
              <p className="font-bold flex items-center gap-2" style={{ color: '#0e2a47' }}><CheckCircle2 className="h-4 w-4 text-green-600" /> Rapport d&apos;onboarding</p>
              <p>Créées : <b>{report.created.length}</b> {report.created.join(', ')}</p>
              {report.skipped.length > 0 && <p className="text-gray-500">Déjà existantes (ignorées) : {report.skipped.join(', ')}</p>}
              {report.errors.length > 0 && <p className="text-red-600 flex items-center gap-1"><AlertTriangle className="h-4 w-4" /> Erreurs : {report.errors.join(' | ')}</p>}
            </div>
          )}
        </div>
      </div>

      {/* Modal changement mot de passe */}
      {showPwd && <PasswordModal token={token} onClose={() => setShowPwd(false)} showToast={showToast} />}
    </>
  )
}

/* ─────────── MODAL MOT DE PASSE ─────────── */
function PasswordModal({ token, onClose, showToast }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (next !== confirm) { setError('La confirmation ne correspond pas'); return }
    setLoading(true)
    try {
      const r = await fetch(`${API}/api/onboarding/change-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      })
      const d = await r.json()
      if (!d.success) throw new Error(d.message)
      showToast('Mot de passe master changé', 'success')
      onClose()
    } catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full p-6" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold" style={{ color: '#0e2a47' }}>Changer le mot de passe master</h3>
          <button onClick={onClose}><X className="h-5 w-5 text-gray-400" /></button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          {error && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">{error}</div>}
          <input type="password" required placeholder="Mot de passe actuel" value={current} onChange={e => setCurrent(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" />
          <input type="password" required placeholder="Nouveau mot de passe (min. 8)" value={next} onChange={e => setNext(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" />
          <input type="password" required placeholder="Confirmer le nouveau" value={confirm} onChange={e => setConfirm(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" />
          <button type="submit" disabled={loading}
            className="w-full py-2 rounded-md text-white text-sm font-semibold disabled:opacity-50" style={{ background: '#0e2a47' }}>
            {loading ? 'Enregistrement...' : 'Changer le mot de passe'}
          </button>
        </form>
      </div>
    </div>
  )
}
