const assert = require('node:assert');
const T = require('../public/templates.js');
const d = { product: 'Huile d’argan', business: 'Coopérative Tifaout', price: '120', promo: '-20%', city: 'Agadir', contact: '0670', description: 'Bio' };
for (const language of ['fr', 'darija', 'ar']) for (const style of ['elegant','moderne','traditionnel','minimaliste','promotionnel']) for (const platform of ['instagram','facebook','whatsapp']) {
  const v = T.generate({ ...d, language, style, platform });
  assert.equal(v.length, 3);
  v.forEach((x) => { assert.ok(x.hook && x.body.includes('Huile')); assert.ok(!/undefined|null/.test(T.format(x))); });
  if (platform === 'whatsapp') assert.equal(v[0].hashtags.length, 0);
  if (platform === 'instagram') assert.ok(v[0].hashtags.length >= 5);
}
const min = T.generate({ product: 'Thé', language: 'darija', style: 'moderne', platform: 'facebook' });
assert.ok(!/undefined/.test(T.format(min[0])));
console.log('templates OK');
console.log(T.format(T.generate({ ...d, language: 'darija', style: 'promotionnel', platform: 'instagram' })[0]));
