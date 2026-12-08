import fs from 'node:fs';
import path from 'node:path';
import { stringify } from 'csv-stringify/sync';

const args = process.argv.slice(2);
const cityArg = args.find((a) => a.startsWith('--city='));
const outArg = args.find((a) => a.startsWith('--out='));

const city = cityArg ? cityArg.slice(7) : 'Dubai';
const outPath = path.resolve(outArg ? outArg.slice(6) : 'data/osm-fallback.csv');

/**
 * Lightweight OpenStreetMap Nominatim + Overpass API fallback
 * in case Google Maps scraping is rate-limited.
 */
async function main() {
  console.log(`[OSM Fallback] Geocoding city: ${city}...`);
  const nomRes = await fetch(
    `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(city)}&format=json&limit=1`,
    { headers: { 'User-Agent': 'AlifeoOutreach/1.0 (suppler@alifeo.com)' } }
  );
  const nomData = await nomRes.json();
  if (!Array.isArray(nomData) || nomData.length === 0) {
    throw new Error(`City not found in Nominatim: ${city}`);
  }

  const [south, north, west, east] = nomData[0].boundingbox;
  const bbox = `${south},${west},${north},${east}`;

  const overpassQuery = `
    [out:json][timeout:25];
    (
      node["shop"~"furniture|interior_decoration|gift|antiques|houseware"](${bbox});
      way["shop"~"furniture|interior_decoration|gift|antiques|houseware"](${bbox});
      node["office"~"architect|interior_design"](${bbox});
    );
    out center 100;
  `;

  console.log(`[OSM Fallback] Querying Overpass API for decor/interior businesses in ${city}...`);
  const ovRes = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `data=${encodeURIComponent(overpassQuery)}`,
  });
  const ovData = await ovRes.json();
  const elements = ovData.elements || [];

  const rows = elements
    .map((el) => {
      const tags = el.tags || {};
      const title = tags.name || '';
      if (!title) return null;
      return {
        title,
        category: tags.shop || tags.office || 'decor',
        address: [tags['addr:street'], tags['addr:city'] || city].filter(Boolean).join(', '),
        website: tags.website || tags['contact:website'] || '',
        phone: tags.phone || tags['contact:phone'] || '',
        emails: tags.email || tags['contact:email'] || '',
      };
    })
    .filter(Boolean);

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, stringify(rows, { header: true }), 'utf8');
  console.log(`[OSM Fallback] Saved ${rows.length} leads to ${outPath}`);
}

main().catch((err) => {
  console.error('[OSM Fallback Error]', err.message);
  process.exit(1);
});
