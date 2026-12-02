const Bull = require('bull');
const axios = require('axios');
const db = require('../config/database');

const facebookQueue = new Bull('facebook-publish', process.env.REDIS_URL || 'redis://pulse-redis:6379');

facebookQueue.process(async (job) => {
  const { postId, tenantId, content, accessToken, pageId } = job.data;
  console.log(`[Facebook Worker] Publishing post ${postId} for tenant ${tenantId}`);

  try {
    // Publication sur la Page Facebook via Graph API
    const response = await axios.post(
      `https://graph.facebook.com/v19.0/${pageId}/feed`,
      { message: content, access_token: accessToken },
      { timeout: 30000 }
    );

    const fbPostId = response.data.id;
    console.log(`[Facebook Worker] Published: ${fbPostId}`);

    await db.query(
      `UPDATE scheduled_posts SET status='published', published_url=$1, published_at=NOW(), updated_at=NOW() WHERE id=$2`,
      [`https://facebook.com/${fbPostId}`, postId]
    );

    await db.query(
      "INSERT INTO activity_logs (tenant_id, action, entity_type, entity_id, details) VALUES ($1, 'post_published_facebook', 'scheduled_post', $2, $3)",
      [tenantId, postId, JSON.stringify({ fbPostId })]
    );

    return { success: true, fbPostId };
  } catch (error) {
    console.error(`[Facebook Worker] Error for post ${postId}:`, error.response?.data || error.message);
    await db.query("UPDATE scheduled_posts SET status='failed', updated_at=NOW() WHERE id=$1", [postId]);
    throw error;
  }
});

facebookQueue.on('failed', (job, err) => console.error(`[Facebook Queue] Job ${job.id} failed:`, err.message));
facebookQueue.on('completed', (job, result) => console.log(`[Facebook Queue] Job ${job.id} completed:`, result));

module.exports = facebookQueue;
