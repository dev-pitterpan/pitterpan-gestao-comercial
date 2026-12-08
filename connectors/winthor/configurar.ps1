$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (-not (Get-Command node -ErrorAction SilentlyContinue) -or -not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
  throw 'Instale Node.js 24 ou superior de https://nodejs.org e abra Configurar.cmd novamente.'
}
if ([int](& node -p 'parseInt(process.versions.node)') -lt 24) { throw 'Atualize o Node.js para a versao 24 ou superior.' }
Write-Host 'Pitter Pan - configuracao do conector WinThor (somente leitura)'
Write-Host 'O usuario e a senha abaixo sao do banco Oracle e podem ser diferentes do login do WinThor.'
$config = [ordered]@{
  connectString = (Read-Host 'Conexao Oracle (servidor:porta/servico ou alias TNS)')
  user = (Read-Host 'Usuario Oracle de consulta')
  owner = (Read-Host 'Proprietario das tabelas (exemplo: LOJA)')
  oracleClientDir = (Read-Host 'Pasta do Instant Client (Enter para usar modo Thin)')
  oracleConfigDir = (Read-Host 'Pasta do tnsnames.ora (Enter se nao usar alias TNS)')
  branches = @()
}
$config.owner = $config.owner.Trim().ToUpperInvariant()
$password = Read-Host 'Senha do Oracle' -AsSecureString
$token = Read-Host 'Chave gerada na rotina 4002 da Gestao Comercial' -AsSecureString
$config | ConvertTo-Json -Depth 5 | Set-Content -Encoding UTF8 'config.json'
$secrets = @{ password = ($password | ConvertFrom-SecureString); token = ($token | ConvertFrom-SecureString) }
$secrets | ConvertTo-Json | Set-Content -Encoding UTF8 'segredos.json'
try {
  & npm.cmd ci --omit=dev --no-audit --no-fund
  if ($LASTEXITCODE -ne 0) { throw 'Nao foi possivel instalar o driver oficial Oracle. Confira a internet.' }
  $env:WINTHOR_ORACLE_PASSWORD = (New-Object System.Net.NetworkCredential('', $password)).Password
  $env:WINTHOR_TOKEN = (New-Object System.Net.NetworkCredential('', $token)).Password
  & node connector.mjs --diagnose
  if ($LASTEXITCODE -ne 0) { throw 'A conexao ainda nao passou na conferencia. Corrija os dados e execute Configurar.cmd novamente.' }
  $diagnostic = Get-Content -Raw -Encoding UTF8 'diagnostico.json' | ConvertFrom-Json
  Write-Host 'Informe somente filiais que voce reconhece na lista acima.'
  $codes = ((Read-Host 'Codigos das filiais, separados por virgula') -split ',') | ForEach-Object { $_.Trim() } | Where-Object { $_ }
  if (-not $codes -or @($codes | Select-Object -Unique).Count -ne @($codes).Count) { throw 'Selecione filiais sem repeticao.' }
  $branches = @()
  foreach ($code in $codes) {
    $branch = $diagnostic.branches | Where-Object { $_.code -ceq $code } | Select-Object -First 1
    if (-not $branch) { throw "Filial nao encontrada na origem: $code" }
    $label = Read-Host "Nome para a filial $code (Enter para $($branch.name))"
    if (-not $label.Trim()) { $label = $branch.name }
    $branches += @{ code = $code; name = $label.Trim() }
  }
  Write-Host 'Confira no WinThor se QTESTGER representa o saldo gerencial que voce deseja consultar.'
  Write-Host 'O conector nao calcula estoque disponivel para venda e nao altera dados no Oracle.'
  if ((Read-Host 'Digite CONFIRMO para habilitar o envio das filiais selecionadas') -cne 'CONFIRMO') { throw 'Configuracao nao ativada.' }
  $config.branches = $branches
  $config | ConvertTo-Json -Depth 5 | Set-Content -Encoding UTF8 'config.json'
  & node connector.mjs --once
  if ($LASTEXITCODE -ne 0) { throw 'O primeiro envio nao foi concluido. Confira o erro acima antes de iniciar as proximas leituras.' }
  Write-Host 'Para acompanhar as proximas leituras, abra Iniciar.cmd. Confira a rotina 4002 no sistema.'
} finally {
  Remove-Item Env:WINTHOR_ORACLE_PASSWORD -ErrorAction SilentlyContinue
  Remove-Item Env:WINTHOR_TOKEN -ErrorAction SilentlyContinue
}
