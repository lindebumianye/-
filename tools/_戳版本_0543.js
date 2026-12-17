// 版本戳 v0.5.42 → v0.5.43（client 六份 / BUILD_ID 四份 / 契约）
const fs = require('fs');
const W = 'E:/安卓工程/';
const CLIENTS = ['server/client.html', 'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html', 'styles/base/client.html'];
let n = 0;
for (const f of CLIENTS) {
  const p = W + f;
  let s = fs.readFileSync(p, 'utf8');
  const before = s;
  s = s.split("window.QM_BUILD_ID='v0.5.42'").join("window.QM_BUILD_ID='v0.5.43'")
       .split("window.QM_HOTFIX_VERSION='v0.5.42'").join("window.QM_HOTFIX_VERSION='v0.5.43'");
  if (s !== before) { fs.writeFileSync(p, s, 'utf8'); n++; }
  console.log(f + ' ' + (s === before ? '未变' : '已戳') + ' ' + Buffer.byteLength(s, 'utf8'));
}
const B = JSON.parse(fs.readFileSync(W + 'BUILD_ID.json', 'utf8'));
B.build_id = 'v0.5.43'; B.hotfix_version = 'v0.5.43'; B.patch = 43;
B['版本提升记录'] = { 日期: '2026-12-15', 从: 'v0.5.42', 到: 'v0.5.43', 依据: '材料多档 + 获取途径 + 商铺法则' };
B['说明'] = 'v0.5.43 材料体系补完：①月兰花瓣/玉石改回一转；②40 种常见材料派生「（二转）/（三转）」同源档，共 59 条新材料，转数越高基数越高；③374 条材料全部写明掉落点与购买点，取消「未知/占位」；④寨铺常驻全部 1~3 转材料，城内材料铺常驻 1~5 转，4~5 转另由行商随机刷新；⑤进货面板改为按需拉取货单（不再每帧下发 300+ 条）。';
const btxt = JSON.stringify(B, null, 2) + '\n';
fs.writeFileSync(W + 'BUILD_ID.json', btxt, 'utf8');
for (const f of ['app/src/main/assets/BUILD_ID.json', 'runtime/BUILD_ID.json', 'runtime/android/app/src/main/assets/BUILD_ID.json'])
  fs.writeFileSync(W + f, btxt, 'utf8');
let c = fs.readFileSync(W + '契约/check_contract.py', 'utf8');
c = c.split('v0.5.42').join('v0.5.43').split("patch 42").join('patch 43');
fs.writeFileSync(W + '契约/check_contract.py', c, 'utf8');
console.log('client 戳了 ' + n + ' 份；BUILD_ID / 契约已同步 v0.5.43');