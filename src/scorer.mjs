const HIGH_KEYWORDS = [
  'interior design',
  'interior designer',
  'architect',
  'wholesaler',
  'wholesale',
  'importer',
  'exporter',
  'manufacturer',
  'distributor',
  'hospitality',
  'boutique hotel',
  'luxury',
  'studio',
  'trading',
  'llc',
  'pvt',
  'exports',
];

const MEDIUM_KEYWORDS = [
  'home decor',
  'home goods',
  'furniture',
  'furnishing',
  'handicraft',
  'gift shop',
  'showroom',
  'lighting',
  'art gallery',
  'decor',
];

const FREE_EMAIL_DOMAINS = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'rediffmail.com'];
const SOCIAL_ONLY_SITES = ['instagram.com', 'facebook.com', 'justdial.com', 'indiamart.com', 'wa.me'];

/**
 * Scores a scraped Google Maps business lead for Alifeo B2B brass/metal decor outreach.
 */
export function scoreLead(row) {
  let score = 0;
  const reasons = [];

  const title = String(row.title || row.business_name || row.name || '').toLowerCase();
  const category = String(row.category || '').toLowerCase();
  const website = String(row.website || '').toLowerCase();
  const email = String(row.email || row.emails || '').toLowerCase();
  const combined = `${title} ${category}`;

  if (HIGH_KEYWORDS.some((kw) => combined.includes(kw))) {
    score += 45;
    reasons.push('b2b_high_intent');
  } else if (MEDIUM_KEYWORDS.some((kw) => combined.includes(kw))) {
    score += 25;
    reasons.push('decor_retail');
  }

  if (website && !SOCIAL_ONLY_SITES.some((s) => website.includes(s))) {
    score += 25;
    reasons.push('own_website');
  } else if (website) {
    score += 10;
    reasons.push('directory_or_social');
  }

  if (email) {
    const isFree = FREE_EMAIL_DOMAINS.some((d) => email.endsWith(`@${d}`));
    score += isFree ? 10 : 25;
    reasons.push(isFree ? 'free_email' : 'domain_email');
  }

  if (row.phone) {
    score += 5;
  }

  const tier = score >= 70 ? 'HIGH' : score >= 45 ? 'MEDIUM' : 'LOW';
  return {
    lead_tier: tier,
    lead_score: score,
    score_reason: reasons.join(','),
  };
}
