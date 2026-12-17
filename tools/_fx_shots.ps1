# 第 16 批特效截图：逐只蛊定格某一帧（带重试）
$ErrorActionPreference = 'Stop'
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$root = "E:\安卓工程"
$out  = Join-Path $root "_fx_shots"
if (-not (Test-Path $out)) { New-Item -ItemType Directory $out | Out-Null }

$jobs = @(
  @{ n = 'water_040';  gu = '水箭蛊';       f = 40;  miss = 0 },
  @{ n = 'water_120';  gu = '水箭蛊';       f = 120; miss = 0 },
  @{ n = 'water_miss'; gu = '水箭蛊';       f = 140; miss = 1 },
  @{ n = 'ice_110';    gu = '冰锥蛊';       f = 110; miss = 0 },
  @{ n = 'fire_220';   gu = '吞火蛊';       f = 220; miss = 0 },
  @{ n = 'star_110';   gu = '星辉叠影蛊';   f = 110; miss = 0 },
  @{ n = 'bear_260';   gu = '熊力蛊';       f = 260; miss = 0 }
)

$i = 0
foreach ($j in $jobs) {
  $i++
  $u = "file:///" + ($root -replace '\\','/') + "/_fx%E9%A2%84%E8%A7%88.html?gu=" +
       [uri]::EscapeDataString($j.gu) + "&f=" + $j.f
  if ($j.miss -eq 1) { $u += "&miss=1" }
  $png = Join-Path $out ($j.n + ".png")
  if (Test-Path $png) { Remove-Item $png -Force }

  $try = 0
  while ($try -lt 3 -and -not (Test-Path $png)) {
    $try++
    $prof = "C:\Temp\edgefx_${i}_$try"
    & $edge --headless --disable-gpu --no-sandbox --user-data-dir="$prof" --hide-scrollbars `
      --run-all-compositor-stages-before-draw --window-size=700,520 `
      --virtual-time-budget=1200 --screenshot="$png" "$u" 2>&1 | Out-Null
    for ($w = 0; $w -lt 20 -and -not (Test-Path $png); $w++) { Start-Sleep -Milliseconds 150 }
  }
  if (Test-Path $png) { "OK   $($j.n)  try=$try  $((Get-Item $png).Length)" }
  else { "FAIL $($j.n)" }
}