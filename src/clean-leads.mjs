import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';
import { scoreLead } from './scorer.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const inArg = args.find((a) => a.startsWith('--in='));
const outArg = args.find((a) => a.startsWith('--out='));
const INPUT_CSV = inArg ? path.resolve(inArg.slice(5)) : path.join(ROOT, 'data', 'results.csv');
const OUTPUT_CSV = outArg ? path.resolve(outArg.slice(6)) : path.join(ROOT, 'data', 'leads-clean.csv');

const EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
const BLOCKED_SUBSTRINGS = [
  'noreply',
  'no-reply',
  'donotreply',
  'sentry.io',
  'wixpress.com',
  'example.com',
  'domain.com',
  'yourdomain',
  'email.com',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.svg',
];

function isValidBusinessEmail(email) {
  if (!email || !EMAIL_RE.test(email)) return false;
  const lower = email.toLowerCase();
  return !BLOCKED_SUBSTRINGS.some((bad) => lower.includes(bad));
}

function main() {
  if (!fs.existsSync(INPUT_CSV)) {
    console.error(`Input file not found: ${INPUT_CSV}`);
    console.error('Run the scraper first (see run-scraper.ps1).');
    process.exit(1);
  }

  const raw = fs.readFileSync(INPUT_CSV, 'utf8');
  const rows = parse(raw, {
    bom: true,
    columns: true,
    skip_empty_lines: true,
    relax_column_count: true,
    relax_quotes: true,
    trim: true,
  });

  const seenEmails = new Set();
  const cleaned = [];

  for (const row of rows) {
    const rawEmailField = row.emails || row.email || '';
    const candidates = rawEmailField
      .split(/[,;\s]+/)
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);

    const validEmail = candidates.find((e) => isValidBusinessEmail(e) && !seenEmails.has(e));
    if (!validEmail) continue;

    seenEmails.add(validEmail);
    const scored = scoreLead({ ...row, email: validEmail });
    cleaned.push({
      business_name: (row.title || row.name || '').trim(),
      email: validEmail,
      category: (row.category || '').trim(),
      address: (row.address || '').trim(),
      website: (row.website || '').trim(),
      phone: (row.phone || '').trim(),
      lead_tier: scored.lead_tier,
      lead_score: scored.lead_score,
    });
  }

  cleaned.sort((a, b) => b.lead_score - a.lead_score);
  const tierCounts = cleaned.reduce((acc, r) => {
    acc[r.lead_tier] = (acc[r.lead_tier] || 0) + 1;
    return acc;
  }, {});

  const csvOut = stringify(cleaned, { header: true });
  fs.writeFileSync(OUTPUT_CSV, csvOut, 'utf8');

  console.log(`Processed ${rows.length} scraped rows -> ${cleaned.length} clean unique leads with valid emails.`);
  console.log(`Lead Tiers: HIGH=${tierCounts.HIGH || 0}, MEDIUM=${tierCounts.MEDIUM || 0}, LOW=${tierCounts.LOW || 0}`);
  console.log(`Saved to: ${OUTPUT_CSV}`);
}

main();
