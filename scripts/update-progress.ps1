# перегенерируем отчёт и покажем статистику
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
. (Join-Path $scriptDir 'generate-todo-report.ps1')

$tasks = get-content "sonar_automation/tasks.json" | convertfrom-json
$total = $tasks.issues.count
$completed = ($tasks.issues | where-object { $_.status -eq "completed" }).count

write-host "`n✅ прогресс обновлён" -foregroundcolor green
write-host "📊 всего задач: $total" -foregroundcolor white
write-host "✅ завершено: $completed" -foregroundcolor green
write-host "📁 отчёт: sonar_automation/todo_sonarqube.md" -foregroundcolor white