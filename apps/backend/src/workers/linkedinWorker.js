const Bull = require('bull');
const db = require('../config/database');

const linkedinQueue = new Bull('linkedin-publish', process.env.REDIS_URL || 'redis://pulse-redis:6379');

// Worker : traite les publications LinkedIn
linkedinQueue.process(async (job) => {
  const { postId, tenantId, content, accessToken, linkedinMemberId } = job.data;
  
  console.log(`[LinkedIn Worker] Publishing post ${postId} for tenant ${tenantId}`);
  
  try {
    // Appel API LinkedIn : créer une publication
    const response = await fetch('https://api.linkedin.com/v2/ugcPosts', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'X-Restli-Protocol-Version': '2.0.0',
      },
      body: JSON.stringify({
        author: `urn:li:person:${linkedinMemberId}`,
        lifecycleState: 'PUBLISHED',
        specificContent: {
          'com.linkedin.ugc.ShareContent': {
            shareCommentary: { text: content },
            shareMediaCategory: 'NONE',
          },
        },
        visibility: {
          'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
        },
      }),
    });
    
    if (!response.ok) {
      const error = await response.text();
      throw new Error(`LinkedIn API error: ${response.status} - ${error}`);
    }
    
    const result = await response.json();
    const linkedinPostId = result.id;
    
    console.log(`[LinkedIn Worker] Published: ${linkedinPostId}`);
    
    // Mettre à jour scheduled_posts
    await db.query(
      `UPDATE scheduled_posts 
       SET status = 'published', 
           published_at = NOW(), 
           published_url = $1,
           updated_at = NOW()
       WHERE id = $2`,
      [`https://www.linkedin.com/feed/update/${linkedinPostId}`, postId]
    );
    
    // Logger l'activité
    await db.query(
      "INSERT INTO activity_logs (tenant_id, action, entity_type, entity_id, details) VALUES ($1, 'post_published_linkedin', 'scheduled_post', $2, $3)",
      [tenantId, postId, JSON.stringify({ linkedinPostId })]
    );
    
    return { success: true, linkedinPostId };
  } catch (error) {
    console.error(`[LinkedIn Worker] Error for post ${postId}:`, error.message);
    
    // Marquer comme échoué
    await db.query(
      "UPDATE scheduled_posts SET status = 'failed', updated_at = NOW() WHERE id = $1",
      [postId]
    );
    
    throw error;
  }
});

// Gestion des erreurs
linkedinQueue.on('failed', (job, err) => {
  console.error(`[LinkedIn Queue] Job ${job.id} failed:`, err.message);
});

linkedinQueue.on('completed', (job, result) => {
  console.log(`[LinkedIn Queue] Job ${job.id} completed:`, result);
});

module.exports = linkedinQueue;
