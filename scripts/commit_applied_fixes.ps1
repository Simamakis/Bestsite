$r = Get-Content "$PSScriptRoot/../sonar_automation/apply_fixes_result.json" | ConvertFrom-Json
Write-Host "Staging $($r.count) files from apply_fixes_result.json"
foreach ($f in $r.files) {
    $path = $f -replace '\\', '/'
    git add -- "$path"
}
$st = git status --porcelain
if ($st) {
    git commit -m "chore: apply safe Sonar auto-fixes (S1854,S1481,S1128)"
    Write-Host "Committed fixes."
} else {
    Write-Host "No changes to commit."
}
