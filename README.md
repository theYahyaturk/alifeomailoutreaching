# Alifeo Mail Outreaching (`alifeomailoutreaching`)

Automated Google Maps B2B lead scraper + Cloudflare Worker drip outreach dashboard (`https://suppler.alifeo.com`) for **Alifeo** (Moradabad — Brass City of India).

## Quick Install (Windows)

```powershell
git clone https://github.com/theYahyaturk/alifeomailoutreaching.git
cd alifeomailoutreaching
.\setup.ps1
```

## Daily Workflow

1. **Scrape Leads into `daily-csv/YYYY-MM-DD/`:**
   Edit `queries.txt` (or pass `-QueryFile`) and run:
   ```powershell
   .\run-scraper.ps1
   ```
   This generates:
   - `daily-csv/YYYY-MM-DD/daily-raw.csv`
   - `daily-csv/YYYY-MM-DD/daily-clean.csv` (deduplicated, valid business emails only)

2. **Upload & Send on Web Dashboard:**
   Open **`https://suppler.alifeo.com`**, go to **1. Upload CSV**, and upload `daily-clean.csv`.
   - **Auto-Drip Cron (`*/10 * * * *`):** Sends emails gradually throughout the day with configurable gaps & daily limits.
   - **Gemini AI Personalization:** Rewrites/personalizes pitches per lead for Primary Inbox delivery.
   - **Incoming Replies:** Synced live from `mail.alifeo.com` (`MAIL_DB`).

## Deploy / Update Web Dashboard (`web/`)

Copy `web/.env.example` to `web/.env` with your Cloudflare, Resend, and Gemini keys, then run:
```powershell
cd web
npm run build
node deploy.mjs
```
