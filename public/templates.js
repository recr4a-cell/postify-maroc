// Modèles de textes intégrés (mode sans IA). Fonctionne dans le navigateur et dans Node (tests).
(function (root) {
  'use strict';

  const HOOKS = {
    fr: {
      elegant: ['L’élégance au quotidien ✨', 'Pour ceux qui aiment le raffinement', 'Un savoir-faire qui se remarque'],
      moderne: ['Nouveau chez nous 🔥', 'Vous allez adorer !', 'Le bon choix, tout de suite'],
      traditionnel: ['Le meilleur du savoir-faire marocain 🇲🇦', 'Authentique, comme autrefois', 'Fait avec passion, ici au Maroc'],
      minimaliste: ['Simple. Beau. Efficace.', 'L’essentiel, rien de plus', 'La qualité sans détour'],
      promotionnel: ['🎉 OFFRE SPÉCIALE !', '🔥 Ne ratez pas cette promo', '⏳ Offre à durée limitée !'],
    },
    darija: {
      elegant: ['لمسة ديال الأناقة ✨', 'الجودة لي كتستاهلها', 'حيت نتا كتستاهل الأحسن'],
      moderne: ['جديد عندنا 🔥', 'شوف هاد الجديد!', 'الاختيار الصحيح، دابا'],
      traditionnel: ['من قلب الصنعة المغربية 🇲🇦', 'بنة ديال زمان', 'تقليدي وأصيل، مصنوع هنا'],
      minimaliste: ['بسيط. زوين. مزيان.', 'غير لي خاصك', 'الجودة بلا تعقيد'],
      promotionnel: ['🎉 عرض خاص!', '🔥 فرصة ما تفلتهاش', '⏳ العرض لمدة محدودة!'],
    },
    ar: {
      elegant: ['أناقة تليق بك ✨', 'لعشاق الرقي والجودة', 'حرفية تستحق الإعجاب'],
      moderne: ['جديدنا وصل 🔥', 'ستحبونه من النظرة الأولى!', 'الاختيار الأمثل الآن'],
      traditionnel: ['أصالة الصنعة المغربية 🇲🇦', 'أصيل كما كان دائمًا', 'صُنع بشغف هنا في المغرب'],
      minimaliste: ['بسيط. جميل. فعّال.', 'الأساسي فقط', 'جودة بلا تعقيد'],
      promotionnel: ['🎉 عرض خاص!', '🔥 لا تفوتوا هذا العرض', '⏳ عرض لفترة محدودة!'],
    },
  };

  const CTA = {
    fr: { instagram: '📩 Écrivez-nous en message privé pour commander.', facebook: '📞 Contactez-nous ou passez nous voir !', whatsapp: '📲 Répondez à ce message pour réserver le vôtre.' },
    darija: { instagram: '📩 صيفط لينا ميساج ف الخاص باش تطلب.', facebook: '📞 تاصل بينا ولا دوز عندنا!', whatsapp: '📲 جاوبني هنا باش تحجز ديالك.' },
    ar: { instagram: '📩 راسلونا في الخاص للطلب.', facebook: '📞 تواصلوا معنا أو زورونا!', whatsapp: '📲 ردّوا على هذه الرسالة للحجز.' },
  };

  const j = (...parts) => parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  const dot = (s) => (s ? (/[.!?؟…]$/.test(s.trim()) ? s.trim() : s.trim() + '.') : '');

  const BODIES = {
    fr: [
      (d) => j(`${d.product} est disponible${d.business ? ' chez ' + d.business : ''}${d.city ? ' à ' + d.city : ''} !`, dot(d.description), d.price && `Prix : ${d.price} DH.`, d.promo && `🎁 ${dot(d.promo)}`),
      (d) => j(`Vous cherchez ${d.product} ?`, `On a ce qu’il vous faut${d.city ? ' à ' + d.city : ''}.`, dot(d.description), d.promo && `👉 ${dot(d.promo)}`, d.price && `À partir de ${d.price} DH seulement.`),
      (d) => j(d.promo ? `${dot(d.promo)} sur ${d.product} !` : `Découvrez ${d.product}.`, dot(d.description), d.price && `💰 ${d.price} DH`, d.business && `— ${d.business}`),
    ],
    darija: [
      (d) => j(`${d.product} ولا متوفر${d.business ? ' عند ' + d.business : ''}${d.city ? ' ف ' + d.city : ''}!`, dot(d.description), d.price && `الثمن: ${d.price} درهم.`, d.promo && `🎁 ${dot(d.promo)}`),
      (d) => j(`كتقلب على ${d.product}؟`, `عندنا لي خاصك${d.city ? ' ف ' + d.city : ''}.`, dot(d.description), d.promo && `👈 ${dot(d.promo)}`, d.price && `غير ب ${d.price} درهم.`),
      (d) => j(d.promo ? `${dot(d.promo)} على ${d.product}!` : `اكتاشف ${d.product}.`, dot(d.description), d.price && `💰 ${d.price} درهم`, d.business && `— ${d.business}`),
    ],
    ar: [
      (d) => j(`${d.product} متوفر الآن${d.business ? ' لدى ' + d.business : ''}${d.city ? ' في ' + d.city : ''}!`, dot(d.description), d.price && `السعر: ${d.price} درهم.`, d.promo && `🎁 ${dot(d.promo)}`),
      (d) => j(`تبحثون عن ${d.product}؟`, `لدينا ما تحتاجونه${d.city ? ' في ' + d.city : ''}.`, dot(d.description), d.promo && `👈 ${dot(d.promo)}`, d.price && `ابتداءً من ${d.price} درهم فقط.`),
      (d) => j(d.promo ? `${dot(d.promo)} على ${d.product}!` : `اكتشفوا ${d.product}.`, dot(d.description), d.price && `💰 ${d.price} درهم`, d.business && `— ${d.business}`),
    ],
  };

  const BASE_TAGS = {
    fr: ['#Maroc', '#Morocco', '#MadeInMorocco', '#CommerceLocal', '#ShopLocal'],
    darija: ['#المغرب', '#Maroc', '#صنع_في_المغرب', '#تجارة_محلية', '#Morocco'],
    ar: ['#المغرب', '#Morocco', '#صنع_في_المغرب', '#تجارة_محلية', '#Maroc'],
  };
  const STYLE_TAGS = {
    elegant: ['#Luxe', '#Elegance'], moderne: ['#Nouveauté', '#Tendance'], traditionnel: ['#Artisanat', '#Tradition'],
    minimaliste: ['#Minimalisme', '#Qualité'], promotionnel: ['#Promo', '#Offre'],
  };

  function tag(s) {
    const t = String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
    return t.length > 1 && t.length < 30 ? '#' + t : '';
  }

  function hashtags(d) {
    const n = d.platform === 'instagram' ? 10 : d.platform === 'facebook' ? 4 : 0;
    if (!n) return [];
    const list = [tag(d.business), tag(d.product), tag(d.city), ...(STYLE_TAGS[d.style] || []), ...(BASE_TAGS[d.language] || BASE_TAGS.fr)];
    return [...new Set(list.filter(Boolean))].slice(0, n);
  }

  function generate(input) {
    const d = { ...input, language: HOOKS[input.language] ? input.language : 'fr', style: HOOKS.fr[input.style] ? input.style : 'moderne', platform: input.platform || 'instagram' };
    const lang = d.language;
    return [0, 1, 2].map((i) => {
      const body = [BODIES[lang][i](d), CTA[lang][d.platform] || CTA[lang].instagram, d.contact && `📍 ${d.contact}`].filter(Boolean).join('\n\n');
      return { hook: HOOKS[lang][d.style][i], body, hashtags: hashtags(d) };
    });
  }

  function format(v) {
    return [v.hook, v.body, v.hashtags && v.hashtags.length ? v.hashtags.join(' ') : ''].filter(Boolean).join('\n\n');
  }

  const api = { generate, format };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PostTemplates = api;
})(typeof window !== 'undefined' ? window : globalThis);
