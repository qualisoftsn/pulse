const Queue = require('bull');
const queue = new Queue('brief-generation', {
  redis: { host: 'pulse-redis', port: 6379 },
  defaultJobOptions: { attempts: 2, backoff: { type: 'exponential', delay: 5000 } },
});
queue.on('completed', (job) => console.log(`✅ Job ${job.id} terminé`));
queue.on('failed', (job, err) => console.error(`❌ Job ${job.id}: ${err.message}`));
module.exports = queue;
