const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 9100;

// Middleware de sécurité
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3100',
  credentials: true,
}));

// Middleware de logging
app.use(morgan('combined'));

// Middleware de parsing JSON
app.use('/api/billing/webhook', require('./routes/billingWebhook'));

  // Middleware de parsing JSON (APRES le webhook qui a besoin du body brut)
  app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    success: true, 
    message: 'Qualisoft Pulse API is running',
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/billing', require('./routes/billing'));
app.use('/api/social', require('./routes/social'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/onboarding', require('./routes/onboarding'));
try {
  try {
  app.use('/api/oauth', require('./routes/oauth'));
try { app.use('/api/oauth/meta', require('./routes/oauthMeta')); console.log('✅ Route Meta OAuth chargee'); } catch (e) { console.warn('⚠️  Meta OAuth non chargee:', e.message); }
try { app.use('/api/oauth/whatsapp', require('./routes/oauthWhatsapp')); console.log('✅ Route WhatsApp OAuth chargee'); } catch (e) { console.warn('⚠️  WhatsApp OAuth non chargee:', e.message); }
  console.log('✅ Route OAuth chargee');
} catch (e) {
  console.warn('⚠️  Route OAuth non chargee:', e.message);
}
  console.log('✅ Route OAuth chargee');
} catch (e) {
  console.warn('⚠️  Route OAuth non chargee:', e.message);
}
app.use('/api/auth', require('./routes/auth-change-password'));
app.use('/api/tenants', require('./routes/tenants'));
app.use('/api/users', require('./routes/users'));
app.use('/api/briefs', require('./routes/briefs'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/activity', require('./routes/activity'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/scheduled', require('./routes/scheduled'));

// Gestion des erreurs 404
app.use((req, res) => {
  res.status(404).json({ 
    success: false, 
    message: 'Route non trouvée' 
  });
});

// Gestion des erreurs globales
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({ 
    success: false, 
    message: err.message || 'Erreur serveur' 
  });
});

// Démarrage du serveur

// Démarrer le scheduler de publication planifiée
try {
  const scheduler = require('./schedulers/publishScheduler');
  scheduler.start();
} catch (e) {
  console.warn('⚠️  Scheduler non demarre:', e.message);
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Qualisoft Pulse Backend running on port ${PORT}`);
});
