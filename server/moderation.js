export const CATEGORIES = [
  'sofa',
  'bed',
  'table',
  'chair',
  'wardrobe',
  'desk',
  'cooker',
  'fridge',
  'tv',
  'microwave',
  'decor',
];

export const CONDITIONS = ['new', 'like_new', 'good', 'fair'];

export const CITIES = [
  'tunis',
  'ariana',
  'la_marsa',
  'ben_arous',
  'bizerte',
  'sousse',
  'monastir',
  'mahdia',
  'sfax',
  'nabeul',
  'hammamet',
  'kairouan',
  'gafsa',
  'gabes',
  'djerba',
];

/* -------------------------------------------------------------------------- */
/*                              Text normalisation                            */
/* -------------------------------------------------------------------------- */

const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's' };

export function normalizeForMatch(value, { preserve3 = false } = {}) {
  return String(value || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064b-\u065f\u0670\u0640]/g, '')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(preserve3 ? /[014578@$]/g : /[0134578@$]/g, (ch) => LEET[ch] || ch)
    .replace(/\u200c|\u200d|\u200e|\u200f/g, '')
    .replace(/(.)\1{2,}/g, '$1$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(normalized) {
  return normalized.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

/* -------------------------------------------------------------------------- */
/*                              Profanity lexicon                             */
/* -------------------------------------------------------------------------- */

const LATIN_EXACT = [
  'ass', 'arse', 'cul', 'bite', 'pede', 'pedes', 'con', 'tg', 'fdp', 'pd',
  'zeb', 'zebi', 'zabi', 'zebbi', 'nik', 'nyk', 'ks', 'kess', 'kos', 'koss', 'tiz', 'teez', 'tiiz',
  'zamel', 'zaml', '3ars', '3ers', '3arsa', '3ors', 'louty', 'louti', 'zebla', 'zbel',
  '9ahba', '9ahbe', '9a7ba', '9a7be', 'kahba', 'kahbe', '9hba', 'charmout', 'charmota',
  'nayek', 'nayak', 'mnayek',
];

const LATIN_PREFIX = [
  // English
  'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'cunt', 'dickhead', 'whore', 'slut',
  'motherfuck', 'nigger', 'nigga', 'faggot', 'jackass', 'dumbass', 'bullshit', 'prick',
  'pussy', 'twat', 'wanker', 'bollocks', 'arsehole', 'douchebag', 'dipshit', 'sonofabitch',
  'cocksucker', 'wank', 'prick', 'douche',
  // French
  'merde', 'putain', 'connard', 'connasse', 'salope', 'salaud', 'encule', 'nique',
  'foutre', 'batard', 'chier', 'chieuse', 'chiant', 'couille', 'branleur', 'branler',
  'petasse', 'trouduc', 'tapette', 'gouine', 'pute', 'attard',
  // Arabizi
  'charmouta', 'charmoute', '9ahba', '9ahbe', 'kahba', 'kahbe', 'nayek', 'nayak',
  'mnayek', 'zamel', 'zebla', 'zbel', 'zebi', 'zabi', 'zebbi',
];

const PHRASES = [
  'ta gueule', 'ferme ta gueule', 'va te faire foutre', 'va te faire', 'trou du cul',
  'fils de pute', 'fils de putain', 'fille de pute', 'nique ta mere', 'nique ta race',
  'encule ta mere', 'suce moi', 'mange tes morts', 'mort a', 'je vais te tuer',
  'i will kill you', 'kill yourself', 'kys', 'go die', 'son of a bitch',
  'mother fucker', 'piece of shit', 'shut the fuck up', 'fuck you', 'fuck off',
  'suck my dick', 'eat shit', 'dumb bitch', 'stupid bitch', 'fucking bitch',
  'كس امك', 'كس اختك', 'كس امه', 'كس اخته', 'نيك امك', 'نيك اختك', 'نيك عرضك',
  'طيز امك', 'زب الحمار', 'كلب ابن كلب', 'يلعن ابوك', 'يلعن دين', 'يلعن والديك',
  'roh tnik', 'rouh tnik', 'kol zbi', 'kol zebi', 'miboun',
];

const ARABIC_EXACT = new Set(
  [
    'زب', 'زبي', 'زبك', 'زبه', 'زبها', 'زبهم', 'زبور', 'زبوره', 'زباب', 'زبيبة',
    'كس', 'كسك', 'كسه', 'كسها', 'كسهم', 'كسي', 'كسمك', 'كسمها', 'كسمه', 'كسمكم', 'كس امك',
    'نيك', 'نيكك', 'نيكه', 'نيكها', 'نياك', 'نياكه', 'منيك', 'منيوك', 'متناك', 'نياكه',
    'شرموط', 'شرموطه', 'شراميط', 'شرموطات', 'شرموطك',
    'قحبه', 'قحبي', 'قحب', 'قحاب', 'قحبات', 'قحبتك',
    'عاهره', 'عاهرات', 'عهر', 'عاهرك',
    'عرص', 'عرصه', 'معرص', 'عرصات', 'عرصك',
    'طيز', 'طيزك', 'طيزه', 'طياز', 'طيازك', 'طيزها',
    'خرا', 'خراء', 'خره', 'خري', 'خرتك', 'خرايه',
    'زبل', 'زبله', 'زباله', 'زبلتك', 'زبال',
    'حمار', 'حماره', 'حمير', 'حمارك', 'حميره',
    'خنزير', 'خنزيره', 'خنازير', 'خنزيرك',
    'تبا', 'تفو', 'تف', 'زامل', 'زومل', 'زمال',
    'لوطي', 'لوطيه', 'سحاق', 'سحاقيه',
    'سكس', 'سيكس', 'اباحي', 'اباحيه', 'دعاره', 'بغاء', 'شاذ', 'شاذه', 'شواذ',
    'كسس', 'كساس', 'زبر', 'زبرها',
  ].map(normalizeForMatch),
);

const ARABIC_CONTAINS = [
  'شرموط', 'قحب', 'عاهر', 'عرص', 'منيك', 'متناك', 'نياك', 'زبور', 'طيز', 'زبال',
  'خنزير', 'خنازير', 'اباحي', 'دعاره', 'سحاق', 'لوطي', 'يلعن',
].map(normalizeForMatch);

const ARABIC_PREFIXES = ['و', 'ف', 'ب', 'ل', 'ك', 'ال', 'لل', 'بال', 'كال', 'فال', 'وال', 'ولا'];

function arabicVariants(token) {
  const out = new Set([token]);
  const queue = [token];
  while (queue.length) {
    const current = queue.pop();
    for (const prefix of ARABIC_PREFIXES) {
      if (current.startsWith(prefix) && current.length - prefix.length >= 2) {
        const next = current.slice(prefix.length);
        if (!out.has(next)) {
          out.add(next);
          queue.push(next);
        }
      }
    }
  }
  return out;
}

export function detectProfanity(text) {
  const tokenLists = [
    tokenize(normalizeForMatch(text)),
    tokenize(normalizeForMatch(text, { preserve3: true })),
  ];
  const paddedVariants = tokenLists.map((tokens) => ` ${tokens.join(' ')} `);
  const hits = new Set();

  for (const phrase of PHRASES) {
    const p = normalizeForMatch(phrase);
    if (paddedVariants.some((padded) => padded.includes(` ${p} `))) hits.add(phrase);
  }

  for (const tokens of tokenLists) {
    for (const token of tokens) {
      if (LATIN_EXACT.includes(token)) hits.add(token);
      for (const stem of LATIN_PREFIX) {
        if (token.startsWith(stem)) {
          hits.add(stem);
          break;
        }
      }
      for (const variant of arabicVariants(token)) {
        if (ARABIC_EXACT.has(variant)) hits.add(variant);
      }
      for (const stem of ARABIC_CONTAINS) {
        if (token.includes(stem) || [...arabicVariants(token)].some((v) => v.includes(stem))) {
          hits.add(stem);
          break;
        }
      }
    }
  }

  return { found: hits.size > 0, terms: [...hits].slice(0, 5) };
}

/* -------------------------------------------------------------------------- */
/*                     Contact details, scams, prohibited                     */
/* -------------------------------------------------------------------------- */

const CONTACT_PATTERNS = [
  { key: 'email', re: /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i },
  { key: 'url', re: /(?:https?:\/\/|www\.)[^\s]+/i },
  { key: 'domain', re: /\b[a-z0-9-]+\.(?:com|tn|fr|net|org|io|shop|store|link|me|ly)\b/i },
  { key: 'handle', re: /(?:^|\s)@[a-z0-9_.]{3,}/i },
  {
    key: 'phone',
    re: /(?<!\d)(?:\+?216[\s.\-]?)?(?:\(?0?\)?[\s.\-]?)?[24597]\d(?:[\s.\-]?\d{2}){3}(?!\d)/,
  },
  { key: 'long_number', re: /(?<!\d)\+?\d[\d\s().\-]{8,}\d(?!\d)/ },
  {
    key: 'social',
    re: /\b(?:whats\s?app|whatsap|telegram|instagram|insta\b|facebook|snapchat|tiktok|viber|signal|wa\.me|t\.me)\b/i,
  },
];

export function detectContactInfo(text) {
  const raw = String(text || '');
  for (const { key, re } of CONTACT_PATTERNS) {
    if (re.test(raw)) return { found: true, key };
  }
  return { found: false };
}

const SCAM_PHRASES = [
  'western union', 'moneygram', 'money gram', 'gift card', 'gift cards', 'itunes card',
  'steam card', 'google play card', 'bitcoin', 'crypto', 'cryptocurrency', 'usdt', 'ethereum',
  'binance', 'cashapp', 'cash app', 'zelle', 'paypal friends', 'friends and family',
  'advance payment', 'pay in advance', 'payment in advance', 'deposit first', 'send deposit',
  'pay deposit', 'deposit before', 'payment first', 'pay first', 'prepayment', 'pre payment',
  'wire transfer', 'bank transfer first', 'mandat cash', 'carte cadeau', 'cartes cadeaux',
  'paiement anticipe', 'payer d abord', 'payer en avance', 'depot avant', 'deposer avant',
  'virement anticipe', 'envoyer largent', 'envoyer de largent', 'bitcoin', 'cryptomonnaie',
  'ويسترن يونيون', 'ويسترن', 'moneygram', 'بطاقه هدايا', 'بطاقات هدايا', 'دفع مقدم',
  'الدفع مقدم', 'ادفع الاول', 'ادفع اولا', 'عربون قبل', 'تحويل قبل', 'حواله اولا',
  'بيتكوين', 'عملات رقميه', 'عملة رقميه', 'تحويل بنكي اولا', 'التحويل اولا', 'ادفع قبل',
];

const NEGATIONS = new Set([
  'no', 'not', 'never', 'without', 'dont', 'aucun', 'aucune', 'sans', 'pas', 'ne', 'jamais',
  'بدون', 'لا', 'مش', 'ليس', 'مفيش', 'غير', 'ممنوع',
]);

export function detectScam(text) {
  const tokens = tokenize(normalizeForMatch(text));
  for (const phrase of SCAM_PHRASES) {
    const words = tokenize(normalizeForMatch(phrase));
    if (!words.length) continue;
    for (let i = 0; i <= tokens.length - words.length; i += 1) {
      let matches = true;
      for (let j = 0; j < words.length; j += 1) {
        if (tokens[i + j] !== words[j]) {
          matches = false;
          break;
        }
      }
      if (!matches) continue;
      const before = tokens.slice(Math.max(0, i - 2), i);
      if (before.some((t) => NEGATIONS.has(t))) continue;
      return { found: true, term: phrase };
    }
  }
  return { found: false };
}

const PROHIBITED_PHRASES = [
  // weapons
  'gun for sale', 'guns for sale', 'pistol for sale', 'rifle for sale', 'ammunition', 'firearm',
  'firearms', 'explosives', 'ak47', 'kalashnikov', 'arme a feu', 'armes a feu', 'fusil',
  'pistolet', 'munitions', 'explosif', 'سلاح ناري', 'اسلحه ناريه', 'بندقيه', 'مسدس للبيع',
  'ذخيره', 'متفجرات', 'قنبله',
  // drugs
  'cocaine', 'heroin', 'cannabis', 'marijuana', 'hashish', 'mdma', 'ecstasy', 'methamphetamine',
  'lsd', 'crack cocaine', 'drogue', 'drogues', 'heroine', 'haschich', 'stupefiant', 'مخدرات',
  'حشيش', 'كوكايين', 'هيروين', 'بانجو', 'اقراص مخدره', 'مواد مخدره',
  // adult
  'porn', 'porno', 'pornography', 'pornographie', 'escort service', 'prostitution', 'brothel',
  'onlyfans', 'maison close', 'اباحي', 'اباحيه', 'مواقع اباحيه', 'دعاره', 'بغاء',
  // regulated goods
  'vodka', 'whisky', 'whiskey', 'cigarettes for sale', 'vape for sale', 'cigarette electronique',
  'خمر للبيع', 'سجائر للبيع', 'فيب للبيع',
  // wildlife / live animals
  'puppy for sale', 'puppies for sale', 'kitten for sale', 'kittens for sale',
  'chiot a vendre', 'chaton a vendre', 'جراء للبيع', 'قطط للبيع',
];

const PROHIBITED_WORDS = [
  'cocaine', 'heroin', 'cannabis', 'marijuana', 'hashish', 'mdma', 'lsd', 'methamphetamine',
  'porn', 'porno', 'escort', 'prostitution', 'onlyfans', 'drogue', 'drogues', 'heroine',
  'haschich', 'stupefiant', 'prostitution', 'مخدرات', 'حشيش', 'كوكايين', 'هيروين', 'بانجو',
  'اباحي', 'اباحيه', 'دعاره', 'بغاء', 'سلاح', 'اسلحه', 'بندقيه', 'مسدس', 'ذخيره', 'متفجرات',
];

export function detectProhibited(text) {
  const normalized = normalizeForMatch(text);
  const tokens = tokenize(normalized);
  const padded = ` ${tokens.join(' ')} `;
  for (const phrase of PROHIBITED_PHRASES) {
    const p = normalizeForMatch(phrase);
    if (padded.includes(` ${p} `)) return { found: true, term: phrase };
  }
  for (const word of PROHIBITED_WORDS) {
    const w = normalizeForMatch(word);
    if (tokens.some((t) => t === w || t.startsWith(w))) return { found: true, term: word };
  }
  return { found: false };
}

/* -------------------------------------------------------------------------- */
/*                        Furniture relevance lexicon                         */
/* -------------------------------------------------------------------------- */

export const CATEGORY_KEYWORDS = {
  sofa: ['sofa', 'sofas', 'couch', 'settee', 'loveseat', 'sectional', 'canape', 'canapes', 'salon', 'divan', 'كنب', 'كنبه', 'كنبات', 'اريكه', 'اريك', 'صالون', 'ديوان', 'قعدة'],
  bed: ['bed', 'beds', 'bedframe', 'mattress', 'lit', 'lits', 'matelas', 'sommier', 'سرير', 'سرر', 'اسره', 'مرتبه', 'مراتب', 'فراش', 'سريري'],
  table: ['table', 'tables', 'dining', 'desk', 'counter', 'طاول', 'طاوله', 'طاولات', 'مائده', 'ميز', 'كومود', 'كومودينو', 'console', 'consoles', 'tablette', 'table basse', 'coffee table', 'dressing', 'buffet', 'sideboard'],
  chair: ['chair', 'chairs', 'armchair', 'stool', 'stools', 'bench', 'chaise', 'chaises', 'fauteuil', 'fauteuils', 'tabouret', 'banc', 'كرسي', 'كراس', 'كراسي', 'مقعد', 'مقاعد', 'كراسه', 'كراسي', 'بنك', 'دكه', 'طربيزه', 'طربيزات', 'كورسي'],
  wardrobe: ['wardrobe', 'wardrobes', 'closet', 'armoire', 'armoires', 'penderie', 'placard', 'dresser', 'commode', 'chest of drawers', 'خزان', 'خزانه', 'خزانات', 'دولاب', 'دواليب', 'كلوزيت', 'كومود', 'كومودينو'],
  desk: ['desk', 'desks', 'bureau', 'bureaux', 'writing table', 'workstation', 'مكتب', 'مكاتب', 'مكتبه', 'مكتبيه', 'طاوله مكتب', 'طاوله دراسه', 'بيورو'],
  cooker: ['cooker', 'cookers', 'stove', 'stoves', 'oven', 'ovens', 'hob', 'range', 'cuisiniere', 'cuisinieres', 'four', 'fours', 'plaque', 'rechaud', 'طباخ', 'طباخه', 'طباخات', 'فرن', 'افران', 'موقد', 'بوتاجاز', 'كانون', 'شحاطه', 'شحاط'],
  fridge: ['fridge', 'fridges', 'refrigerator', 'refrigerators', 'freezer', 'refrigerateur', 'refrigerateurs', 'frigo', 'congelateur', 'ثلاج', 'ثلاجه', 'ثلاجات', 'تلاج', 'تلاجه', 'براد', 'فريزر', 'مجمد'],
  tv: ['tv', 'tvs', 'television', 'televisions', 'screen', 'tele', 'teles', 'televiseur', 'televiseurs', 'تلفاز', 'تلفزه', 'تلفزيون', 'تلفزيونات', 'شاش', 'شاشه', 'شاشات', 'تيليفزيون'],
  microwave: ['microwave', 'microwaves', 'micro onde', 'micro ondes', 'micro-onde', 'micro-ondes', 'ميكروويف', 'ميكرويف', 'مايكروويف', 'مايكرويف', 'فرن كهربائي', 'فرن مايكرو'],
  decor: ['rug', 'rugs', 'carpet', 'carpets', 'tapisserie', 'tapis', 'lamp', 'lamps', 'lampe', 'lampes', 'lustre', 'mirror', 'miroir', 'mirrors', 'decor', 'decoration', 'vase', 'curtain', 'curtains', 'rideau', 'rideaux', 'cushion', 'coussins', 'سجاد', 'سجاده', 'زربيه', 'زوليه', 'مصباح', 'مصابيح', 'لمبه', 'لمبات', 'ثريا', 'مراي', 'مرايا', 'ديكور', 'تحف', 'ستائر', 'ستاره', 'وساده', 'وسائد', 'مفرش', 'مفارش', 'طاوله زينه'],
};

const GENERAL_KEYWORDS = [
  ...new Set([
    ...Object.values(CATEGORY_KEYWORDS).flat(),
    'furniture', 'furnished', 'meuble', 'meubles', 'mobilier', 'ameublement', 'اثاث', 'موبيليا', 'فرش', 'مفروشات',
    'home', 'house', 'room', 'bedroom', 'living', 'salon', 'chambre', 'cuisine', 'maison', 'appartement', 'بيت', 'منزل', 'دار', 'غرفه', 'صاله',
    'wood', 'wooden', 'bois', 'خشب', 'خشبي', 'fabric', 'tissu', 'قماش', 'leather', 'cuir', 'جلد', 'metal', 'wood',
    'clean', 'cleaning', 'nettoyer', 'nettoyage', 'laver', 'stain', 'stains', 'tache', 'taches', 'تنظيف', 'نظف', 'بقعه', 'بقع', 'غسيل',
    'repair', 'fix', 'reparer', 'reparation', 'rustine', 'تصليح', 'صلح', 'اصلاح', 'rallonge', 'peindre', 'peinture', 'paint', 'طلاء', 'دهان',
    'move', 'moving', 'demenagement', 'demenager', 'نقل', 'عفش', 'نقل الاثاث', 'transport', 'transporteur', 'livraison', 'delivery', 'توصيل',
    'price', 'pricing', 'vendre', 'vends', 'selling', 'sell', 'بيع', 'نبيع', 'نسوم', 'سعر', 'تسعيره', 'estimate', 'estimation', 'تقييم',
    'bundle', 'separately', 'assemblage', 'assembly', 'montage', 'تركيب', 'تفكيك', 'restore', 'restoration', 'renover', 'retapisser', 'reupholster', 'تنجيد', 'تجديد', 'ترميم',
    'vintage', 'retro', 'antique', 'ancien', 'عتيق', 'قديم', 'كلاسيك', 'design', 'designer', 'interior', 'interieur', 'ديكور', 'تصميم',
  ]),
];

function keywordMatches(tokens, padded, keyword) {
  const kw = normalizeForMatch(keyword);
  if (!kw) return false;
  if (kw.includes(' ')) return padded.includes(` ${kw} `);
  return tokens.some((t) => t === kw || t.startsWith(kw) || (t.length >= 4 && kw.startsWith(t) && kw.length - t.length <= 2));
}

function hasAnyKeyword(text, keywords) {
  const normalized = normalizeForMatch(text);
  const tokens = tokenize(normalized);
  const padded = ` ${tokens.join(' ')} `;
  return keywords.some((kw) => keywordMatches(tokens, padded, kw));
}

export function matchesCategory(text, category) {
  const keywords = CATEGORY_KEYWORDS[category];
  if (!keywords) return false;
  return hasAnyKeyword(text, keywords);
}

export function isFurnitureRelated(text) {
  return hasAnyKeyword(text, GENERAL_KEYWORDS);
}

/* -------------------------------------------------------------------------- */
/*                         Public content gatekeeper                          */
/* -------------------------------------------------------------------------- */

function fail(code, error, extra = {}) {
  return { ok: false, code, error, ...extra };
}

/**
 * Validates user generated public content (listings, community posts, comments).
 * kind: 'deal' | 'question' | 'comment'
 */
export function validatePublicText({ title = '', body = '', kind = 'deal', category = null }) {
  const text = `${title}\n${body}`.trim();

  const profanity = detectProfanity(text);
  if (profanity.found) {
    return fail('PROFANITY', 'Please remove offensive language before posting.');
  }

  const contact = detectContactInfo(text);
  if (contact.found) {
    return fail(
      'CONTACT_INFO',
      'Keep phone numbers, emails, links and social handles out of public posts. Use private chat instead.',
      { detail: contact.key },
    );
  }

  const scam = detectScam(text);
  if (scam.found) {
    return fail('SCAM_RISK', 'This wording matches common payment-scam patterns. Please rewrite it.');
  }

  const prohibited = detectProhibited(text);
  if (prohibited.found) {
    return fail('PROHIBITED_ITEM', 'This content is not allowed on Diar. We only host furniture and home goods.');
  }

  if (kind === 'deal' || kind === 'question') {
    if (kind === 'deal' && category) {
      if (!matchesCategory(text, category)) {
        return fail(
          'OFF_TOPIC',
          'The title or description must clearly mention the furniture item in the selected category.',
          { detail: 'category' },
        );
      }
    }
    if (kind === 'question') {
      if (!isFurnitureRelated(text)) {
        return fail(
          'OFF_TOPIC',
          'Diar is a furniture community — please keep posts related to furniture or home.',
        );
      }
    }
  }

  return { ok: true };
}

/* -------------------------------------------------------------------------- */
/*                       Image authenticity inspection                        */
/* -------------------------------------------------------------------------- */

const AI_MARKERS = [
  'midjourney', 'dall-e', 'dall·e', 'dalle', 'stable diffusion', 'stablediffusion', 'stable-diffusion',
  'comfyui', 'automatic1111', 'invokeai', 'adobe firefly', 'firefly', 'generated by ai', 'ai-generated',
  'ai generated', 'negative prompt', 'fooocus', 'leonardo.ai', 'flux.1', 'flux1', 'sdxl', 'sd.next',
  'trainedalgorithmicmedia', 'made with google ai', 'imagen 3', 'imagen3', 'grok image', 'grokify',
  'bing image creator', 'designer.microsoft', 'ai image generator', 'dreamstudio', 'novelai',
];

const CAMERA_MAKERS = [
  'canon', 'nikon', 'sony', 'apple', 'samsung', 'xiaomi', 'huawei', 'oppo', 'vivo', 'fujifilm',
  'panasonic', 'olympus', 'oneplus', 'realme', 'motorola', 'dji', 'gopro', 'leica', 'google',
  'honor', 'tecno', 'infinix', 'pentax', 'hasselblad', 'ricoh', 'casio', 'kodak',
];

function detectFormat(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpeg';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

function readPngDimensions(buffer) {
  if (buffer.length < 24) return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function readJpegDimensions(buffer) {
  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    let marker = buffer[offset + 1];
    while (marker === 0xff) {
      offset += 1;
      marker = buffer[offset + 1];
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
      offset += 2;
      continue;
    }
    const length = buffer.readUInt16BE(offset + 2);
    const isSof = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isSof) {
      return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
    }
    if (length < 2) break;
    offset += 2 + length;
  }
  return null;
}

function readWebpDimensions(buffer) {
  if (buffer.length < 30) return null;
  const chunk = buffer.subarray(12, 16).toString('ascii');
  if (chunk === 'VP8X') {
    const width = 1 + (buffer[24] | (buffer[25] << 8) | (buffer[26] << 16));
    const height = 1 + (buffer[27] | (buffer[28] << 8) | (buffer[29] << 16));
    return { width, height };
  }
  if (chunk === 'VP8 ') {
    return { width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === 'VP8L') {
    const bits = buffer.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  return null;
}

function sniffMetadata(buffer) {
  const scanLength = Math.min(buffer.length, 1024 * 1024);
  const latin = buffer.subarray(0, scanLength).toString('latin1').toLowerCase();
  const utf8 = buffer.subarray(0, scanLength).toString('utf8').toLowerCase();
  const haystack = `${latin}\n${utf8}`;

  const aiHits = AI_MARKERS.filter((marker) => haystack.includes(marker));
  const sdParameters = /\bparameters\b/.test(haystack) && /\bsteps\s*:\s*\d+/.test(haystack);
  if (sdParameters) aiHits.push('generation-parameters');

  const exifMarker = haystack.includes('exif\u0000\u0000') || haystack.includes('exif\0\0') || haystack.includes('exif');
  const makerHit = CAMERA_MAKERS.find((maker) => haystack.includes(maker));
  const dateOriginal = haystack.includes('datetimeoriginal') || haystack.includes('date time original');
  const cameraExif = Boolean(exifMarker && makerHit && (dateOriginal || haystack.includes(makerHit)));

  return { aiHits: [...new Set(aiHits)], cameraExif, maker: makerHit || null, exifMarker };
}

/**
 * Layered authenticity check:
 *  - reads container metadata for known generative-AI signatures (hard reject)
 *  - checks size, format and camera EXIF evidence (camera verified vs no-AI-signals)
 */
export function inspectImage(buffer) {
  const format = detectFormat(buffer);
  if (!format) {
    return {
      status: 'rejected',
      code: 'UNSUPPORTED_IMAGE',
      label: 'unsupported',
      score: 0,
      signals: ['format-not-allowed'],
    };
  }

  let dimensions = null;
  if (format === 'png') dimensions = readPngDimensions(buffer);
  if (format === 'jpeg') dimensions = readJpegDimensions(buffer);
  if (format === 'webp') dimensions = readWebpDimensions(buffer);

  const width = dimensions?.width || 0;
  const height = dimensions?.height || 0;
  const longEdge = Math.max(width, height);
  const shortEdge = Math.min(width, height);

  if (!width || !height || shortEdge < 320) {
    return {
      status: 'rejected',
      code: 'IMAGE_TOO_SMALL',
      label: 'too_small',
      score: 0,
      format,
      width,
      height,
      signals: ['low-resolution'],
    };
  }

  const meta = sniffMetadata(buffer);

  if (meta.aiHits.length) {
    return {
      status: 'rejected',
      code: 'AI_IMAGE_DETECTED',
      label: 'ai_detected',
      score: 0,
      format,
      width,
      height,
      signals: meta.aiHits,
    };
  }

  let score = 58;
  if (meta.cameraExif) score += 26;
  if (longEdge >= 1200) score += 6;
  if (buffer.length >= 180 * 1024) score += 5;
  if (format === 'jpeg') score += 3;
  if (longEdge >= 4000) score -= 2;
  score = Math.max(35, Math.min(99, score));

  const verifiedCamera = Boolean(meta.cameraExif);

  return {
    status: verifiedCamera ? 'verified' : 'checked',
    code: verifiedCamera ? 'CAMERA_VERIFIED' : 'NO_AI_SIGNALS',
    label: verifiedCamera ? 'camera_verified' : 'no_ai_signals',
    score,
    format,
    width,
    height,
    longEdge,
    hasExif: meta.exifMarker,
    cameraExif: verifiedCamera,
    cameraMaker: meta.maker,
    signals: verifiedCamera ? ['camera-exif'] : ['no-ai-markers'],
    note: verifiedCamera
      ? 'Original camera metadata found and no generative-AI signatures were detected.'
      : 'No generative-AI signatures were detected, but camera metadata is missing. Keep the original photo file for best trust.',
  };
}

export const MODERATION_RULES = {
  CATEGORIES,
  CONDITIONS,
  CITIES,
  AI_MARKERS,
  CAMERA_MAKERS,
};
