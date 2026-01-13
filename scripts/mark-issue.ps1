param(
    [string]$Key = $null,
    [string]$Status = $null,
    [string]$AssignedTo = $null,
    [string]$Notes = $null,
    [string]$Token = $null,
    [string]$Transition = $null,
    [switch]$ApplyToSonar = $false,
    [switch]$DryRun = $true
)

# Загрузка утилит
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
. (Join-Path $scriptDir 'security.ps1')
. (Join-Path $scriptDir 'utils.ps1')

$tasksPath = "sonar_automation/tasks.json"
if (!(Test-Path $tasksPath)) {
    Write-Host "❌ Файл задач не найден: $tasksPath" -ForegroundColor Red
    exit 1
}

# Читаем задачи
try {
    $data = Get-Content $tasksPath -Raw | ConvertFrom-Json
} catch {
    Write-Host ("❌ Не удалось прочитать {0}: {1}" -f $tasksPath, $_.Exception.Message) -ForegroundColor Red
    exit 1
}

$issues = $data.issues
if (!$issues) {
    Write-Host "ℹ️ В файле нет задач." -ForegroundColor Yellow
    exit 0
}

# Находим по ключу
if (-not $Key) {
    Write-Host "❗ Укажите ключ проблемы через параметр -Key" -ForegroundColor Yellow
    exit 1
}

$matched = $issues | Where-Object { $_.key -eq $Key }
if (-not $matched) {
    Write-Host "⚠️ Проблема с ключом '$Key' не найдена в $tasksPath" -ForegroundColor Yellow
    exit 1
}

# Резервная копия файла задач
$backupDir = "backups/mark-issue"
if (!(Test-Path $backupDir)) { New-Item -ItemType Directory -Path $backupDir -Force | Out-Null }
$ts = Get-Date -Format 'yyyy-MM-dd_HH-mm-ss'
$backupFile = Join-Path $backupDir ("tasks.json.$ts.bak")
Copy-Item $tasksPath $backupFile -Force
Write-Host "🔐 Резервная копия: $backupFile" -ForegroundColor Gray

# Обновляем поля
foreach ($issue in $matched) {
    $changed = $false
    if ($Status) {
        $issue | Add-Member -NotePropertyName status -NotePropertyValue $Status -Force
        $changed = $true
    }
    if ($AssignedTo) {
        $issue | Add-Member -NotePropertyName assignedTo -NotePropertyValue $AssignedTo -Force
        $changed = $true
    }
    if ($Notes) {
        $issue | Add-Member -NotePropertyName notes -NotePropertyValue $Notes -Force
        $changed = $true
    }
    $issue | Add-Member -NotePropertyName updatedAt -NotePropertyValue ((Get-Date).ToString('yyyy-MM-dd HH:mm:ss')) -Force
    if ($changed) { Write-Host "✏️ Обновлено: $($issue.key) -> status=$($issue.status)" -ForegroundColor Green }
}

# Сохраняем изменения (в DryRun показываем ничего не меняем в файле)
if ($DryRun) {
    Write-Host "(DryRun) Файл не изменён. Используйте -DryRun:$false чтобы применить." -ForegroundColor Yellow
} else {
    $data | ConvertTo-Json -Depth 10 | Out-File $tasksPath -Encoding UTF8
    Write-Host "✅ Файл задач обновлён: $tasksPath" -ForegroundColor Green
}

# Опционально: отправляем комментарий/transition в Sonar
if ($ApplyToSonar) {
    if (-not $Token) { $Token = Get-SonarToken }
    if (-not $Token) { Write-Host "❌ Токен не найден для обращения к Sonar API" -ForegroundColor Red; exit 1 }

    # Загружаем конфиг чтобы получить url
    $config = Get-Content "sonar_automation/config.json" | ConvertFrom-Json

    foreach ($issue in $matched) {
        if ($Notes) {
            $commentUri = "$($config.url)/api/issues/add_comment?issue=$($issue.key)&comment=" + [System.Uri]::EscapeDataString($Notes)
            $authHeader = @{ Authorization = "Basic " + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes($Token + ":")) }
            try {
                invoke-safewebrequest -uri $commentUri -headers $authHeader -timeout 30
                Write-Host "💬 Добавлен комментарий в Sonar для $($issue.key)" -ForegroundColor Green
            } catch {
                Write-Host ("⚠️ Не удалось добавить комментарий в Sonar: {0}" -f $_.Exception.Message) -ForegroundColor Yellow
            }
        }
        if ($Transition) {
            $transUri = "$($config.url)/api/issues/do_transition?issue=$($issue.key)&transition=$Transition"
            $authHeader = @{ Authorization = "Basic " + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes($Token + ":")) }
            try {
                invoke-safewebrequest -uri $transUri -headers $authHeader -timeout 30
                Write-Host "🔁 Выполнен transition '$Transition' для $($issue.key)" -ForegroundColor Green
            } catch {
                Write-Host ("⚠️ Не удалось выполнить transition: {0}" -f $_.Exception.Message) -ForegroundColor Yellow
            }
        }
    }
}
