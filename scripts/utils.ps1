function test-vscodecli {
    try { $null = get-command code -erroraction stop; return $true } catch { return $false }
}

function get-absolutepath {
    param([string]$relativepath)
    
    if ([system.io.path]::ispathrooted($relativepath)) {
        return $relativepath
    }
    
    $pathstotry = @(
        (join-path (get-location) $relativepath),
        (join-path $psscriptroot "..\$relativepath"),
        (join-path $psscriptroot "..\..\$relativepath")
    )
    
    foreach ($path in $pathstotry) {
        if (test-path $path) {
            return (resolve-path $path).path
        }
    }
    
    return $null
}

function write-coloroutput {
    param([string]$text, [string]$color = "white")
    $host.ui.write($color, $host.ui.rawui.foregroundcolor, $text)
}

function test-online {
    param([string]$url = "http://localhost:9000", [int]$timeout = 5)
    try {
        $request = [system.net.webrequest]::create($url)
        $request.timeout = $timeout * 1000
        $response = $request.getresponse()
        $response.close()
        return $true
    } catch {
        return $false
    }
}

function format-timespent {
    param([string]$timeinput)
    if ($timeinput -match "(\d+)\s*мин") { return "$($matches[1]) минут" }
    if ($timeinput -match "(\d+\.?\d*)\s*час") { return "$([math]::round([double]$matches[1] * 60)) минут" }
    if ($timeinput -match "(\d+)\s*ч\s*(\d+)\s*м") { return "$(([int]$matches[1] * 60) + [int]$matches[2]) минут" }
    return $timeinput
}

function get-projectroot {
    $possibleroots = @(
        "d:\best_site",
        "/mnt/d/best_site",
        "/home/$env:user/best_site",
        (get-location).path
    )
    
    foreach ($root in $possibleroots) {
        if (test-path $root) {
            $testfiles = @("package.json", "requirements.txt", ".git", "src")
            foreach ($testfile in $testfiles) {
                if (test-path (join-path $root $testfile)) {
                    return $root
                }
            }
        }
    }
    return (get-location).path
}

function invoke-safewebrequest {
    param([string]$uri, [hashtable]$headers, [int]$timeout = 30, [int]$maxretries = 3)
    $retrycount = 0
    while ($retrycount -lt $maxretries) {
        try {
            return invoke-restmethod -uri $uri -headers $headers -timeoutsec $timeout
        } catch {
            $retrycount++
            if ($retrycount -eq $maxretries) { throw }
            start-sleep -seconds (2 * $retrycount)
        }
    }
}