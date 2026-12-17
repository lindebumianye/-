// 版本戳 v0.5.43 → v0.5.44（client 六份 / BUILD_ID 四份 / 契约正则与 patch）
const fs = require('fs');
const W = 'E:/安卓工程/';
const CLIENTS = ['server/client.html', 'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html', 'styles/base/client.html'];
let n = 0;
for (const f of CLIENTS) {
  const p = W + f;
  let s = fs.readFileSync(p, 'utf8');
  const before = s;
  s = s.split("window.QM_BUILD_ID='v0.5.43'").join("window.QM_BUILD_ID='v0.5.44'")
       .split("window.QM_HOTFIX_VERSION='v0.5.43'").join("window.QM_HOTFIX_VERSION='v0.5.44'");
  if (s !== before) { fs.writeFileSync(p, s, 'utf8'); n++; }
  console.log(f + ' ' + (s === before ? '未变' : '已戳') + ' ' + Buffer.byteLength(s, 'utf8'));
}
const B = JSON.parse(fs.readFileSync(W + 'BUILD_ID.json', 'utf8'));
B.build_id = 'v0.5.44'; B.hotfix_version = 'v0.5.44'; B.patch = 44;
B['版本提升记录'] = { 日期: '2026-12-15', 从: 'v0.5.43', 到: 'v0.5.44', 依据: '按需补档 + 补录原型 + 可炼性回归' };
B['说明'] = 'v0.5.44 自由合炼可达性：①按「元素×转数」缺口补 83 条同源档位材料（哪个流派哪一转缺料就补哪条，只补缺口不铺满），材料 374→457；②给 34 只「已实装却没有原型」的蛊补录自由合炼原型（书虫、纸鹤、幡然、浪子、驭兽/奴隶全线等），原型 634→668；③出 1~5 转可炼率 649/656 = 98.9%，仅剩舍利 2 只（锁定）、未实装 4 只、重复条目 1 只不受支持；④核查脚本改按「每个必需元素取最强档位料 + 数值最贴近料」组候选，不再误判高转料炼不出。';
const btxt = JSON.stringify(B, null, 2) + '\n';
fs.writeFileSync(W + 'BUILD_ID.json', btxt, 'utf8');
for (const f of ['app/src/main/assets/BUILD_ID.json', 'runtime/BUILD_ID.json', 'runtime/android/app/src/main/assets/BUILD_ID.json'])
  fs.writeFileSync(W + f, btxt, 'utf8');
let c = fs.readFileSync(W + '契约/check_contract.py', 'utf8');
const before = c;
c = c.split("window\\.QM_BUILD_ID='v0\\.5\\.43'").join("window\\.QM_BUILD_ID='v0\\.5\\.44'")
     .split("v0.5.43").join('v0.5.44')
     .split('patch 43').join('patch 44')
     .split("_BIDR['patch']==43").join("_BIDR['patch']==44");
fs.writeFileSync(W + '契约/check_contract.py', c, 'utf8');
console.log('client 戳了 ' + n + ' 份；BUILD_ID / 契约已同步 v0.5.44（契约改动 ' + (c.length - before.length) + ' 字节差）');