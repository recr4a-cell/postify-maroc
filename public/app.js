(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  const FORMATS = { square: [1080, 1080], story: [1080, 1920], landscape: [1200, 628] };
  const STYLES = {
    elegant: { bg: '#0e1a2b', text: '#f5efe2', accent: '#c8a45a', head: 'Playfair Display', body: 'Poppins' },
    moderne: { bg: '#ffffff', text: '#16181d', accent: '#ff4d2e', head: 'Poppins', body: 'Poppins' },
    traditionnel: { bg: '#7e3420', text: '#fbf3e4', accent: '#d9b25f', head: 'Playfair Display', body: 'Poppins' },
    minimaliste: { bg: '#f3efe8', text: '#1a1a1a', accent: '#1a1a1a', head: 'Poppins', body: 'Poppins' },
    promotionnel: { bg: '#d62839', text: '#ffffff', accent: '#ffd23f', head: 'Bebas Neue', body: 'Poppins' },
  };

  const EXAMPLES = [
    { emoji: '☕', colors: ['#6f4e37', '#d4a373'], label: 'قهوة', data: { product: 'نص نص ومسمن', business: 'مقهى موگادور', price: '18', promo: 'القهوة الثانية فابور قبل 10', city: 'الصويرة', contact: '06 61 23 45 67', description: 'فطور مغربي بنين قدام البحر.' } },
    { emoji: '🌿', colors: ['#2d6a4f', '#e9c46a'], label: 'تعاونية أركان', data: { product: 'زيت أركان بيو 100 مل', business: 'تعاونية تيفاوت', price: '120', promo: '20%- هاد الويكاند', city: 'أگادير', contact: 'واتساب 06 70 11 22 33', description: 'معصور على البارد بيدين نساء التعاونية، طبيعي 100%.' } },
    { emoji: '💇‍♀️', colors: ['#b5838d', '#ffcdb2'], label: 'صالون تجميل', data: { product: 'براشينغ + حمام بالمنتوجات الطبيعية', business: 'صالون لالة بيوتي', price: '150', promo: '', city: 'مراكش', contact: '05 24 44 55 66 · گيليز', description: 'لحظة ديال الراحة بمنتوجات طبيعية.' } },
    { emoji: '🍲', colors: ['#bc4749', '#f2e8cf'], label: 'ريسطو', data: { product: 'طاجين الدجاج بالحامض المرقد', business: 'دار الطاجين', price: '65', promo: 'التوصيل فابور من جوج أطباق', city: 'فاس', contact: '06 55 44 33 22', description: 'دياري، طايب على خاطرو ف الفاخر.' } },
    { emoji: '🪵', colors: ['#7f5539', '#ddb892'], label: 'صانع تقليدي', data: { product: 'صندوق د الذهب من العرعار', business: 'أتولي العرعار السويري', price: '220', promo: '', city: 'الصويرة', contact: '@atelier.thuya', description: 'منقوش باليد ومرصع بخشب الليمون.' } },
  ];

  const state = {
    img: null, info: {}, platform: 'instagram', format: 'square', style: 'moderne', language: 'darija',
    colors: {}, poster: {}, layout: { photo: 'first', align: 'center', zoom: 1, ox: 0, oy: 0, ty: 0, ts: 1 },
    variants: [], current: 0, aiAvailable: false, source: '',
  };

  // ---------- utilitaires UI ----------
  function showError(msg) { const e = $('#error'); e.textContent = msg; e.hidden = !msg; if (msg) e.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  let toastT;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200); }
  function goTo(n) {
    showError('');
    $$('.step').forEach((s) => (s.hidden = s.id !== 'step-' + n));
    $$('.stepper li').forEach((li) => { const k = +li.dataset.step; li.classList.toggle('active', k === n); li.classList.toggle('done', k < n); });
    $('#intro').hidden = n !== 1;
    const h = $('#step-' + n + ' h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  const isArabic = (s) => /[؀-ۿ]/.test(s || '');

  // ---------- étape 1 : photo ----------
  function loadImageFromSrc(src) {
    return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  }
  async function handleFile(file) {
    showError('');
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return showError('هاد النوع ديال التصاور ما مقبولش. ستعمل JPG ولا PNG ولا WEBP (ف الآيفون: الإعدادات ← الكاميرا ← Formats ← Le plus compatible).');
    if (file.size > 15 * 1024 * 1024) return showError('التصويرة تقيلة بزاف (كتر من 15 ميگا). ختار وحدة خفيفة.');
    const url = URL.createObjectURL(file);
    try { setImage(await loadImageFromSrc(url), url, file); }
    catch { showError('ما قدرناش نقراو هاد التصويرة. جرب وحدة أخرى.'); }
  }
  function setImage(img, src, blob) {
    state.source = img; state.img = null;
    $('#preview').src = src; $('#preview').hidden = false;
    $('#to2').disabled = false;
    Studio.setSource(img, blob); syncStudioUI();
  }
  function exampleImage(ex) {
    const c = document.createElement('canvas'); c.width = c.height = 1000;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 1000, 1000); grad.addColorStop(0, ex.colors[0]); grad.addColorStop(1, ex.colors[1]);
    g.fillStyle = grad; g.fillRect(0, 0, 1000, 1000);
    g.globalAlpha = 0.15; g.fillStyle = '#fff';
    for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(150 + i * 160, 200 + (i % 2) * 600, 120, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.font = '480px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ex.emoji, 500, 540);
    return c.toDataURL('image/png');
  }
  async function loadExample(ex) {
    const src = exampleImage(ex);
    setImage(await loadImageFromSrc(src), src);
    const f = $('#info');
    for (const [k, v] of Object.entries(ex.data)) if (f.elements[k]) f.elements[k].value = v;
    Studio.state.bg = 'original'; Studio.draw();
    goTo(2);
  }

  // ---------- étape 2 : infos ----------
  function readInfo() {
    const f = $('#info'); const d = {};
    for (const el of f.elements) if (el.name) d[el.name] = el.value.trim();
    d.price = d.price.replace(/\s*(dh|mad|درهم)\s*$/i, '').trim();
    return d;
  }
  function validateInfo() {
    const p = $('#info').elements.product;
    if (!p.value.trim()) { p.setAttribute('aria-invalid', 'true'); p.focus(); showError('كتب على الأقل سمية المنتوج ولا الخدمة.'); return false; }
    p.removeAttribute('aria-invalid'); return true;
  }

  // ---------- étape 3 → génération ----------
  function readChoices() {
    for (const k of ['platform', 'format', 'style', 'language']) state[k] = document.querySelector(`input[name=${k}]:checked`).value;
  }
  function initPosterFields() {
    const d = state.info; const s = STYLES[state.style];
    const lang = state.language;
    const tag = { fr: d.description || 'Disponible dès maintenant', darija: 'متوفر دابا', ar: 'متوفر الآن' };
    state.poster = {
      title: d.product, tagline: (d.description || '').split(/[.!؟]/)[0].slice(0, 70) || tag[lang],
      price: d.price ? (lang === 'fr' ? `${d.price} DH` : `${d.price} درهم`) : '', promo: d.promo || '', business: d.business || '', contact: [d.contact, d.city].filter(Boolean).join(' · '),
    };
    state.colors = { bg: s.bg, text: s.text, accent: s.accent };
    for (const [k, id] of Object.entries({ title: 'e-title', tagline: 'e-tagline', price: 'e-price', promo: 'e-promo', business: 'e-business', contact: 'e-contact' })) $('#' + id).value = state.poster[k];
    $('#c-bg').value = s.bg; $('#c-text').value = s.text; $('#c-accent').value = s.accent;
  }

  async function generateText(fresh) {
    const input = { ...state.info, platform: state.platform, language: state.language, style: state.style };
    const userKey = getUserKey();
    const useAI = (state.aiAvailable || !!userKey) && $('#use-ai').checked;
    $('#text-source').textContent = useAI ? 'كنكتبو النص…' : '';
    let variants, source = 'templates', note = '';
    if (useAI) {
      try {
        if (userKey) { variants = await geminiDirect(input, userKey); source = 'ai'; throw 'done'; }
        const r = await fetch('api/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || 'الذكاء الاصطناعي ما خدامش دابا');
        variants = j.variants; source = 'ai';
      } catch (e) { if (e !== 'done') note = ` (الذكاء الاصطناعي ما خدمش: ${e.message})`; }
    }
    if (!variants) {
      variants = PostTemplates.generate(input);
      if (fresh) variants.push(variants.shift());
    }
    state.variants = variants; state.current = 0; state.source = source;
    $('#text-source').textContent = source === 'ai' ? 'النص كتبو الذكاء الاصطناعي — قراه مزيان قبل ما تنشر.' : 'النص من النماذج الجاهزة' + note + '.';
    renderTabs(); showVariant(0);
  }
  function renderTabs() {
    const box = $('#variant-tabs'); box.innerHTML = '';
    state.variants.forEach((_, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.role = 'tab'; b.textContent = 'نسخة ' + (i + 1);
      b.setAttribute('aria-selected', i === state.current); b.onclick = () => showVariant(i); box.appendChild(b);
    });
  }
  function showVariant(i) {
    state.current = i;
    $$('#variant-tabs button').forEach((b, k) => b.setAttribute('aria-selected', k === i));
    const ta = $('#post-text'); ta.value = PostTemplates.format(state.variants[i]);
    ta.dir = isArabic(ta.value) ? 'rtl' : 'ltr'; ta.classList.toggle('rtl', ta.dir === 'rtl');
    updateCount();
  }
  function updateCount() {
    const v = $('#post-text').value; $('#char-count').textContent = v.length;
    $('#wa').href = 'https://wa.me/?text=' + encodeURIComponent(v);
  }

  // ---------- dessin du poster ----------
  const canvas = $('#canvas'); const ctx = canvas.getContext('2d');
  function fontFor(text, weight, size, family) { return `${weight} ${Math.round(size)}px "${isArabic(text) ? 'Cairo' : family}", sans-serif`; }
  function wrap(text, maxW, maxLines) {
    const words = String(text).split(/\s+/).filter(Boolean); const lines = []; let line = '';
    for (const w of words) {
      const t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
    }
    if (line) lines.push(line);
    return lines.length <= maxLines ? lines : null;
  }
  function fit(text, weight, size, family, maxW, maxLines, min) {
    let s = size;
    while (s >= min) { ctx.font = fontFor(text, weight, s, family); const l = wrap(text, maxW, maxLines); if (l) return { lines: l, size: s, font: ctx.font }; s -= 2; }
    ctx.font = fontFor(text, weight, min, family);
    const l = wrap(text, maxW, 99) || [text]; const out = l.slice(0, maxLines);
    if (l.length > maxLines) out[maxLines - 1] = out[maxLines - 1].replace(/\s*\S*$/, '') + '…';
    return { lines: out, size: min, font: ctx.font };
  }
  function drawCover(img, x, y, w, h, radius) {
    const { zoom, ox, oy } = state.layout;
    const sc = Math.max(w / img.width, h / img.height) * zoom;
    const iw = img.width * sc, ih = img.height * sc;
    const dx = x + (w - iw) / 2 + ox * (iw - w) / 2, dy = y + (h - ih) / 2 + oy * (ih - h) / 2;
    ctx.save(); ctx.beginPath();
    if (radius) ctx.roundRect(x, y, w, h, radius); else ctx.rect(x, y, w, h);
    ctx.clip(); ctx.drawImage(img, dx, dy, iw, ih); ctx.restore();
  }
  function star(cx, cy, r) {
    ctx.beginPath();
    for (let i = 0; i < 16; i++) { const a = (Math.PI / 8) * i; const rr = i % 2 ? r * 0.55 : r; ctx.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)); }
    ctx.closePath();
  }
  function zellige(W, H, band, c) {
    ctx.save(); ctx.fillStyle = c.accent;
    const step = band * 1.1;
    for (let x = step / 2; x < W; x += step) { star(x, band / 2, band * 0.38); ctx.fill(); star(x, H - band / 2, band * 0.38); ctx.fill(); }
    for (let y = step * 1.5; y < H - step; y += step) { star(band / 2, y, band * 0.38); ctx.fill(); star(W - band / 2, y, band * 0.38); ctx.fill(); }
    ctx.restore();
  }
  function badge(text, cx, cy, r, c, s) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.18);
    ctx.fillStyle = c.accent; ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = r * 0.15;
    if (s.burst) { ctx.beginPath(); for (let i = 0; i < 32; i++) { const a = (Math.PI / 16) * i, rr = i % 2 ? r * 0.86 : r; ctx.lineTo(rr * Math.cos(a), rr * Math.sin(a)); } ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); }
    ctx.shadowBlur = 0;
    ctx.fillStyle = s.burst || s.light ? (s.light ? '#fff' : '#1b1b1f') : contrastOn(c.accent);
    const f = fit(text, 800, r * 0.42, s.head, r * 1.45, 3, r * 0.16);
    ctx.font = f.font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = isArabic(text) ? 'rtl' : 'ltr';
    const lh = f.size * 1.1; f.lines.forEach((l, i) => ctx.fillText(l, 0, (i - (f.lines.length - 1) / 2) * lh));
    ctx.restore();
  }
  function contrastOn(hex) {
    const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#1b1b1f' : '#ffffff';
  }

  // ---------- outils de dessin ----------
  const HAS_LS = 'letterSpacing' in CanvasRenderingContext2D.prototype;
  function setLS(px) { if (HAS_LS) ctx.letterSpacing = px ? Math.round(px) + 'px' : '0px'; }
  function shape(kind, x, y, w, h, r) {
    ctx.beginPath();
    if (kind === 'arch') { const R = w / 2; ctx.moveTo(x, y + h); ctx.lineTo(x, y + R); ctx.arc(x + R, y + R, R, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath(); }
    else if (kind === 'diag') { ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h * 0.84); ctx.lineTo(x, y + h); ctx.closePath(); }
    else if (kind === 'diagR') { ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w * 0.84, y + h); ctx.lineTo(x, y + h); ctx.closePath(); }
    else if (r) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
  }
  function photo(x, y, w, h, kind, r) {
    const { zoom, ox, oy } = state.layout; const img = state.img;
    const sc = Math.max(w / img.width, h / img.height) * zoom, iw = img.width * sc, ih = img.height * sc;
    ctx.save(); shape(kind, x, y, w, h, r); ctx.clip();
    ctx.drawImage(img, x + (w - iw) / 2 + (ox * (iw - w)) / 2, y + (h - ih) / 2 + (oy * (ih - h)) / 2, iw, ih); ctx.restore();
  }
  function shadow(fn, blur, oy, color) { ctx.save(); ctx.shadowColor = color || 'rgba(0,0,0,.35)'; ctx.shadowBlur = blur; ctx.shadowOffsetY = oy; fn(); ctx.restore(); }
  function blurBg(W, H, color, a) {
    const img = state.img, sc = Math.max(W / img.width, H / img.height) * 1.2;
    ctx.save(); ctx.filter = 'blur(' + Math.round(Math.min(W, H) * 0.035) + 'px)';
    ctx.drawImage(img, (W - img.width * sc) / 2, (H - img.height * sc) / 2, img.width * sc, img.height * sc); ctx.restore();
    ctx.fillStyle = hexA(color, a); ctx.fillRect(0, 0, W, H);
  }
  function pattern(W, H, size, color, a) {
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = size * 0.04;
    for (let y = 0, row = 0; y < H + size; y += size, row++) for (let x = row % 2 ? size / 2 : 0; x < W + size; x += size) { star(x, y, size * 0.32); ctx.stroke(); }
    ctx.restore();
  }
  function split(o, ratio, margin, gap) {
    const { W, H, land, second } = o;
    if (land) {
      const pw = (W - 2 * margin - gap) * ratio;
      const ph = { x: margin, y: margin, w: pw, h: H - 2 * margin }, tx = { x: margin + pw + gap, y: margin, w: W - 2 * margin - pw - gap, h: H - 2 * margin };
      if (second) { ph.x = W - margin - pw; tx.x = margin; }
      return { ph, tx };
    }
    const hh = (H - 2 * margin - gap) * ratio;
    const ph = { x: margin, y: margin, w: W - 2 * margin, h: hh }, tx = { x: margin, y: margin + hh + gap, w: W - 2 * margin, h: H - 2 * margin - hh - gap };
    if (second) { ph.y = H - margin - hh; tx.y = margin; }
    return { ph, tx };
  }

  // ---------- bloc de texte ----------
  function items(o, opt = {}) {
    const { P, c, s, base, story } = o; const head = opt.head || s.head;
    return [
      !opt.noBiz && { text: P.business, w: 600, size: base * 0.03, font: s.body, color: opt.bizColor || c.accent, upper: true, ls: base * 0.006, gap: 0.7 },
      { text: P.title, w: opt.titleW || 800, size: base * (opt.title || 0.066), font: head, color: c.text, lines: 2, lh: 1.08, gap: 0.3, upper: opt.titleUpper },
      opt.rule && { rule: true, len: base * 0.14, size: base * 0.03, color: c.accent, diamond: opt.diamond, gap: 0.25 },
      { text: P.tagline, w: 400, size: base * 0.032, font: s.body, color: hexA(c.text, 0.8), lines: story ? 2 : 1, lh: 1.35, gap: 0.8 },
      !opt.noPrice && P.price && (opt.pricePill
        ? { text: P.price, w: 700, size: base * 0.042, font: s.body, color: contrastOn(c.accent), bg: c.accent, pill: true, gap: 0.8 }
        : { text: P.price, w: opt.priceW || 700, size: base * (opt.price || 0.058), font: opt.priceFont || head, color: opt.priceColor || c.accent, gap: 0.6 }),
      { text: P.contact, w: 500, size: base * 0.026, font: s.body, color: hexA(c.text, 0.68), lines: 1, lh: 1.3 },
    ].filter(Boolean);
  }
  function block(list, area, valign) {
    const L = state.layout; const prep = [];
    for (const it of list) {
      if (it.rule) { prep.push(it); continue; }
      if (!it.text) continue;
      const text = it.upper ? it.text.toUpperCase() : it.text;
      setLS(it.ls || 0); const f = fit(text, it.w, it.size, it.font, area.w - (it.pill ? it.size * 1.2 : 0), it.lines || 1, it.size * 0.5); setLS(0);
      prep.push({ ...it, ...f, text });
    }
    const hOf = (it) => it.rule ? it.size * (1 + (it.gap || 0)) : it.lines.length * it.size * (it.pill ? 1.5 : it.lh || 1.18) + it.size * (it.gap || 0);
    const total = prep.reduce((a, it) => a + hOf(it), 0), k = total > area.h ? area.h / total : 1, free = Math.max(0, area.h - total * k);
    let y = valign === 'top' ? area.y + Math.max(0, L.ty) * free : valign === 'bottom' ? area.y + free + Math.min(0, L.ty) * free : area.y + free / 2 + (L.ty * free) / 2;
    const ax = L.align === 'left' ? area.x : L.align === 'right' ? area.x + area.w : area.x + area.w / 2;
    ctx.textBaseline = 'top';
    for (const it of prep) {
      const sz = it.size * k;
      if (it.rule) {
        const w = it.len, x0 = L.align === 'left' ? ax : L.align === 'right' ? ax - w : ax - w / 2, yy = y + sz / 2;
        ctx.strokeStyle = it.color; ctx.lineWidth = Math.max(2, sz * 0.07); ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 + w, yy); ctx.stroke();
        if (it.diamond) { const cx = x0 + w / 2, d = sz * 0.28; ctx.fillStyle = it.color; ctx.beginPath(); ctx.moveTo(cx, yy - d); ctx.lineTo(cx + d, yy); ctx.lineTo(cx, yy + d); ctx.lineTo(cx - d, yy); ctx.fill(); }
        y += sz * (1 + (it.gap || 0)); continue;
      }
      ctx.font = it.font.replace(/\d+px/, Math.max(8, Math.round(sz)) + 'px'); setLS((it.ls || 0) * k);
      for (const line of it.lines) {
        ctx.direction = isArabic(line) ? 'rtl' : 'ltr'; ctx.textAlign = L.align;
        if (it.pill) {
          const w = ctx.measureText(line).width + sz * 1.2, h = sz * 1.5, x0 = L.align === 'center' ? ax - w / 2 : L.align === 'left' ? ax : ax - w;
          ctx.fillStyle = it.bg; ctx.beginPath(); ctx.roundRect(x0, y, w, h, h / 2); ctx.fill();
          ctx.fillStyle = it.color; ctx.textAlign = 'center'; ctx.fillText(line, x0 + w / 2, y + sz * 0.22); y += h;
        } else { ctx.fillStyle = it.color; ctx.fillText(line, ax, y); y += sz * (it.lh || 1.18); }
      }
      setLS(0); y += sz * (it.gap || 0);
    }
  }

  // ---------- badges promo ----------
  function promo(kind, text, x, y, r, c, fg, bg) {
    if (!text) return;
    const s = STYLES[state.style]; ctx.save(); ctx.translate(x, y); let col = contrastOn(c.accent), fam = s.head;
    if (kind === 'tag' || kind === 'label') {
      const sz = r * 0.32; const t = kind === 'label' ? text.toUpperCase() : text;
      ctx.font = fontFor(t, kind === 'label' ? 600 : 800, sz, s.body); setLS(kind === 'label' ? sz * 0.12 : 0);
      const w = Math.min(ctx.measureText(t).width + sz * 1.4, r * 5), h = sz * 1.9;
      shadow(() => { ctx.fillStyle = bg || c.accent; ctx.beginPath(); ctx.roundRect(0, 0, w, h, kind === 'tag' ? h / 2 : 0); ctx.fill(); }, kind === 'tag' ? r * 0.25 : 0, r * 0.05);
      ctx.fillStyle = fg || contrastOn(c.accent); ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.direction = isArabic(t) ? 'rtl' : 'ltr';
      const f = fit(t, kind === 'label' ? 600 : 800, sz, s.body, w - sz * 1.2, 1, sz * 0.5); ctx.font = f.font; ctx.fillText(f.lines[0], w / 2, h / 2 + sz * 0.05);
      setLS(0); ctx.restore(); return;
    }
    if (kind === 'ring') {
      shadow(() => { ctx.fillStyle = c.bg; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); }, r * 0.35, r * 0.06);
      ctx.strokeStyle = c.accent; ctx.lineWidth = r * 0.025; ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0, 7); ctx.stroke(); col = c.accent;
    } else if (kind === 'star') {
      ctx.fillStyle = c.accent; shadow(() => { star(0, 0, r * 1.1); ctx.fill(); }, r * 0.3, r * 0.06);
      ctx.strokeStyle = contrastOn(c.accent); ctx.globalAlpha = 0.35; ctx.lineWidth = r * 0.02; star(0, 0, r * 0.95); ctx.stroke(); ctx.globalAlpha = 1;
    } else if (kind === 'burst') {
      ctx.rotate(-0.14); ctx.fillStyle = c.accent;
      shadow(() => { ctx.beginPath(); for (let i = 0; i < 40; i++) { const a = (Math.PI / 20) * i, rr = i % 2 ? r * 0.86 : r; ctx.lineTo(rr * Math.cos(a), rr * Math.sin(a)); } ctx.fill(); }, r * 0.3, r * 0.08);
      col = '#111'; fam = 'Bebas Neue';
    }
    const f = fit(text, 800, r * (kind === 'burst' ? 0.55 : 0.4), fam, r * 1.35, 3, r * 0.15);
    ctx.font = f.font; ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = isArabic(text) ? 'rtl' : 'ltr';
    const lh = f.size * 1.05; f.lines.forEach((l, i) => ctx.fillText(l, 0, (i - (f.lines.length - 1) / 2) * lh + f.size * 0.05));
    ctx.restore();
  }

  // ---------- mode « photo plein écran » commun ----------
  function fullMode(o, opt, valign) {
    const { W, H, c, land, m } = o; photo(0, 0, W, H);
    const g = land ? ctx.createLinearGradient(0, 0, W, 0) : ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(land ? 0.25 : 0.3, hexA(c.bg, 0)); g.addColorStop(land ? 0.58 : 0.6, hexA(c.bg, 0.85)); g.addColorStop(1, hexA(c.bg, 0.97));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const p = m * 0.08;
    block(items(o, opt), land ? { x: W * 0.5, y: p, w: W * 0.5 - p, h: H - 2 * p } : { x: p, y: H * 0.56, w: W - 2 * p, h: H * 0.44 - p }, valign || 'bottom');
  }

  // ---------- les 5 modèles ----------
  const LAYOUTS = {
    elegant(o) {
      const { W, H, c, P, m, land, story } = o;
      ctx.fillStyle = c.bg; ctx.fillRect(0, 0, W, H); blurBg(W, H, c.bg, 0.84);
      const opt = { rule: true, diamond: true, titleW: 600, price: 0.054 }; const r = m * 0.1;
      if (o.full) { fullMode(o, opt); promo('ring', P.promo, W - r * 1.5, r * 1.5, r, c); }
      else {
        const { ph, tx } = split(o, land ? 0.5 : story ? 0.58 : 0.52, m * 0.1, m * 0.06);
        shadow(() => { ctx.fillStyle = '#000'; ctx.fillRect(ph.x, ph.y, ph.w, ph.h); }, m * 0.05, m * 0.02, 'rgba(0,0,0,.55)');
        photo(ph.x, ph.y, ph.w, ph.h);
        const e = m * 0.018; ctx.strokeStyle = c.accent; ctx.lineWidth = Math.max(2, m * 0.0025); ctx.strokeRect(ph.x - e, ph.y - e, ph.w + 2 * e, ph.h + 2 * e);
        block(items(o, opt), tx, 'center');
        promo('ring', P.promo, ph.x + ph.w - r * 0.4, ph.y + r * 0.4, r, c);
      }
      const f = m * 0.032; ctx.strokeStyle = hexA(c.accent, 0.85); ctx.lineWidth = Math.max(2, m * 0.002); ctx.strokeRect(f, f, W - 2 * f, H - 2 * f);
    },
    moderne(o) {
      const { W, H, c, P, m, land, story, second } = o;
      ctx.fillStyle = c.bg; ctx.fillRect(0, 0, W, H); ctx.fillStyle = hexA(c.accent, 0.08); ctx.fillRect(0, 0, W, H);
      const opt = { pricePill: true, title: 0.068 }; const r = m * 0.11;
      if (o.full) { fullMode(o, opt); promo('tag', P.promo, m * 0.06, m * 0.06, r, c); return; }
      let pr, card; const rad = m * 0.035, mg = m * 0.06;
      if (land) {
        const pw = W * 0.58; pr = { x: second ? W - pw : 0, y: 0, w: pw, h: H };
        const cw = W - pw + m * 0.12 - mg; card = { x: second ? mg : pw - m * 0.12, y: mg * 1.3, w: cw, h: H - mg * 2.6 };
      } else {
        const ph = H * (story ? 0.62 : 0.58); pr = { x: 0, y: second ? H - ph : 0, w: W, h: ph };
        const ov = m * 0.1; card = second ? { x: mg, y: mg, w: W - 2 * mg, h: H - ph + ov - mg } : { x: mg, y: ph - ov, w: W - 2 * mg, h: H - ph + ov - mg };
      }
      photo(pr.x, pr.y, pr.w, pr.h);
      shadow(() => { ctx.fillStyle = c.bg; ctx.beginPath(); ctx.roundRect(card.x, card.y, card.w, card.h, rad); ctx.fill(); }, m * 0.05, m * 0.015, 'rgba(0,0,0,.22)');
      ctx.fillStyle = c.accent; ctx.beginPath(); ctx.roundRect(card.x + card.w / 2 - m * 0.04, card.y + m * 0.025, m * 0.08, m * 0.008, m * 0.004); ctx.fill();
      const p = m * 0.05; block(items(o, opt), { x: card.x + p, y: card.y + p, w: card.w - 2 * p, h: card.h - 2 * p }, 'center');
      promo('tag', P.promo, pr.x + m * 0.05, pr.y + m * 0.05, r, c);
    },
    traditionnel(o) {
      const { W, H, c, P, m, land, story } = o;
      ctx.fillStyle = c.bg; ctx.fillRect(0, 0, W, H); pattern(W, H, m * 0.12, c.accent, 0.12);
      const g = ctx.createRadialGradient(W / 2, H / 2, m * 0.2, W / 2, H / 2, Math.max(W, H) * 0.75); g.addColorStop(0, hexA(c.bg, 0.2)); g.addColorStop(1, hexA(c.bg, 0.85)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const opt = { rule: true, diamond: true, title: 0.064 }; const r = m * 0.095;
      if (o.full) fullMode(o, opt);
      else {
        const { ph, tx } = split(o, land ? 0.45 : story ? 0.58 : 0.56, m * 0.1, m * 0.05);
        const aw = Math.min(ph.w, ph.h * (land ? 0.82 : story ? 0.9 : 0.78)), ax = ph.x + (ph.w - aw) / 2;
        const e = m * 0.02;
        shadow(() => { ctx.fillStyle = c.bg; shape('arch', ax - e, ph.y - e, aw + 2 * e, ph.h + e); ctx.fill(); }, m * 0.05, m * 0.015, 'rgba(0,0,0,.45)');
        photo(ax, ph.y, aw, ph.h, 'arch');
        ctx.strokeStyle = c.accent; ctx.lineWidth = Math.max(2, m * 0.004); shape('arch', ax - e, ph.y - e, aw + 2 * e, ph.h + e); ctx.stroke();
        ctx.fillStyle = c.accent; star(ax + aw / 2, ph.y - e, m * 0.022); ctx.fill();
        block(items(o, opt), tx, 'center');
        promo('star', P.promo, ax + aw - r * 0.2, ph.y + aw * 0.42, r, c);
      }
      const f = m * 0.03; ctx.strokeStyle = c.accent; ctx.lineWidth = Math.max(3, m * 0.006); ctx.strokeRect(f, f, W - 2 * f, H - 2 * f);
      ctx.lineWidth = Math.max(1, m * 0.002); ctx.strokeRect(f * 1.5, f * 1.5, W - 3 * f, H - 3 * f);
      ctx.fillStyle = c.accent; for (const [x, y] of [[f, f], [W - f, f], [f, H - f], [W - f, H - f]]) { star(x, y, m * 0.02); ctx.fill(); }
    },
    minimaliste(o) {
      const { W, H, c, P, m, land, story, base } = o;
      ctx.fillStyle = c.bg; ctx.fillRect(0, 0, W, H);
      const opt = { noBiz: true, titleW: 600, title: 0.058, price: 0.046, priceW: 500, priceColor: c.text, rule: true };
      const r = m * 0.1;
      if (o.full) { fullMode(o, { ...opt, noBiz: false, bizColor: c.text }); promo('label', P.promo, m * 0.06, m * 0.06, r, c, c.bg, c.text); return; }
      const top = m * 0.11; const mg = m * 0.08;
      const lay = split({ ...o, H: H - top + mg, W }, land ? 0.52 : story ? 0.6 : 0.58, mg, m * 0.05);
      const ph = { ...lay.ph, y: lay.ph.y + top - mg }, tx = { ...lay.tx, y: lay.tx.y + top - mg };
      if (P.business) { setLS(base * 0.008); ctx.font = fontFor(P.business, 600, base * 0.026, 'Poppins'); ctx.fillStyle = c.text; ctx.textBaseline = 'middle';
        ctx.textAlign = 'left'; ctx.direction = isArabic(P.business) ? 'rtl' : 'ltr'; ctx.fillText(P.business.toUpperCase(), mg, top / 2 + mg * 0.2);
        ctx.fillRect(W - mg - m * 0.05, top / 2 + mg * 0.2, m * 0.05, Math.max(2, m * 0.003)); setLS(0); }
      photo(ph.x, ph.y, ph.w, ph.h);
      block(items(o, opt), tx, 'center');
      promo('label', P.promo, ph.x, ph.y + m * 0.04, r, c, c.bg, c.text);
    },
    promotionnel(o) {
      const { W, H, c, P, m, land, story, base } = o;
      ctx.fillStyle = c.bg; ctx.fillRect(0, 0, W, H);
      const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,255,255,.08)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const opt = { head: 'Bebas Neue', titleW: 400, titleUpper: true, title: 0.11, noPrice: true, bizColor: c.accent };
      if (o.full) { fullMode(o, opt); }
      else {
        let pr, tx;
        if (land) { pr = { x: 0, y: 0, w: W * 0.56, h: H }; tx = { x: W * 0.52, y: m * 0.08, w: W * 0.44, h: H - m * 0.16 }; photo(pr.x, pr.y, pr.w, pr.h, 'diagR'); }
        else { const ph = H * (story ? 0.6 : 0.58); pr = { x: 0, y: 0, w: W, h: ph }; tx = { x: m * 0.07, y: ph + m * 0.02, w: W - m * 0.14, h: H - ph - m * 0.08 }; photo(0, 0, W, ph, 'diag'); }
        block(items(o, opt), tx, 'center');
        if (P.price) promo('burst', P.price, land ? pr.w * 0.8 : W - m * 0.19, land ? H - m * 0.2 : pr.h * 0.8, m * 0.14, c);
      }
      if (P.promo) {
        const t = P.promo.toUpperCase(); const y = land ? m * 0.14 : (o.full ? m * 0.12 : H * (story ? 0.06 : 0.08));
        ctx.save(); ctx.translate(land ? W * 0.28 : W / 2, y); ctx.rotate(-0.04);
        const f = fit(t, 400, base * 0.075, 'Bebas Neue', (land ? W * 0.5 : W) * 0.8, 1, base * 0.03);
        ctx.font = f.font; const w = ctx.measureText(f.lines[0]).width + f.size * 1.2, h = f.size * 1.3;
        shadow(() => { ctx.fillStyle = c.accent; ctx.fillRect(-w / 2, -h / 2, w, h); }, m * 0.03, m * 0.01);
        ctx.fillStyle = '#111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = isArabic(t) ? 'rtl' : 'ltr'; ctx.fillText(f.lines[0], 0, f.size * 0.06); ctx.restore();
      }
      if (o.full && P.price) promo('burst', P.price, W - m * 0.2, o.land ? H * 0.3 : H * 0.48, m * 0.14, c);
    },
  };

  function draw() {
    if (!state.img) return;
    const [W, H] = FORMATS[state.format]; canvas.width = W; canvas.height = H;
    const L = state.layout, m = Math.min(W, H);
    ctx.direction = 'ltr'; setLS(0);
    LAYOUTS[state.style]({ W, H, s: STYLES[state.style], c: state.colors, L, P: state.poster, land: state.format === 'landscape', story: state.format === 'story', full: L.photo === 'full', second: L.photo === 'second', m, base: m * L.ts * (state.format === 'landscape' ? 1.3 : state.format === 'story' ? 1.2 : 1) });
  }
  function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }

  let raf; function redraw() { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); }

  async function fontsReady() {
    try { await Promise.race([Promise.all(['800 40px "Playfair Display"', '800 40px Poppins', '400 40px Poppins', '800 40px Cairo', '400 40px Cairo', '400 40px "Bebas Neue"', '600 40px "Playfair Display"', '600 40px Poppins', '500 40px Poppins'].map((f) => document.fonts.load(f, 'Aa ع'))), new Promise((r) => setTimeout(r, 2500))]); } catch { /* polices système en secours */ }
  }

  // ---------- export ----------
  function fileName(ext) { const n = ((state.poster.business || '') + '-' + (state.poster.title || '')).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 50); return (n || 'postify') + '.' + ext; }
  function toBlob(type) { return new Promise((r) => canvas.toBlob(r, type, 0.92)); }
  async function download(type, ext) {
    const blob = await toBlob(type); if (!blob) return showError('التيليشارجمون ما نجحش. عاود.');
    if (window.claude && window.claude.use) { // داخل Claude: التيليشارجمون كيدوز من الخدمة ديالو
      const dl = await window.claude.use('downloads').catch(() => null);
      if (dl) { try { await dl.save({ filename: fileName(ext), data: blob }); toast('البوستر تيليشارجا ✔'); } catch { showError('التيليشارجمون تلغى ولا ما تقبلش.'); } return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fileName(ext); document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('البوستر تيليشارجا ✔');
  }

  // ---------- événements ----------
  function bind() {
    EXAMPLES.forEach((ex) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = ex.emoji + ' ' + ex.label; b.onclick = () => loadExample(ex); $('#examples').appendChild(b); });
    $('#file').addEventListener('change', (e) => handleFile(e.target.files[0]));
    const drop = $('#drop');
    ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', (e) => handleFile(e.dataTransfer.files[0]));
    $('#to2').onclick = () => goTo(2);
    $('#to3').onclick = () => goTo(3);
    $('#to4').onclick = () => { if (validateInfo()) goTo(4); };
    $('#info').addEventListener('submit', (e) => { e.preventDefault(); $('#to4').click(); });
    bindStudio();
    bindKey();
    $$('[data-back]').forEach((b) => (b.onclick = () => goTo(+b.dataset.back)));
    $('#generate').onclick = async () => {
      if (!state.source) return goTo(1);
      if (!validateInfo()) return goTo(3);
      state.img = Studio.canvas();
      state.info = readInfo(); readChoices();
      const btn = $('#generate'); btn.disabled = true; btn.textContent = 'كنوجدو…';
      try {
        await fontsReady(); initPosterFields(); goTo(5); draw(); await generateText(false);
      } catch (e) { showError('وقع مشكل. عاود جرب.'); console.error(e); }
      finally { btn.disabled = false; btn.textContent = '✨ صاوب البوبليكاسيون'; }
    };
    const map = { 'e-title': 'title', 'e-tagline': 'tagline', 'e-price': 'price', 'e-promo': 'promo', 'e-business': 'business', 'e-contact': 'contact' };
    for (const [id, k] of Object.entries(map)) $('#' + id).addEventListener('input', (e) => { state.poster[k] = e.target.value; redraw(); });
    for (const [id, k] of Object.entries({ 'c-bg': 'bg', 'c-text': 'text', 'c-accent': 'accent' })) $('#' + id).addEventListener('input', (e) => { state.colors[k] = e.target.value; redraw(); });
    for (const [id, k] of Object.entries({ 'l-photo': 'photo', 'l-align': 'align', 'l-zoom': 'zoom', 'l-ox': 'ox', 'l-oy': 'oy', 'l-ty': 'ty', 'l-ts': 'ts' }))
      $('#' + id).addEventListener('input', (e) => { state.layout[k] = e.target.type === 'range' ? +e.target.value : e.target.value; redraw(); });
    $('#dl-png').onclick = () => download('image/png', 'png');
    $('#dl-jpg').onclick = () => download('image/jpeg', 'jpg');
    if (navigator.canShare && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] })) {
      $('#share').hidden = false;
      $('#share').onclick = async () => {
        try { const blob = await toBlob('image/jpeg'); await navigator.share({ files: [new File([blob], fileName('jpg'), { type: 'image/jpeg' })], text: $('#post-text').value }); }
        catch (e) { if (e.name !== 'AbortError') showError('البارطاج ما خدامش هنا. تيليشارجي البوستر ونشرو.'); }
      };
    }
    $('#post-text').addEventListener('input', updateCount);
    $('#copy').onclick = async () => {
      const v = $('#post-text').value;
      try { await navigator.clipboard.writeText(v); toast('النص تكوبا ✔'); }
      catch { $('#post-text').select(); document.execCommand('copy'); toast('النص تكوبا ✔'); }
    };
    $('#regen').onclick = () => generateText(true);
    $('#restart').onclick = () => {
      
      $('#info').reset(); $('#file').value = ''; $('#preview').hidden = true; $('#to2').disabled = true; state.img = null; state.source = null;
      state.layout = { photo: 'first', align: 'center', zoom: 1, ox: 0, oy: 0, ty: 0, ts: 1 };
      for (const [id, v] of Object.entries({ 'l-photo': 'first', 'l-align': 'center', 'l-zoom': 1, 'l-ox': 0, 'l-oy': 0, 'l-ty': 0, 'l-ts': 1 })) $('#' + id).value = v;
      goTo(1);
    };
    fetch('api/status').then((r) => (r.ok ? r.json() : {})).then((j) => { state.aiAvailable = !!j.ai; syncKeyUI(); $('#ai-bg-box').hidden = !j.images; }).catch(() => {});
  }


  // ---------- الستوديو ----------
  const SL = ['brightness', 'contrast', 'saturation', 'warmth', 'scale', 'x', 'y', 'shadow'];
  function syncStudioUI() {
    const S = Studio.state;
    SL.forEach((k) => ($('#s-' + k).value = S[k]));
    $('#s-reflection').checked = S.reflection;
    const cut = !!S.cutout;
    $('#bg-tools').hidden = false; $('#presets').hidden = !cut; $('#place-tools').hidden = !cut;
    $('#remove-bg').textContent = cut ? '✔ الخلفية تحيدات' : '✂️ حيد الخلفية'; $('#remove-bg').disabled = cut;
    $$('#presets button').forEach((b) => b.setAttribute('aria-pressed', S.bg !== 'original' && S.bg !== 'ai' && b.dataset.p === S.preset));
    $('#color-wrap').hidden = !(S.preset === 'color' && S.bg === 'preset');
  }
  function busy(on, text, pct) {
    $('#studio-busy').hidden = !on; if (text) $('#busy-text').textContent = text;
    const bar = $('#busy-bar'); if (pct == null) bar.removeAttribute('value'); else bar.value = pct;
  }
  function presetThumb(key) {
    const S = Studio.state, keep = { bg: S.bg, preset: S.preset, cutout: S.cutout };
    const tmp = document.createElement('canvas'); Studio.init(tmp, () => {});
    S.bg = 'preset'; S.preset = key; S.cutout = S.cutout || document.createElement('canvas');
    try { Studio.draw(); } catch {}
    Object.assign(S, keep);
    const t = document.createElement('canvas'); t.width = t.height = 120; t.getContext('2d').drawImage(tmp, 0, 0, 120, 120); return t;
  }
  function bindStudio() {
    const box = $('#presets');
    const thumbSrc = new Image(); thumbSrc.width = thumbSrc.height = 1;
    for (const [k, p] of Object.entries(Studio.PRESETS)) {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.p = k; b.setAttribute('aria-pressed', 'false');
      b.innerHTML = '<span></span>'; b.lastChild.textContent = p.label;
      b.onclick = () => { Studio.state.preset = k; Studio.state.bg = 'preset'; Studio.draw(); syncStudioUI(); };
      box.appendChild(b);
    }
    Studio.init($('#studio-canvas'), () => {});
    // تصاور صغار ديال الديكورات (من غير منتوج)
    const S = Studio.state; const keepSrc = S.source; S.source = S.source || document.createElement('canvas');
    $$('#presets button').forEach((b) => b.prepend(presetThumb(b.dataset.p)));
    S.source = keepSrc; Studio.init($('#studio-canvas'), () => {});
    $('#remove-bg').onclick = async () => {
      showError(''); busy(true, 'كنوجدو…', null);
      try { await Studio.removeBg((t, p) => busy(true, t + '…', p)); syncStudioUI(); toast('الخلفية تحيدات ✔'); }
      catch (e) { console.error(e); showError('ما قدرناش نحيدو الخلفية: ' + (e && e.message && /[؀-ۿ]/.test(e.message) ? e.message : 'تأكد من الكونيكسيون وعاود. تقدر تكمل بلا ما تحيدها.')); }
      finally { busy(false); }
    };
    $('#ai-bg').onclick = async () => {
      showError(''); busy(true, 'كنولدو الديكور (حتى 30 ثانية)…', null);
      try { await Studio.aiBackground($('#ai-extra').value.trim()); syncStudioUI(); toast('الديكور واجد ✔'); }
      catch (e) { showError(e.message + ' — تقدر تستعمل الديكورات الجاهزة.'); }
      finally { busy(false); }
    };
    $('#ai-gen').onclick = async () => {
      const desc = $('#ai-desc').value.trim();
      if (!desc) { $('#ai-desc').focus(); return showError('كتب الأول شنو الديكور لي بغيتي.'); }
      showError('');
      const style = document.querySelector('input[name=genstyle]:checked').value;
      const st = document.querySelector(`input[name=style][value=${style}]`); if (st) st.checked = true; // نفس الستيل للبوستر
      try {
        if (!Studio.state.cutout) { busy(true, 'كنحيدو الخلفية الأول…', null); await Studio.removeBg((t, p) => busy(true, t + '…', p)); }
        busy(true, 'كنصاوبو الديكور (20-40 ثانية)…', null);
        const key = getUserKey();
        await Studio.generateFromText(desc, style, (t) => (key ? geminiTranslate(t, key).catch(() => freeTranslate(t)) : freeTranslate(t)), (n) => busy(true, `الخدمة عامرة، كنعاودو (محاولة ${n}/3)…`, null));
        syncStudioUI(); toast('الديكور واجد ✔');
      } catch (e) { console.error(e); showError(e.message || 'وقع مشكل، عاود.'); }
      finally { busy(false); }
    };
    $('#meta-gen').onclick = async () => {
      const desc = $('#ai-desc').value.trim();
      if (!desc) { $('#ai-desc').focus(); return showError('كتب الأول شنو الديكور لي بغيتي.'); }
      showError('');
      const style = document.querySelector('input[name=genstyle]:checked').value;
      const st = document.querySelector(`input[name=style][value=${style}]`); if (st) st.checked = true;
      const win = window.open('about:blank', '_blank'); // نحلو الصفحة دابا باش المتصفح ما يبلوكيهاش
      busy(true, 'كنوجدو الطلب…', null);
      const key = getUserKey();
      const prompt = 'Imagine ' + await Studio.buildPrompt(desc, style, (t) => (key ? geminiTranslate(t, key).catch(() => freeTranslate(t)) : freeTranslate(t)));
      busy(false);
      let copied = false; try { await navigator.clipboard.writeText(prompt); copied = true; } catch {}
      if (win) win.location = 'https://www.meta.ai/'; else location.href = 'https://www.meta.ai/';
      toast(copied ? 'الطلب تكوبا ✔ لصقو ف Meta AI' : 'لصق الطلب ف Meta AI');
      if (!copied) { $('#ai-desc').value = prompt; }
    };
    $('#bg-upload').addEventListener('change', async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        if (!Studio.state.cutout) { busy(true, 'كنحيدو الخلفية ديال المنتوج…', null); await Studio.removeBg((t, p) => busy(true, t + '…', p)); }
        await Studio.useBackground(f); syncStudioUI(); toast('الديكور تحط ✔');
      } catch (err) { showError(err.message || 'ما قدرناش نقراو هاد الصورة.'); }
      finally { busy(false); e.target.value = ''; }
    });
    $('#bg-color').addEventListener('input', (e) => { Studio.state.color = e.target.value; Studio.draw(); });
    $('#auto').onclick = () => { Studio.autoEnhance(); syncStudioUI(); toast('تحسنات التصويرة ✔'); };
    SL.forEach((k) => $('#s-' + k).addEventListener('input', (e) => { Studio.state[k] = +e.target.value; Studio.draw(); }));
    $('#s-reflection').addEventListener('change', (e) => { Studio.state.reflection = e.target.checked; Studio.draw(); });
    syncStudioUI();
  }


  // ---------- الذكاء الاصطناعي بالمفتاح ديال المستعمل (كيبقى ف الجهاز) ----------
  const KEY_STORE = 'postify.geminiKey';
  function getUserKey() { try { return localStorage.getItem(KEY_STORE) || ''; } catch { return ''; } }
  function setUserKey(k) { try { k ? localStorage.setItem(KEY_STORE, k) : localStorage.removeItem(KEY_STORE); } catch {} }
  const LANG_NAMES = { fr: 'français', darija: 'darija marocaine écrite en lettres arabes (pas en lettres latines)', ar: 'arabe standard moderne' };
  const PLAT_NAMES = { instagram: 'Instagram (8 à 12 hashtags pertinents, emojis modérés)', facebook: 'Facebook (texte un peu plus descriptif, 3 à 5 hashtags)', whatsapp: 'WhatsApp (court, direct, aucun hashtag, invitation à répondre)' };
  async function geminiDirect(d, key) {
    const prompt = `Tu es un rédacteur publicitaire pour les petites entreprises au Maroc.
Écris 3 variantes différentes d'une publication pour ${PLAT_NAMES[d.platform] || PLAT_NAMES.instagram}.
Langue : ${LANG_NAMES[d.language] || LANG_NAMES.fr}. Ton / style : ${d.style}.
Informations (n'invente aucun prix, aucune promotion ni coordonnée qui n'est pas donnée) :
- Entreprise : ${d.business || 'non précisé'}
- Ville : ${d.city || 'non précisée'}
- Produit / service : ${d.product}
- Description : ${d.description || 'aucune'}
- Prix : ${d.price ? d.price + ' DH' : 'non précisé'}
- Promotion : ${d.promo || 'aucune'}
- Contact : ${d.contact || 'non précisé'}
Réponds uniquement en JSON : {"variants":[{"hook":"accroche courte","body":"description + appel à l'action","hashtags":["#..."]}]}`;
    let lastErr;
    for (const model of ['gemini-flash-lite-latest', 'gemini-2.5-flash-lite', 'gemini-2.5-flash', 'gemini-flash-latest']) {
      try { return await geminiCall(model, prompt, d, key); } catch (e) { lastErr = e; if (!e.retry) throw e; }
    }
    throw lastErr;
  }
  async function geminiCall(model, prompt, d, key) {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 25000);
    let r;
    try {
      r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, signal: ctrl.signal,
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.9, responseMimeType: 'application/json', maxOutputTokens: 1500 } }),
      });
    } catch (e) { throw new Error(e.name === 'AbortError' ? 'Google طول بزاف' : 'ما قدرناش نوصلو لـ Google'); }
    finally { clearTimeout(t); }
    if (!r.ok) {
      let msg = ''; try { msg = (await r.json()).error.message || ''; } catch {}
      const badKey = /API key not valid|API_KEY_INVALID/i.test(msg);
      const e = new Error(badKey ? 'المفتاح ماشي صحيح، كوبيه كامل من جديد' : r.status === 429 ? 'سالات الحصة المجانية ديال الحساب ديالك ولا هاد الموديل ما متوفرش، عاود من بعد' : 'Google قال: ' + (msg || r.status));
      e.retry = !badKey && (r.status === 404 || r.status === 429 || r.status === 403 || r.status === 400); throw e;
    }
    const j = await r.json();
    const text = (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
    let parsed; try { parsed = JSON.parse(text.replace(/^```(json)?|```$/g, '').trim()); } catch { throw new Error('الجواب ديال Google ما تقراش'); }
    const v = (parsed.variants || []).slice(0, 3).map((x) => ({ hook: String(x.hook || '').slice(0, 200), body: String(x.body || '').slice(0, 1500), hashtags: d.platform === 'whatsapp' ? [] : (Array.isArray(x.hashtags) ? x.hashtags.slice(0, 15).map(String) : []) })).filter((x) => x.hook || x.body);
    if (!v.length) throw new Error('ما وصلات حتى نسخة');
    return v;
  }
  async function geminiTranslate(text, key) {
    for (const model of ['gemini-flash-lite-latest', 'gemini-2.5-flash-lite', 'gemini-2.5-flash']) {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Translate this Moroccan darija (or French/Arabic) description of a product photo background into a short, vivid English image-generation description (max 40 words). Describe only the setting, no product. Reply with the description only.\n\n' + text }] }], generationConfig: { temperature: 0.4, maxOutputTokens: 120 } }),
      });
      if (!r.ok) continue;
      const j = await r.json(); const out = (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
      if (out) return out;
    }
    throw new Error('translate failed');
  }
  async function freeTranslate(text) { // ترجمة بلاش بلا حساب (Pollinations text)
    const q = 'Translate this Moroccan darija description of a product photo background into a short vivid English image description (max 40 words). Setting only, no product. Reply with the English description only: ' + text;
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 30000);
    try {
      const r = await fetch('https://text.pollinations.ai/' + encodeURIComponent(q), { signal: ctrl.signal });
      if (!r.ok) throw new Error('translate ' + r.status);
      const out = (await r.text()).trim();
      if (!out || /[؀-ۿ]/.test(out) || out.length > 400) throw new Error('bad translation');
      return out;
    } finally { clearTimeout(t); }
  }
  function syncKeyUI() {
    const has = !!getUserKey();
    $('#byok-state').textContent = has ? '✔ مفعل — الذكاء الاصطناعي غادي يكتب ليك النص' : 'ما مفعلش · كيتدار مرة وحدة'; $('#byok').classList.toggle('done', has);
    $('#key-forget').hidden = !has; $('#user-key').value = '';
    $('#ai-wrap').hidden = !(has || state.aiAvailable);
  }
  function bindKey() {
    function busyKey(on) { const b = $('#key-paste'); b.disabled = on; b.querySelector('small').textContent = on ? 'كنجربو…' : 'لصق المفتاح'; }
    async function trySave(k) {
      k = (k || '').trim();
      if (!/^\S{20,200}$/.test(k)) return showError('ما لقيناش مفتاح صحيح. ف Google كليكي على 📋 حدا المفتاح، ومن بعد رجع وكليكي «لصق».');
      busyKey(true);
      try { await geminiDirect({ product: 'test', platform: 'whatsapp', language: 'darija', style: 'moderne' }, k); setUserKey(k); showError(''); toast('الذكاء الاصطناعي تفعل ✔'); }
      catch (e) { showError('ما خدمش المفتاح: ' + e.message); }
      finally { busyKey(false); syncKeyUI(); }
    }
    $('#key-paste').onclick = async () => {
      let t = '';
      try { t = await navigator.clipboard.readText(); }
      catch { $('.manual').open = true; $('#user-key').focus(); return showError('التيليفون ما خلاناش نقراو اللي كوبيتي. لصقو بيدك ف الخانة لتحت.'); }
      trySave(t);
    };
    $('#key-save').onclick = () => trySave($('#user-key').value);
    $('#key-forget').onclick = () => { setUserKey(''); syncKeyUI(); toast('المفتاح تمسح من هاد التيليفون'); };
    syncKeyUI();
  }


  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
  }
  bind();

  // ---------- التنصيب ف التيليفون ----------
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; $('#install').hidden = false; });
  $('#install').onclick = async () => { if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice.catch(() => {}); installEvt = null; $('#install').hidden = true; };
  window.addEventListener('appinstalled', () => { $('#install').hidden = true; toast('التطبيق تنصب ✔'); });
})();
