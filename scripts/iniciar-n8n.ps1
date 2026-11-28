# Inicia n8n cargando las variables de .env (ejecutar desde la raíz del repo):
#   powershell -ExecutionPolicy Bypass -File scripts\iniciar-n8n.ps1
$envFile = Join-Path $PSScriptRoot "..\.env"
if (-not (Test-Path $envFile)) { Write-Error "Falta .env: copia .env.example como .env y complétalo."; exit 1 }
Get-Content $envFile | Where-Object { $_ -match '^\s*[A-Z0-9_]+\s*=' } | ForEach-Object {
  $k, $v = $_ -split '=', 2
  [Environment]::SetEnvironmentVariable($k.Trim(), $v.Trim(), 'Process')
}
n8n start
