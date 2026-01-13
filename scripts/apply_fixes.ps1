<#
Скрипт применяет изменения из `fixed_files/` в рабочую ветку проекта.
Производит резервные копии заменяемых файлов в `backups/<timestamp>/`.
#>
param(
    [switch]$Preview = $false
)

$root = Get-Location
$fixedRoot = Join-Path $root 'fixed_files'
if (!(Test-Path $fixedRoot)) { Write-Host "❌ Папка fixed_files не найдена" -ForegroundColor Red; exit 1 }

$timestamp = Get-Date -Format 'yyyy-MM-dd_HH-mm-ss'
$backupRoot = Join-Path $root (Join-Path 'backups' $timestamp)

$files = Get-ChildItem -Path $fixedRoot -Recurse -File
if ($files.Count -eq 0) { Write-Host "Нет файлов в fixed_files/" -ForegroundColor Yellow; exit 0 }

$updated = @()

foreach ($f in $files) {
    $rel = $f.FullName.Substring($fixedRoot.Length).TrimStart([IO.Path]::DirectorySeparatorChar, [IO.Path]::AltDirectorySeparatorChar)
    $target = Join-Path $root $rel
    $targetDir = Split-Path $target -Parent

    if (!(Test-Path $targetDir)) { New-Item -ItemType Directory -Path $targetDir -Force | Out-Null }

    if (Test-Path $target) {
        # backup original
        $backupPath = Join-Path $backupRoot $rel
        $backupDir = Split-Path $backupPath -Parent
        if (!(Test-Path $backupDir)) { New-Item -ItemType Directory -Path $backupDir -Force | Out-Null }
        Copy-Item -Path $target -Destination $backupPath -Force
    }

    if ($Preview) {
        Write-Host "[PREVIEW] Will copy: $($f.FullName) -> $target" -ForegroundColor Yellow
        $updated += $rel
    } else {
        Copy-Item -Path $f.FullName -Destination $target -Force
        Write-Host "Copied: $rel" -ForegroundColor Green
        $updated += $rel
    }
}

Write-Host "\nDone. Files processed: $($updated.Count)" -ForegroundColor Cyan
if (-not $Preview) { Write-Host "Backups stored in: $backupRoot" -ForegroundColor White }

# Возвращаем список в JSON для дальнейшей обработки
$result = [ordered]@{
    timestamp = $timestamp
    preview   = $Preview.IsPresent
    count     = $updated.Count
    files     = $updated
}
$result | ConvertTo-Json -Depth 5 | Out-File "sonar_automation/apply_fixes_result.json" -Encoding UTF8
Write-Host "Result saved to sonar_automation/apply_fixes_result.json" -ForegroundColor Gray
