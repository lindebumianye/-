# 蛊仙传 · 换热更签名密钥（一次性；之后全部走热更）
#
# 背景：APK 里硬编码的 HOTFIX_PUB 只认配对的私钥。旧私钥在整机找不到，
#       只能换一对新密钥，并把新公钥打进安装包 → 需重装最后一次。
#
# 用法（仓库根目录）：
#   pwsh tools\换热更密钥.ps1 -Version v0.4.1 -VersionCode 25
#   pwsh tools\换热更密钥.ps1 -Version v0.4.1 -VersionCode 25 -Build   # 顺带出包
#
# 做了什么：
#   1) 生成 RSA-2048 密钥对；私钥只写 tools\hotfix_keys\private.pem（不进 assets、不进包）
#   2) 公钥写 runtime\tools\hotfix_keys\public.pem，并替换 MainActivity.HOTFIX_PUB（两份 java）
#   3) 版本号同步：gradle.properties、两份 BUILD_ID.json、所有 client.html 的版本戳
#   4) 重算两份 INTEGRITY.json
#   5) -Build 时调 打包APK.ps1 -Release

param(
  [string]$Version = 'v0.4.1',
  [int]$VersionCode = 25,
  [switch]$Build
)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

if (-not ($Version -match '^v\d+\.\d+\.\d+$')) { throw "版本格式不对：$Version" }

# ---------- 1) 生成密钥对 ----------
$KeyDir = Join-Path $Root 'tools\hotfix_keys'
New-Item -ItemType Directory -Force -Path $KeyDir | Out-Null
$Priv = Join-Path $KeyDir 'private.pem'
if (Test-Path $Priv) {
  Copy-Item $Priv "$Priv.bak.$(Get-Date -Format yyyyMMdd-HHmmss)" -Force
  Write-Host '[1/5] 已有私钥，已备份为 private.pem.bak.*'
}
$tmpJs = Join-Path $env:TEMP 'qm_keygen.js'
@'
const fs=require('fs'),c=require('crypto');
const [,,priv,pubb64]=process.argv;
const {privateKey,publicKey}=c.generateKeyPairSync('rsa',{modulusLength:2048});
fs.writeFileSync(priv, privateKey.export({type:'pkcs8',format:'pem'}));
const der=publicKey.export({type:'spki',format:'der'});
fs.writeFileSync(pubb64+'.pem','-----BEGIN PUBLIC KEY-----\n'+der.toString('base64').match(/.{1,64}/g).join('\n')+'\n-----END PUBLIC KEY-----\n');
fs.writeFileSync(pubb64+'.b64.txt', der.toString('base64'));
'@ | Out-File -FilePath $tmpJs -Encoding utf8
$pubPem = Join-Path $Root 'runtime\tools\hotfix_keys\public.pem'
New-Item -ItemType Directory -Force -Path (Split-Path $pubPem) | Out-Null
node $tmpJs $Priv $pubPem
$b64 = (Get-Content "$pubPem.b64.txt" -Raw).Trim()
Remove-Item "$pubPem.b64.txt", $tmpJs -Force
Write-Host "[1/5] 密钥对已生成：$Priv（$( (Get-Item $Priv).Length ) 字节，勿外传、勿进 assets）"

# ---------- 2) 替换 MainActivity.HOTFIX_PUB ----------
$javas = @(
  (Join-Path $Root 'app\src\main\java\com\tencent\qingmao\MainActivity.java'),
  (Join-Path $Root 'runtime\android\app\src\main\java\com\tencent\qingmao\MainActivity.java')
)
# 按 64 字符一段拼成 Java 字符串拼接
$chunks = @()
for ($i = 0; $i -lt $b64.Length; $i += 64) { $chunks += $b64.Substring($i, [Math]::Min(64, $b64.Length - $i)) }
$body = ($chunks | ForEach-Object { '        + "' + $_ + '"' }) -join "`n"
foreach ($j in $javas) {
  if (-not (Test-Path $j)) { Write-Warning "缺文件 $j"; continue }
  $t = Get-Content -LiteralPath $j -Raw
  $re = [regex]'(?s)(private static final String HOTFIX_PUB =\s*\n)(.*?)(\s*;)'
  if (-not $re.IsMatch($t)) { throw "没找到 HOTFIX_PUB 常量：$j" }
  $t = $re.Replace($t, { param($m) $m.Groups[1].Value + "        `"`"`n" + $body + $m.Groups[3].Value }, 1)
  Set-Content -LiteralPath $j -Value $t -Encoding UTF8 -NoNewline
}
Write-Host '[2/5] MainActivity.HOTFIX_PUB 已换成新公钥（2 份）'

# ---------- 3) 版本戳 ----------
$gp = Join-Path $Root 'gradle.properties'
$g = Get-Content -LiteralPath $gp -Raw
$g = [regex]::Replace($g, 'QM_APP_VERSION=.*', "QM_APP_VERSION=$Version")
$g = [regex]::Replace($g, 'QM_APP_VERSION_CODE=.*', "QM_APP_VERSION_CODE=$VersionCode")
Set-Content -LiteralPath $gp -Value $g -Encoding UTF8 -NoNewline

$patch = [int]($Version.Split('.')[2]); $baseV = 'v' + ($Version.Split('.')[0].Substring(1)) + '.' + $Version.Split('.')[1]
$bids = @((Join-Path $Root 'app\src\main\assets\BUILD_ID.json'), (Join-Path $Root 'runtime\android\app\src\main\assets\BUILD_ID.json'))
foreach ($b in $bids) {
  if (-not (Test-Path $b)) { continue }
  $d = Get-Content -LiteralPath $b -Raw | ConvertFrom-Json
  $d.build_id = $Version; $d.hotfix_version = $Version; $d.patch = $patch; $d.base = $baseV
  ($d | ConvertTo-Json -Depth 8) | Set-Content -LiteralPath $b -Encoding UTF8
}

$htmls = @('app\src\main\assets\client.html','runtime\android\app\src\main\assets\client.html','server\client.html','styles\base\client.html')
foreach ($h in $htmls) {
  $p = Join-Path $Root $h
  if (-not (Test-Path $p)) { continue }
  $t = Get-Content -LiteralPath $p -Raw
  $t = [regex]::Replace($t, "window\.QM_BUILD_ID='[^']+'", "window.QM_BUILD_ID='$Version'")
  $t = [regex]::Replace($t, "window\.QM_HOTFIX_VERSION='[^']+'", "window.QM_HOTFIX_VERSION='$Version'")
  Set-Content -LiteralPath $p -Value $t -Encoding UTF8 -NoNewline
}
Write-Host "[3/5] 版本戳已同步为 $Version / code $VersionCode"

# ---------- 4) INTEGRITY ----------
function Sha256Of($p) { (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLower() }
$intgPaths = @((Join-Path $Root 'app\src\main\assets\INTEGRITY.json'), (Join-Path $Root 'runtime\android\app\src\main\assets\INTEGRITY.json'))
foreach ($ip in $intgPaths) {
  if (-not (Test-Path $ip)) { continue }
  $d = Get-Content -LiteralPath $ip -Raw | ConvertFrom-Json
  $dir = Split-Path $ip
  foreach ($f in $d.files) {
    $target = Join-Path $dir $f.path
    if (Test-Path $target) { $f.sha256 = Sha256Of $target }
  }
  ($d | ConvertTo-Json -Depth 8) | Set-Content -LiteralPath $ip -Encoding UTF8
}
Write-Host '[4/5] INTEGRITY 已重算'

# ---------- 5) 出包 ----------
if ($Build) {
  Write-Host '[5/5] 开始出包…'
  & 'E:\AndroidBuild\打包APK.ps1' -Release
} else {
  Write-Host '[5/5] 未出包；确认无误后执行： E:\AndroidBuild\打包APK.ps1 -Release'
}
Write-Host ''
Write-Host '接着发热更： node tools\热更.js "说明"   → 同步 hotfix\ 到 /opt/qms/hotfix/'