param(
    [string]$RunId = 'run_ac9074bfef84',
    [string]$CoordinatorTerminal = 'term_8874ce01-bff8-445d-afbb-fea1924f7d15',
    [ValidateRange(1, 12)][int]$Samples = 1,
    [ValidateRange(0, 60)][int]$IntervalSeconds = 10,
    [string]$OutputDirectory = (Join-Path $PSScriptRoot 'observations'),
    [string]$OrcaPath = 'C:\Users\vinhle\AppData\Local\Programs\orca\resources\bin\orca.exe'
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'Failover.Policy.ps1')

function Invoke-OrcaRead([string[]]$Arguments) {
    $lines = @(& $script:OrcaPath @Arguments 2>&1)
    $exit = $LASTEXITCODE
    $raw = $lines -join [Environment]::NewLine
    $networkError = $raw -match '(?i)\b(network error|network connection failed|failed to connect|connection timed out|connection reset|dns lookup failed|econnrefused|ehostunreach)\b'
    if ($exit -ne 0) { return [pscustomobject]@{ Ok = $false; Data = $null; NetworkError = $networkError } }
    try {
        $parsed = $raw | ConvertFrom-Json
        if ($parsed.ok -eq $false) {
            $errorText = "$($parsed.error.code) $($parsed.error.message)"
            $networkError = $networkError -or $errorText -match '(?i)\b(network|connection|unreachable|timeout|dns)\b'
            return [pscustomobject]@{ Ok = $false; Data = $null; NetworkError = $networkError }
        }
        return [pscustomobject]@{ Ok = $true; Data = $parsed.result; NetworkError = $false }
    } catch {
        return [pscustomobject]@{ Ok = $false; Data = $null; NetworkError = $networkError }
    }
}

function Get-Observation([int]$Index) {
    $status = Invoke-OrcaRead @('status', '--json')
    $run = Invoke-OrcaRead @('orchestration', 'run-show', '--id', $RunId, '--json')
    $terminal = Invoke-OrcaRead @('terminal', 'show', '--terminal', $CoordinatorTerminal, '--json')
    $tasks = Invoke-OrcaRead @('orchestration', 'task-list', '--run', $RunId, '--json')
    $workers = Invoke-OrcaRead @('orchestration', 'worker-list', '--run', $RunId, '--json')

    $runtimeReachable = if ($status.Ok) { $status.Data.runtime.reachable -eq $true } else { -not $status.NetworkError }
    $taskRows = if ($tasks.Ok) { @($tasks.Data.tasks) } else { @() }
    $taskStatuses = @($taskRows | ForEach-Object { [string]$_.status })
    $quotaText = if ($terminal.Ok) { [string]$terminal.Data.terminal.preview } else { '' }
    $terminalData = if ($terminal.Ok) { $terminal.Data.terminal } else { $null }
    $workerRows = if ($workers.Ok) { @($workers.Data.workers) } else { @() }
    $liveWorkers = @($workerRows | Where-Object { $_.liveness -eq 'live' -or $_.state -eq 'ready' }).Count

    [pscustomobject]@{
        observedAtUtc = [DateTime]::UtcNow.ToString('o')
        sample = $Index
        runId = $RunId
        observation = if (-not $status.Ok -and -not $status.NetworkError) { 'UNKNOWN' } else { Get-ObservationClass -RuntimeReachable $runtimeReachable -TaskStatuses $taskStatuses -QuotaText $quotaText }
        quotaSignal = Get-QuotaSignal $quotaText
        primarySafety = Get-PrimarySafety $terminalData
        automaticFailover = 'NOT VERIFIED / NOT ENABLED'
        handoffDecision = 'NO AUTOMATIC HANDOFF'
        runtime = [pscustomobject]@{
            reachable = if ($status.Ok) { $status.Data.runtime.reachable } else { $null }
            state = if ($status.Ok) { $status.Data.runtime.state } else { 'UNKNOWN' }
            readSucceeded = $status.Ok
            networkErrorObserved = $status.NetworkError -or ($status.Ok -and $status.Data.runtime.reachable -eq $false)
        }
        runReadSucceeded = $run.Ok
        coordinatorTerminal = [pscustomobject]@{
            handle = $CoordinatorTerminal
            readSucceeded = $terminal.Ok
            connected = if ($terminalData) { $terminalData.connected } else { $null }
            orphaned = if ($terminalData) { $terminalData.orphaned } else { $null }
            lastOutputAt = if ($terminalData) { $terminalData.lastOutputAt } else { $null }
        }
        taskReadSucceeded = $tasks.Ok
        taskStatuses = $taskStatuses
        workerReadSucceeded = $workers.Ok
        liveWorkerCount = $liveWorkers
        inactivityProof = 'UNKNOWN'
    }
}

if (-not (Test-Path -LiteralPath $OrcaPath -PathType Leaf)) { throw "Orca CLI not found at configured path." }
if ($Samples -gt 1 -and $IntervalSeconds -lt 1) { throw 'IntervalSeconds must be at least 1 when collecting multiple samples.' }
New-Item -ItemType Directory -Path $OutputDirectory -Force | Out-Null

$observations = @()
for ($i = 1; $i -le $Samples; $i++) {
    $observations += Get-Observation $i
    if ($i -lt $Samples) { Start-Sleep -Seconds $IntervalSeconds }
}

$stamp = [DateTime]::UtcNow.ToString('yyyyMMddTHHmmssfffZ')
$outputPath = Join-Path $OutputDirectory "observation-$stamp.json"
$null = New-Item -ItemType File -Path $outputPath -ErrorAction Stop
$observations | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $outputPath -Encoding UTF8
Write-Output "Observation written: $outputPath"
Write-Output "Samples=$Samples; automatic failover NOT VERIFIED / NOT ENABLED; inactivity proof UNKNOWN unless structured process-exit evidence exists."
