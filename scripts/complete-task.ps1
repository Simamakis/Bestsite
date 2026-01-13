param(
    [Parameter(Mandatory = $true)]
    [int]$taskNumber,

    [string]$timeSpent,
    [string]$assignee = $env:USERNAME
)

Write-Host "✅ ЗАВЕРШЕНИЕ ЗАДАЧИ #$taskNumber" -ForegroundColor Cyan

if (!$timeSpent) {
    $timeSpent = Read-Host "⏱️  Введите затраченное время (например: '45 минут', '1.5 часа')"
}

$tasksFile = "sonar_automation/tasks.json"
if (!(Test-Path $tasksFile)) {
    Write-Host "❌ Файл задач не найден. Сначала получите проблемы." -ForegroundColor Red
    exit 1
}

$tasksData = Get-Content $tasksFile | ConvertFrom-Json
$issues = $tasksData.issues

# Найти задачу по displayOrder == taskNumber
$targetIssue = $issues | Where-Object { $_.displayOrder -eq $taskNumber }

if (!$targetIssue) {
    Write-Host "❌ Задача #$taskNumber не найдена." -ForegroundColor Red
    exit 1
}

if ($targetIssue.status -eq "COMPLETED") {
    Write-Host "⚠️  Задача уже завершена." -ForegroundColor Yellow
    exit 0
}

# Обновляем статус и метаданные
$targetIssue.status = "COMPLETED"
$targetIssue.assignee = $assignee
$targetIssue.timeSpent = $timeSpent
$targetIssue.completedAt = Get-Date -Format "yyyy-MM-dd HH:mm:ss"

# Сохраняем обратно
$tasksData | ConvertTo-Json -Depth 15 | Out-File $tasksFile -Encoding UTF8

# Обновляем историю
$historyFile = "sonar_automation/fixed_history.json"
$history = @()
if (Test-Path $historyFile) {
    $history = Get-Content $historyFile | ConvertFrom-Json
}

$fixRecord = @{
    taskNumber = $taskNumber
    key        = $targetIssue.key
    date       = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    assignee   = $assignee
    timeSpent  = $timeSpent
    status     = "COMPLETED"
}
$history += $fixRecord
$history | ConvertTo-Json -Depth 5 | Out-File $historyFile -Encoding UTF8

# Перегенерируем Markdown-отчёт
.\scripts\generate-todo-report.ps1

# Обновим прогресс
if (Test-Path ".\scripts\update-progress.ps1") {
    .\scripts\update-progress.ps1
}

Write-Host "`n🎉 ЗАДАЧА #$taskNumber ЗАВЕРШЕНА!" -ForegroundColor Green
Write-Host "⏱️  Время: $timeSpent" -ForegroundColor White
Write-Host "👤 Исправил: $assignee" -ForegroundColor White

$nextTask = $taskNumber + 1
$nextExists = $issues | Where-Object { $_.displayOrder -eq $nextTask }
if ($nextExists) {
    Write-Host "`n➡️  Для следующей задачи выполните:" -ForegroundColor Yellow
    Write-Host "Ctrl+Shift+P → 'SonarQube: Открыть задачу #$nextTask'" -ForegroundColor White
} else {
    Write-Host "`n🔚 Больше нет задач в списке." -ForegroundColor Gray
}