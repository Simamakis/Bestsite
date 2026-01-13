param(
    [switch]$Force = $false,
    [switch]$Refresh = $false,
    [string]$Token = $null
)

# Загружаем утилиты (используем путь к текущему скрипту)
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
. (Join-Path $scriptDir 'security.ps1')
. (Join-Path $scriptDir 'utils.ps1')

Write-Host "🔄 ПОЛУЧЕНИЕ ПРОБЛЕМ ИЗ SONARQUBE" -ForegroundColor Cyan
Write-Host "==================================" -ForegroundColor Cyan

# Загружаем конфигурацию
$configPath = "sonar_automation/config.json"
if (!(Test-Path $configPath)) {
    Write-Host "❌ Конфигурация не найдена. Запустите setup.ps1" -ForegroundColor Red
    exit 1
}

$config = Get-Content $configPath | ConvertFrom-Json

# Валидация конфигурации
if ([string]::IsNullOrWhiteSpace($config.url)) {
    Write-Host "❌ URL SonarQube не задан в config.json" -ForegroundColor Red
    exit 1
}
if ([string]::IsNullOrWhiteSpace($config.projectkey)) {
    Write-Host "❌ projectkey не задан в config.json" -ForegroundColor Red
    exit 1
}

# Получаем токен безопасно (параметр имеет приоритет)
if ($Token) {
    $token = $Token
} else {
    $token = Get-SonarToken
}

if (!$token) {
    Write-Host "❌ Токен SonarQube не найден" -ForegroundColor Red
    exit 1
}

# Проверяем кэш
$cacheFile = "sonar_automation/cache/issues_$(Get-Date -Format 'yyyy-MM-dd').json"
$cacheData = $null

if ((Test-Path $cacheFile) -and !$Force -and !$Refresh) {
    $lastUpdate = (Get-Item $cacheFile).LastWriteTime
    $minutesAgo = [math]::Round((Get-Date).Subtract($lastUpdate).TotalMinutes)
    
    if ($minutesAgo -lt $config.cacheDuration) {
        $cacheData = Get-Content $cacheFile | ConvertFrom-Json
        Write-Host "📊 Используем кэшированные данные ($minutesAgo минут назад)" -ForegroundColor Yellow
    }
}

if (!$cacheData -or $Force -or $Refresh) {
    Write-Host "🌐 Загружаем данные из SonarQube..." -ForegroundColor Cyan
    
    $allIssues = @()
    $page = 1
    $pageSize = 500
    $maxRetries = 3
    $timeout = $config.timeout
    
    do {
        $retryCount = 0
        $success = $false
        
        while ($retryCount -lt $maxRetries -and !$success) {
            try {
                Write-Host "   config.url: '$($config.url)'" -ForegroundColor DarkGray
                $url = "$($config.url)/api/issues/search"
                # ВАЖНО: используем projectkey (как в JSON), а не projectKey
                $queryParams = @{
                    componentKeys = $config.projectkey
                    ps            = $pageSize
                    p             = $page
                }
                
                $queryString = ($queryParams.GetEnumerator() | ForEach-Object { 
                        "$($_.Key)=$([System.Web.HttpUtility]::UrlEncode($_.Value.ToString()))" 
                    }) -join '&'
                
                Write-Host "   Страница $page..." -NoNewline -ForegroundColor Gray

                $fullUri = $url + "?" + $queryString
                Write-Host " Request URI: $fullUri" -ForegroundColor DarkGray

                $authHeader = @{ Authorization = "Basic " + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes($token + ":")) }
                $response = Invoke-RestMethod `
                    -Uri $fullUri `
                    -Headers $authHeader `
                    -TimeoutSec $timeout `
                    -ErrorAction Stop
                
                $allIssues += $response.issues
                Write-Host " ✓ получено $($response.issues.Count) проблем" -ForegroundColor Green
                $success = $true
                
            } catch [System.Net.WebException] {
                $retryCount++
                $statusCode = $_.Exception.Response?.StatusCode.value__
                
                switch ($statusCode) {
                    401 {
                        Write-Host "❌ Ошибка авторизации (401)" -ForegroundColor Red
                        Write-Host "   Проверьте токен SonarQube" -ForegroundColor Yellow
                        Clear-SonarToken
                        exit 1
                    }
                    403 {
                        Write-Host "❌ Доступ запрещён (403)" -ForegroundColor Red
                        exit 1
                    }
                    404 {
                        Write-Host "❌ Проект не найден (404)" -ForegroundColor Red
                        Write-Host "   Проверьте projectkey: $($config.projectkey)" -ForegroundColor Yellow
                        exit 1
                    }
                    500 { 
                        Write-Host "⚠️ Ошибка сервера SonarQube (500)" -ForegroundColor Yellow
                        if ($retryCount -lt $maxRetries) {
                            Write-Host "   Повтор через 5 секунд..." -ForegroundColor Gray
                            Start-Sleep -Seconds 5
                        }
                    }
                    default {
                        Write-Host "⚠️ Ошибка HTTP: $($_.Exception.Message)" -ForegroundColor Yellow
                        if ($retryCount -lt $maxRetries) {
                            Write-Host "   Повтор через 2 секунды..." -ForegroundColor Gray
                            Start-Sleep -Seconds 2
                        }
                    }
                }
                
            } catch [System.TimeoutException] {
                $retryCount++
                Write-Host "⚠️ Таймаут запроса" -ForegroundColor Yellow
                if ($retryCount -lt $maxRetries) {
                    Write-Host "   Повтор через 3 секунды..." -ForegroundColor Gray
                    Start-Sleep -Seconds 3
                }
                
            } catch {
                $retryCount++
                Write-Host "❌ Неожиданная ошибка: $($_.Exception.Message)" -ForegroundColor Red
                if ($retryCount -lt $maxRetries) {
                    Write-Host "   Повтор через 2 секунды..." -ForegroundColor Gray
                    Start-Sleep -Seconds 2
                } else {
                    throw $_
                }
            }
        }
        
        if (!$success) {
            Write-Host "❌ Не удалось получить страницу $page после $maxRetries попыток" -ForegroundColor Red
            break
        }
        
        $page++
        Start-Sleep -Milliseconds 500
        
    } while ($response.issues.Count -eq $pageSize)
    
    # Сохраняем в кэш
    $allIssues | ConvertTo-Json -Depth 10 | Out-File $cacheFile -Encoding UTF8
    Write-Host "✓ Сохранено в кэш: $($allIssues.Count) проблем" -ForegroundColor Green

    # Слияние со старым файлом задач, чтобы сохранить статусы/заметки/назначения
    $tasksPath = "sonar_automation/tasks.json"
    $existingMap = @{}
    if (Test-Path $tasksPath) {
        try {
            $existingData = Get-Content $tasksPath -Raw | ConvertFrom-Json
            if ($existingData -and $existingData.issues) {
                foreach ($e in $existingData.issues) {
                    if ($e.key) { $existingMap[$e.key] = $e }
                }
            }
        } catch {
            Write-Host "⚠️ Не удалось прочитать существующий файл задач, будет перезаписан." -ForegroundColor Yellow
        }
    }

    # Присваиваем каждому issue дополнительные поля статуса/назначения/заметок, сохраняя старые значения если есть
    foreach ($issue in $allIssues) {
        # Приводим к единому формату — ключ обязательный
        $issueKey = $issue.key
        if ($issueKey -and $existingMap.ContainsKey($issueKey)) {
            $old = $existingMap[$issueKey]
            if ($old.psobject.properties.name -contains 'status') {
                $issue | Add-Member -NotePropertyName status -NotePropertyValue $old.status -Force
            } else {
                $issue | Add-Member -NotePropertyName status -NotePropertyValue 'new' -Force
            }
            foreach ($prop in @('assignedTo', 'notes', 'fixPath', 'backupPath', 'updatedAt')) {
                if ($old.psobject.properties.name -contains $prop) {
                    $issue | Add-Member -NotePropertyName $prop -NotePropertyValue ($old.$prop) -Force
                }
            }
        } else {
            # новое правило
            $issue | Add-Member -NotePropertyName status -NotePropertyValue 'new' -Force
            $issue | Add-Member -NotePropertyName updatedAt -NotePropertyValue ((Get-Date).ToString('yyyy-MM-dd HH:mm:ss')) -Force
        }
    }

    # Также сохраняем структурированные данные
    $structuredData = @{
        metadata = @{
            generated   = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
            totalIssues = $allIssues.Count
            projectKey  = $config.projectkey
        }
        issues   = $allIssues
    }

    $structuredData | ConvertTo-Json -Depth 10 | Out-File $tasksPath -Encoding UTF8
} else {
    $allIssues = $cacheData
}

# Генерируем Markdown отчёт
$severityGroups = $allIssues | Group-Object severity | Sort-Object @{
    Expression = {
        switch ($_.Name) {
            "BLOCKER" { 1 }
            "CRITICAL" { 2 }
            "MAJOR" { 3 }
            "MINOR" { 4 }
            "INFO" { 5 }
            default { 6 }
        }
    }
}

# Генерируем Markdown — ВАЖНО: закрывающий "@ должен быть на новой строке без отступов!
$todoContent = @"
# 🎯 SONARQUBE ISSUES - AUTOMATED FIX PLAN
> Сгенерировано: $(Get-Date -Format "dd.MM.yyyy HH:mm")  
> Источник: $($config.url) | Проект: $($config.projectkey)  
> Всего проблем: **$($allIssues.Count)**

## 📊 СТАТИСТИКА
$(
    ($severityGroups | ForEach-Object {
        $percent = [math]::Round(($_.Count / $allIssues.Count) * 100, 1)
        $lines = @()
        $lines += "### $($_.Name) - $($_.Count) ($percent%)"
        $lines += "| Файл | Проблем |"
        $lines += "|------|---------|"
        $topFiles = $_.Group | Group-Object { $_.component -replace "^.*?:", "" } | Sort-Object Count -Descending | Select-Object -First 10
        foreach ($fileGroup in $topFiles) {
            $shortName = if ($fileGroup.Name.Length -gt 40) { $fileGroup.Name.Substring(0, 37) + "..." } else { $fileGroup.Name }
            $lines += "| $shortName | $($fileGroup.Count) |"
        }
        $lines -join "`n"
    }) -join "`n`n"
)
"@

# Сохраняем todo-файл
$todoContent | Out-File "sonar_automation/todo_sonarqube.md" -Encoding UTF8
Write-Host "✅ Список задач сохранён: sonar_automation/todo_sonarqube.md" -ForegroundColor Green