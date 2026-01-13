# Автоматические безопасные правки для тривиальных правил SonarQube
# Не меняет исходные файлы — записывает модифицированные версии в fixed_files/

param(
    [string[]]$AutoRules = @('javascript:S1854', 'javascript:S1481', 'javascript:S1128'),
    [switch]$DryRun = $false
)

$tasksPath = 'sonar_automation/tasks.json'
if (!(Test-Path $tasksPath)) { Write-Host "❌ $tasksPath не найден" -ForegroundColor Red; exit 1 }
$data = Get-Content $tasksPath -Raw | ConvertFrom-Json
$issues = $data.issues

$fixes = @()

foreach ($rule in $AutoRules) {
    Write-Host "Поиск проблем для правила: $rule" -ForegroundColor Cyan
}

# Группируем только необходимые проблемы по файлу
$targetIssues = $issues | Where-Object { $AutoRules -contains $_.rule }
if (-not $targetIssues) { Write-Host "Нет тривиальных проблем для автоисправления." -ForegroundColor Yellow; exit 0 }

$ExcludePatterns = @('test', 'tests', 'tmp_', 'tmp', 'fixed_files', 'backups')
$grouped = $targetIssues | Group-Object -Property { ($_.component -replace '^.*?:', '') }
Write-Host "Найдено проблем для автоисправления: $($targetIssues.Count)" -ForegroundColor White

foreach ($grp in $grouped) {
    $relPath = $grp.Name
    $fullPath = Join-Path (Get-Location) $relPath
    if (!(Test-Path $fullPath)) {
        Write-Host "⚠️ Файл не найден: $relPath — пропускаем" -ForegroundColor Yellow
        continue
    }

    # Пропускаем тестовые/временные файлы
    if ($ExcludePatterns | Where-Object { $relPath -match $_ }) {
        Write-Host "   ⏭️ Пропускаю тест/временный файл: $relPath" -ForegroundColor Yellow
        continue
    }

    Write-Host "Обрабатываю файл: $relPath — $($grp.Count) issues" -ForegroundColor Green
    $lines = Get-Content $fullPath -Raw -Encoding UTF8 -ErrorAction Stop -WarningAction SilentlyContinue
    $lineArray = $lines -split "`n"

    # Сортируем по убыванию номера строки чтобы изменения не смещали индексы
    $issuesInFile = $grp.Group | ForEach-Object {
        $l = 0
        if ($_.PSObject.Properties.Name -contains 'line') { $l = [int]$_.line }
        elseif ($_.textRange) { $l = [int]$_.textRange.startLine }
        $_ | Add-Member -NotePropertyName '_line' -NotePropertyValue $l -PassThru
    } | Sort-Object -Property { $_._line } -Descending
    $modified = $false

    foreach ($iss in $issuesInFile) {
        $ln = [int]$iss._line
        if ($ln -le 0 -or $ln -gt $lineArray.Count) {
            Write-Host "   ⚠️ некорректная строка: $ln" -ForegroundColor Yellow
            continue
        }

        $orig = $lineArray[$ln - 1]
        if ($relPath -match '\.js$' -or $relPath -match '\.jsx$' -or $relPath -match '\.ts$' -or $relPath -match '\.tsx$') {
            switch ($iss.rule) {
                'javascript:S1128' {
                    # Убираем неиспользуемый импорт: удаляем строку импорта/require
                    if ($orig -match "^\s*import\b" -or $orig -match "require\(" ) {
                        $replacement = ''
                        if ($DryRun) { Write-Host ("   DRY: would remove import at line ${ln} - {0}" -f $orig) -ForegroundColor DarkGray }
                        else { $lineArray[$ln - 1] = $replacement; $modified = $true; Write-Host "   ✓ removed import at line $ln" -ForegroundColor Green }
                        $fixes += [pscustomobject]@{ file = $relPath; line = $ln; rule = $iss.rule; original = $orig; replacement = $replacement }
                        continue
                    }
                    # fallback: comment
                }
                'javascript:S1854' {
                    # Попытка удалить присвоение переменной если RHS — вызов функции или await.
                    if ($orig -match "^\s*(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*=\s*(.+);?\s*$") {
                        $rhs = $matches[2].Trim()
                        if ($rhs -match "\bawait\b" -or $rhs -match "\(.*\)" ) {
                            # заменяем на RHS (вызов) — оставляем точку с запятой
                            $replacement = $rhs
                            if ($DryRun) { Write-Host ("   DRY: would replace assignment at ${ln} -> {0}" -f $replacement) -ForegroundColor DarkGray }
                            else { $lineArray[$ln - 1] = $replacement; $modified = $true; Write-Host "   ✓ replaced assignment at line $ln" -ForegroundColor Green }
                            $fixes += [pscustomobject]@{ file = $relPath; line = $ln; rule = $iss.rule; original = $orig; replacement = $replacement }
                            continue
                        } else {
                            # безопаснее — удалить объявление
                            $replacement = ''
                            if ($DryRun) { Write-Host ("   DRY: would remove declaration at ${ln} - {0}" -f $orig) -ForegroundColor DarkGray }
                            else { $lineArray[$ln - 1] = $replacement; $modified = $true; Write-Host "   ✓ removed declaration at line $ln" -ForegroundColor Green }
                            $fixes += [pscustomobject]@{ file = $relPath; line = $ln; rule = $iss.rule; original = $orig; replacement = $replacement }
                            continue
                        }
                    }
                }
                'javascript:S1481' {
                    # Попытка удалить присвоение переменной если RHS — вызов функции или await.
                    if ($orig -match "^\s*(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*=\s*(.+);?\s*$") {
                        $rhs = $matches[2].Trim()
                        if ($rhs -match "\bawait\b" -or $rhs -match "\(.*\)" ) {
                            # заменяем на RHS (вызов) — оставляем точку с запятой
                            $replacement = $rhs
                            if ($DryRun) { Write-Host ("   DRY: would replace assignment at ${ln} -> {0}" -f $replacement) -ForegroundColor DarkGray }
                            else { $lineArray[$ln - 1] = $replacement; $modified = $true; Write-Host "   ✓ replaced assignment at line $ln" -ForegroundColor Green }
                            $fixes += [pscustomobject]@{ file = $relPath; line = $ln; rule = $iss.rule; original = $orig; replacement = $replacement }
                            continue
                        } else {
                            # безопаснее — удалить объявление
                            $replacement = ''
                            if ($DryRun) { Write-Host ("   DRY: would remove declaration at ${ln} - {0}" -f $orig) -ForegroundColor DarkGray }
                            else { $lineArray[$ln - 1] = $replacement; $modified = $true; Write-Host "   ✓ removed declaration at line $ln" -ForegroundColor Green }
                            $fixes += [pscustomobject]@{ file = $relPath; line = $ln; rule = $iss.rule; original = $orig; replacement = $replacement }
                            continue
                        }
                    }
                }
            }

            # fallback: комментируем оригинал
            $comment = "// SONAR-AUTO-FIX ($($iss.rule)): original: ${orig}"
            if ($DryRun) { Write-Host ("   DRY: would comment line ${ln} - {0}" -f $orig) -ForegroundColor DarkGray; $fixes += [pscustomobject]@{ file = $relPath; line = $ln; rule = $iss.rule; original = $orig } }
            else { $lineArray[$ln - 1] = $comment; $modified = $true; $fixes += [pscustomobject]@{ file = $relPath; line = $ln; rule = $iss.rule; original = $orig }; Write-Host "   ✓ commented line $ln" -ForegroundColor Green }
        } else {
            Write-Host "   ⚠️ не поддерживаемый тип файла для автоматической правки: $relPath" -ForegroundColor Yellow
        }
    }

    if ($modified) {
        # Сохраняем изменённую версию в fixed_files/<relPath>
        $outPath = Join-Path (Join-Path (Get-Location) 'fixed_files') $relPath
        $outDir = Split-Path $outPath -Parent
        if (!(Test-Path $outDir)) { New-Item -ItemType Directory -Path $outDir -Force | Out-Null }
        $lineArray -join "`n" | Out-File $outPath -Encoding UTF8
        Write-Host "   ✓ saved modified file: $outPath" -ForegroundColor Green
    }
}

# Сохраняем отчёт
$report = [ordered]@{
    generated  = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
    dryRun     = $DryRun.IsPresent
    autoRules  = $AutoRules
    fixesCount = $fixes.Count
    fixes      = $fixes
}
$out = 'sonar_automation/auto_fix_report.json'
$report | ConvertTo-Json -Depth 5 | Out-File $out -Encoding UTF8
Write-Host "Отчёт сохранён: $out" -ForegroundColor Green
Write-Host "Найдено потенциальных исправлений: $($fixes.Count) (DryRun=$($DryRun.IsPresent))" -ForegroundColor White

# Результат: если DryRun=false, файлы появятся в fixed_files/
