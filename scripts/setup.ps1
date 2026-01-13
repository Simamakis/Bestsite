$ErrorActionPreference = "Stop"

Write-Host "🚀 настройка автоматизации sonarqube" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

function Get-ProjectRoot {
    if ($PSVersionTable.PSVersion.Major -ge 6) {
        if ($IsLinux) {
            if (Test-Path "/mnt/d/best_site") { return "/mnt/d/best_site" }
            if (Test-Path "/home/$env:USER/best_site") { return "/home/$env:USER/best_site" }
        } elseif ($IsMacOS) {
            return "/users/$env:USER/best_site"
        }
    }
    if (Test-Path "d:\best_site") { return "d:\best_site" }
    return (Get-Location).Path
}

$projectRoot = Get-ProjectRoot
Set-Location $projectRoot
Write-Host "📁 рабочая директория: $projectRoot" -ForegroundColor White

function Test-VSCodeCLI {
    $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")
    $cmd = Get-Command code -ErrorAction SilentlyContinue
    if ($cmd) { return $true }

    $fallbackPaths = @(
        "D:\VS Code\Microsoft VS Code\bin\code.cmd",
        "$env:LOCALAPPDATA\Programs\Microsoft VS Code\bin\code.cmd"
    )
    foreach ($path in $fallbackPaths) {
        if (Test-Path $path) {
            return $true
        }
    }
    return $false
}

if (-not (Test-VSCodeCLI)) {
    Write-Host "⚠️ vs code cli не найден в path" -ForegroundColor Yellow
    Write-Host "   добавьте 'code' в path:" -ForegroundColor White
    if ($env:OS -eq "Windows_NT") {
        Write-Host "   1. откройте vs code" -ForegroundColor White
        Write-Host "   2. нажмите ctrl+shift+p" -ForegroundColor White
        Write-Host "   3. введите 'shell command'" -ForegroundColor White
        Write-Host "   4. выберите 'install 'code' command in path'" -ForegroundColor White
    } else {
        Write-Host "   для linux: sudo ln -s /usr/share/code/bin/code /usr/local/bin/code" -ForegroundColor White
    }
    $continue = Read-Host "продолжить без vs code cli? (y/n)"
    if ($continue -ne 'y') { exit 1 }
}

$folders = @(
    ".vscode",
    "sonar_automation",
    "sonar_automation/cache",
    "backups",
    "fixed_files",
    "scripts",
    "workspace"
)

foreach ($folder in $folders) {
    $fullPath = Join-Path $projectRoot $folder
    if (!(Test-Path $fullPath)) {
        New-Item -ItemType Directory -Path $fullPath -Force | Out-Null
        Write-Host "✓ создана папка: $folder" -ForegroundColor Green
    }
}

# === ИСПРАВЛЕННАЯ ЧАСТЬ: КОНФИГУРАЦИЯ БЕЗ BOM ===
$config = @{
    url           = "http://127.0.0.1:9000"
    projectkey    = "best_site"
    cacheduration = 30
    timeout       = 30
    apiversion    = "v2"
}

$jsonContent = $config | ConvertTo-Json -Depth 5

# Правильный путь к файлу
$configPath = Join-Path $projectRoot "sonar_automation" "config.json"

# Гарантированная запись БЕЗ BOM
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($configPath, $jsonContent, $utf8NoBom)

Write-Host "✓ создан config.json (без токена)" -ForegroundColor Green
# ==============================================

$gitignorePath = Join-Path $projectRoot ".gitignore"
if (!(Test-Path $gitignorePath)) {
    @'
# sonarqube automation
sonar_automation/config.json
sonar_automation/cache/
backups/
fixed_files/
workspace/current_fix.md

# токены и секреты
*.env
*.token
*.key
*.dat

# vs code
.vscode/launch.json
.vscode/tasks.json.local
'@ | Out-File $gitignorePath -Encoding UTF8
    Write-Host "✓ создан .gitignore" -ForegroundColor Green
}

. $scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
. (Join-Path $scriptDir 'security.ps1')

Write-Host "`n🔐 настройка безопасности" -ForegroundColor Yellow
Write-Host "========================" -ForegroundColor Yellow

$token = Get-SonarToken
if ($token) {
    $saveChoice = Read-Host "сохранить токен для будущих сессий? (y/n)"
    if ($saveChoice -eq 'y') {
        Set-SonarToken -Token $token
        Write-Host "✅ токен безопасно сохранён" -ForegroundColor Green
    }
}

Write-Host "`n🎯 настройка завершена" -ForegroundColor Green
Write-Host "======================" -ForegroundColor Green
Write-Host "`n📋 инструкция:" -ForegroundColor White
Write-Host "1. получить проблемы: ctrl+shift+p → 'tasks: run task' → '🎯 sonarqube: get issues'" -ForegroundColor Gray
Write-Host "2. открыть задачу: ctrl+shift+p → 'tasks: run task' → '🔧 sonarqube: open task #x'" -ForegroundColor Gray
Write-Host "3. завершить задачу: ctrl+shift+p → 'tasks: run task' → '✅ sonarqube: complete task #x'" -ForegroundColor Gray
Write-Host "`n📊 отслеживание: sonar_automation/progress_tracker.md" -ForegroundColor Gray
Write-Host "📋 задачи: sonar_automation/todo_sonarqube.md" -ForegroundColor Gray