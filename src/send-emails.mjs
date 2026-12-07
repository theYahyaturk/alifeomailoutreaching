import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
import { parse } from 'csv-parse/sync';

const ROOT = path.resolve(import.meta.dirname, '..');
dotenv.config({ path: path.join(ROOT, '.env') });

const LEADS_CSV = path.join(ROOT, 'data', 'leads-clean.csv');
const SENT_LOG = path.join(ROOT, 'data', 'sent-log.json');

const args = process.argv.slice(2);
const isSend = args.includes('--send');
const limitArg = args.find((a) => a.startsWith('--limit='));
const limit = Number(limitArg ? limitArg.split('=')[1] : process.env.DAILY_LIMIT || 35);

const DELAY_MIN_MS = Number(process.env.DELAY_MIN_MS || 90000);
const DELAY_MAX_MS = Number(process.env.DELAY_MAX_MS || 180000);
const CATALOG_URL = process.env.CATALOG_URL || 'https://alifeo.com';
const FROM_NAME = process.env.FROM_NAME || 'Alifeo Decor';
const FROM_EMAIL = process.env.FROM_EMAIL || 'suppler@alifeo.com';
const REPLY_TO = process.env.REPLY_TO || FROM_EMAIL;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function randomDelayMs() {
  return Math.floor(Math.random() * (DELAY_MAX_MS - DELAY_MIN_MS + 1)) + DELAY_MIN_MS;
}

function loadSentLog() {
  if (!fs.existsSync(SENT_LOG)) return {};
  return JSON.parse(fs.readFileSync(SENT_LOG, 'utf8'));
}

function saveSentLog(log) {
  fs.writeFileSync(SENT_LOG, JSON.stringify(log, null, 2), 'utf8');
}

function buildPitch(lead) {
  const businessName = lead.business_name || 'Team';
  const category = lead.category || 'home decor';
  const subject = `In-house Brass & Metal Decor Manufacturing (Moradabad) — Alifeo`;

  const text = `Hi ${businessName} Team,

I came across ${businessName} while researching leading ${category} businesses and really liked your collection.

I'm reaching out from Alifeo — an in-house decor manufacturer based in Moradabad (the Brass City of India). Because we handle design, casting, and finishing completely in-house, we supply retailers, interior designers, and hospitality projects with:

- Factory-direct B2B wholesale pricing (no middlemen)
- Custom designs, finishes & private labeling with flexible MOQs
- Consistent export-grade quality across handcrafted brass and metal decor

Would you be open to me sharing our latest 2026 lookbook and wholesale price sheet? You can also preview our work at ${CATALOG_URL}.

Best regards,
Alifeo Team
${FROM_EMAIL} | ${CATALOG_URL}

If this isn't relevant right now, simply reply "no thanks" and I won't follow up.`;

  return { subject, text };
}

async function main() {
  if (!fs.existsSync(LEADS_CSV)) {
    console.error(`Clean leads file not found: ${LEADS_CSV}`);
    console.error('Run "npm run clean" first.');
    process.exit(1);
  }

  const leads = parse(fs.readFileSync(LEADS_CSV, 'utf8'), {
    bom: true,
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });

  const sentLog = loadSentLog();
  const pending = leads.filter((l) => l.email && !sentLog[l.email.toLowerCase()]);
  const batch = pending.slice(0, limit);

  console.log(`Mode: ${isSend ? 'LIVE SEND' : 'DRY RUN (no emails will be sent)'}`);
  console.log(`Total clean leads: ${leads.length} | Pending: ${pending.length} | This batch: ${batch.length}`);

  if (batch.length === 0) {
    console.log('Nothing to send.');
    return;
  }

  if (!isSend) {
    console.log('\n--- Preview of first email ---');
    const preview = buildPitch(batch[0]);
    console.log(`From: "${FROM_NAME}" <${FROM_EMAIL}>`);
    console.log(`To: ${batch[0].email}`);
    console.log(`Subject: ${preview.subject}\n`);
    console.log(preview.text);
    console.log('------------------------------\n');
    console.log('To send for real, configure .env and run: npm run send');
    return;
  }

  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.error('Missing SMTP_HOST, SMTP_USER, or SMTP_PASS in .env');
    process.exit(1);
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: String(process.env.SMTP_SECURE || 'true') === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.verify();
  console.log('SMTP connection verified. Starting batch...');

  for (let i = 0; i < batch.length; i++) {
    const lead = batch[i];
    const { subject, text } = buildPitch(lead);

    try {
      const info = await transporter.sendMail({
        from: `"${FROM_NAME}" <${FROM_EMAIL}>`,
        to: lead.email,
        replyTo: REPLY_TO,
        subject,
        text,
      });

      sentLog[lead.email.toLowerCase()] = {
        business_name: lead.business_name,
        messageId: info.messageId,
        sentAt: new Date().toISOString(),
      };
      saveSentLog(sentLog);
      console.log(`[${i + 1}/${batch.length}] Sent to ${lead.email} (${lead.business_name})`);
    } catch (err) {
      console.error(`[${i + 1}/${batch.length}] Failed for ${lead.email}: ${err.message}`);
    }

    if (i < batch.length - 1) {
      const waitMs = randomDelayMs();
      console.log(`Waiting ${Math.round(waitMs / 1000)}s before next email...`);
      await sleep(waitMs);
    }
  }

  console.log('Batch complete.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
