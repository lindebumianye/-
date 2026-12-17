// 版本戳 v0.5.44 → v0.5.45（client 六份 / BUILD_ID 四份 / 契约正则与 patch）
const fs = require('fs');
const W = 'E:/安卓工程/';
const CLIENTS = ['server/client.html', 'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html', 'styles/base/client.html'];
let n = 0;
for (const f of CLIENTS) {
  const p = W + f;
  let s = fs.readFileSync(p, 'utf8');
  const before = s;
  s = s.split("window.QM_BUILD_ID='v0.5.44'").join("window.QM_BUILD_ID='v0.5.45'")
       .split("window.QM_HOTFIX_VERSION='v0.5.44'").join("window.QM_HOTFIX_VERSION='v0.5.45'");
  if (s !== before) { fs.writeFileSync(p, s, 'utf8'); n++; }
  console.log(f + ' ' + (s === before ? '未变' : '已戳') + ' ' + Buffer.byteLength(s, 'utf8'));
}
const B = JSON.parse(fs.readFileSync(W + 'BUILD_ID.json', 'utf8'));
B.build_id = 'v0.5.45'; B.hotfix_version = 'v0.5.45'; B.patch = 45;
B['版本提升记录'] = { 日期: '2026-12-15', 从: 'v0.5.44', 到: 'v0.5.45', 依据: '低转蛊转数上限 + 补低转底档料' };
B['说明'] = 'v0.5.45 转数门槛：①自由合炼新增硬闸门——N 转蛊只能用不高于 N 转的材料，投高转料直接判不可炼（蛊回炉不受此限），客户端预览与服务端同口径；②按新闸门补 16 条低转底档料（风羽（一转）、慧心叶（一转）、契信石（一转）、阵炼铁（一转/二转）、风钧砂（一转）等），材料 457→473；③限料复核：1~5 转可用蛊 611/611 全部能靠「不高于自身转数」的材料炼出，含舍利锁定与未实装共 45 只不支持。';
const btxt = JSON.stringify(B, null, 2) + '\n';
fs.writeFileSync(W + 'BUILD_ID.json', btxt, 'utf8');
for (const f of ['app/src/main/assets/BUILD_ID.json', 'runtime/BUILD_ID.json', 'runtime/android/app/src/main/assets/BUILD_ID.json'])
  fs.writeFileSync(W + f, btxt, 'utf8');
let c = fs.readFileSync(W + '契约/check_contract.py', 'utf8');
const before = c.length;
c = c.split("window\\.QM_BUILD_ID='v0\\.5\\.44'").join("window\\.QM_BUILD_ID='v0\\.5\\.45'")
     .split("window\\.QM_HOTFIX_VERSION='v0\\.5\\.44'").join("window\\.QM_HOTFIX_VERSION='v0\\.5\\.45'")
     .split("v0.5.44").join('v0.5.45')
     .split('patch 44').join('patch 45')
     .split("_BIDR['patch']==44").join("_BIDR['patch']==45")
     .split("_BIDA['patch']==44").join("_BIDA['patch']==45");
fs.writeFileSync(W + '契约/check_contract.py', c, 'utf8');
console.log('client 戳了 ' + n + ' 份；BUILD_ID / 契约已同步 v0.5.45（契约长度 ' + before + '→' + c.length + '）');