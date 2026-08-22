$ErrorActionPreference = 'Stop'
$projectPath = Split-Path -Parent $MyInvocation.MyCommand.Path
$publishScript = Join-Path $projectPath 'publish-nightly.ps1'
$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$publishScript`""
$trigger = New-ScheduledTaskTrigger -Daily -At '12:00 AM'
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -WakeToRun -ExecutionTimeLimit (New-TimeSpan -Minutes 20)
Register-ScheduledTask -TaskName 'The Current - Midnight Publish' -Description 'Publishes local changes to GitHub Pages each night.' -Action $action -Trigger $trigger -Settings $settings -Force | Out-Null
Write-Output 'The midnight publishing task is ready.'
