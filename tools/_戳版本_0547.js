// 版本戳 v0.5.46 → v0.5.47（client 六份 / BUILD_ID 四份 / 契约正则与 patch）
const fs = require('fs');
const W = 'E:/安卓工程/';
const CLIENTS = ['server/client.html', 'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html', 'styles/base/client.html'];
let n = 0;
for (const f of CLIENTS) {
  const p = W + f;
  let s = fs.readFileSync(p, 'utf8');
  const before = s;
  s = s.split("window.QM_BUILD_ID='v0.5.46'").join("window.QM_BUILD_ID='v0.5.47'")
       .split("window.QM_HOTFIX_VERSION='v0.5.46'").join("window.QM_HOTFIX_VERSION='v0.5.47'");
  if (s !== before) { fs.writeFileSync(p, s, 'utf8'); n++; }
  console.log(f + ' ' + (s === before ? '未变' : '已戳') + ' ' + Buffer.byteLength(s, 'utf8'));
}
const B = JSON.parse(fs.readFileSync(W + 'BUILD_ID.json', 'utf8'));
B.build_id = 'v0.5.47'; B.hotfix_version = 'v0.5.47'; B.patch = 47;
B['版本提升记录'] = { 日期: '2026-12-15', 从: 'v0.5.46', 到: 'v0.5.47', 依据: '材料命名清理 + 酒类提档 + 原著向补料' };
B['说明'] = 'v0.5.47 材料表清理：①删除非材料命名——赌石系 5 条（赌石摊道具，不占材料位）、白骨山传承材料、花酒传承、花酿酒方；②「类材料/蛊材」改名——血瑰类材料→血瑰、黑鬃类材料→黑鬃、音道蛊材（1~4转）→音魄砂、七种香料→七味香粉、九种百兽王眼珠→九目兽王珠；③酒类提档——三皇五帝酒 1→3 转、酸甜苦辣四味美酒 1→2 转（其（二转）档改名（三转）并定 3 转）；④原著向补 8 条——熊胆、狼牙、蟾酥、鹿茸、人参、灵芝、虎骨、雷击木；⑤被删条目的掉落与固定配方改挂到 白骨精华／醉仙酿／陈年佳酿，材料 473 条不变（删 13 改名 8 补 8）；⑥复核：本转可炼 611/611，不限料 655/667，舍利锁定 0 命中。';
const btxt = JSON.stringify(B, null, 2) + '\n';
fs.writeFileSync(W + 'BUILD_ID.json', btxt, 'utf8');
for (const f of ['app/src/main/assets/BUILD_ID.json', 'runtime/BUILD_ID.json', 'runtime/android/app/src/main/assets/BUILD_ID.json'])
  fs.writeFileSync(W + f, btxt, 'utf8');
let c = fs.readFileSync(W + '契约/check_contract.py', 'utf8');
const before = c.length;
c = c.split("window\\.QM_BUILD_ID='v0\\.5\\.46'").join("window\\.QM_BUILD_ID='v0\\.5\\.47'")
     .split("window\\.QM_HOTFIX_VERSION='v0\\.5\\.46'").join("window\\.QM_HOTFIX_VERSION='v0\\.5\\.47'")
     .split("v0.5.46").join('v0.5.47')
     .split('patch 46').join('patch 47')
     .split("_BIDR['patch']==46").join("_BIDR['patch']==47")
     .split("_BIDA['patch']==46").join("_BIDA['patch']==47");
fs.writeFileSync(W + '契约/check_contract.py', c, 'utf8');
console.log('client 戳了 ' + n + ' 份；BUILD_ID / 契约已同步 v0.5.47（契约长度 ' + before + '→' + c.length + '）');