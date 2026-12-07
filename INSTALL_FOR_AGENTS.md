# Agent Setup & Daily CSV Scraping Guide

If you are an AI coding agent helping the user with **Alifeo Mail Outreaching**:

1. **First-time Install:**
   Run:
   ```powershell
   .\setup.ps1
   ```
   This downloads `gosom/google-maps-scraper` (`windows-amd64.exe`) into `bin/` and installs Node.js dependencies.

2. **Scrape Leads for Any City / Niche:**
   - Update `queries.txt` (or create `queries-<city>.txt`, one search query per line, e.g. `home decor store in Dubai`, `interior designer in Mumbai`).
   - Run:
     ```powershell
     .\run-scraper.ps1 -QueryFile queries-dubai.txt -Name dubai
     ```
   - This automatically:
     1. Scrapes Google Maps + business websites (`-email` flag).
     2. Cleans & deduplicates emails (`src/clean-leads.mjs`).
     3. Saves both raw and clean CSVs in `daily-csv/YYYY-MM-DD/<Name>-clean.csv`.

3. **Upload to Website:**
   Tell the user the exact path to `daily-csv/YYYY-MM-DD/<Name>-clean.csv` so they can upload it on **https://suppler.alifeo.com** (Tab 1: *Upload CSV*). All email templates, Gemini AI personalization, timed drip sending, and incoming reply tracking run on the website.
