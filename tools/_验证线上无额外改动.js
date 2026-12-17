// 验证：本地剥建筑块 + 剥 TQM_TIER_LABEL + 版本戳替回 v0.5.39 后，是否与线上逐字节相同
const fs = require('fs');
const rd = p => fs.readFileSync(p, 'utf8');
let local = rd('E:/安卓工程/server/client.html');
const remote = rd('E:/安卓工程/.probe_v0541/client.remote.html');
local = local
  .replace(/\/\* =+ QM_BUILDING_CSS_BEGIN =+ \*\/[\s\S]*?\/\* =+ QM_BUILDING_CSS_END =+ \*\//, '')
  .replace(/\/\* =+ QM_BUILDING_JS_BEGIN =+ \*\/[\s\S]*?\/\* =+ QM_BUILDING_JS_END =+ \*\//, '');
local = local.replace(/\/\* === QM_TIER_LABEL_BEGIN === \*\/[\s\S]*?\/\* === QM_TIER_LABEL_END === \*\//, '');
local = local.split("window.QM_BUILD_ID='v0.5.42';window.QM_HOTFIX_VERSION='v0.5.42';")
  .join("window.QM_BUILD_ID='v0.5.39';window.QM_HOTFIX_VERSION='v0.5.39';");
console.log('处理后长度 ' + local.length + ' / 线上 ' + remote.length + ' / 差 ' + (local.length - remote.length));
if (local === remote) { console.log('✓ 完全一致：线上除版本戳外没有任何我们缺失的改动'); }
else {
  let i = 0;
  while (i < Math.min(local.length, remote.length) && local[i] === remote[i]) i++;
  console.log('✗ 首个差异 ' + i);
  console.log('本地：' + JSON.stringify(local.slice(Math.max(0, i - 100), i + 140)));
  console.log('线上：' + JSON.stringify(remote.slice(Math.max(0, i - 100), i + 140)));
}