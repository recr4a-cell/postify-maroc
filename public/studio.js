// ستوديو: حيدان الخلفية + خلفية احترافية + الضو والألوان + الظل
(function () {
  'use strict';
  const SIZE = 1200;
  const BG_LIB = 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm';

  const PRESETS = {
    studio: { label: 'ستوديو بيض', ai: 'clean white seamless photo studio backdrop with soft shadows' },
    beige: { label: 'بيج دافي', ai: 'warm beige minimal studio backdrop, soft daylight' },
    marble: { label: 'رخام', ai: 'white marble tabletop with soft blurred luxury interior background' },
    wood: { label: 'خشب', ai: 'rustic wooden table with blurred warm cafe background' },
    zellige: { label: 'زليج مغربي', ai: 'moroccan zellige tile wall and table, warm riad light' },
    essaouira: { label: 'بحر الصويرة', ai: 'blurred atlantic ocean beach at golden hour, Essaouira, wooden surface in foreground' },
    dark: { label: 'كحل فخم', ai: 'dark luxury studio backdrop with dramatic rim light' },
    color: { label: 'لون من اختيارك', ai: null },
  };

  const S = {
    source: null, sourceBlob: null, cutout: null, bg: 'original', preset: 'studio', aiImg: null, color: '#e9c46a',
    scale: 1, x: 0, y: 0, shadow: 0.6, reflection: false, brightness: 1, contrast: 1, saturation: 1, warmth: 0,
  };
  let canvas, ctx, onChange = () => {};

  function init(c, cb) { canvas = c; canvas.width = canvas.height = SIZE; ctx = canvas.getContext('2d'); onChange = cb || onChange; }
  function setSource(img, blob) {
    Object.assign(S, { source: img, sourceBlob: blob || null, cutout: null, bg: 'original', aiImg: null, scale: 1, x: 0, y: 0, brightness: 1, contrast: 1, saturation: 1, warmth: 0 });
    draw();
  }

  // ---------- حيدان الخلفية (كيتدار ف المتصفح) ----------
  let lib;
  async function removeBg(progress) {
    if (!S.source) throw new Error('حط تصويرة الأول.');
    // نصغرو التصويرة (max 1024px) باش التيليفون ما يتبلوكاش
    const MAX = 1024, sc = Math.min(1, MAX / Math.max(S.source.width, S.source.height));
    const small = document.createElement('canvas'); small.width = Math.round(S.source.width * sc); small.height = Math.round(S.source.height * sc);
    small.getContext('2d').drawImage(S.source, 0, 0, small.width, small.height);
    const input = await new Promise((r) => small.toBlob(r, 'image/jpeg', 0.92));
    await new Promise((r) => setTimeout(r, 50)); // نخليو الشاشة تبين «كنخدم» قبل الحساب
    const cfg = {
      model: 'isnet_quint8',
      output: { format: 'image/png' },
      progress: (key, cur, total) => progress && total && progress(key.startsWith('fetch') ? 'كيتشارجا الموديل (مرة وحدة)' : 'كنحيد الخلفية', Math.round((cur / total) * 100)),
    };
    let blob;
    try { blob = await inWorker(input, cfg.progress); }
    catch (e) { console.warn('worker failed, fallback', e); lib = lib || (await import(BG_LIB)); blob = await lib.removeBackground(input, cfg); }
    const img = await loadImg(URL.createObjectURL(blob));
    S.cutout = trim(img);
    if (S.bg === 'original') S.bg = 'preset';
    autoEnhance(false);
    draw();
  }
  function inWorker(input, progress) {
    return new Promise((resolve, reject) => {
      let w;
      try { w = new Worker('bg-worker.js', { type: 'module' }); } catch (e) { return reject(e); }
      w.onmessage = (e) => {
        const m = e.data;
        if (m.type === 'progress') progress && progress(m.key, m.cur, m.total);
        else { w.terminate(); m.type === 'done' ? resolve(m.blob) : reject(new Error(m.message)); }
      };
      w.onerror = (e) => { w.terminate(); reject(new Error(e.message || 'worker error')); };
      w.postMessage(input);
    });
  }
  function toCanvas(img) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); return c; }
  function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
  function trim(img) {
    const c = toCanvas(img); const g = c.getContext('2d'); const d = g.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 <= x0 || y1 <= y0) throw new Error('ما لقيناش المنتوج ف التصويرة. جرب تصويرة فيها المنتوج واضح.');
    const out = document.createElement('canvas'); out.width = x1 - x0 + 2; out.height = y1 - y0 + 2;
    out.getContext('2d').drawImage(c, -x0, -y0); return out;
  }

  // ---------- خلفية بالذكاء الاصطناعي (عبر السيرفر) ----------
  async function aiBackground(extra) {
    const p = PRESETS[S.preset];
    const r = await fetch('api/background', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scene: (p && p.ai) || 'elegant studio backdrop', extra: extra || '' }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.image) throw new Error(j.error || 'خدمة الذكاء الاصطناعي ما خدامةش دابا.');
    S.aiImg = await loadImg(j.image); S.bg = 'ai'; draw();
  }

  // ---------- ديكور من وصف بالدارجة (Pollinations، بلاش بلا حساب) ----------
  const STYLE_HINTS = {
    elegant: 'luxury elegant mood, soft dramatic lighting, deep rich tones with subtle gold accents',
    moderne: 'modern clean look, bright vivid colors, crisp soft daylight',
    traditionnel: 'traditional Moroccan riad atmosphere, zellige tiles, carved wood, warm golden light',
    minimaliste: 'minimalist, plain soft pastel backdrop, lots of empty space, soft even light',
    promotionnel: 'bold vibrant colorful energetic backdrop, high contrast, festive',
  };
  async function buildPrompt(desc, style, translate) {
    let scene = desc;
    if (translate) { try { scene = await translate(desc); } catch (e) { console.warn('translate failed', e); } }
    return `Professional product photography background: ${scene}. ${STYLE_HINTS[style] || ''}. Empty flat surface in the lower center to place a product, no product, no people, no text, no logo, square 1:1, photorealistic, commercial advertising photo.`;
  }
  async function useBackground(file) {
    const img = await loadImg(URL.createObjectURL(file));
    S.aiImg = img; S.bg = 'ai'; draw();
  }
  async function generateFromText(desc, style, translate, onWait) {
    let scene = desc;
    if (translate) { try { scene = await translate(desc); } catch (e) { console.warn('translate failed', e); } }
    const prompt = `Professional product photography background: ${scene}. ${STYLE_HINTS[style] || ''}. Empty flat surface in the lower center to place a product, no product, no people, no text, no logo, shallow depth of field, photorealistic, high detail, commercial advertising photo.`;
    const load = (seed) => new Promise((res, rej) => {
      const url = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt.slice(0, 900)) + '?width=1024&height=1024&nologo=true&model=flux&seed=' + seed;
      const i = new Image(); i.crossOrigin = 'anonymous';
      const t = setTimeout(() => rej(new Error('timeout')), 90000);
      i.onload = () => { clearTimeout(t); res(i); };
      i.onerror = () => { clearTimeout(t); rej(new Error('error')); };
      i.src = url;
    });
    let img = null;
    for (let attempt = 1; attempt <= 3 && !img; attempt++) {
      if (attempt > 1) { onWait && onWait(attempt); await new Promise((r) => setTimeout(r, 16000)); } // الخدمة المجانية: طلب كل 15 ثانية
      try {
        const i = await load(Math.floor(Math.random() * 1e6));
        if (i.naturalWidth === 1024 && i.naturalHeight === 1024) img = i; // صورة «Busy right now» كتجي بحجم آخر
      } catch (e) { /* نعاودو */ }
    }
    if (!img) throw new Error('الخدمة المجانية ديال الصور عامرة دابا. تسنى دقيقة وعاود، ولا ستعمل الديكورات الجاهزة.');
    S.aiImg = img; S.bg = 'ai'; draw();
  }

  // ---------- تحسين أوتوماتيكي ----------
  function autoEnhance(redraw = true) {
    const src = S.cutout || S.source; if (!src) return;
    const c = document.createElement('canvas'); const w = (c.width = 64), h = (c.height = Math.max(1, Math.round((64 * src.height) / src.width)));
    const g = c.getContext('2d'); g.drawImage(src, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data; let sum = 0, n = 0, lo = 255, hi = 0;
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; sum += l; n++; if (l < lo) lo = l; if (l > hi) hi = l; }
    if (!n) return;
    const avg = sum / n / 255;
    S.brightness = +Math.min(1.45, Math.max(0.85, 0.56 / avg)).toFixed(2);
    S.contrast = +(hi - lo < 170 ? 1.15 : 1.06).toFixed(2);
    S.saturation = 1.12; S.warmth = 0.05;
    if (redraw) draw();
  }

  // ---------- الخلفيات المرسومة ----------
  function floorY() { return SIZE * 0.8; }
  function drawPreset() {
    const W = SIZE, H = SIZE, f = floorY();
    const lin = (stops, x0 = 0, y0 = 0, x1 = 0, y1 = H) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
    const rad = (stops, cx = W / 2, cy = H * 0.45, r = W * 0.8) => { const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
    switch (S.preset) {
      case 'beige': ctx.fillStyle = rad([[0, '#f7ecdc'], [1, '#d9c2a3']]); ctx.fillRect(0, 0, W, H); ctx.fillStyle = lin([[0, 'rgba(120,80,40,.0)'], [1, 'rgba(120,80,40,.18)']], 0, f - 40, 0, H); ctx.fillRect(0, f - 40, W, H); break;
      case 'marble': {
        ctx.fillStyle = lin([[0, '#d8d4cf'], [0.7, '#bdb7b0']]); ctx.fillRect(0, 0, W, f);
        ctx.fillStyle = lin([[0, '#f4f2ee'], [1, '#e3dfd9']], 0, f, 0, H); ctx.fillRect(0, f - 30, W, H);
        ctx.save(); ctx.beginPath(); ctx.rect(0, f - 30, W, H); ctx.clip(); ctx.strokeStyle = 'rgba(120,115,110,.35)';
        let seed = 7; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
        for (let k = 0; k < 7; k++) { ctx.lineWidth = 1 + rnd() * 2.5; ctx.beginPath(); let x = rnd() * W, y = f - 30; ctx.moveTo(x, y); while (y < H) { x += (rnd() - 0.4) * 60; y += 20 + rnd() * 30; ctx.lineTo(x, y); } ctx.stroke(); }
        ctx.restore(); ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(0, f - 32, W, 3); break;
      }
      case 'wood': {
        ctx.fillStyle = rad([[0, '#6b4a33'], [1, '#2e1d12']]); ctx.fillRect(0, 0, W, f);
        for (let i = 0; i < 9; i++) { ctx.fillStyle = `rgba(255,210,150,${0.05 + (i % 3) * 0.03})`; ctx.beginPath(); ctx.arc(120 + i * 130, 200 + (i % 2) * 160, 50 + (i % 3) * 30, 0, 7); ctx.fill(); }
        ctx.fillStyle = lin([[0, '#a0703f'], [1, '#6e4524']], 0, f, 0, H); ctx.fillRect(0, f - 30, W, H);
        ctx.strokeStyle = 'rgba(60,30,10,.35)'; ctx.lineWidth = 2;
        for (let y = f; y < H; y += 26) { ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(W * 0.3, y + 6, W * 0.6, y - 6, W, y + 3); ctx.stroke(); }
        break;
      }
      case 'zellige': {
        ctx.fillStyle = '#1f5c52'; ctx.fillRect(0, 0, W, f);
        const step = 80;
        for (let y = 0; y < f; y += step) for (let x = 0; x < W; x += step) {
          ctx.fillStyle = (x / step + y / step) % 2 ? '#e9c46a' : '#f3ede0'; star(x + step / 2, y + step / 2, step * 0.36); ctx.fill();
          ctx.fillStyle = '#b5452b'; ctx.beginPath(); ctx.arc(x, y, step * 0.12, 0, 7); ctx.fill();
        }
        ctx.fillStyle = lin([[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.45)']], 0, 0, 0, f); ctx.fillRect(0, 0, W, f);
        ctx.fillStyle = lin([[0, '#e8d9bd'], [1, '#cdb48b']], 0, f, 0, H); ctx.fillRect(0, f - 30, W, H); break;
      }
      case 'essaouira': {
        ctx.fillStyle = lin([[0, '#f6b26b'], [0.45, '#f9d9a6'], [0.62, '#9fc7d4']]); ctx.fillRect(0, 0, W, f);
        ctx.fillStyle = 'rgba(255,240,200,.8)'; ctx.beginPath(); ctx.arc(W * 0.75, H * 0.38, 70, 0, 7); ctx.fill();
        ctx.fillStyle = lin([[0, '#5f9bb0'], [1, '#2f6f86']], 0, H * 0.55, 0, f); ctx.fillRect(0, H * 0.55, W, f - H * 0.55);
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; for (let y = H * 0.58; y < f; y += 22) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y + 4); ctx.stroke(); }
        ctx.filter = 'blur(6px)'; ctx.drawImage(canvas, 0, 0); ctx.filter = 'none';
        ctx.fillStyle = lin([[0, '#c89b6d'], [1, '#8d6440']], 0, f, 0, H); ctx.fillRect(0, f - 30, W, H); break;
      }
      case 'dark': ctx.fillStyle = rad([[0, '#3a3a40'], [0.6, '#151518'], [1, '#050506']]); ctx.fillRect(0, 0, W, H); ctx.fillStyle = lin([[0, 'rgba(255,255,255,.06)'], [1, 'rgba(255,255,255,0)']], 0, f - 30, 0, H); ctx.fillRect(0, f - 30, W, H); break;
      case 'color': { const c = S.color; ctx.fillStyle = rad([[0, shade(c, 0.25)], [1, shade(c, -0.25)]]); ctx.fillRect(0, 0, W, H); ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(0, f - 30, W, H); break; }
      default: ctx.fillStyle = rad([[0, '#ffffff'], [1, '#dcdcdc']], W / 2, H * 0.4, W * 0.75); ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = lin([[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.08)']], 0, f - 60, 0, H); ctx.fillRect(0, f - 60, W, H);
    }
  }
  function star(cx, cy, r) { ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = (Math.PI / 8) * i, rr = i % 2 ? r * 0.55 : r; ctx.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)); } ctx.closePath(); }
  function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.round(Math.min(255, Math.max(0, k > 0 ? v + (255 - v) * k : v * (1 + k)))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
  function cover(img) { const sc = Math.max(SIZE / img.width, SIZE / img.height); const w = img.width * sc, h = img.height * sc; ctx.drawImage(img, (SIZE - w) / 2, (SIZE - h) / 2, w, h); }

  function filtered(src) {
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const g = c.getContext('2d');
    g.filter = `brightness(${S.brightness}) contrast(${S.contrast}) saturate(${S.saturation})`; g.drawImage(src, 0, 0); g.filter = 'none';
    if (S.warmth) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = S.warmth > 0 ? `rgba(255,150,50,${S.warmth * 0.35})` : `rgba(60,130,255,${-S.warmth * 0.35})`; g.fillRect(0, 0, c.width, c.height); }
    return c;
  }

  function draw() {
    if (!ctx || !S.source) return;
    ctx.clearRect(0, 0, SIZE, SIZE);
    if (!S.cutout) { cover(filtered(S.source)); onChange(); return; }
    if (S.bg === 'ai' && S.aiImg) cover(S.aiImg); else if (S.bg === 'original') cover(S.source); else drawPreset();
    const p = filtered(S.cutout);
    const maxH = SIZE * 0.62 * S.scale, maxW = SIZE * 0.8 * S.scale;
    const k = Math.min(maxH / p.height, maxW / p.width); const w = p.width * k, h = p.height * k;
    const cx = SIZE / 2 + S.x * SIZE * 0.3; const bottom = floorY() + S.y * SIZE * 0.15; const x = cx - w / 2, y = bottom - h;
    if (S.shadow > 0) {
      const g = ctx.createRadialGradient(cx, bottom, 0, cx, bottom, w * 0.6);
      g.addColorStop(0, `rgba(0,0,0,${0.55 * S.shadow})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save(); ctx.translate(cx, bottom); ctx.scale(1, 0.14); ctx.translate(-cx, -bottom); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, bottom, w * 0.6, 0, 7); ctx.fill(); ctx.restore();
      ctx.save(); ctx.shadowColor = `rgba(0,0,0,${0.3 * S.shadow})`; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18; ctx.drawImage(p, x, y, w, h); ctx.restore();
    }
    if (S.reflection) {
      // انعكاس كيتلاشى بالشوية
      const r = document.createElement('canvas'); r.width = Math.ceil(w); r.height = Math.ceil(h * 0.45); const rg = r.getContext('2d');
      rg.translate(0, h); rg.scale(1, -1); rg.drawImage(p, 0, 0, w, h); rg.setTransform(1, 0, 0, 1, 0, 0);
      const fade = rg.createLinearGradient(0, 0, 0, r.height); fade.addColorStop(0, 'rgba(0,0,0,.3)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
      rg.globalCompositeOperation = 'destination-in'; rg.fillStyle = fade; rg.fillRect(0, 0, r.width, r.height);
      ctx.drawImage(r, x, bottom);
    }
    ctx.drawImage(p, x, y, w, h);
    onChange();
  }

  window.Studio = { PRESETS, state: S, init, setSource, removeBg, aiBackground, generateFromText, buildPrompt, useBackground, autoEnhance, draw, canvas: () => canvas };
})();
