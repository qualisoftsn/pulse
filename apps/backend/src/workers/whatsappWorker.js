const Bull = require('bull');
const axios = require('axios');
const db = require('../config/database');

const whatsappQueue = new Bull('whatsapp-publish', process.env.REDIS_URL || 'redis://pulse-redis:6379');

whatsappQueue.process(async (job) => {
  const { postId, tenantId, content, accessToken, phoneNumberId, recipientPhone, templateName } = job.data;
  console.log(`[WhatsApp Worker] Sending message for post ${postId} to ${recipientPhone}`);

  try {
    const WA_VERSION = 'v19.0';
    const base = `https://graph.facebook.com/${WA_VERSION}/${phoneNumberId}/messages`;

    let payload;
    if (templateName) {
      // Envoi via template approuvé
      payload = {
        messaging_product: 'whatsapp',
        to: recipientPhone,
        type: 'template',
        template: {
          name: templateName,
          language: { code: 'fr' },
          components: [{ type: 'body', parameters: [{ type: 'text', text: content }] }],
        },
        access_token: accessToken,
      };
    } else {
      // Message texte simple (uniquement si conversation ouverte < 24h)
      payload = {
        messaging_product: 'whatsapp',
        to: recipientPhone,
        type: 'text',
        text: { body: content },
        access_token: accessToken,
      };
    }

    const response = await axios.post(base, payload, { timeout: 30000 });
    const waMessageId = response.data.messages?.[0]?.id;
    console.log(`[WhatsApp Worker] Sent: ${waMessageId}`);

    await db.query(
      `UPDATE scheduled_posts SET status='published', published_url=$1, published_at=NOW(), updated_at=NOW() WHERE id=$2`,
      [`whatsapp:${waMessageId}`, postId]
    );

    return { success: true, waMessageId };
  } catch (error) {
    console.error(`[WhatsApp Worker] Error for post ${postId}:`, error.response?.data || error.message);
    await db.query("UPDATE scheduled_posts SET status='failed', updated_at=NOW() WHERE id=$1", [postId]);
    throw error;
  }
});

whatsappQueue.on('failed', (job, err) => console.error(`[WhatsApp Queue] Job ${job.id} failed:`, err.message));
whatsappQueue.on('completed', (job, result) => console.log(`[WhatsApp Queue] Job ${job.id} completed:`, result));

module.exports = whatsappQueue;
