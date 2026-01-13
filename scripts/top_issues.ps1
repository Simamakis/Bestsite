Param(
    [string]$TasksFile = 'sonar_automation/tasks.json',
    [int]$TopN = 30
)

if (-not (Test-Path $TasksFile)) {
    Write-Error "Tasks file not found: $TasksFile"
    exit 1
}

$data = Get-Content $TasksFile -Raw | ConvertFrom-Json
$issues = $data.issues

Write-Output "Top files by issue count (top $TopN):"
$issues | Group-Object -Property component | Sort-Object -Property Count -Descending | Select-Object -First $TopN | ForEach-Object {
    $count = $_.Count; $comp = $_.Name -replace '^best_site:', ''; Write-Output ("{0,4}  {1}" -f $count, $comp)
}

Write-Output "`nTop rules by count (top 20):"
$issues | Group-Object -Property rule | Sort-Object -Property Count -Descending | Select-Object -First 20 | ForEach-Object {
    $count = $_.Count; $rule = $_.Name; Write-Output ("{0,4}  {1}" -f $count, $rule)
}

Write-Output "`nSample of files that look like tests/temporary or vendor:" 
$issues | Where-Object { $_.component -match "/test|\\test|tmp_|/Только промты|Важное" } | Select-Object -First 40 | ForEach-Object {
    $f = $_.component -replace '^best_site:', ''; Write-Output (" - " + $f)
}
