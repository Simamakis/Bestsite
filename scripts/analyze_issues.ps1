# Анализ проблем SonarQube и генерация сводки
$tasksPath = "sonar_automation/tasks.json"
if (!(Test-Path $tasksPath)) { Write-Host "❌ $tasksPath не найден" -ForegroundColor Red; exit 1 }
$data = Get-Content $tasksPath -Raw | ConvertFrom-Json
$issues = $data.issues

# Группировка по severity

$bySeverity = $issues | Group-Object -Property severity | ForEach-Object { [PSCustomObject]@{ Name = $_.Name; Count = $_.Count } }

# По файлам (удаляем префикс до двоеточия)
$byFile = $issues | Group-Object -Property { ($_.component -replace '^.*?:', '') } | Sort-Object Count -Descending
$topFiles = $byFile | Select-Object -First 20 | ForEach-Object { [PSCustomObject]@{ File = $_.Name; Count = $_.Count } }

# По правилам
$byRule = $issues | Group-Object -Property rule | Sort-Object Count -Descending | Select-Object -First 20 | ForEach-Object { [PSCustomObject]@{ Rule = $_.Name; Count = $_.Count } }

# По быстрому фиксированию
$quickFixCount = ($issues | Where-Object { $_.quickFixAvailable -eq $true }).Count

# По типам
$byType = $issues | Group-Object -Property type | ForEach-Object { [PSCustomObject]@{ Type = $_.Name; Count = $_.Count } }

# По тегам — топ тэгов (разворачиваем массивы тегов)
$allTags = $issues | ForEach-Object { $_.tags } | Where-Object { $_ } | ForEach-Object { $_ } | Group-Object | Sort-Object Count -Descending
$topTags = $allTags | Select-Object -First 20 | ForEach-Object { [PSCustomObject]@{ Tag = $_.Name; Count = $_.Count } }

$summary = [ordered]@{
    generated     = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
    projectKey    = $data.metadata.projectKey
    totalIssues   = $data.metadata.totalIssues
    bySeverity    = @{}
    topFiles      = @()
    topRules      = @()
    quickFixCount = $quickFixCount
    byType        = @{}
    topTags       = @()
}

foreach ($s in $bySeverity) { $summary.bySeverity[$s.Name] = $s.Count }
foreach ($f in $topFiles) { $summary.topFiles += $f }
foreach ($r in $byRule) { $summary.topRules += $r }
foreach ($t in $byType) { $summary.byType[$t.Type] = $t.Count }
foreach ($tg in $topTags) { $summary.topTags += $tg }

# Сохраняем и печатаем краткую сводку
$outPath = "sonar_automation/analysis_summary.json"
$summary | ConvertTo-Json -Depth 5 | Out-File $outPath -Encoding UTF8

Write-Host "🔎 Анализ завершён — итог сохранён: $outPath" -ForegroundColor Green
Write-Host "📊 Всего проблем: $($summary.totalIssues)" -ForegroundColor White
Write-Host "Severity:" -ForegroundColor Cyan
$summary.bySeverity.GetEnumerator() | Sort-Object Value -Descending | ForEach-Object { Write-Host "  $($_.Name): $($_.Value)" }

Write-Host "\nTop файлов по числу проблем:" -ForegroundColor Cyan
$summary.topFiles | ForEach-Object { Write-Host "  $($_.File): $($_.Count)" }

Write-Host "\nTop правил:" -ForegroundColor Cyan
$summary.topRules | ForEach-Object { Write-Host "  $($_.Rule): $($_.Count)" }

Write-Host "\nQuick fixes available: $($summary.quickFixCount)" -ForegroundColor Yellow
