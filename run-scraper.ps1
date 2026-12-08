param(
    [string]$QueryFile = "queries.txt",
    [string]$Name = "daily",
    [int]$Depth = 1,
    [int]$Concurrency = 4,
    [string]$ExitOnInactivity = "3m",
    [switch]$Resume
)

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$ScraperExe = Get-ChildItem -Path (Join-Path $Root "bin") -Filter "google_maps_scraper*.exe" | Select-Object -First 1

if (-not $ScraperExe) {
    Write-Error "Scraper binary not found in $Root\bin"
    exit 1
}

$Today = Get-Date -Format "yyyy-MM-dd"
$DailyDir = Join-Path $Root "daily-csv\$Today"
New-Item -ItemType Directory -Force -Path $DailyDir | Out-Null

$QueriesPath = if ([System.IO.Path]::IsPathRooted($QueryFile)) { $QueryFile } else { Join-Path $Root $QueryFile }
$RawCsv = Join-Path $DailyDir "$Name-raw.csv"
$CleanCsv = Join-Path $DailyDir "$Name-clean.csv"
$WhatsappCsv = Join-Path $DailyDir "$Name-whatsapp.csv"

$ScraperArgs = @(
    "-input", $QueriesPath,
    "-results", $RawCsv,
    "-depth", $Depth,
    "-c", $Concurrency,
    "-email",
    "-exit-on-inactivity", $ExitOnInactivity
)
if ($Resume) {
    $ScraperArgs += "-resume"
}

Write-Host "Running $($ScraperExe.Name) -> $RawCsv" -ForegroundColor Cyan
& $ScraperExe.FullName @ScraperArgs

if (Test-Path $RawCsv) {
    Write-Host "Cleaning & scoring Email leads -> $CleanCsv" -ForegroundColor Green
    node (Join-Path $Root "src\clean-leads.mjs") "--in=$RawCsv" "--out=$CleanCsv"

    Write-Host "Cleaning & scoring WhatsApp leads -> $WhatsappCsv" -ForegroundColor Green
    node (Join-Path $Root "src\clean-whatsapp.mjs") "--in=$RawCsv" "--out=$WhatsappCsv"

    Write-Host "`nReady to upload:" -ForegroundColor Yellow
    Write-Host "  Email:    $CleanCsv"
    Write-Host "  WhatsApp: $WhatsappCsv"
}
