import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';
import { scoreLead } from './scorer.mjs';

const args = process.argv.slice(2);
const inArg = args.find((a) => a.startsWith('--in='));
const outArg = args.find((a) => a.startsWith('--out='));

if (!inArg || !outArg) {
  console.error('Usage: node src/clean-whatsapp.mjs --in=<raw.csv> --out=<whatsapp.csv>');
  process.exit(1);
}

const INPUT_CSV = path.resolve(inArg.slice(5));
const OUTPUT_CSV = path.resolve(outArg.slice(6));

function normalizeIndianMobile(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return null;

  // Match 10-digit Indian mobile (starts with 6,7,8,9), optionally prefixed by 91 or 0
  let mobile10 = null;
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    mobile10 = digits;
  } else if (digits.length === 11 && digits.startsWith('0') && /^0[6-9]/.test(digits)) {
    mobile10 = digits.slice(1);
  } else if (digits.length === 12 && digits.startsWith('91') && /^91[6-9]/.test(digits)) {
    mobile10 = digits.slice(2);
  }

  if (!mobile10) return null;
  return `+91 ${mobile10}`;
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

const seenPhones = new Set();
const out = [];

for (const row of rows) {
  const phone = normalizeIndianMobile(row.phone);
  if (!phone || seenPhones.has(phone)) continue;
  seenPhones.add(phone);

  const email = (row.emails || row.email || '').split(/[,;\s]+/)[0]?.trim().toLowerCase() || '';
  const scored = scoreLead({ ...row, email, phone });

  out.push({
    business_name: (row.title || row.name || '').trim(),
    email,
    category: (row.category || '').trim(),
    address: (row.address || '').trim(),
    website: (row.website || '').trim(),
    phone,
    lead_tier: scored.lead_tier,
    lead_score: scored.lead_score,
  });
}

out.sort((a, b) => b.lead_score - a.lead_score);
const tierCounts = out.reduce((acc, r) => {
  acc[r.lead_tier] = (acc[r.lead_tier] || 0) + 1;
  return acc;
}, {});

fs.writeFileSync(OUTPUT_CSV, stringify(out, { header: true }), 'utf8');
console.log(`Processed ${rows.length} rows -> ${out.length} unique Indian WhatsApp-eligible mobile leads.`);
console.log(`Lead Tiers: HIGH=${tierCounts.HIGH || 0}, MEDIUM=${tierCounts.MEDIUM || 0}, LOW=${tierCounts.LOW || 0}`);
console.log(`Saved to: ${OUTPUT_CSV}`);
