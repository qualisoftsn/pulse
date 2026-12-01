const Redis = require('ioredis');
const client = new Redis(process.env.REDIS_URL || 'redis://pulse-redis:6379', {
  maxRetriesPerRequest: 3,
  retryStrategy: (times) => Math.min(times * 200, 2000),
});
client.on('connect', () => console.log('✅ Connected to Redis'));
client.on('error', (err) => console.error('❌ Redis:', err.message));
module.exports = client;
