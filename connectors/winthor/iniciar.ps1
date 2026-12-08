$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (-not (Test-Path 'segredos.json') -or -not (Test-Path 'config.json')) { throw 'Execute Configurar.cmd primeiro.' }
$secrets = Get-Content -Raw -Encoding UTF8 'segredos.json' | ConvertFrom-Json
try {
  $password = $secrets.password | ConvertTo-SecureString
  $token = $secrets.token | ConvertTo-SecureString
  $env:WINTHOR_ORACLE_PASSWORD = (New-Object System.Net.NetworkCredential('', $password)).Password
  $env:WINTHOR_TOKEN = (New-Object System.Net.NetworkCredential('', $token)).Password
  & node connector.mjs
} finally {
  Remove-Item Env:WINTHOR_ORACLE_PASSWORD -ErrorAction SilentlyContinue
  Remove-Item Env:WINTHOR_TOKEN -ErrorAction SilentlyContinue
}
