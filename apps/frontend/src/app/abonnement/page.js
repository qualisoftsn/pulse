'use client'
import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '@/context/AuthContext'
import { fetchAPI } from '@/lib/api'
import Link from 'next/link'
import { Loader2, Check, Zap, Briefcase, Building2, Award, ArrowLeft, Lock } from 'lucide-react'
import Toast from '@/components/Toast'

const PLANS = [
  {
    key: 'starter', name: 'Starter', price: '15 000', briefs: 8, users: 1,
    icon: Zap, color: 'from-gray-600 to-gray-800',
    features: ['8 briefs IA/mois', '1 utilisateur', 'Calendrier éditorial', 'Bibliothèque de contenus', 'Export Markdown/PDF', 'Support email'],
    cta: 'Commencer',
  },
  {
    key: 'business', name: 'Business', price: '50 000', briefs: 30, users: 5,
    icon: Briefcase, color: 'from-[#00acc1] to-[#006064]', popular: true,
    features: ['30 briefs IA/mois', '5 utilisateurs', 'Campagnes multi-plateformes', 'Analytics avancées', 'Support prioritaire', 'Planification automatique', 'Export Markdown/PDF'],
    cta: 'Essayer Business',
  },
  {
    key: 'enterprise', name: 'Enterprise', price: '150 000', briefs: 100, users: -1,
    icon: Building2, color: 'from-[#00838f] to-[#006064]',
    features: ['100 briefs IA/mois', 'Utilisateurs illimités', 'API access', 'Intégrations sur mesure', 'Support dédié 24/7', 'SLA 99.9%', 'Formation équipe incluse'],
    cta: 'Contacter',
  },
  {
    key: 'agency', name: 'Agency', price: '300 000', briefs: 500, users: -1,
    icon: Award, color: 'from-[#37474f] to-[#263238]',
    features: ['500 briefs IA/mois', 'Multi-tenant (vos clients)', 'White-label Qualisoft', 'Support stratégique', 'Account manager dédié', 'Reporting client', 'Formation agence'],
    cta: 'Devenir partenaire',
  },
]


const PUBLIC_URLS = {
  starter: 'https://qualisoft.mychariow.shop/prd_5fz5phh8',
  business: 'https://qualisoft.mychariow.shop/prd_l2jo31k3',
  enterprise: 'https://qualisoft.mychariow.shop/prd_1824lq6b',
  agency: 'https://qualisoft.mychariow.shop/prd_yvqdqdxs',
}

export default function AbonnementPage() {
  const { user, token, loading: authLoading } = useAuth()
  const [loading, setLoading] = useState('')
  const [toast, setToast] = useState({ message: '', type: 'info' })

  const showToast = useCallback((message, type) => setToast({ message, type }), [])

  const handleCheckout = async (planKey) => {
    const publicUrl = PUBLIC_URLS[planKey]

    // Visiteur non connecté : ouvre directement le produit dans la boutique Chariow
    if (!token) {
      window.open(publicUrl, '_blank')
      showToast('Payez sur Chariow avec le MÊME email que votre compte Pulse, puis connectez-vous : le plan s\'activera automatiquement.', 'info')
      return
    }

    // Connecté : session de paiement personnalisée (activation auto du tenant)
    setLoading(planKey)
    try {
      const r = await fetchAPI('/api/billing/checkout', {
        method: 'POST',
        body: JSON.stringify({ plan: planKey }),
      })
      if (r.checkout_url) {
        window.location.href = r.checkout_url
      } else {
        window.open(publicUrl, '_blank')
        showToast('Session personnalisée indisponible : ouverture du produit Chariow.', 'info')
        setLoading('')
      }
    } catch (e) {
      window.open(publicUrl, '_blank')
      showToast('Ouverture du produit Chariow (mode repli).', 'info')
      setLoading('')
    }
  }

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-[var(--qs-green)]" />
    </div>
  }

  return (
    <>
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'info' })} />
      <div className="max-w-7xl mx-auto px-4 py-12">
        <Link href="/" className="inline-flex items-center space-x-2 text-gray-600 hover:text-[var(--qs-navy)] mb-6">
          <ArrowLeft className="h-4 w-4" />
          <span>Retour à l&apos;accueil</span>
        </Link>

        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-[var(--qs-navy)] mb-4">Choisissez votre abonnement</h1>
          <p className="text-gray-600 text-lg">Paiement sécurisé par Orange Money, Wave ou Carte bancaire via Chariow</p>
          {!token && (
            <p className="mt-4 text-sm text-[var(--qs-navy)] bg-blue-50 inline-block px-4 py-2 rounded-full">
              <Lock className="inline h-3 w-3 mr-1" />
              Connectez-vous après avoir choisi votre plan
            </p>
          )}
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {PLANS.map((plan) => {
            const Icon = plan.icon
            return (
              <div key={plan.key} className={`relative rounded-2xl border-2 ${plan.popular ? 'border-[#00b0ff] shadow-xl scale-105' : 'border-gray-200'} bg-white overflow-hidden`}>
                {plan.popular && (
                  <div className="absolute top-0 left-0 right-0 bg-gradient-to-r from-[#00b0ff] to-[#76ff03] text-white text-center text-xs font-bold py-1">
                    ⭐ LE PLUS POPULAIRE
                  </div>
                )}
                <div className={`bg-gradient-to-br ${plan.color} p-6 text-white ${plan.popular ? 'pt-10' : ''}`}>
                  <Icon className="h-8 w-8 mb-3" />
                  <h3 className="text-xl font-bold">{plan.name}</h3>
                  <div className="mt-3">
                    <span className="text-3xl font-extrabold">{plan.price}</span>
                    <span className="text-sm opacity-90 ml-1">FCFA/mois</span>
                  </div>
                  <p className="text-sm opacity-90 mt-2">
                    {plan.briefs} briefs/mois · {plan.users === -1 ? 'Illimité' : plan.users} user{plan.users > 1 ? 's' : ''}
                  </p>
                </div>
                <div className="p-6">
                  <ul className="space-y-3 mb-6 min-h-[200px]">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start space-x-2 text-sm">
                        <Check className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                        <span className="text-gray-700">{feat}</span>
                      </li>
                    ))}
                  </ul>
                  <button onClick={() => handleCheckout(plan.key)} disabled={loading !== ''}
                    className={`block w-full text-center py-3 rounded-md font-semibold transition-all ${
                      plan.popular
                        ? 'bg-[var(--qs-navy)] text-white hover:bg-[var(--qs-navy-light)]'
                        : 'bg-gray-100 text-[var(--qs-navy)] hover:bg-gray-200'
                    } disabled:opacity-50`}>
                    {loading === plan.key ? (
                      <><Loader2 className="inline h-4 w-4 animate-spin mr-2" />Redirection...</>
                    ) : !token ? (
                      <>Se connecter pour {plan.cta}</>
                    ) : plan.cta}
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        <div className="mt-12 text-center text-sm text-gray-500">
          <p>🔒 Paiement sécurisé par Chariow · 💳 Orange Money, Wave, Carte bancaire</p>
          <p className="mt-2">Des questions ? <a href="mailto:abdoulayethiongane@gmail.com" className="text-[var(--qs-green)] hover:underline">Contactez-nous</a></p>
        </div>
      </div>
    </>
  )
}
