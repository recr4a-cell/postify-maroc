'use strict';
const { generateBackground, rateLimited } = require('../lib/ai');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0] || 'unknown';
  if (rateLimited(ip, Number(process.env.IMAGE_LIMIT_PER_HOUR || 10), 'img')) return res.status(429).json({ error: 'طلبات بزاف. عاود من بعد ساعة.' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    res.status(200).json(await generateBackground(body));
  } catch (e) { res.status(e.status || 500).json({ error: e.message }); }
};
