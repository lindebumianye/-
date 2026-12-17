# 采集 CPU profile：先灌 P 个存档，再带 --cpu-prof 重启跑 Sec 秒后自动退出
param([int]$P = 300, [int]$N = 1, [int]$Sec = 20, [string]$Tag = 'prof', [int]$Port = 8799)
$ErrorActionPreference = 'Continue'
$root = 'E:\压测\run'
$db = 'E:\压测\run\server\data\bench.db'
$profDir = "E:\压测\prof_$Tag"
Remove-Item $profDir -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force -Path $profDir | Out-Null

function Kill-Srv {
  Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
    Where-Object { $_.CommandLine -like '*server\index.js*' } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  for ($i = 0; $i -lt 30; $i++) {
    if (-not (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)) { break }
    Start-Sleep -Milliseconds 400
  }
  Start-Sleep -Milliseconds 400
}

Kill-Srv
Remove-Item $db, "$db-wal", "$db-shm" -Force -ErrorAction SilentlyContinue

$env:PORT = "$Port"; $env:DB = $db; $env:AUTO_EXIT = ''
$p = Start-Process -FilePath node -ArgumentList '-r', 'E:\压测\cpuprobe.js', 'server\index.js' `
  -WorkingDirectory $root -RedirectStandardOutput "E:\压测\boot_$Tag.log" `
  -RedirectStandardError "E:\压测\boot_$Tag.err" -PassThru
Start-Sleep -Seconds 8
if ($P -gt 0) {
  & node "E:\压测\bot.js" --n $P --mode idle --sec 4 --port $Port --prefix ("ghost" + $Tag) 2>&1 | Out-Null
  Start-Sleep -Seconds 8
}
Kill-Srv

$env:AUTO_EXIT = "$($Sec + 5)"
$p2 = Start-Process -FilePath node `
  -ArgumentList '--cpu-prof', "--cpu-prof-dir=$profDir", '-r', 'E:\压测\cpuprobe.js', 'server\index.js' `
  -WorkingDirectory $root -RedirectStandardOutput "E:\压测\boot_${Tag}2.log" `
  -RedirectStandardError "E:\压测\boot_${Tag}2.err" -PassThru
Start-Sleep -Seconds 7
Get-Content "E:\压测\boot_${Tag}2.err" -TotalCount 4 | Out-String | Write-Host
& node "E:\压测\bot.js" --n $N --mode idle --sec $Sec --port $Port --prefix ("live" + $Tag) 2>&1 | Select-String -Pattern '^\{'
Wait-Process -Id $p2.Id -Timeout 90 -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2
Get-ChildItem $profDir | ForEach-Object { "PROFILE " + $_.FullName + " " + [math]::Round($_.Length / 1MB, 2) + "MB" }