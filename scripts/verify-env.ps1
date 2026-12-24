# Verify local developer environment prerequisites for NBK GlobalTrade.ai (read-only).
Write-Host "=== NBK GlobalTrade.ai Environment Check ===" -ForegroundColor Cyan

foreach ($cmd in @("git", "node", "npm", "wsl")) {
  if (Get-Command $cmd -ErrorAction SilentlyContinue) {
    Write-Host "[OK] $cmd found" -ForegroundColor Green
  } else {
    Write-Host "[MISSING] $cmd not found on PATH" -ForegroundColor Yellow
  }
}

git --version
node --version
npm --version

$dockerCmd = Get-Command docker -ErrorAction SilentlyContinue
if ($dockerCmd) {
  docker --version
  docker compose version
} elseif (Test-Path "$env:LOCALAPPDATA\Programs\DockerDesktop\resources\bin\docker.exe") {
  Write-Host "[INFO] Docker found at $env:LOCALAPPDATA\Programs\DockerDesktop\resources\bin\docker.exe (add to PATH for convenience)" -ForegroundColor Yellow
  & "$env:LOCALAPPDATA\Programs\DockerDesktop\resources\bin\docker.exe" --version
  & "$env:LOCALAPPDATA\Programs\DockerDesktop\resources\bin\docker.exe" compose version
} else {
  Write-Host "[MISSING] Docker CLI not found" -ForegroundColor Red
}
