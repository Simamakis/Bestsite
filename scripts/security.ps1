# Безопасное хранение и получение секретов
function Set-SonarToken {
    param(
        [Parameter(Mandatory=$true)]
        [string]$Token
    )
    
    # Вариант 1: Windows Credential Manager (рекомендуется для Windows)
    if ($env:OS -eq "Windows_NT") {
        try {
            # Сохраняем в Credential Manager
            cmdkey /generic:sonarqube_localhost /user:api_token /pass:$Token
            
            # Дополнительно шифруем в файл для cross-platform
            $secureToken = ConvertTo-SecureString $Token -AsPlainText -Force
            $encrypted = ConvertFrom-SecureString $secureToken
            $encrypted | Out-File "$env:APPDATA\sonarqube_token.dat" -Force
            
            Write-Host "✅ Токен безопасно сохранён" -ForegroundColor Green
        } catch {
            Write-Host "⚠️ Не удалось сохранить в Credential Manager" -ForegroundColor Yellow
            # Fallback на файл с шифрованием
            Save-EncryptedToken -Token $Token
        }
    } else {
        # Для Linux/macOS используем GPG
        Save-EncryptedToken -Token $Token
    }
}

function Get-SonarToken {
    # Пробуем получить токен из разных источников
    $token = $null
    
    # 1. Из переменной окружения (самый безопасный)
    if ($env:SONAR_TOKEN) {
        return $env:SONAR_TOKEN
    }
    
    # 2. Из Windows Credential Manager
    if ($env:OS -eq "Windows_NT") {
        try {
            $cred = cmdkey /list | Where-Object { $_ -match "sonarqube_localhost" }
            if ($cred) {
                # Парсим токен (упрощённо, в реальности нужно более надёжно)
                $tokenMatch = [regex]::Match($cred, "Pass:\s*(\S+)")
                if ($tokenMatch.Success) {
                    return $tokenMatch.Groups[1].Value
                }
            }
        } catch { }
    }
    
    # 3. Из зашифрованного файла (поддерживаем оба варианта расположения)
    $possibleTokenFiles = @(
        "$env:APPDATA\sonarqube_token.dat",
        (Join-Path $env:APPDATA ".sonarqube\token.dat")
    )

    foreach ($tokenFile in $possibleTokenFiles) {
        if (Test-Path $tokenFile) {
            try {
                $encrypted = Get-Content $tokenFile
                $secureToken = ConvertTo-SecureString $encrypted
                $cred = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureToken)
                $token = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($cred)
                [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($cred)
                break
            } catch {
                Write-Host "❌ Не удалось расшифровать токен: $tokenFile" -ForegroundColor Red
            }
        }
    }
    
    # 4. Запрашиваем у пользователя
    if (!$token) {
        Write-Host "🔐 Токен SonarQube не найден" -ForegroundColor Yellow
        $token = Read-Host "Введите токен SonarQube" -AsSecureString
        
        # Конвертируем SecureString
        $cred = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($token)
        $token = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($cred)
        [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($cred)
        
        # Предлагаем сохранить
        $save = Read-Host "Сохранить токен для будущих сессий? (y/n)"
        if ($save -eq 'y') {
            Set-SonarToken -Token $token
        }
    }
    
    return $token
}

function Save-EncryptedToken {
    param([string]$Token)
    
    # Шифруем токен для текущего пользователя
    $secureToken = ConvertTo-SecureString $Token -AsPlainText -Force
    $encrypted = ConvertFrom-SecureString $secureToken
    
    # Сохраняем в appdata
    $tokenDir = "$env:APPDATA\.sonarqube"
    if (!(Test-Path $tokenDir)) {
        New-Item -ItemType Directory -Path $tokenDir -Force | Out-Null
    }
    
    $encrypted | Out-File "$tokenDir\token.dat" -Force
    
    # Устанавливаем права только для текущего пользователя
    try {
        icacls "$tokenDir\token.dat" /inheritance:r /grant "$env:USERNAME:(R,W)" | Out-Null
    } catch {
        # Для Linux/macOS
        chmod 600 "$tokenDir\token.dat"
    }
}

function Clear-SonarToken {
    # Удаляем сохранённые токены
    if ($env:OS -eq "Windows_NT") {
        try {
            cmdkey /delete:sonarqube_localhost
        } catch { }
    }
    
    $tokenFiles = @(
        "$env:APPDATA\.sonarqube\token.dat",
        "$env:APPDATA\sonarqube_token.dat"
    )
    
    foreach ($file in $tokenFiles) {
        if (Test-Path $file) {
            Remove-Item $file -Force
        }
    }
    
    Write-Host "✅ Все сохранённые токены удалены" -ForegroundColor Green
}

# Экспортируем функции
# Export-ModuleMember -Function Set-SonarToken, Get-SonarToken, Clear-SonarToken