param(
    [Parameter(Mandatory = $true)][string]$Token
)

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$scriptPath = Join-Path $scriptDir 'get-sonar-issues.ps1'
if (!(Test-Path $scriptPath)) {
    Write-Host "❌ Скрипт get-sonar-issues.ps1 не найден: $scriptPath" -ForegroundColor Red
    exit 1
}

Write-Host "🔬 Тестовый запуск get-sonar-issues.ps1 с передачей токена..." -ForegroundColor Cyan
& $scriptPath -Token $Token -Force
