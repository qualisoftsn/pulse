import Link from 'next/link'

export const metadata = {
  title: 'Politique de confidentialité - Qualisoft Pulse',
  description: 'Protection des données personnelles - Conformité RGPD et Loi sénégalaise 2008-12',
}

export default function PrivacyPage() {
  return (
    <div className="min-h-screen" style={{ background: '#e8eef5' }}>
      <header className="sticky top-0 z-40 shadow-md" style={{ background: '#0e2a47' }}>
        <div className="max-w-[1400px] mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="h-8 w-8 rounded-full flex items-center justify-center font-extrabold text-sm" style={{ background: '#22c55e', color: '#fff' }}>QS</span>
            <span className="text-white font-extrabold tracking-widest">PULSE</span>
          </Link>
          <Link href="/" className="text-sm text-white/80 hover:text-white">← Retour</Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-12 space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold" style={{ color: '#0e2a47' }}>Politique de confidentialité</h1>
          <p className="text-sm text-gray-500 mt-2">Dernière mise à jour : 1er décembre 2026</p>
        </div>

        <section className="bg-white rounded-xl shadow p-6 space-y-3">
          <h2 className="text-lg font-bold" style={{ color: '#0e2a47' }}>1. Responsable du traitement</h2>
          <p className="text-sm text-gray-700">
            <strong>QUALISOFT</strong> — Dakar, Sénégal. Email : contact@qualisoft.sn — Tél : +221 77 441 09 02.
            Qualisoft Pulse est une plateforme SaaS de gestion des réseaux sociaux pour les organisations sénégalaises.
          </p>
        </section>

        <section className="bg-white rounded-xl shadow p-6 space-y-3">
          <h2 className="text-lg font-bold" style={{ color: '#0e2a47' }}>2. Données collectées</h2>
          <ul className="text-sm text-gray-700 list-disc pl-5 space-y-1">
            <li><strong>Données de compte</strong> : nom, prénom, email, téléphone, fonction.</li>
            <li><strong>Données d&apos;entreprise</strong> : nom de l&apos;organisation, secteur, logo, coordonnées.</li>
            <li><strong>Données de connexion sociale</strong> : identifiants et jetons d&apos;accès (tokens) des réseaux connectés (LinkedIn, Facebook, Instagram, TikTok, YouTube, WhatsApp), stockés <strong>chiffrés</strong>.</li>
            <li><strong>Données de contenu</strong> : briefs, publications planifiées, statistiques.</li>
            <li><strong>Données techniques</strong> : adresse IP, logs de connexion, type de navigateur.</li>
          </ul>
        </section>

        <section className="bg-white rounded-xl shadow p-6 space-y-3">
          <h2 className="text-lg font-bold" style={{ color: '#0e2a47' }}>3. Finalités</h2>
          <p className="text-sm text-gray-700">
            Les données sont traitées pour : la fourniture du service, la publication assistée ou automatique sur les réseaux sociaux connectés, la facturation, le support client, et le respect des obligations légales.
          </p>
        </section>

        <section className="bg-white rounded-xl shadow p-6 space-y-3">
          <h2 className="text-lg font-bold" style={{ color: '#0e2a47' }}>4. Base légale</h2>
          <p className="text-sm text-gray-700">
            Traitement fondé sur le <strong>contrat</strong> (CGU), le <strong>consentement</strong> (tokens OAuth) et l&apos;<strong>intérêt légitime</strong> (sécurité), conformément au <strong>Règlement Général sur la Protection des Données (RGPD UE 2016/679)</strong> et à la <strong>Loi sénégalaise n° 2008-12 du 25 janvier 2008</strong> sur la protection des données à caractère personnel, supervisée par l&apos;<strong>Agence Nationale des Données Personnelles (ANSD)</strong>.
          </p>
        </section>

        <section className="bg-white rounded-xl shadow p-6 space-y-3">
          <h2 className="text-lg font-bold" style={{ color: '#0e2a47' }}>5. Partage des données</h2>
          <p className="text-sm text-gray-700">
            Aucune vente ni location. Vos données peuvent être communiquées uniquement : aux plateformes sociales que vous connectez (via leurs API officielles), aux prestataires d&apos;hébergement et de paiement (Chariow), et aux autorités sur réquisition légale.
          </p>
        </section>

        <section className="bg-white rounded-xl shadow p-6 space-y-3">
          <h2 className="text-lg font-bold" style={{ color: '#0e2a47' }}>6. Durée de conservation</h2>
          <p className="text-sm text-gray-700">
            Données de compte : durée du contrat + 3 ans (obligations comptables). Données de contenu : supprimées sur demande ou 30 jours après clôture du compte. Logs techniques : 12 mois.
          </p>
        </section>

        <section className="bg-white rounded-xl shadow p-6 space-y-3">
          <h2 className="text-lg font-bold" style={{ color: '#0e2a47' }}>7. Vos droits</h2>
          <p className="text-sm text-gray-700">
            Vous disposez d&apos;un droit d&apos;<strong>accès</strong>, de <strong>rectification</strong>, d&apos;<strong>effacement</strong>, de <strong>portabilité</strong>, d&apos;<strong>opposition</strong> et de <strong>limitation</strong>. Pour les exercer : <a href="mailto:contact@qualisoft.sn" style={{ color: '#22c55e' }}>contact@qualisoft.sn</a>. Vous pouvez également saisir l&apos;<strong>ANSD</strong> (Dakar, Sénégal).
          </p>
        </section>

        <section className="bg-white rounded-xl shadow p-6 space-y-3">
          <h2 className="text-lg font-bold" style={{ color: '#0e2a47' }}>8. Sécurité</h2>
          <p className="text-sm text-gray-700">
            Chiffrement TLS 1.3 en transit, mots de passe hachés (bcrypt), jetons OAuth chiffrés au repos, hébergement en datacenter avec sauvegardes quotidiennes, contrôle d&apos;accès par rôles.
          </p>
        </section>

        <section className="bg-white rounded-xl shadow p-6 space-y-3">
          <h2 className="text-lg font-bold" style={{ color: '#0e2a47' }}>9. Cookies</h2>
          <p className="text-sm text-gray-700">
            Seuls des cookies strictement nécessaires à l&apos;authentification et à la navigation sont utilisés. Aucun cookie publicitaire ni traceur tiers.
          </p>
        </section>

        <section className="bg-white rounded-xl shadow p-6 space-y-3">
          <h2 className="text-lg font-bold" style={{ color: '#0e2a47' }}>10. Contact</h2>
          <p className="text-sm text-gray-700">
            Pour toute question relative à cette politique : <a href="mailto:contact@qualisoft.sn" style={{ color: '#22c55e' }}>contact@qualisoft.sn</a> — QUALISOFT, Dakar, Sénégal.
          </p>
        </section>

        <div className="text-center pt-4">
          <Link href="/" className="inline-block px-6 py-2.5 rounded-md text-white text-sm font-semibold" style={{ background: '#0e2a47' }}>
            ← Retour à l&apos;accueil
          </Link>
        </div>
      </main>
    </div>
  )
}
