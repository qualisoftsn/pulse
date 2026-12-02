const db = require('../config/database');

let linkedinQueue = null, facebookQueue = null, instagramQueue = null, whatsappQueue = null;
try { linkedinQueue = require('../workers/linkedinWorker'); } catch (e) { console.warn('[Scheduler] LinkedIn worker non disponible'); }
try { facebookQueue = require('../workers/facebookWorker'); } catch (e) { console.warn('[Scheduler] Facebook worker non disponible'); }
try { instagramQueue = require('../workers/instagramWorker'); } catch (e) { console.warn('[Scheduler] Instagram worker non disponible'); }
try { whatsappQueue = require('../workers/whatsappWorker'); } catch (e) { console.warn('[Scheduler] WhatsApp worker non disponible'); }

const INTERVAL_MS = 60 * 1000;
let running = false, started = false;

const runScheduledPublish = async () => {
  if (running) return;
  running = true;
  try {
    const r = await db.query(
      `SELECT sp.id, sp.platform, sp.scheduled_at, sp.brief_id, sp.tenant_id,
              b.linkedin_ceo_post, b.facebook_post, b.tiktok_reels_hook,
              b.instagram_caption, b.youtube_description, b.core_topic,
              ot.access_token, ot.page_id, ot.ig_user_id, ot.phone_number_id, ot.linkedin_member_id
       FROM scheduled_posts sp
       LEFT JOIN briefs b ON b.id = sp.brief_id
       LEFT JOIN oauth_tokens ot ON ot.tenant_id = sp.tenant_id AND ot.platform = sp.platform
       WHERE sp.status = 'scheduled' AND sp.scheduled_at <= NOW()
       ORDER BY sp.scheduled_at ASC LIMIT 50`
    );

    if (r.rows.length === 0) return;
    console.log(`[Scheduler] ${r.rows.length} post(s) a publier`);

    const contentMap = {
      linkedin: 'linkedin_ceo_post',
      facebook: 'facebook_post',
      instagram: 'instagram_caption',
      tiktok: 'tiktok_reels_hook',
      youtube: 'youtube_description',
      whatsapp: 'linkedin_ceo_post',
    };

    const queueMap = { linkedin: linkedinQueue, facebook: facebookQueue, instagram: instagramQueue, whatsapp: whatsappQueue };

    for (const post of r.rows) {
      try {
        const contentField = contentMap[post.platform];
        const content = post[contentField] || post.core_topic;
        if (!content) { console.warn(`[Scheduler] Post ${post.id} sans contenu`); continue; }
        if (!post.access_token) { console.warn(`[Scheduler] Post ${post.id} sans token ${post.platform}`); await db.query("UPDATE scheduled_posts SET status='failed', updated_at=NOW() WHERE id=$1", [post.id]); continue; }

        const queue = queueMap[post.platform];
        if (!queue) { console.log(`[Scheduler] Post ${post.id} ${post.platform} -> publication auto pas encore supportee`); continue; }

        const jobData = { postId: post.id, tenantId: post.tenant_id, content, accessToken: post.access_token };
        if (post.platform === 'linkedin') jobData.linkedinMemberId = post.linkedin_member_id;
        if (post.platform === 'facebook') jobData.pageId = post.page_id;
        if (post.platform === 'instagram') { jobData.igUserId = post.ig_user_id; jobData.pageId = post.page_id; }
        if (post.platform === 'whatsapp') jobData.phoneNumberId = post.phone_number_id;

        const job = await queue.add(jobData);
        await db.query("UPDATE scheduled_posts SET status='queued', updated_at=NOW() WHERE id=$1", [post.id]);
        console.log(`[Scheduler] Post ${post.id} -> file ${post.platform} (job ${job.id})`);
      } catch (e) { console.error(`[Scheduler] Erreur post ${post.id}:`, e.message); }
    }
  } catch (e) { console.error('[Scheduler] Erreur globale:', e.message); }
  finally { running = false; }
};

const start = () => {
  if (started) return;
  started = true;
  setTimeout(() => { console.log('[Scheduler] Scan initial dans 3s...'); runScheduledPublish(); }, 3000);
  setInterval(runScheduledPublish, INTERVAL_MS);
  console.log(`[Scheduler] Demarre avec setInterval (${INTERVAL_MS / 1000}s)`);
};

module.exports = { start, runScheduledPublish };
