# 关键实验：库内累积玩家（离线）对 worldTick 的拖累
param(
  [int]$P = 0, [int]$N = 10, [string]$Mode = 'idle', [int]$Sec = 20, [string]$Tag = 'o1'
)
$ErrorActionPreference = 'Continue'
$root = 'E:\压测\run'
$db = 'E:\压测\run\server\data\bench.db'

Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
  Where-Object { $_.CommandLine -like '*server\index.js*' } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep -Milliseconds 600
Remove-Item $db, "$db-wal", "$db-shm" -Force -ErrorAction SilentlyContinue

$env:PORT = '8799'; $env:DB = $db
$p = Start-Process -FilePath node -ArgumentList 'server\index.js' -WorkingDirectory $root `
  -RedirectStandardOutput "E:\压测\boot_$Tag.log" -RedirectStandardError "E:\压测\boot_$Tag.err" -PassThru
$srvId = $p.Id
Start-Sleep -Seconds 7
if (-not (Get-Process -Id $srvId -ErrorAction SilentlyContinue)) {
  Write-Host "启动失败"; Get-Content "E:\压测\boot_$Tag.err" -Tail 8; exit 1
}

if ($P -gt 0) {
  & node "E:\压测\bot.js" --n $P --mode idle --sec 4 --prefix ("ghost" + $Tag) 2>&1 | Out-Null
  Start-Sleep -Seconds 7
}

$s0 = Get-Process -Id $srvId -ErrorAction SilentlyContinue
$cpu0 = $s0.TotalProcessorTime.TotalSeconds; $t0 = Get-Date

$botOut = & node "E:\压测\bot.js" --n $N --mode $Mode --sec $Sec --prefix ("live" + $Tag) 2>&1 |
  Select-String -Pattern '^\{' | Select-Object -First 1

$t1 = Get-Date
$s1 = Get-Process -Id $srvId -ErrorAction SilentlyContinue
$cpu1 = $s1.TotalProcessorTime.TotalSeconds
$cores = [math]::Round(($cpu1 - $cpu0) / ($t1 - $t0).TotalSeconds, 2)
$botJson = $null; if ($botOut) { $botJson = $botOut.ToString() | ConvertFrom-Json }
[ordered]@{
  tag = $Tag; savedPlayers = $P; online = $N; mode = $Mode
  serverCores = $cores; cpuPctOf2Core = [math]::Round($cores / 2 * 100, 0)
  wsMB = [math]::Round($s1.WorkingSet64 / 1MB, 1); bot = $botJson
} | ConvertTo-Json -Depth 6 -Compress
Stop-Process -Id $srvId -Force -ErrorAction SilentlyContinue