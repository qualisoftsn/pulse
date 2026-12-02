'use client'
import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import {
  Zap, Calendar, Target, TrendingUp, Users, Shield, CheckCircle2,
  ArrowRight, Sparkles, FileText, BarChart3, Globe2, Lock, Phone,
  Mail, MapPin, Rocket, Briefcase, Building2, Award
} from 'lucide-react'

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

const FEATURES = [
  { icon: Sparkles, title: 'Génération IA Qwen 2.5', desc: 'Briefs YouTube, TikTok, LinkedIn générés en ~2 minutes par IA locale (on-premise, pas de fuite de données).' },
  { icon: Calendar, title: 'Calendrier éditorial', desc: 'Planifiez vos publications sur 6 plateformes (LinkedIn, Facebook, Instagram, TikTok, YouTube, WhatsApp).' },
  { icon: FileText, title: 'Bibliothèque de contenus', desc: 'Tous vos briefs centralisés, filtrables, avec export Markdown et PDF pour vos équipes.' },
  { icon: BarChart3, title: 'Analytics en temps réel', desc: 'Suivi des impressions, engagements, leads. Données réelles calculées depuis votre base, pas de mock.' },
  { icon: Users, title: 'Multi-tenant isolé', desc: 'Chaque PME a son espace strictement séparé. Impossible de voir les données d\'un autre tenant.' },
  { icon: Shield, title: 'Sécurité renforcée', desc: 'HTTPS Let\'s Encrypt, bcrypt 10 rounds, JWT, iptables, ports non exposés. Conforme RGPD/ANSD.' },
]

const BENEFITS = [
  { icon: Rocket, stat: '10x', label: 'Plus rapide', desc: 'Générer un brief marketing vs rédaction manuelle' },
  { icon: TrendingUp, stat: '6', label: 'Plateformes', desc: 'LinkedIn, Facebook, Instagram, TikTok, YouTube, WhatsApp' },
  { icon: Globe2, stat: '100%', label: 'Sénégalais', desc: 'Conçu à Dakar pour les PME d\'Afrique de l\'Ouest' },
  { icon: Lock, stat: '0', label: 'Fuite de données', desc: 'IA hébergée sur nos serveurs, aucune donnée envoyée à OpenAI' },
]

const FAQ = [
  { q: 'Comment fonctionne la génération IA ?', a: 'Notre modèle Qwen 2.5:7b tourne sur nos serveurs (on-premise). Vous décrivez votre sujet en 1 phrase, et en ~2 minutes vous obtenez un brief complet : titre YouTube, description, script de tournage junior, hook TikTok, post LinkedIn.' },
  { q: 'Puis-je payer par Orange Money ou Wave ?', a: 'Oui, nous acceptons Orange Money, Wave et carte bancaire via notre partenaire de paiement sécurisé Chariow. L\'activation du plan est immédiate après paiement.' },
  { q: 'Mes données sont-elles en sécurité ?', a: 'Absolument. Chaque PME a son espace strictement isolé (multi-tenant). Les mots de passe sont hashés bcrypt, les connexions en HTTPS, les ports non exposés sur Internet. Nous sommes conformes aux exigences RGPD et ANSD.' },
  { q: 'Puis-je changer de plan à tout moment ?', a: 'Oui, upgradé ou downgradé depuis votre profil. Le quota du nouveau plan s\'applique immédiatement, la facturation est pro-rata.' },
  { q: 'Y a-t-il un essai gratuit ?', a: 'Nous proposons un plan trial de 14 jours sur demande. Contactez-nous via le formulaire ou par téléphone.' },
]

export default function LandingPage() {
  const { user, token, loading } = useAuth()
  const router = useRouter()
  const [openFaq, setOpenFaq] = useState(null)

  // Redirection auto si déjà connecté
  useEffect(() => {
    if (!loading && token && user) {
      router.replace('/dashboard')
    }
  }, [loading, token, user, router])

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="animate-pulse text-[var(--qs-navy)] font-semibold">Chargement...</div>
    </div>
  }

  return (
    <div className="min-h-screen bg-white">
      {/* HEADER */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center">
            <Image src="/logo-qualisoft.svg" alt="Qualisoft" width={180} height={50} priority />
          </Link>
          <nav className="hidden md:flex items-center space-x-6 text-sm font-medium text-gray-700">
            <a href="#fonctionnalites" className="hover:text-[var(--qs-navy)]">Fonctionnalités</a>
            <a href="#plans" className="hover:text-[var(--qs-navy)]">Tarifs</a>
            <a href="#faq" className="hover:text-[var(--qs-navy)]">FAQ</a>
            <a href="#contact" className="hover:text-[var(--qs-navy)]">Contact</a>
            <a href="/onboarding" className="hover:text-[var(--qs-navy)] font-semibold text-[var(--qs-green)]">Onboarding</a>
          </nav>
          <div className="flex items-center space-x-3">
            <Link href="/login" className="text-sm font-medium text-gray-700 hover:text-[var(--qs-navy)]">Connexion</Link>
            <Link href="/login" className="bg-[var(--qs-navy)] text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-[var(--qs-navy-light)] transition-colors">
              S&apos;abonner
            </Link>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-white via-blue-50/30 to-green-50/30">
        <div className="max-w-7xl mx-auto px-4 py-20 md:py-28 grid md:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center space-x-2 bg-green-50 border border-green-200 text-green-700 px-3 py-1 rounded-full text-xs font-semibold mb-6">
              <Sparkles className="h-3 w-3" />
              <span>Nouveau — Génération IA Qwen 2.5 on-premise</span>
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-[var(--qs-navy)] leading-tight">
              Le SaaS marketing<br />
              <span className="bg-gradient-to-r from-[#00838f] via-[#00b0ff] to-[#76ff03] bg-clip-text text-transparent">
                pensé pour les PME
              </span><br />
              sénégalaises
            </h1>
            <p className="mt-6 text-lg text-gray-600 max-w-xl">
              Générez vos briefs marketing (YouTube, TikTok, LinkedIn) en 2 minutes grâce à l&apos;IA.
              Planifiez, publiez, mesurez. Sans OpenAI, sans fuite de données, 100% hébergé au Sénégal.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Link href="/login" className="inline-flex items-center justify-center space-x-2 bg-[var(--qs-navy)] text-white px-6 py-3 rounded-md font-semibold hover:bg-[var(--qs-navy-light)] transition-all shadow-lg shadow-[var(--qs-navy)]/20">
                <span>Démarrer maintenant</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#plans" className="inline-flex items-center justify-center space-x-2 border-2 border-[var(--qs-navy)] text-[var(--qs-navy)] px-6 py-3 rounded-md font-semibold hover:bg-[var(--qs-navy)] hover:text-white transition-all">
                <span>Voir les tarifs</span>
              </a>
            </div>
            <div className="mt-8 flex items-center space-x-6 text-sm text-gray-500">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <span>Paiement OM/Wave/Carte</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <span>Sans engagement</span>
              </div>
            </div>
          </div>
          <div className="relative">
            <div className="bg-gradient-to-br from-[#0f2a4a] to-[#006064] rounded-2xl p-8 shadow-2xl transform rotate-1 hover:rotate-0 transition-transform">
              <div className="bg-white rounded-lg p-6 shadow-lg">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--qs-navy)]">Brief généré</span>
                  <span className="text-xs px-2 py-1 bg-green-100 text-green-800 rounded-full font-medium">✓ Prêt</span>
                </div>
                <h3 className="text-base font-bold text-gray-900 mb-3">ISO 9001 : 3 étapes pour certifier votre école</h3>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2 text-xs">
                    <div className="h-2 w-2 rounded-full bg-red-500"></div>
                    <span className="text-gray-600">YouTube : titre + description</span>
                  </div>
                  <div className="flex items-center space-x-2 text-xs">
                    <div className="h-2 w-2 rounded-full bg-pink-500"></div>
                    <span className="text-gray-600">TikTok : hook de 15s</span>
                  </div>
                  <div className="flex items-center space-x-2 text-xs">
                    <div className="h-2 w-2 rounded-full bg-blue-500"></div>
                    <span className="text-gray-600">LinkedIn : post CEO</span>
                  </div>
                  <div className="flex items-center space-x-2 text-xs">
                    <div className="h-2 w-2 rounded-full bg-gray-500"></div>
                    <span className="text-gray-600">Script tournage junior</span>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                  <span>⏱ Généré en 128.5s</span>
                  <span>🤖 Qwen 2.5:7b</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BÉNÉFICES */}
      <section className="py-16 bg-[var(--qs-navy)] text-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {BENEFITS.map((b) => {
              const Icon = b.icon
              return (
                <div key={b.label} className="text-center">
                  <Icon className="h-8 w-8 text-[#76ff03] mx-auto mb-3" />
                  <div className="text-3xl md:text-4xl font-extrabold mb-1">{b.stat}</div>
                  <div className="text-sm font-semibold mb-1">{b.label}</div>
                  <div className="text-xs text-gray-300">{b.desc}</div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* FONCTIONNALITÉS */}
      <section id="fonctionnalites" className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-extrabold text-[var(--qs-navy)]">Tout ce qu&apos;il faut pour dominer les réseaux</h2>
            <p className="mt-4 text-gray-600 max-w-2xl mx-auto">6 modules conçus par des marketeurs sénégalais, pour des PME sénégalaises.</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f) => {
              const Icon = f.icon
              return (
                <div key={f.title} className="qs-card hover:shadow-xl transition-shadow">
                  <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-[#00838f] to-[#76ff03] flex items-center justify-center mb-4">
                    <Icon className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="text-lg font-bold text-[var(--qs-navy)] mb-2">{f.title}</h3>
                  <p className="text-sm text-gray-600 leading-relaxed">{f.desc}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* PLANS TARIFAIRES */}
      <section id="plans" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-extrabold text-[var(--qs-navy)]">Choisissez votre plan</h2>
            <p className="mt-4 text-gray-600 max-w-2xl mx-auto">
              Paiement sécurisé par <strong>Orange Money</strong>, <strong>Wave</strong> ou <strong>Carte bancaire</strong>.
              Sans engagement, résiliable en 1 clic.
            </p>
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
                    <ul className="space-y-3 mb-6">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start space-x-2 text-sm">
                          <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                          <span className="text-gray-700">{feat}</span>
                        </li>
                      ))}
                    </ul>
                    <Link href="/login"
                      className={`block text-center py-3 rounded-md font-semibold transition-all ${
                        plan.popular
                          ? 'bg-[var(--qs-navy)] text-white hover:bg-[var(--qs-navy-light)]'
                          : 'bg-gray-100 text-[var(--qs-navy)] hover:bg-gray-200'
                      }`}>
                      {plan.cta}
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
          <p className="text-center mt-10 text-sm text-gray-500">
            Besoin d&apos;un plan sur-mesure ? <a href="#contact" className="text-[var(--qs-navy)] font-semibold hover:underline">Contactez-nous</a>
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 bg-gray-50">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-extrabold text-[var(--qs-navy)]">Questions fréquentes</h2>
          </div>
          <div className="space-y-3">
            {FAQ.map((item, idx) => (
              <div key={idx} className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <button onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full flex items-center justify-between p-5 text-left hover:bg-gray-50">
                  <span className="font-semibold text-[var(--qs-navy)]">{item.q}</span>
                  <span className={`transform transition-transform ${openFaq === idx ? 'rotate-180' : ''}`}>▼</span>
                </button>
                {openFaq === idx && (
                  <div className="px-5 pb-5 text-sm text-gray-600 leading-relaxed border-t border-gray-100 pt-4">
                    {item.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="py-20 bg-gradient-to-br from-[#0f2a4a] to-[#006064] text-white">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-extrabold mb-4">Prêt à transformer votre marketing ?</h2>
          <p className="text-lg opacity-90 mb-8">Rejoignez les PME sénégalaises qui génèrent 10x plus de contenus avec Pulse.</p>
          <Link href="/login" className="inline-flex items-center space-x-2 bg-white text-[var(--qs-navy)] px-8 py-4 rounded-md font-bold hover:bg-gray-100 transition-colors">
            <span>Commencer maintenant</span>
            <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </section>

      {/* FOOTER */}
      <footer id="contact" className="bg-[var(--qs-navy)] text-white py-12">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <Image src="/logo-qualisoft.svg" alt="Qualisoft" width={160} height={45} className="brightness-0 invert mb-4" />
              <p className="text-sm text-gray-300">Excellence. Simplified.</p>
              <p className="text-xs text-gray-400 mt-3">Le SaaS marketing pensé pour les PME d&apos;Afrique de l&apos;Ouest.</p>
            </div>
            <div>
              <h4 className="font-bold mb-4 text-[#76ff03]">Produit</h4>
              <ul className="space-y-2 text-sm text-gray-300">
                <li><a href="#fonctionnalites" className="hover:text-white">Fonctionnalités</a></li>
                <li><a href="#plans" className="hover:text-white">Tarifs</a></li>
                <li><a href="#faq" className="hover:text-white">FAQ</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-4 text-[#76ff03]">Contact</h4>
              <ul className="space-y-2 text-sm text-gray-300">
                <li className="flex items-center space-x-2"><Phone className="h-4 w-4" /><span>+221 77 441 09 02</span></li>
                <li className="flex items-center space-x-2"><Mail className="h-4 w-4" /><a href="mailto:abdoulayethiongane@gmail.com" className="hover:text-white">abdoulayethiongane@gmail.com</a></li>
                <li className="flex items-center space-x-2"><MapPin className="h-4 w-4" /><span>Dakar, Sénégal</span></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-4 text-[#76ff03]">Paiement sécurisé</h4>
              <div className="space-y-2 text-sm text-gray-300">
                <div className="flex items-center space-x-2"><span>🟠</span><span>Orange Money</span></div>
                <div className="flex items-center space-x-2"><span>🔵</span><span>Wave</span></div>
                <div className="flex items-center space-x-2"><span>💳</span><span>Carte bancaire</span></div>
              </div>
              <p className="text-xs text-gray-400 mt-3">Via notre partenaire Chariow</p>
            </div>
          </div>
          <div className="pt-8 border-t border-gray-700 flex flex-col md:flex-row justify-between items-center text-xs text-gray-400">
            <p>© 2026 Qualisoft · Dakar, Sénégal · Zone UEMOA</p>
            <p className="mt-2 md:mt-0">Abdoulaye THIONGANE · CEO</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
