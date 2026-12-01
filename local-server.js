// Serveur local sans dépendance : sert /public et l'API.
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

// Chargement minimal du fichier .env
const envFile = path.join(__dirname, '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const { generateWithGemini, generateBackground, rateLimited, aiEnabled, imagesEnabled } = require('./lib/ai');

const PUBLIC = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };

function send(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/status') return send(res, 200, { ai: aiEnabled(), images: imagesEnabled() });
  if (url.pathname === '/api/generate' || url.pathname === '/api/background') {
    const img = url.pathname === '/api/background';
    if (req.method !== 'POST') return send(res, 405, { error: 'Méthode non autorisée' });
    if (rateLimited(req.socket.remoteAddress, img ? Number(process.env.IMAGE_LIMIT_PER_HOUR || 10) : undefined, img ? 'img' : 'text')) return send(res, 429, { error: 'طلبات بزاف. عاود من بعد ساعة.', fallback: true });
    let raw = '';
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 20000) return send(res, 413, { error: 'Requête trop grande' });
    }
    try {
      const body = JSON.parse(raw || '{}');
      return send(res, 200, await (img ? generateBackground(body) : generateWithGemini(body)));
    } catch (e) {
      return send(res, e.status || 500, { error: e.message, fallback: true });
    }
  }
  const file = path.normalize(path.join(PUBLIC, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname)));
  if (!file.startsWith(PUBLIC)) return send(res, 403, { error: 'Interdit' });
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, { error: 'Introuvable' });
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});

const PORT = Number(process.env.PORT || 3000);
server.listen(PORT, () => console.log(`Postify Maroc → http://localhost:${PORT}  (texte IA : ${aiEnabled() ? 'oui' : 'non'} · fonds IA : ${imagesEnabled() ? 'oui' : 'non'})`));
