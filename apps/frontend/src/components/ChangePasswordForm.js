'use client'
import { useState } from 'react'
import { fetchAPI } from '@/lib/api'
import { Loader2, Eye, EyeOff, CheckCircle2, AlertCircle } from 'lucide-react'

export default function ChangePasswordForm({ toast }) {
  const [form, setForm] = useState({ current_password: '', new_password: '', confirm_password: '' })
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [errors, setErrors] = useState({})

  const validate = () => {
    const e = {}
    if (!form.current_password) e.current_password = 'Mot de passe actuel requis'
    if (!form.new_password) e.new_password = 'Nouveau mot de passe requis'
    else if (form.new_password.length < 8) e.new_password = 'Minimum 8 caractères'
    else if (!/[A-Z]/.test(form.new_password)) e.new_password = 'Au moins 1 majuscule'
    else if (!/[a-z]/.test(form.new_password)) e.new_password = 'Au moins 1 minuscule'
    else if (!/\d/.test(form.new_password)) e.new_password = 'Au moins 1 chiffre'
    else if (!/[@$!%*?&]/.test(form.new_password)) e.new_password = 'Au moins 1 caractère spécial (@$!%*?&)'
    if (form.new_password !== form.confirm_password) e.confirm_password = 'Les mots de passe ne correspondent pas'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    setSuccess(false)
    try {
      await fetchAPI('/api/auth/change-password', {
        method: 'PUT',
        body: JSON.stringify({
          current_password: form.current_password,
          new_password: form.new_password,
        }),
      })
      setSuccess(true)
      setForm({ current_password: '', new_password: '', confirm_password: '' })
      if (toast) toast('Mot de passe modifié avec succès ✓', 'success')
    } catch (err) {
      if (toast) toast(err.message || 'Erreur', 'error')
    } finally {
      setLoading(false)
    }
  }

  const passwordRules = [
    { label: '8 caractères minimum', ok: form.new_password.length >= 8 },
    { label: '1 majuscule', ok: /[A-Z]/.test(form.new_password) },
    { label: '1 minuscule', ok: /[a-z]/.test(form.new_password) },
    { label: '1 chiffre', ok: /\d/.test(form.new_password) },
    { label: '1 caractère spécial (@$!%*?&)', ok: /[@$!%*?&]/.test(form.new_password) },
  ]

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {success && (
        <div className="flex items-center space-x-2 p-3 bg-green-50 border border-green-200 rounded-lg text-green-800 text-sm">
          <CheckCircle2 className="h-4 w-4" />
          <span>✅ Mot de passe modifié avec succès</span>
        </div>
      )}

      {/* Mot de passe actuel */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Mot de passe actuel</label>
        <div className="relative">
          <input
            type={showCurrent ? 'text' : 'password'}
            value={form.current_password}
            onChange={(e) => setForm({ ...form, current_password: e.target.value })}
            className={`w-full px-3 py-2 border rounded-md pr-10 ${errors.current_password ? 'border-red-500' : 'border-gray-300'}`}
          />
          <button type="button" onClick={() => setShowCurrent(!showCurrent)}
            className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600">
            {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {errors.current_password && <p className="text-xs text-red-600 mt-1">{errors.current_password}</p>}
      </div>

      {/* Nouveau mot de passe */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Nouveau mot de passe</label>
        <div className="relative">
          <input
            type={showNew ? 'text' : 'password'}
            value={form.new_password}
            onChange={(e) => setForm({ ...form, new_password: e.target.value })}
            className={`w-full px-3 py-2 border rounded-md pr-10 ${errors.new_password ? 'border-red-500' : 'border-gray-300'}`}
          />
          <button type="button" onClick={() => setShowNew(!showNew)}
            className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600">
            {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {errors.new_password && <p className="text-xs text-red-600 mt-1">{errors.new_password}</p>}

        {/* Règles de sécurité */}
        {form.new_password && (
          <div className="mt-2 space-y-1">
            {passwordRules.map((r) => (
              <div key={r.label} className={`flex items-center space-x-2 text-xs ${r.ok ? 'text-green-600' : 'text-gray-400'}`}>
                <CheckCircle2 className={`h-3 w-3 ${r.ok ? 'text-green-600' : 'text-gray-300'}`} />
                <span>{r.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Confirmation */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Confirmer le nouveau mot de passe</label>
        <input
          type="password"
          value={form.confirm_password}
          onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
          className={`w-full px-3 py-2 border rounded-md ${errors.confirm_password ? 'border-red-500' : 'border-gray-300'}`}
        />
        {errors.confirm_password && <p className="text-xs text-red-600 mt-1">{errors.confirm_password}</p>}
      </div>

      <button type="submit" disabled={loading}
        className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-[var(--qs-navy)] text-white rounded-md hover:bg-[var(--qs-navy-light)] disabled:opacity-50">
        {loading ? <><Loader2 className="h-4 w-4 animate-spin" /><span>Modification...</span></> : <span>Modifier le mot de passe</span>}
      </button>
    </form>
  )
}
