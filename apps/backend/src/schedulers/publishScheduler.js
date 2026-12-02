const cron = require('node-cron');
const db = require('../config/database');

let linkedinQueue = null;
try { linkedinQueue = require('../workers/linkedinWorker'); }
catch (e) { console.warn('[Scheduler] LinkedIn worker non disponible:', e.message); }

// Scan toutes les minutes
const JOB_NAME = 'publish-scheduler';
let running = false;

const runScheduledPublish = async () => {
  if (running) { console.log('[Scheduler] Déjà en cours, skip'); return; }
  running = true;
  try {
    // Posts scheduled dont l'heure est arrivée
    const r = await db.query(
      `SELECT sp.id, sp.platform, sp.scheduled_at, sp.brief_id,
              b.linkedin_ceo_post, b.facebook_post, b.tiktok_reels_hook,
              b.instagram_caption, b.youtube_description, b.core_topic,
              ot.access_token, ot.linkedin_member_id
       FROM scheduled_posts sp
       LEFT JOIN briefs b ON b.id = sp.brief_id
       LEFT JOIN oauth_tokens ot ON ot.tenant_id = sp.tenant_id AND ot.platform = sp.platform
       WHERE sp.status = 'scheduled' AND sp.scheduled_at <= NOW()
       ORDER BY sp.scheduled_at ASC
       LIMIT 50`
    );

    if (r.rows.length === 0) return;
    console.log(`[Scheduler] ${r.rows.length} post(s) a publier`);

    for (const post of r.rows) {
      try {
        // Contenu adapté à la plateforme
        const contentMap = {
          linkedin: post.linkedin_ceo_post,
          facebook: post.facebook_post,
          instagram: post.instagram_caption,
          tiktok: post.tiktok_reels_hook,
          youtube: post.youtube_description,
        };
        const content = contentMap[post.platform] || post.core_topic;
        if (!content) {
          console.warn(`[Scheduler] Post ${post.id} sans contenu, skip`);
          continue;
        }

        if (post.platform === 'linkedin') {
          if (!post.access_token) {
            console.warn(`[Scheduler] Post ${post.id} sans token LinkedIn, skip`);
            await db.query("UPDATE scheduled_posts SET status='failed', updated_at=NOW() WHERE id=$1", [post.id]);
            continue;
          }
          const job = await linkedinQueue.add({
            postId: post.id,
            tenantId: post.tenant_id,
            content,
            accessToken: post.access_token,
            linkedinMemberId: post.linkedin_member_id,
          });
          await db.query("UPDATE scheduled_posts SET status='queued', updated_at=NOW() WHERE id=$1", [post.id]);
          console.log(`[Scheduler] Post ${post.id} -> file LinkedIn (job ${job.id})`);
        } else {
          console.log(`[Scheduler] Post ${post.id} platform=${post.platform} -> publication auto pas encore supportee`);
        }
      } catch (e) {
        console.error(`[Scheduler] Erreur post ${post.id}:`, e.message);
      }
    }
  } catch (e) {
    console.error('[Scheduler] Erreur globale:', e.message);
  } finally {
    running = false;
  }
};

// Démarrer le cron (toutes les minutes)
const start = () => {
  cron.schedule('* * * * *', runScheduledPublish, {
    scheduled: true,
    timezone: 'Africa/Dakar',
  });
  console.log('[Scheduler] Cron publication planifiee demarre (scan chaque minute, fuseau Africa/Dakar)');
  // Scan immédiat au démarrage
  setTimeout(runScheduledPublish, 3000);
};

module.exports = { start, runScheduledPublish };
