Param(
    [string]$TasksFile = 'sonar_automation/tasks.json',
    [string]$PrevFile = 'sonar_automation/prev_count.txt'
)

if (-not (Test-Path $TasksFile)) {
    Write-Error "Tasks file not found: $TasksFile"
    exit 1
}

$prev = if (Test-Path $PrevFile) { Get-Content $PrevFile -Raw } else { '0' }
$t = Get-Content $TasksFile -Raw | ConvertFrom-Json
$current = 0
if ($t -and $t.issues) { $current = $t.issues.Count }

Write-Output "Prev:$prev"
Write-Output "Current:$current"

if ($t -and $t.issues) {
    $t.issues | Group-Object severity | ForEach-Object {
        Write-Output ("Severity {0}: {1}" -f $_.Name, $_.Count)
    }
}

Set-Content -Path $PrevFile -Value $current
