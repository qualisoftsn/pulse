const Redis = require('ioredis');

const redisClient = new Redis(process.env.REDIS_URL || 'redis://pulse-redis:6379', {
  maxRetriesPerRequest: 3,
  retryStrategy(times) {
    const delay = Math.min(times * 200, 2000);
    return delay;
  },
});

redisClient.on('connect', () => {
  console.log('✅ Connected to Redis');
});

redisClient.on('error', (err) => {
  console.error('❌ Redis error:', err.message);
});

module.exports = redisClient;
