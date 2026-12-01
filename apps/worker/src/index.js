require('dotenv').config();
const Queue = require('bull');
const { Pool } = require('pg');
const axios = require('axios');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const REDIS_HOST = process.env.REDIS_HOST || 'pulse-redis';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379');
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://127.0.0.1:11434/api/generate';
const MODEL_NAME = process.env.MODEL_NAME || 'qwen2.5:7b';

const briefQueue = new Queue('brief-generation', {
  redis: { host: REDIS_HOST, port: REDIS_PORT },
});

async function generateBriefWithAI(coreTopic, speaker) {
  const prompt = `
Tu es Abthiong, CEO de Qualisoft (Sénégal), 40 ans d'expérience en stratégie, finance et tech.
Sujet : "${coreTopic}"
RÈGLES ABSOLUES :
1. Raconte une HISTOIRE vraie ou réaliste
2. Cite des CHIFFRES concrets (FCFA, pourcentages, délais)
3. Crée de l'ÉMOTION (peur, urgence, soulagement)
4. PAS de phrases bateaux
5. Le narrateur est TOUJOURS Abthiong ("je", "nous chez Qualisoft")
Réponds UNIQUEMENT avec un JSON valide :
{
  "youtube_title": "Titre SEO URGENT avec un chiffre (max 60 car.)",
  "youtube_description": "120 mots. Histoire choc + 3 enseignements + 3 hashtags locaux.",
  "junior_shooting_script": "EXACTEMENT 5 scènes au format : [Durée] | [Action caméra] | [Texte écran] | [Parole d'Abthiong]. Progression : problème → urgence → action → résultat → CTA.",
  "tiktok_reels_hook": "Phrase choc 5-7 mots + son tendance",
  "linkedin_ceo_post": "150 mots. Accroche choc, histoire personnelle, 1 conseil concret, question ouverte, 3 hashtags."
}
  `;
  const startTime = Date.now();
  const response = await axios.post(OLLAMA_URL, {
    model: MODEL_NAME, prompt, stream: false, format: 'json',
    options: { temperature: 0.75, top_p: 0.9 },
  }, { timeout: 300000 });
  const duration = Date.now() - startTime;
  let raw = response.data.response.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
  return { brief: JSON.parse(raw), duration };
}

briefQueue.process(async (job) => {
  const { briefId, tenantId, coreTopic, speaker } = job.data;
  console.log(`\n🔄 [Worker] Job ${job.id} : "${coreTopic}"`);
  try {
    const { brief, duration } = await generateBriefWithAI(coreTopic, speaker);
    console.log(`✅ [Worker] Généré en ${duration}ms`);
    await pool.query(
      `UPDATE briefs SET youtube_title=$1, youtube_description=$2, junior_shooting_script=$3,
       tiktok_reels_hook=$4, linkedin_ceo_post=$5, ai_model_used=$6, generation_duration_ms=$7,
       status='draft', updated_at=NOW() WHERE id=$8 AND tenant_id=$9`,
      [brief.youtube_title, brief.youtube_description, brief.junior_shooting_script,
       brief.tiktok_reels_hook, brief.linkedin_ceo_post, MODEL_NAME, duration, briefId, tenantId]
    );
    console.log(`💾 [Worker] Brief ${briefId} sauvegardé`);
    return { success: true, briefId };
  } catch (error) {
    console.error(`❌ [Worker] Job ${job.id} :`, error.message);
    await pool.query(`UPDATE briefs SET status='failed', updated_at=NOW() WHERE id=$1`, [briefId]);
    throw error;
  }
});

briefQueue.on('completed', (job) => console.log(`✅ Job ${job.id} terminé`));
briefQueue.on('failed', (job, err) => console.error(`❌ Job ${job.id} : ${err.message}`));

console.log('🚀 Qualisoft Pulse Worker démarré');
console.log(`📡 Redis : ${REDIS_HOST}:${REDIS_PORT}`);
console.log(`🤖 Ollama : ${OLLAMA_URL}`);
console.log(`🧠 Modèle : ${MODEL_NAME}`);
