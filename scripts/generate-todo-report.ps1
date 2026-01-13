$tasksfile = "sonar_automation/tasks.json"
if (!(test-path $tasksfile)) { exit 0 }

$data = get-content $tasksfile | convertfrom-json
$issues = $data.issues

$severitygroups = $issues | group-object severity | sort-object @{
    expression = {
        switch ($_.name) {
            "blocker" { 1 }
            "critical" { 2 }
            "major" { 3 }
            "minor" { 4 }
            "info" { 5 }
            default { 6 }
        }
    }
}

$completedcount = ($issues | where-object { $_.status -eq "completed" }).count
$total = $issues.count

$report = @"
# 🎯 sonarqube issues - automated fix plan
> сгенерировано: $(get-date -format "dd.mm.yyyy hh:mm")  
> всего проблем: **$total** | завершено: **$completedcount**

## 📊 статистика
$(($severitygroups | foreach-object {
    $count = $_.count
    $percent = [math]::round(($count / $total) * 100, 1)
    "### $($_.name.tolower()) - $count ($percent%)"
    "| файл | проблемы |"
    "|------|----------|"
    ($_.group | group-object { $_.component -replace "^.*?:", "" } | sort-object count -descending | select-object -first 10 | foreach-object {
        $name = if ($_.name.length -gt 50) { $_.name.substring(0, 47) + "..." } else { $_.name }
        "| $name | $($_.count) |"
    }) -join "`n"
    ""
}) -join "`n")
"@

$report += "`n## 📋 список задач`n"
foreach ($issue in $issues) {
    $statusemoji = switch ($issue.status) {
        "completed" { "✅" }
        "in_progress" { "🛠️" }
        default { "🔴" }
    }
    $assigneeinfo = if ($issue.assignee) { "**👤 $([system.security.securityelement]::escape($issue.assignee))**<br>" } else { "" }
    $timeinfo = if ($issue.timespent) { "**⏱️ $($issue.timespent)**<br>" } else { "" }
    $dateinfo = if ($issue.completedat) { "**📅 $($issue.completedat)**<br>" } else { "" }

    $report += @"
### 🎯 task #$($issue.displayorder): $($issue.message)
- **файл**: ``$($issue.component -replace "^.*?:", "")``
- **строка**: $($issue.line)
- **серьёзность**: $($issue.severity)
- **тип**: $($issue.type)
- **теги**: $($issue.tags -join ", ")
- **ключ**: ``$($issue.key)``
- **📊 status**: $statusemoji $($issue.status)
$assigneeinfo$timeinfo$dateinfo

---
"@
}

$report | out-file "sonar_automation/todo_sonarqube.md" -encoding utf8
write-host "📄 отчёт обновлён: sonar_automation/todo_sonarqube.md" -foregroundcolor cyan