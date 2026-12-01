#!/bin/bash
# ============================================================
# QUALISOFT PULSE - Script de démarrage
# ============================================================

set -e

echo "========================================================="
echo "  QUALISOFT PULSE - Démarrage de l'infrastructure"
echo "  Domaine : pulse.qualisoft.sn"
echo "========================================================="

cd /opt/qualisoft-pulse

# Vérification du fichier .env
if [ ! -f .env ]; then
  echo "❌ Fichier .env manquant. Copiez .env.example vers .env"
  exit 1
fi

# Arrêt des conteneurs existants (si any)
echo "🛑 Arrêt des conteneurs existants..."
sudo docker-compose down 2>/dev/null || true

# Démarrage des services
echo "🚀 Démarrage de PostgreSQL et Redis..."
sudo docker-compose up -d pulse-db pulse-redis

# Attente que PostgreSQL soit prêt
echo "⏳ Attente que PostgreSQL soit prêt..."
sleep 5

# Vérification de la santé
echo "✅ Vérification de l'état des services..."
sudo docker-compose ps

echo ""
echo "========================================================="
echo "  INFRASTRUCTURE QUALISOFT PULSE OPÉRATIONNELLE"
echo "========================================================="
echo ""
echo "📊 Ports exposés :"
echo "   - PostgreSQL : localhost:15433"
echo "   - Redis      : localhost:16380"
echo ""
echo "🔐 Connexion PostgreSQL :"
echo "   docker exec -it pulse-db psql -U pulse_user -d qualisoft_pulse"
echo ""
echo "📋 Commandes utiles :"
echo "   - Voir les logs : sudo docker-compose logs -f pulse-db"
echo "   - Arrêter : sudo docker-compose down"
echo "   - Redémarrer : sudo docker-compose restart"
echo ""
echo "========================================================="
