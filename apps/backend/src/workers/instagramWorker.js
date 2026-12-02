const Bull = require('bull');
const axios = require('axios');
const db = require('../config/database');

const instagramQueue = new Bull('instagram-publish', process.env.REDIS_URL || 'redis://pulse-redis:6379');

instagramQueue.process(async (job) => {
  const { postId, tenantId, content, accessToken, igUserId } = job.data;
  console.log(`[Instagram Worker] Publishing post ${postId} for tenant ${tenantId}`);

  try {
    // Étape 1 : Créer le media container
    const createRes = await axios.post(
      `https://graph.facebook.com/v19.0/${igUserId}/media`,
      {
        image_url: 'https://via.placeholder.com/1080x1080/0e2a47/22c55e?text=Qualisoft+Pulse',
        caption: content,
        access_token: accessToken,
      },
      { timeout: 30000 }
    );
    const creationId = createRes.data.id;

    // Étape 2 : Publier le container
    await new Promise(r => setTimeout(r, 3000)); // IG nécessite un délai
    await axios.post(
      `https://graph.facebook.com/v19.0/${igUserId}/media_publish`,
      { creation_id: creationId, access_token: accessToken },
      { timeout: 30000 }
    );

    console.log(`[Instagram Worker] Published container ${creationId}`);

    await db.query(
      `UPDATE scheduled_posts SET status='published', published_url=$1, published_at=NOW(), updated_at=NOW() WHERE id=$2`,
      [`https://instagram.com/p/${creationId}`, postId]
    );

    return { success: true, creationId };
  } catch (error) {
    console.error(`[Instagram Worker] Error for post ${postId}:`, error.response?.data || error.message);
    await db.query("UPDATE scheduled_posts SET status='failed', updated_at=NOW() WHERE id=$1", [postId]);
    throw error;
  }
});

instagramQueue.on('failed', (job, err) => console.error(`[Instagram Queue] Job ${job.id} failed:`, err.message));
instagramQueue.on('completed', (job, result) => console.log(`[Instagram Queue] Job ${job.id} completed:`, result));

module.exports = instagramQueue;
