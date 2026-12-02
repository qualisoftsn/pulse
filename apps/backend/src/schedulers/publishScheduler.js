const db = require('../config/database');

let linkedinQueue = null;
try { linkedinQueue = require('../workers/linkedinWorker'); }
catch (e) { console.warn('[Scheduler] LinkedIn worker non disponible:', e.message); }

const INTERVAL_MS = 60 * 1000; // 1 minute
let running = false;
let started = false;

const runScheduledPublish = async () => {
  if (running) { console.log('[Scheduler] Déjà en cours, skip'); return; }
  running = true;
  try {
    const r = await db.query(
      `SELECT sp.id, sp.platform, sp.scheduled_at, sp.brief_id, sp.tenant_id,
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

const start = () => {
  if (started) return;
  started = true;
  
  // Scan initial après 3 secondes (laisse le temps aux routes de démarrer)
  setTimeout(() => {
    console.log('[Scheduler] Scan initial dans 3s...');
    runScheduledPublish();
  }, 3000);
  
  // Puis toutes les minutes
  setInterval(runScheduledPublish, INTERVAL_MS);
  console.log(`[Scheduler] Demarre avec setInterval (${INTERVAL_MS / 1000}s)`);
};

module.exports = { start, runScheduledPublish };
