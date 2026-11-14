function Get-QuotaSignal([string]$Text) {
    if ($Text -match '(?i)\b(usage limit reached|reached your usage limit|quota exceeded|rate limit exceeded|too many requests|limit has been reached)\b') {
        return 'POSSIBLE_QUOTA'
    }
    return 'UNKNOWN'
}

function Get-ObservationClass([bool]$RuntimeReachable, [string[]]$TaskStatuses, [string]$QuotaText) {
    if (-not $RuntimeReachable) { return 'NETWORK_ERROR' }
    if ((Get-QuotaSignal $QuotaText) -eq 'POSSIBLE_QUOTA') { return 'POSSIBLE_QUOTA' }
    if ($QuotaText -match '(?i)\b(network error|network connection failed|failed to connect|connection timed out|connection reset|dns lookup failed)\b') {
        return 'NETWORK_ERROR'
    }
    if (-not $TaskStatuses -or $TaskStatuses.Count -eq 0) { return 'UNKNOWN' }
    if (@($TaskStatuses | Where-Object { $_ -ne 'completed' }).Count -eq 0) { return 'TASKS_COMPLETED' }
    if (@($TaskStatuses | Where-Object { $_ -ne 'ready' }).Count -eq 0) { return 'TASKS_IDLE' }
    return 'UNKNOWN'
}

function Get-PrimarySafety($Terminal) {
    if ($null -eq $Terminal) { return 'UNKNOWN' }
    if ($Terminal.connected -eq $true) { return 'LIVE' }
    if ($Terminal.processState -eq 'exited' -and $Terminal.proofSource -eq 'runtime-process-exit') {
        return 'INACTIVE_VERIFIED'
    }
    return 'UNKNOWN'
}

function Test-FailoverTransition([string]$From, [string]$To, $Evidence) {
    switch ("$From->$To") {
        'SOL_ACTIVE->HANDOFF_PENDING' { return $Evidence.HandoffRequested -eq $true }
        'HANDOFF_PENDING->GEMINI_ACTIVE' {
            return $Evidence.PrimarySafety -eq 'INACTIVE_VERIFIED' -and $Evidence.GeminiStartedByOwner -eq $true
        }
        'GEMINI_ACTIVE->RETURN_PENDING' { return $Evidence.GeminiInactiveVerified -eq $true }
        'RETURN_PENDING->SOL_ACTIVE' {
            return $Evidence.GeminiInactiveVerified -eq $true -and $Evidence.SolResumedByOwner -eq $true
        }
        'HANDOFF_PENDING->SAFE_PAUSED' { return $Evidence.PrimarySafety -ne 'INACTIVE_VERIFIED' }
        default { return $false }
    }
}
