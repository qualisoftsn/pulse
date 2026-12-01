# Qualisoft Pulse

SaaS multi-tenant de generation de briefs marketing par IA pour PME senegalaises.

## 🚀 Stack technique

- **Backend** : Node.js + Express + PostgreSQL + Redis (Bull Queue)
- **Frontend** : Next.js 14 + Tailwind CSS
- **IA** : Qwen 2.5:7b (via Ollama)
- **Securite** : HTTPS (Let's Encrypt), bcrypt, JWT, iptables
- **Deploiement** : Docker Compose + Nginx reverse proxy

## 📦 Modules

- 🕐 Authentification JWT multi-tenant
- 🊊 Dashboard (7 widgets, données réelles)
- 🤖 Générêration IA de briefs (YouTube, Tiktok, LinkedIn)
- 📄 Page détail + export Markdown/PDF
- ✏ Workflow Approuver → Publier → Archiver
- 📅 Calendrier éditorial
- 📚 Bibliothèque de contenus
- 📈 Analytics
- 👤 Profil + changement de mot de passe
- 🏢 Onboarding PME (script réutilisable)

## 🔜 Sécurité

- Ports DB/Redis bindés sur `127.0.0.1`
- iptables DOCKER-USER : DROP sur ports sensibles
- Mots de passe hashés bcrypt (10 rounds)
- Isolation multi-tenant par `tenant_id`

## 🚀 Démarrage rapide

```bash
docker-compose up -d
```

Accès : https://pulse.qualisoft.sn

## 📋 Onboarding PME

cd /tmp/onboarding
node generate.js
sudo docker cp onboard.sql pulse-db:/tmp/onboard.sql
sudo docker exec -i pulse-db psql -U pulse_user -d qualisoft_pulse -f /tmp/onboard.sql

## 👤 Auteur

**Abdoulaye THIONGANE ** — CEO Qualisoft   
⟤⟨ +221 77 441 09 02 | ✩︥ abdoulayethiongane@gmail.com   
Dakar, Sénégal