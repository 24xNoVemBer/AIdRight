$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '..\Failover.Policy.ps1')

function Assert-Equal($Expected, $Actual, [string]$Name) {
    if ($Expected -ne $Actual) { throw "$Name expected '$Expected', got '$Actual'" }
}
function Assert-True([bool]$Value, [string]$Name) {
    if (-not $Value) { throw "$Name expected true" }
}
function Assert-False([bool]$Value, [string]$Name) {
    if ($Value) { throw "$Name expected false" }
}

Assert-Equal 'UNKNOWN' (Get-QuotaSignal '5h limit: 26% left · resets at 1:56 AM') 'ordinary remaining percentage'
Assert-Equal 'POSSIBLE_QUOTA' (Get-QuotaSignal 'You have reached your usage limit') 'explicit quota wording'
Assert-Equal 'NETWORK_ERROR' (Get-ObservationClass -RuntimeReachable $false -TaskStatuses @() -QuotaText '') 'runtime/network failure'
Assert-Equal 'NETWORK_ERROR' (Get-ObservationClass -RuntimeReachable $true -TaskStatuses @('ready') -QuotaText 'network connection failed') 'explicit network failure text'
Assert-Equal 'TASKS_COMPLETED' (Get-ObservationClass -RuntimeReachable $true -TaskStatuses @('completed','completed') -QuotaText '') 'completed tasks'
Assert-Equal 'TASKS_IDLE' (Get-ObservationClass -RuntimeReachable $true -TaskStatuses @('ready','ready') -QuotaText '') 'idle queue'
Assert-Equal 'UNKNOWN' (Get-ObservationClass -RuntimeReachable $true -TaskStatuses @('dispatched') -QuotaText '') 'active work remains unknown'

$livePrimary = [pscustomobject]@{ connected = $true; orphaned = $false; lastOutputAt = 1 }
$stalePrimary = [pscustomobject]@{ connected = $false; orphaned = $true; lastOutputAt = 1 }
Assert-Equal 'LIVE' (Get-PrimarySafety $livePrimary) 'connected primary is live'
Assert-Equal 'UNKNOWN' (Get-PrimarySafety $stalePrimary) 'stale/orphaned primary is unknown'
$exitProof = [pscustomobject]@{ processState = 'exited'; proofSource = 'runtime-process-exit' }
Assert-Equal 'INACTIVE_VERIFIED' (Get-PrimarySafety $exitProof) 'explicit process exit proof'

Assert-False (Test-FailoverTransition 'HANDOFF_PENDING' 'GEMINI_ACTIVE' ([pscustomobject]@{ PrimarySafety = 'UNKNOWN'; GeminiStartedByOwner = $true })) 'refuse transfer without inactivity proof'
Assert-True (Test-FailoverTransition 'SOL_ACTIVE' 'HANDOFF_PENDING' ([pscustomobject]@{ HandoffRequested = $true })) 'simulate handoff request'
Assert-True (Test-FailoverTransition 'HANDOFF_PENDING' 'GEMINI_ACTIVE' ([pscustomobject]@{ PrimarySafety = 'INACTIVE_VERIFIED'; GeminiStartedByOwner = $true })) 'simulate confirmed backup start'
Assert-True (Test-FailoverTransition 'GEMINI_ACTIVE' 'RETURN_PENDING' ([pscustomobject]@{ GeminiInactiveVerified = $true })) 'simulate backup inactivity'
Assert-True (Test-FailoverTransition 'RETURN_PENDING' 'SOL_ACTIVE' ([pscustomobject]@{ GeminiInactiveVerified = $true; SolResumedByOwner = $true })) 'simulate return to primary'
Assert-True (Test-FailoverTransition 'HANDOFF_PENDING' 'SAFE_PAUSED' ([pscustomobject]@{ PrimarySafety = 'UNKNOWN' })) 'pause when proof is absent'

foreach ($file in @('..\Failover.Policy.ps1', '..\Monitor.ps1', 'Failover.Tests.ps1')) {
    $tokens = $null
    $parseErrors = $null
    [System.Management.Automation.Language.Parser]::ParseFile((Join-Path $PSScriptRoot $file), [ref]$tokens, [ref]$parseErrors) | Out-Null
    if ($parseErrors.Count -gt 0) { throw "PowerShell parse failed for ${file}: $($parseErrors[0].Message)" }
}
$monitorText = Get-Content -LiteralPath (Join-Path $PSScriptRoot '..\Monitor.ps1') -Raw
if ($monitorText -match '(?i)orchestration\s+check|orchestration\s+run-use|orchestration\s+dispatch|worker-start|Start-Process|Register-ScheduledTask|New-Service') {
    throw 'Monitor contains a forbidden watcher, mutation, or background-process command'
}
$fixturePath = Join-Path $PSScriptRoot '..\..\..\docs\mobile\evidence\gemini-cli-smoke.json'
$fixtureEnvelope = Get-Content -LiteralPath $fixturePath -Raw | ConvertFrom-Json
$fixture = $fixtureEnvelope.response | ConvertFrom-Json
if ($fixture.kind -ne 'first-aide-failover-smoke' -or $fixture.cases.Count -ne 4 -or $fixture.cases[-1].elapsedMs -ne 125000 -or $fixture.cases[-1].label -ne '2:05') {
    throw 'Synthetic elapsed-label fixture validation failed'
}

Write-Output 'PASS: 17 failover safety assertions'
Write-Output 'PASS: parsed 3 PowerShell files and validated 4 synthetic elapsed-label cases; no generated code executed'
