param(
    [parameter(mandatory = $true)]
    [int]$tasknumber,

    [switch]$openinvscode = $true
)

. $scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
. (Join-Path $scriptDir 'utils.ps1')

write-host "🔧 подготовка инструкции для задачи #$tasknumber" -foregroundcolor cyan
write-host "=================================================" -foregroundcolor cyan

$tasksfile = "sonar_automation/tasks.json"
if (!(test-path $tasksfile)) {
    write-host "❌ файл задач не найден. запустите получение проблем." -foregroundcolor red
    exit 1
}

$structureddata = get-content $tasksfile | convertfrom-json
$issues = $structureddata.issues

$issue = $issues | where-object { $_.displayorder -eq $tasknumber }

if (!$issue) {
    write-host "❌ задача #$tasknumber не найдена. всего задач: $($issues.count)" -foregroundcolor red
    exit 1
}

$filename = $issue.component -replace "^.*?:", ""
$fullpath = get-absolutepath $filename

if (!$fullpath -or !(test-path $fullpath)) {
    write-host "❌ файл не найден: $filename" -foregroundcolor red
    write-host "   ожидаемый путь: $fullpath" -foregroundcolor gray

    $foundfiles = get-childitem -path . -filter (split-path $filename -leaf) -recurse -erroraction silentlycontinue
    if ($foundfiles) {
        write-host "   найденные файлы:" -foregroundcolor yellow
        $foundfiles | foreach-object { write-host "   - $($_.fullname)" -foregroundcolor gray }
        $usefirst = read-host "использовать первый найденный файл? (y/n)"
        if ($usefirst -eq 'y') {
            $fullpath = $foundfiles[0].fullname
            $filename = $fullpath
        } else {
            exit 1
        }
    } else {
        exit 1
    }
}

$backupdir = "backups/$(get-date -format 'yyyy-mm-dd')"
if (!(test-path $backupdir)) {
    new-item -itemtype directory -path $backupdir -force | out-null
}

$backupname = "$(get-date -format 'hhmmss')_$(split-path $filename -leaf)_line$($issue.line)"
$backupfile = join-path $backupdir $backupname

try {
    copy-item $fullpath $backupfile -force
    write-host "✓ бэкап создан: $backupfile" -foregroundcolor green
} catch {
    write-host "⚠️ не удалось создать бэкап: $($_.exception.message)" -foregroundcolor yellow
}

$lines = get-content $fullpath -erroraction silentlycontinue
if (!$lines) {
    write-host "❌ не удалось прочитать файл: $fullpath" -foregroundcolor red
    exit 1
}

$linenumber = [int]$issue.line
if ($linenumber -gt $lines.count) {
    write-host "⚠️ строка $linenumber превышает размер файла ($($lines.count) строк). корректируем." -foregroundcolor yellow
    $linenumber = $lines.count
}

$startline = [math]::max(1, $linenumber - 5)
$endline = [math]::min($lines.count, $linenumber + 5)

$contextlines = for ($i = $startline; $i -le $endline; $i++) {
    $prefix = if ($i -eq $linenumber) { ">>> " } else { "    " }
    "$prefix$i`: $($lines[$i - 1])"
}
$context = $contextlines -join "`n"
$problemline = $lines[$linenumber - 1]

$copilotcontext = switch -wildcard ($issue.type) {
    "*vulnerability*" { "security vulnerability" }
    "*security*" { "security vulnerability" }
    "*bug*" { "bug" }
    "*code_smell*" { "code smell" }
    "*duplication*" { "code duplication" }
    default { "issue" }
}

$instructiondir = "sonar_automation/instructions"
if (!(test-path $instructiondir)) {
    new-item -itemtype directory -path $instructiondir -force | out-null
}

$instructionfile = join-path $instructiondir "task_$tasknumber.md"

$workspacecontent = @"
# 🛠️ sonarqube fix #$tasknumber
> $(get-date -format "dd.mm.yyyy hh:mm")

## 📋 задача
| параметр | значение |
|----------|----------|
| **файл** | $filename |
| **строка** | $linenumber |
| **серьёзность** | $($issue.severity) |
| **тип** | $($issue.type) |
| **ключ** | $($issue.key) |
| **теги** | $($issue.tags -join ", ") |

## 📝 описание проблемы
**$($issue.message)**

## 🔍 контекст кода