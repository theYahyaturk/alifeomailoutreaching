Write-Host "=== Alifeo Mail Outreaching Setup ===" -ForegroundColor Cyan

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
New-Item -ItemType Directory -Force -Path (Join-Path $Root "bin"), (Join-Path $Root "data"), (Join-Path $Root "daily-csv") | Out-Null

$ExistingExe = Get-ChildItem -Path (Join-Path $Root "bin") -Filter "google_maps_scraper*.exe" -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $ExistingExe) {
    Write-Host "Downloading latest gosom/google-maps-scraper Windows binary..." -ForegroundColor Yellow
    $rel = Invoke-RestMethod -Uri "https://api.github.com/repos/gosom/google-maps-scraper/releases/latest"
    $asset = $rel.assets | Where-Object { $_.name -match "windows" -and $_.name -match "amd64" } | Select-Object -First 1
    if (-not $asset) {
        Write-Error "Could not find Windows amd64 release asset."
        exit 1
    }
    $dest = Join-Path $Root ("bin\" + $asset.name)
    Invoke-WebRequest -Uri $asset.browser_download_url -OutFile $dest
    Write-Host "Downloaded $($asset.name)" -ForegroundColor Green
} else {
    Write-Host "Scraper binary already exists: $($ExistingExe.Name)" -ForegroundColor Green
}

Write-Host "Installing root npm dependencies..." -ForegroundColor Cyan
Push-Location $Root
npm install
Pop-Location

Write-Host "Installing web dashboard npm dependencies..." -ForegroundColor Cyan
Push-Location (Join-Path $Root "web")
npm install
Pop-Location

Write-Host "`nSetup complete! Next:" -ForegroundColor Green
Write-Host "  1. Run .\run-scraper.ps1 to scrape leads into daily-csv\YYYY-MM-DD\"
Write-Host "  2. Upload the *-clean.csv file to https://suppler.alifeo.com"
