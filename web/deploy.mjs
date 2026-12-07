#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const WORKER_NAME = 'alifeo-suppler';
const SUBDOMAIN = 'suppler.alifeo.com';
const APP_URL = 'https://suppler.alifeo.com';
const D1_UUID = '4235eca8-153a-4325-8758-61341fd2096e';
const MAIL_D1_UUID = 'd5cc98a4-085e-4a7e-a5d1-7f3a5d05375d';

function loadEnvFile(filePath) {
  const out = {};
  if (!fs.existsSync(filePath)) return out;
  for (const line of fs.readFileSync(filePath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx === -1) continue;
    const k = trimmed.slice(0, idx).trim();
    const v = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
    out[k] = v;
  }
  return out;
}

const rootEnv = loadEnvFile(path.resolve('../../.env'));
const localEnv = loadEnvFile(path.resolve('.env'));
const env = { ...rootEnv, ...localEnv, ...process.env };

const accountId = env.CLOUDFLARE_ACCOUNT_ID;
const apiToken = env.CLOUDFLARE_API_TOKEN;
const zoneId = env.CLOUDFLARE_ZONE_ID;
const domain = env.DOMAIN || 'alifeo.com';

async function cfApi(endpoint, method = 'GET', body = null) {
  const opts = {
    method,
    headers: {
      Authorization: `Bearer ${apiToken}`,
      'Content-Type': 'application/json',
    },
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`https://api.cloudflare.com/client/v4${endpoint}`, opts);
  return res.json();
}

async function applySchema() {
  const sql = fs.readFileSync('schema.sql', 'utf8');
  console.log('[DEPLOY] Applying D1 schema to alifeo-suppler-db...');
  const res = await cfApi(`/accounts/${accountId}/d1/database/${D1_UUID}/query`, 'POST', { sql });
  if (!res.success) {
    throw new Error(`D1 schema error: ${JSON.stringify(res.errors)}`);
  }
  console.log('[DEPLOY] D1 schema applied successfully.');
}

async function main() {
  if (!accountId || !apiToken) {
    throw new Error('Missing CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN');
  }
  if (!fs.existsSync('dist/index.js')) {
    throw new Error('dist/index.js not found. Run npm run build first.');
  }

  await applySchema();

  const code = fs.readFileSync('dist/index.js', 'utf8');
  const bindings = [
    { name: 'DOMAIN', type: 'plain_text', text: domain },
    { name: 'SUBDOMAIN', type: 'plain_text', text: SUBDOMAIN },
    { name: 'APP_URL', type: 'plain_text', text: APP_URL },
    { name: 'RESEND_API_KEY', type: 'secret_text', text: env.RESEND_API_KEY || '' },
    { name: 'GEMINI_API_KEY', type: 'secret_text', text: env.GEMINI_API_KEY || '' },
    { name: 'ADMIN_PASSWORD', type: 'secret_text', text: env.ADMIN_PASSWORD || '' },
    { name: 'JWT_SECRET', type: 'secret_text', text: env.JWT_SECRET || '' },
    { name: 'DB', type: 'd1', id: D1_UUID },
    { name: 'MAIL_DB', type: 'd1', id: MAIL_D1_UUID },
  ];

  const metadata = {
    main_module: 'index.js',
    compatibility_date: '2024-11-01',
    compatibility_flags: ['nodejs_compat'],
    bindings,
  };

  const formData = new FormData();
  formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  formData.append('index.js', new Blob([code], { type: 'application/javascript+module' }), 'index.js');

  console.log(`[DEPLOY] Uploading worker "${WORKER_NAME}"...`);
  const uploadRes = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/workers/scripts/${WORKER_NAME}`,
    {
      method: 'PUT',
      headers: { Authorization: `Bearer ${apiToken}` },
      body: formData,
    }
  );
  const uploadData = await uploadRes.json();
  if (!uploadData.success) {
    throw new Error(`Worker upload failed: ${JSON.stringify(uploadData.errors)}`);
  }
  console.log(`[DEPLOY] Worker "${WORKER_NAME}" uploaded.`);

  console.log('[DEPLOY] Setting Cron Trigger (*/10 * * * *)...');
  const cronRes = await cfApi(`/accounts/${accountId}/workers/scripts/${WORKER_NAME}/schedules`, 'PUT', [
    { cron: '*/10 * * * *' },
  ]);
  if (!cronRes.success) {
    console.warn('[DEPLOY] Cron notice:', JSON.stringify(cronRes.errors));
  } else {
    console.log('[DEPLOY] Cron Trigger active (every 10 mins).');
  }

  await cfApi(`/accounts/${accountId}/workers/scripts/${WORKER_NAME}/subdomain`, 'POST', { enabled: true });

  if (zoneId) {
    console.log(`[DEPLOY] Attaching custom domain https://${SUBDOMAIN}...`);
    const domainRes = await cfApi(`/accounts/${accountId}/workers/domains`, 'PUT', {
      hostname: SUBDOMAIN,
      zone_id: zoneId,
      service: WORKER_NAME,
      environment: 'production',
    });
    if (domainRes.success) {
      console.log(`[DEPLOY] Custom domain https://${SUBDOMAIN} active!`);
    } else {
      console.warn('[DEPLOY] Domain notice:', JSON.stringify(domainRes.errors));
    }
  }
}

main().catch((err) => {
  console.error('[DEPLOY ERROR]', err.message);
  process.exit(1);
});
