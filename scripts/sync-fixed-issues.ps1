param(
    [switch]$markasfixed,
    [string]$comment = "fixed via automated system with copilot"
)

. $scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
. (Join-Path $scriptDir 'security.ps1')
. (Join-Path $scriptDir 'utils.ps1')

write-host "🔄 синхронизация с sonarqube" -foregroundcolor cyan

$config = get-content "sonar_automation/config.json" | convertfrom-json
$token = get-sonartoken

if (!$token) {
    write-host "❌ токен не найден" -foregroundcolor red
    exit 1
}

# загружаем задачи из tasks.json (а не из markdown!)
$tasksfile = "sonar_automation/tasks.json"
if (!(test-path $tasksfile)) {
    write-host "❌ файл задач не найден" -foregroundcolor red
    exit 1
}

$tasks = get-content $tasksfile | convertfrom-json
$completedtasks = $tasks.issues | where-object { $_.status -eq "completed" }

write-host "📊 найдено завершённых задач: $($completedtasks.count)" -foregroundcolor white

foreach ($task in $completedtasks) {
    $tasknumber = $task.displayorder
    $issuekey = $task.key
    
    write-host "  задача #$tasknumber ($issuekey)..." -nonewline -foregroundcolor gray
    
    if ($markasfixed) {
        try {
            $url = "$($config.url)/api/issues/do_transition"
            $body = @{
                issue      = $issuekey
                transition = "confirm"
            } | convertto-json
            
            $authHeader = @{ Authorization = "Basic " + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes($token + ":")) }
            $null = invoke-restmethod -uri $url `
                -method post `
                -headers $authHeader `
                -body $body `
                -contenttype "application/json"
            
            write-host " ✓ отмечена как исправленная" -foregroundcolor green
            
            # добавляем комментарий
            $commenturl = "$($config.url)/api/issues/add_comment"
            $commentbody = @{
                issue = $issuekey
                text  = "$comment | task #$tasknumber | fixed by: $env:username"
            } | convertto-json
            
            $authHeader = @{ Authorization = "Basic " + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes($token + ":")) }
            $null = invoke-restmethod -uri $commenturl `
                -method post `
                -headers $authHeader `
                -body $commentbody `
                -contenttype "application/json" `
                -erroraction silentlycontinue
                
        } catch {
            write-host " ⚠️ не удалось обновить: $($_.exception.message)" -foregroundcolor yellow
        }
    } else {
        write-host " ✓ найдена" -foregroundcolor green
    }
}

write-host "`n✅ синхронизация завершена" -foregroundcolor green