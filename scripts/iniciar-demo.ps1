# CELLBOUND Alerta - arranque de la demo con un solo comando (desde la raíz del repo):
#   powershell -ExecutionPolicy Bypass -File scripts\iniciar-demo.ps1
# 1) Inicia n8n cargando .env (si no está corriendo ya)
# 2) Sirve el juego en http://localhost:8090 (si no está corriendo ya)
# 3) Abre en Edge: el juego como EST-127, las ejecuciones de n8n y Gmail
$ErrorActionPreference = 'Stop'
$root = Resolve-Path (Join-Path $PSScriptRoot '..')
$estudiante = 'EST-127'

function Test-Url($url) {
  try { (Invoke-WebRequest $url -TimeoutSec 3 -UseBasicParsing).StatusCode -eq 200 } catch { $false }
}

# --- 1. n8n ---------------------------------------------------------------
if (Test-Url 'http://localhost:5678/healthz') {
  Write-Host 'n8n ya está corriendo en http://localhost:5678'
} else {
  $envFile = Join-Path $root '.env'
  if (-not (Test-Path $envFile)) { Write-Error 'Falta .env: copia .env.example como .env y complétalo.'; exit 1 }
  Get-Content $envFile | Where-Object { $_ -match '^\s*[A-Z0-9_]+\s*=' } | ForEach-Object {
    $k, $v = $_ -split '=', 2
    [Environment]::SetEnvironmentVariable($k.Trim(), $v.Trim(), 'Process')
  }
  if (-not (Get-Command n8n -ErrorAction SilentlyContinue)) { Write-Error 'n8n no está instalado: ejecuta  npm i -g n8n'; exit 1 }
  Write-Host 'Iniciando n8n (la primera vez puede tardar 1-2 minutos)...'
  Start-Process -FilePath 'n8n.cmd' -ArgumentList 'start' -WindowStyle Minimized
}

# --- 2. Servidor del juego (puerto 8090) ------------------------------------
if (Test-Url 'http://localhost:8090/index.html') {
  Write-Host 'El juego ya se sirve en http://localhost:8090'
} else {
  $py = Get-Command python -ErrorAction SilentlyContinue
  $juego = Join-Path $root 'juego'
  if ($py) {
    Start-Process -FilePath $py.Source -ArgumentList '-m', 'http.server', '8090' -WorkingDirectory $juego -WindowStyle Minimized
  } else {
    Start-Process -FilePath 'npx.cmd' -ArgumentList '--yes', 'http-server', '-p', '8090', '-c-1' -WorkingDirectory $juego -WindowStyle Minimized
  }
  Write-Host 'Iniciando el servidor del juego en el puerto 8090...'
}

# --- 3. Esperar a que ambos respondan -----------------------------------
$ok = $false
for ($i = 0; $i -lt 90; $i++) {
  if ((Test-Url 'http://localhost:5678/healthz') -and (Test-Url 'http://localhost:8090/index.html')) { $ok = $true; break }
  Start-Sleep 2
}
if (-not $ok) { Write-Warning 'n8n o el juego no respondieron a tiempo; se abre el navegador igual.' }
else { Start-Sleep 5 }  # margen para que n8n registre el webhook del workflow publicado

# --- 4. Abrir Edge ----------------------------------------------------------
$urls = @(
  "http://localhost:8090/index.html?est=$estudiante",
  'http://localhost:5678/home/executions',
  'https://mail.google.com/'
)
Start-Process 'msedge.exe' -ArgumentList $urls
Write-Host ''
Write-Host "Demo lista: juego como $estudiante, ejecuciones de n8n y Gmail abiertos en Edge."
Write-Host 'Recuerda: el workflow debe estar publicado (Publish) y la credencial SMTP configurada en n8n.'
