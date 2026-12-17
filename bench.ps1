# 单轮压测：清库 → 启服务端 → 采样 CPU/内存 → 跑机器人 → 汇总
param(
  [int]$N = 10,
  [string]$Mode = 'walk',
  [int]$Sec = 25,
  [string]$Tag = 'r1'
)
$ErrorActionPreference = 'Continue'
$root = 'E:\压测\run'
$db = 'E:\压测\run\server\data\bench.db'

# 1. 清场：杀掉 8799 上的旧服务端
Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
  Where-Object { $_.CommandLine -like '*server\index.js*' } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep -Milliseconds 500
Remove-Item $db, "$db-wal", "$db-shm" -Force -ErrorAction SilentlyContinue

# 2. 启服务端
$env:PORT = '8799'; $env:DB = $db
$p = Start-Process -FilePath node -ArgumentList 'server\index.js' -WorkingDirectory $root `
  -RedirectStandardOutput "E:\压测\boot_$Tag.log" -RedirectStandardError "E:\压测\boot_$Tag.err" -PassThru
Start-Sleep -Seconds 7
if ($p.HasExited) { Write-Host "服务端启动失败"; Get-Content "E:\压测\boot_$Tag.err" -Tail 8; exit 1 }

# 3. 基线
$p.Refresh()
$cpu0 = $p.TotalProcessorTime.TotalSeconds
$t0 = Get-Date

# 4. 跑机器人（独立进程，避免和采样互相干扰）
$botOut = & node "E:\压测\bot.js" --n $N --mode $Mode --sec $Sec --prefix $Tag 2>&1 |
  Select-String -Pattern '^\{' | Select-Object -First 1
$t1 = Get-Date
$p.Refresh()
$cpu1 = $p.TotalProcessorTime.TotalSeconds
$wall = ($t1 - $t0).TotalSeconds
$cores = [math]::Round(($cpu1 - $cpu0) / $wall, 2)

$botJson = $null
if ($botOut) { $botJson = $botOut.ToString() | ConvertFrom-Json }

$res = [ordered]@{
  tag = $Tag; mode = $Mode; bots = $N; sec = $Sec
  serverCores = $cores                       # 占满几个核（1.00 = 单核满）
  cpuPctOf2Core = [math]::Round($cores / 2 * 100, 0)
  wsMB = [math]::Round($p.WorkingSet64 / 1MB, 1)
  bot = $botJson
}
$res | ConvertTo-Json -Depth 6 -Compress
Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue