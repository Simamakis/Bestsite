param(
    [switch]$setup,
    [switch]$getissues,
    [int]$tasknumber,
    [switch]$force
)

write-host "🚀 sonarqube automation system" -foregroundcolor cyan
write-host "================================" -foregroundcolor cyan

if ($setup) {
    write-host "🛠️  запуск настройки..." -foregroundcolor yellow
    .\scripts\setup.ps1
}

if ($getissues -or (!$setup -and !$tasknumber)) {
    write-host "🔄 получение проблем из sonarqube..." -foregroundcolor yellow
    if ($force) {
        .\scripts\get-sonar-issues.ps1 -force
    } else {
        .\scripts\get-sonar-issues.ps1
    }
}

if ($tasknumber -gt 0) {
    write-host "🔧 открытие задачи #$tasknumber..." -foregroundcolor yellow
    .\scripts\fix-helper.ps1 -tasknumber $tasknumber
}

if (!$setup -and !$getissues -and !$tasknumber) {
    write-host "`n📋 команды:" -foregroundcolor white
    write-host "  .\start-sonar-fix.ps1 -setup           # первичная настройка" -foregroundcolor gray
    write-host "  .\start-sonar-fix.ps1 -getissues       # получить проблемы" -foregroundcolor gray
    write-host "  .\start-sonar-fix.ps1 -tasknumber 5    # открыть задачу #5" -foregroundcolor gray
    write-host "  .\start-sonar-fix.ps1 -getissues -force # принудительное обновление" -foregroundcolor gray
}