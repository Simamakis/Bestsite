$config = Get-Content "sonar_automation/config.json" | ConvertFrom-Json
Write-Host "URL: $($config.url)"
Write-Host "Type: $($config.url.GetType().FullName)"
$url = "$($config.url)/api/issues/search"
Write-Host "Built: $url"
# Also show raw content bytes to detect BOM
$raw = Get-Content "sonar_automation/config.json" -Encoding Byte
Write-Host "Raw bytes (first 10): $($raw[0..9] -join ',')" 
