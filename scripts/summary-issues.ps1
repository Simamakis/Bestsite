$tasks = Get-Content 'sonar_automation/tasks.json' -Raw | ConvertFrom-Json
$issues = $tasks.issues
$total = $issues.Count
Write-Host "Всего проблем: $total"
Write-Host ""
Write-Host "По severity:"
$issues | Group-Object severity | Sort-Object Count -Descending | ForEach-Object { Write-Host ('{0,-10} {1,5}' -f $_.Name, $_.Count) }
Write-Host ""
Write-Host "Топ 10 правил:"
$issues | Group-Object rule | Sort-Object Count -Descending | Select-Object -First 10 | ForEach-Object { Write-Host ('{0,5}  {1}' -f $_.Count, $_.Name) }
Write-Host ""
Write-Host "Топ 10 файлов:"
$issues | Group-Object @{Name = 'file'; Expression = { ($_.component -split ':', 2)[1] } } | Sort-Object Count -Descending | Select-Object -First 10 | ForEach-Object { Write-Host ('{0,5}  {1}' -f $_.Count, $_.Name) }
$quick = ($issues | Where-Object { $_.quickFixAvailable -eq $true }).Count
Write-Host ""
Write-Host "Quick fixes available: $quick"
