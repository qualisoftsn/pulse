const axios = require('axios');

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://host.docker.internal:11434/api/generate';
const MODEL_NAME = process.env.MODEL_NAME || 'qwen2.5:7b';

/**
 * Génère un brief expert via Qwen local
 * @param {string} coreTopic - Sujet central
 * @param {string} speaker - Intervenant
 * @returns {Promise<Object>} Brief généré en JSON
 */
async function generateBrief(coreTopic, speaker) {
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

  try {
    const response = await axios.post(
      OLLAMA_URL,
      {
        model: MODEL_NAME,
        prompt: prompt,
        stream: false,
        format: 'json',
        options: { temperature: 0.75, top_p: 0.9 },
      },
      { timeout: 300000 } // 5 minutes pour le CPU
    );

    // Nettoyage du JSON
    let rawText = response.data.response;
    rawText = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
    
    return JSON.parse(rawText);
  } catch (error) {
    console.error('❌ Erreur Ollama:', error.message);
    throw new Error(`Échec de la génération IA : ${error.message}`);
  }
}

module.exports = { generateBrief };
