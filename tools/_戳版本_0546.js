// 版本戳 v0.5.45 → v0.5.46（client 六份 / BUILD_ID 四份 / 契约正则与 patch）
const fs = require('fs');
const W = 'E:/安卓工程/';
const CLIENTS = ['server/client.html', 'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html', 'styles/base/client.html'];
let n = 0;
for (const f of CLIENTS) {
  const p = W + f;
  let s = fs.readFileSync(p, 'utf8');
  const before = s;
  s = s.split("window.QM_BUILD_ID='v0.5.45'").join("window.QM_BUILD_ID='v0.5.46'")
       .split("window.QM_HOTFIX_VERSION='v0.5.45'").join("window.QM_HOTFIX_VERSION='v0.5.46'");
  if (s !== before) { fs.writeFileSync(p, s, 'utf8'); n++; }
  console.log(f + ' ' + (s === before ? '未变' : '已戳') + ' ' + Buffer.byteLength(s, 'utf8'));
}
const B = JSON.parse(fs.readFileSync(W + 'BUILD_ID.json', 'utf8'));
B.build_id = 'v0.5.46'; B.hotfix_version = 'v0.5.46'; B.patch = 46;
B['版本提升记录'] = { 日期: '2026-12-15', 从: 'v0.5.45', 到: 'v0.5.46', 依据: '撤销投料转数硬闸门，改为「低转可自足」核查口径' };
B['说明'] = 'v0.5.46 修正 v0.5.45 的过严限制：①撤销「N 转蛊只能用 ≤N 转材料」硬闸门——高级材料允许炼低转蛊，不再因转数被拒；②保留 v0.5.45 补的 16 条低转底档料与 473 条材料总量，目标改为「低转蛊必须有本转及以下的可用配方」，而不是禁止高料；③复核：一转 61/61、二转 102/102、三转 160/160、四转 132/132、五转 156/156 可用蛊全部能靠 ≤ 本转材料炼出（合计 611/611），另用不限料口径复验 655/667 仍可炼；④舍利锁定不变，穷举 560 组 0 命中。';
const btxt = JSON.stringify(B, null, 2) + '\n';
fs.writeFileSync(W + 'BUILD_ID.json', btxt, 'utf8');
for (const f of ['app/src/main/assets/BUILD_ID.json', 'runtime/BUILD_ID.json', 'runtime/android/app/src/main/assets/BUILD_ID.json'])
  fs.writeFileSync(W + f, btxt, 'utf8');
let c = fs.readFileSync(W + '契约/check_contract.py', 'utf8');
const before = c.length;
c = c.split("window\\.QM_BUILD_ID='v0\\.5\\.45'").join("window\\.QM_BUILD_ID='v0\\.5\\.46'")
     .split("window\\.QM_HOTFIX_VERSION='v0\\.5\\.45'").join("window\\.QM_HOTFIX_VERSION='v0\\.5\\.46'")
     .split("v0.5.45").join('v0.5.46')
     .split('patch 45').join('patch 46')
     .split("_BIDR['patch']==45").join("_BIDR['patch']==46")
     .split("_BIDA['patch']==45").join("_BIDA['patch']==46");
fs.writeFileSync(W + '契约/check_contract.py', c, 'utf8');
console.log('client 戳了 ' + n + ' 份；BUILD_ID / 契约已同步 v0.5.46（契约长度 ' + before + '→' + c.length + '）');