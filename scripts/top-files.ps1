$tasks = Get-Content 'sonar_automation/tasks.json' -Raw | ConvertFrom-Json
$issues = $tasks.issues
$issues2 = $issues | ForEach-Object { $_ | Add-Member -NotePropertyName file -NotePropertyValue (($_.component -split ':', 2)[1]) -PassThru }
$issues2 | Group-Object file | Sort-Object Count -Desc | Select-Object -First 20 | ForEach-Object { Write-Host ('{0,5}  {1}' -f $_.Count, $_.Name) }
