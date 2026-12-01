// Génération de texte via l'API Gemini (offre gratuite Google AI Studio).
// Côté serveur uniquement : la clé n'est jamais envoyée au navigateur.
'use strict';

const LANGS = {
  fr: 'français',
  darija: 'darija marocaine écrite en lettres arabes (pas en lettres latines)',
  ar: 'arabe standard moderne',
};
const PLATFORMS = {
  instagram: 'Instagram (8 à 12 hashtags pertinents, emojis modérés)',
  facebook: 'Facebook (texte un peu plus descriptif, 3 à 5 hashtags)',
  whatsapp: 'WhatsApp / statut WhatsApp (court, direct, aucun hashtag, invitation à répondre)',
};

function clean(v, max = 300) {
  return String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
}

function buildPrompt(d) {
  return `Tu es un rédacteur publicitaire pour les petites entreprises au Maroc.
Écris 3 variantes différentes d'une publication pour ${PLATFORMS[d.platform] || PLATFORMS.instagram}.
Langue : ${LANGS[d.language] || LANGS.fr}.
Ton / style : ${d.style}.
Informations (n'invente aucun prix, aucune promotion ni coordonnée qui n'est pas donnée) :
- Entreprise : ${d.business || 'non précisé'}
- Ville : ${d.city || 'non précisée'}
- Produit / service : ${d.product}
- Description : ${d.description || 'aucune'}
- Prix : ${d.price ? d.price + ' DH' : 'non précisé'}
- Promotion : ${d.promo || 'aucune'}
- Contact : ${d.contact || 'non précisé'}
Réponds uniquement en JSON : {"variants":[{"hook":"accroche courte","body":"description + appel à l'action","hashtags":["#..."]}]}`;
}

async function generateWithGemini(input) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    const e = new Error('الذكاء الاصطناعي ما مفعلش');
    e.status = 503;
    throw e;
  }
  const d = {
    product: clean(input.product, 120),
    description: clean(input.description, 500),
    price: clean(input.price, 30),
    promo: clean(input.promo, 120),
    business: clean(input.business, 120),
    city: clean(input.city, 60),
    contact: clean(input.contact, 160),
    platform: clean(input.platform, 20),
    language: clean(input.language, 10),
    style: clean(input.style, 30),
  };
  if (!d.product) {
    const e = new Error('سمية المنتوج ضرورية.');
    e.status = 400;
    throw e;
  }
  const model = process.env.GEMINI_MODEL || 'gemini-flash-lite-latest';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 20000);
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: buildPrompt(d) }] }],
        generationConfig: { temperature: 0.9, responseMimeType: 'application/json', maxOutputTokens: 1500 },
      }),
      signal: ctrl.signal,
    });
  } finally {
    clearTimeout(t);
  }
  if (!res.ok) {
    const e = new Error(res.status === 429 ? 'سالات الحصة المجانية ديال الذكاء الاصطناعي. عاود من بعد.' : `مشكل ف خدمة الذكاء الاصطناعي (${res.status}).`);
    e.status = res.status === 429 ? 429 : 502;
    throw e;
  }
  const json = await res.json();
  const text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  let parsed;
  try {
    parsed = JSON.parse(text.replace(/^```(json)?|```$/g, '').trim());
  } catch {
    const e = new Error('الجواب ديال الذكاء الاصطناعي ما تقراش.');
    e.status = 502;
    throw e;
  }
  const variants = (parsed.variants || [])
    .slice(0, 3)
    .map((v) => ({
      hook: clean(v.hook, 200),
      body: clean(v.body, 1500),
      hashtags: Array.isArray(v.hashtags) ? v.hashtags.slice(0, 15).map((h) => clean(h, 40)).filter(Boolean) : [],
    }))
    .filter((v) => v.hook || v.body);
  if (!variants.length) {
    const e = new Error('ما وصلات حتى نسخة.');
    e.status = 502;
    throw e;
  }
  if (d.platform === 'whatsapp') variants.forEach((v) => (v.hashtags = []));
  return { variants, source: 'ai' };
}

// Limite simple par adresse IP (mémoire du processus) pour protéger le quota.
const hits = new Map();
function rateLimited(ip, max = Number(process.env.RATE_LIMIT_PER_HOUR || 20), bucket = 'text') {
  const now = Date.now();
  ip = bucket + ':' + ip;
  const arr = (hits.get(ip) || []).filter((t) => now - t < 3600e3);
  if (arr.length >= max) return true;
  arr.push(now);
  hits.set(ip, arr);
  return false;
}

// توليد خلفية بـ Cloudflare Workers AI (Flux Schnell) — حصة مجانية يومية.
async function generateBackground(input) {
  const acc = process.env.CLOUDFLARE_ACCOUNT_ID, tok = process.env.CLOUDFLARE_API_TOKEN;
  if (!acc || !tok) { const e = new Error('توليد الخلفية بالذكاء الاصطناعي ما مفعلش ف هاد السيرفر.'); e.status = 503; throw e; }
  const scene = clean(input.scene, 200) || 'elegant studio backdrop';
  const extra = clean(input.extra, 150);
  const prompt = `Professional product photography background, ${scene}${extra ? ', ' + extra : ''}. Empty surface in the lower center for placing a product, nothing in the center, no product, no people, no text, no logo, shallow depth of field, soft natural light, photorealistic, high detail.`;
  const model = process.env.CLOUDFLARE_IMAGE_MODEL || '@cf/black-forest-labs/flux-1-schnell';
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 45000);
  let res;
  try {
    res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(acc)}/ai/run/${model}`, {
      method: 'POST', headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, steps: 4 }), signal: ctrl.signal,
    });
  } finally { clearTimeout(t); }
  const j = await res.json().catch(() => ({}));
  if (!res.ok || !j?.result?.image) {
    const quota = res.status === 429 || /neuron|limit|quota/i.test(JSON.stringify(j.errors || ''));
    const e = new Error(quota ? 'سالات الحصة المجانية ديال اليوم. عاود غدا ولا ستعمل الخلفيات الجاهزة.' : `مشكل ف خدمة الصور (${res.status}).`);
    e.status = quota ? 429 : 502; throw e;
  }
  return { image: 'data:image/jpeg;base64,' + j.result.image };
}

module.exports = {
  generateWithGemini, generateBackground, rateLimited,
  aiEnabled: () => Boolean(process.env.GEMINI_API_KEY),
  imagesEnabled: () => Boolean(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN),
};
