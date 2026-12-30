# Windows PowerShell 5.1, Chrome, Vietnamese Google Flow UI. No background service.
[CmdletBinding()]
param([switch]$CheckOnly)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
$tree = [System.Windows.Automation.TreeScope]::Descendants
$all = [System.Windows.Automation.Condition]::TrueCondition
function Get-FlowButton([string]$label) {
    $found = @($nodes | Where-Object {
        $_.Current.ControlType -eq [System.Windows.Automation.ControlType]::Button -and $_.Current.Name -ceq $label
    })
    if ($found.Count -eq 1 -and $found[0].Current.IsEnabled) { return $found[0] }
}
function Get-FlowOrigin {
    $bar = @($nodes | Where-Object { $_.Current.ClassName -eq 'OmniboxViewViews' })
    if ($bar.Count -ne 1) { return }
    $value = $bar[0].GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern).Current.Value
    if ($value -match '^(https://)?flow\.google\.com/project/[^/?#]+') { return $Matches[0] }
}
function Invoke-FlowControl($button) {
    $button.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke()
}
function Get-FlowPrompt {
    $fields = @($nodes | Where-Object { $_.Current.ClassName -match '^ProseMirror(\s|$)' })
    if ($fields.Count -ne 1) { return }
    $parts = $fields[0].FindAll($tree,$all) | Where-Object {
        $_.Current.ControlType -eq [System.Windows.Automation.ControlType]::Text
    } | ForEach-Object { $_.Current.Name }
    $value = ($parts -join ' ' -replace '\s+',' ').Trim()
    if ($value.Length -lt 100) { return }
    $match = $nodes | Where-Object {
        $_.Current.ControlType -eq [System.Windows.Automation.ControlType]::Text -and
        ($_.Current.Name -replace '\s+',' ').Trim() -ceq $value
    } | Select-Object -First 1
    if ($match) { return $value }
}
if ($CheckOnly) { Write-Output 'Windows UI Automation ready. No clicks.'; return }
$deadline = (Get-Date).AddMinutes(3)
$sent = @{}
$session = ''
$project = ''
$armed = 0
Write-Output 'Đang chờ một lượt ảnh bằng credit Flow. Giữ tab Flow phía trước. Ctrl+C để thoát.'
while ((Get-Date) -lt $deadline -and $sent.Count -lt 6) {
    Start-Sleep -Milliseconds 450
    $windows = @(Get-Process chrome -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -like 'Google Flow*' })
    if ($windows.Count -ne 1) { continue }
    try {
        $root = [System.Windows.Automation.AutomationElement]::FromHandle($windows[0].MainWindowHandle)
        $nodes = $root.FindAll($tree,$all)
        $url = Get-FlowOrigin
        if (!$url -or ($project -and $project -ne $url)) { continue }
        $header = $nodes | Where-Object { $_.Current.Name -match '^NextSocial · Cảnh [1-6] · 9:16$' } | Select-Object -First 1
        if (!$header) { continue }
        $slot = [int]($header.Current.Name -replace '\D*(\d) · 9:16$','$1')
        if ($sent.ContainsKey($slot)) { continue }
        $opt = Get-FlowButton 'Gửi qua Windows'
        if (!$opt) { continue }
        $badge = $nodes | Where-Object {
            $_.Current.ControlType -eq [System.Windows.Automation.ControlType]::Button -and
            $_.Current.Name -match '^Hiện lại bảng NextSocial · Cảnh [1-6]'
        } | Select-Object -First 1
        if (!$badge -or !$badge.Current.Name.StartsWith("Hiện lại bảng NextSocial · Cảnh $slot")) { continue }
        if ($armed -ne $slot) {
            $project = $url
            $armed = $slot
            Invoke-FlowControl $opt
            continue
        }
        $ready = $nodes | Where-Object { $_.Current.Name -match '^Windows sẵn sàng · [a-f0-9-]{36} · [1-6]$' } | Select-Object -First 1
        if (!$ready) { continue }
        $fields = $ready.Current.Name -split ' · '
        if ([int]$fields[2] -ne $slot -or ($session -and $session -ne $fields[1])) { break }
        if ($nodes | Where-Object { $_.Current.Name -match '^(\d+%|Đang trong hàng đợi)$' }) { continue }
        $button = Get-FlowButton 'Bắt đầu tạo'
        if (!$button -or $button.Current.ClassName -notmatch 'generate-icon-button' -or !(Get-FlowPrompt)) { continue }
        if ((Get-FlowOrigin) -ne $project -or $ready.Current.Name -ne ($fields -join ' · ')) { continue }
        $session = $fields[1]
        $sent[$slot] = $true
        $deadline = (Get-Date).AddMinutes(5)
        Invoke-FlowControl $button
        Write-Output "Đã bấm gửi cảnh $slot một lần. Xem tiến độ trong Studio."
    } catch [System.Windows.Automation.ElementNotAvailableException] {
        continue
    }
}
Write-Output "Kết thúc. Số cảnh đã thử gửi: $($sent.Count)."
