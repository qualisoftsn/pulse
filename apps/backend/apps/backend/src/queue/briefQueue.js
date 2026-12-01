const Queue = require('bull');
const redisClient = require('../config/redis');

// File d'attente pour la génération de briefs
const briefQueue = new Queue('brief-generation', {
  redis: {
    host: 'pulse-redis',
    port: 6379,
  },
  defaultJobOptions: {
    attempts: 2,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: 100,
    removeOnFail: 50,
  },
});

// Événements de la file
briefQueue.on('completed', (job) => {
  console.log(`✅ Job ${job.id} terminé : ${job.data.core_topic}`);
});

briefQueue.on('failed', (job, err) => {
  console.error(`❌ Job ${job.id} échoué : ${err.message}`);
});

briefQueue.on('error', (err) => {
  console.error('❌ Queue error:', err.message);
});

module.exports = briefQueue;
