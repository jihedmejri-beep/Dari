export const MARKET_BASE = {
  sofa: 1600,
  bed: 1750,
  table: 1050,
  chair: 520,
  wardrobe: 1450,
  desk: 520,
  cooker: 980,
  fridge: 1150,
  tv: 1250,
  microwave: 360,
  decor: 420,
};

export const CONDITION_FACTOR = {
  new: 1.15,
  like_new: 1.05,
  good: 0.95,
  fair: 0.78,
};

export const CONDITION_SCORE = {
  new: 100,
  like_new: 88,
  good: 72,
  fair: 52,
};

const round10 = (value) => Math.round(value / 10) * 10;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function daysSince(dateLike, now = Date.now()) {
  const time = new Date(dateLike).getTime();
  if (Number.isNaN(time)) return 30;
  return Math.max(0, (now - time) / 86400000);
}

export function estimateMarketPrice(listing) {
  const base = MARKET_BASE[listing.category] || 500;
  const factor = CONDITION_FACTOR[listing.condition] || 0.9;
  if (!listing.createdAt) return round10(base * factor);
  return round10(base * factor);
}

export function sellingTimeEstimate(deal) {
  if (deal.savingsPct >= 30) return 'fast';
  if (deal.savingsPct >= 15) return 'steady';
  if (deal.savingsPct >= 0) return 'average';
  return 'slow';
}

/**
 * Deal Score (0-100) — explains why a listing is (or is not) a good deal.
 *  - 52% price advantage vs. estimated market value
 *  - 18% trust (photo authenticity + seller rating)
 *  - 12% freshness
 *  - 10% condition
 *  -  8% listing completeness
 */
export function computeDeal(listing, seller, now = Date.now()) {
  const price = Number(listing.price) || 0;
  const marketPrice = estimateMarketPrice(listing);
  const savingsPct = marketPrice > 0 ? ((marketPrice - price) / marketPrice) * 100 : 0;

  const savingsScore = clamp(((savingsPct + 8) / 48) * 100, 0, 100);

  const images = Array.isArray(listing.images) ? listing.images : [];
  const verifiedCount = images.filter((img) => img?.authenticity?.status === 'verified').length;
  const authAvg = images.length
    ? images.reduce((sum, img) => sum + (Number(img?.authenticity?.score) || 55), 0) / images.length
    : 40;
  const rating = Number(seller?.rating) || 0;
  const reviews = Number(seller?.reviewsCount) || 0;
  const ratingScore = reviews > 0 ? clamp(((rating - 3.2) / 1.8) * 100, 0, 100) : 62;
  const trustScore = authAvg * 0.55 + ratingScore * 0.45;

  const ageDays = daysSince(listing.createdAt, now);
  const freshnessScore = clamp(100 - ageDays * 4, 0, 100);

  const conditionScore = CONDITION_SCORE[listing.condition] ?? 65;

  const imageScore = (Math.min(images.length, 4) / 4) * 55;
  const descriptionText = typeof listing.description === 'string'
    ? listing.description
    : localizedStrings(listing.description).reduce((longest, value) => (value.length > longest.length ? value : longest), '');
  const descLength = descriptionText.length;
  const descScore = (Math.min(descLength, 280) / 280) * 45;
  const contentScore = clamp(imageScore + descScore, 0, 100);

  const score =
    savingsScore * 0.52 +
    trustScore * 0.18 +
    freshnessScore * 0.12 +
    conditionScore * 0.1 +
    contentScore * 0.08;

  const rounded = Math.round(clamp(score, 0, 100));

  let labelKey = 'market';
  if (rounded >= 82) labelKey = 'exceptional';
  else if (rounded >= 70) labelKey = 'great';
  else if (rounded >= 55) labelKey = 'fair';

  const reasons = [];
  if (savingsPct > 1) reasons.push({ code: 'belowMarket', value: Math.round(savingsPct) });
  if (savingsPct < -1) reasons.push({ code: 'aboveMarket', value: Math.round(Math.abs(savingsPct)) });
  if (verifiedCount > 0) reasons.push({ code: 'cameraVerified', value: verifiedCount });
  else if (images.length > 0) reasons.push({ code: 'noAiSignals', value: images.length });
  if (reviews >= 10 && rating >= 4.7) reasons.push({ code: 'topSeller', value: rating });
  if (ageDays <= 3) reasons.push({ code: 'fresh', value: Math.round(ageDays) });
  if (images.length >= 3 && descLength >= 140) reasons.push({ code: 'complete' });

  const result = {
    score: rounded,
    marketPrice,
    savings: Math.max(0, marketPrice - price),
    savingsPct: Math.round(savingsPct * 10) / 10,
    labelKey,
    sellingTime: sellingTimeEstimate({ savingsPct }),
    reasons,
    breakdown: {
      savings: Math.round(savingsScore),
      trust: Math.round(trustScore),
      freshness: Math.round(freshnessScore),
      condition: Math.round(conditionScore),
      completeness: Math.round(contentScore),
    },
  };
  return result;
}

export function normalizeSearch(value) {
  return String(value || '')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

export function localizedStrings(value) {
  if (!value) return [];
  if (typeof value === 'string') return [value];
  return Object.values(value).filter((v) => typeof v === 'string');
}

export function matchesQuery(listing, seller, query, city) {
  const tokens = normalizeSearch(query).split(' ').filter(Boolean);
  if (city && listing.city !== city) return false;
  if (!tokens.length) return true;
  const specs = listing.specs && typeof listing.specs === 'object'
    ? Object.values(listing.specs).flatMap((value) => localizedStrings(value))
    : [];
  const haystack = normalizeSearch(
    [
      ...localizedStrings(listing.title),
      ...localizedStrings(listing.description),
      ...specs,
      listing.category,
      listing.condition,
      listing.city,
      seller?.name || '',
    ].join(' '),
  );
  return tokens.every((token) => haystack.includes(token));
}
