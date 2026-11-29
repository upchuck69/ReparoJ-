[CmdletBinding()]
param(
  [string]$ProjectRef,
  [switch]$DeployCloudflare,
  [switch]$SkipBuild
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

function Stop-Setup([string]$Message) {
  Write-Host ([Environment]::NewLine + "[ERRO] $Message") -ForegroundColor Red
  exit 1
}
function Require-Command([string]$Name, [string]$InstallHint) {
  if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
    Stop-Setup "Comando '$Name' não encontrado. $InstallHint"
  }
}

Write-Host ([Environment]::NewLine + "ReparoJá - instalador de implantação Supabase") -ForegroundColor Cyan
Write-Host "Este script não cria contas nem solicita chaves secretas."
Write-Host "Ele usa a autenticação interativa oficial das ferramentas."

Require-Command "git" "Instale o Git for Windows."
Require-Command "supabase" "Instale a Supabase CLI seguindo https://supabase.com/docs/guides/cli."
Require-Command "node" "Instale Node.js LTS."
Require-Command "npm" "Instale Node.js LTS (inclui npm)."

if (-not (Test-Path "package.json")) { Stop-Setup "Execute este script na raiz do repositório ReparoJá." }

$package = Get-Content "package.json" -Raw | ConvertFrom-Json
$allDeps = @{}
if ($package.dependencies) { $package.dependencies.PSObject.Properties | ForEach-Object { $allDeps[$_.Name] = $_.Value } }
if ($package.devDependencies) { $package.devDependencies.PSObject.Properties | ForEach-Object { $allDeps[$_.Name] = $_.Value } }

$firebaseDeps = @("firebase", "firebase-admin") | Where-Object { $allDeps.ContainsKey($_) }
if ($firebaseDeps.Count -gt 0) {
  Stop-Setup ("A migração do código ainda não foi concluída: package.json mantém " +
    ($firebaseDeps -join ", ") +
    ". Não será feita implantação Supabase sobre a aplicação Firebase. Migre e teste o frontend/backend primeiro.")
}
if (-not (Test-Path "supabase/config.toml")) {
  Stop-Setup "Estrutura Supabase ausente (supabase/config.toml). O repositório atual ainda não contém a migração Supabase."
}
$migrations = @(Get-ChildItem "supabase/migrations" -Filter "*.sql" -File -ErrorAction SilentlyContinue)
if ($migrations.Count -eq 0) { Stop-Setup "Nenhuma migração SQL encontrada em supabase/migrations." }

if (-not $ProjectRef) { $ProjectRef = Read-Host "Informe o Project Ref do Supabase (não é senha nem chave)" }
if ([string]::IsNullOrWhiteSpace($ProjectRef) -or $ProjectRef -notmatch '^[a-z0-9]{20}$') {
  Stop-Setup "Project Ref inválido. Confira em Supabase > Settings > General."
}

Write-Host ([Environment]::NewLine + "[1/6] Autenticação Supabase...") -ForegroundColor Cyan
supabase login
if ($LASTEXITCODE -ne 0) { Stop-Setup "Falha na autenticação Supabase." }

Write-Host ([Environment]::NewLine + "[2/6] Vinculando projeto...") -ForegroundColor Cyan
supabase link --project-ref $ProjectRef
if ($LASTEXITCODE -ne 0) { Stop-Setup "Falha ao vincular o projeto." }

Write-Host ([Environment]::NewLine + "[3/6] Build e verificações locais...") -ForegroundColor Cyan
if (-not $SkipBuild) {
  if (Test-Path "bun.lock") {
    Require-Command "bun" "Instale Bun para respeitar o bun.lock existente."
    bun install --frozen-lockfile
    if ($LASTEXITCODE -ne 0) { Stop-Setup "Falha ao instalar dependências com Bun." }
    bun run lint
    if ($LASTEXITCODE -ne 0) { Stop-Setup "TypeScript encontrou erros." }
    bun run build
    if ($LASTEXITCODE -ne 0) { Stop-Setup "Build Vite falhou." }
  } elseif (Test-Path "package-lock.json") {
    npm ci
    if ($LASTEXITCODE -ne 0) { Stop-Setup "Falha ao instalar dependências com npm." }
    npm run lint
    if ($LASTEXITCODE -ne 0) { Stop-Setup "TypeScript encontrou erros." }
    npm run build
    if ($LASTEXITCODE -ne 0) { Stop-Setup "Build Vite falhou." }
  } else {
    Stop-Setup "Lockfile não encontrado. Gere e versione bun.lock ou package-lock.json antes da implantação."
  }
}

Write-Host ([Environment]::NewLine + "[4/6] Aplicando migrações SQL...") -ForegroundColor Cyan
supabase db push
if ($LASTEXITCODE -ne 0) { Stop-Setup "Migrações não aplicadas. Revise o erro antes de tentar novamente." }

Write-Host ([Environment]::NewLine + "[5/6] Publicando Edge Functions...") -ForegroundColor Cyan
$functionsRoot = "supabase/functions"
if (Test-Path $functionsRoot) {
  $functions = @(Get-ChildItem $functionsRoot -Directory)
  foreach ($fn in $functions) {
    supabase functions deploy $fn.Name --project-ref $ProjectRef
    if ($LASTEXITCODE -ne 0) { Stop-Setup "Falha ao publicar a função $($fn.Name)." }
  }
} else {
  Write-Host "Nenhuma pasta de Edge Functions encontrada; etapa ignorada." -ForegroundColor Yellow
}

Write-Host ([Environment]::NewLine + "[6/6] Publicação opcional no Cloudflare Pages...") -ForegroundColor Cyan
if ($DeployCloudflare) {
  Require-Command "wrangler" "Instale Wrangler com npm install -g wrangler."
  wrangler pages deploy dist --project-name reparoja
  if ($LASTEXITCODE -ne 0) { Stop-Setup "Publicação Cloudflare falhou." }
} else {
  Write-Host "Cloudflare não publicado. Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no ambiente de build e execute com -DeployCloudflare."
}
Write-Host ([Environment]::NewLine + "Concluído. Confira Auth, RLS, Storage, Realtime e fluxos críticos em ambiente de teste antes de liberar usuários.") -ForegroundColor Green
