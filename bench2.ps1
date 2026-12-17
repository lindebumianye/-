# 统一压测：预置 P 个离线存档 + N 个在线玩家，采样服务端自身 CPU / RSS / 事件循环延迟
param(
  [int]$P = 0, [int]$N = 10, [string]$Mode = 'idle', [int]$Sec = 20, [string]$Tag = 'b',
  [int]$GraceWait = 135
)
$ErrorActionPreference = 'Continue'
$root = 'E:\压测\run'
$db = 'E:\压测\run\server\data\bench.db'
$cpuLog = "E:\压测\cpu_$Tag.log"

Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
  Where-Object { $_.CommandLine -like '*server\index.js*' } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep -Milliseconds 600
Remove-Item $db, "$db-wal", "$db-shm" -Force -ErrorAction SilentlyContinue

$env:PORT = '8799'; $env:DB = $db; $env:CPU_LOG = $cpuLog
$p = Start-Process -FilePath node `
  -ArgumentList '-r', 'E:\压测\cpuprobe.js', 'server\index.js' `
  -WorkingDirectory $root `
  -RedirectStandardOutput "E:\压测\boot_$Tag.log" -RedirectStandardError "E:\压测\boot_$Tag.err" -PassThru
Start-Sleep -Seconds 8
if (-not (Get-Process -Id $p.Id -ErrorAction SilentlyContinue)) {
  Write-Host "启动失败"; Get-Content "E:\压测\boot_$Tag.err" -Tail 8; exit 1
}

if ($P -gt 0) {
  & node "E:\压测\bot.js" --n $P --mode idle --sec 4 --prefix ("ghost" + $Tag) 2>&1 | Out-Null
  # GRACE_IDLE_MS 默认 120 秒：必须等宽限期彻底过去，才算"纯离线存档"
  Start-Sleep -Seconds $GraceWait
}

# 起跑线：记录 cpu.log 当前行数，之后只统计这段
$stLine = (Get-Content $cpuLog -ErrorAction SilentlyContinue | Measure-Object).Count
$botOut = & node "E:\压测\bot.js" --n $N --mode $Mode --sec $Sec --prefix ("live" + $Tag) 2>&1 |
  Select-String -Pattern '^\{' | Select-Object -First 1
Start-Sleep -Milliseconds 1200

$rows = Get-Content $cpuLog -ErrorAction SilentlyContinue | Select-Object -Skip $stLine |
  ForEach-Object { $_ | ConvertFrom-Json } | Where-Object { $_ }
$botJson = $null; if ($botOut) { $botJson = $botOut.ToString() | ConvertFrom-Json }
$avg = { param($k) if (-not $rows) { $null } else { [math]::Round((($rows | Measure-Object -Property $k -Average).Average), 2) } }
$mx = { param($k) if (-not $rows) { $null } else { ($rows | Measure-Object -Property $k -Maximum).Maximum } }

[ordered]@{
  tag = $Tag; mode = $Mode; saved = $P; online = $N; sec = $Sec
  cores_avg = (& $avg 'cores'); cores_max = (& $mx 'cores')
  pct2core = [math]::Round((& $avg 'cores') / 2 * 100, 0)
  rssMB = (& $avg 'rssMB'); loopP95 = (& $avg 'loopP95'); loopMax = (& $mx 'loopMax')
  bot = $botJson
} | ConvertTo-Json -Depth 6 -Compress
Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue