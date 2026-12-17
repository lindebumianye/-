// 版本戳 v0.5.52 → v0.5.53（材料终检：百兽王眼珠补掉落 + 获取方式全量对齐）
const fs = require('fs');
const W = 'E:/安卓工程/';
const CLIENTS = ['server/client.html', 'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html', 'styles/base/client.html'];
let n = 0;
for (const f of CLIENTS) {
  const p = W + f;
  let s = fs.readFileSync(p, 'utf8');
  const before = s;
  s = s.split("window.QM_BUILD_ID='v0.5.52'").join("window.QM_BUILD_ID='v0.5.53'")
       .split("window.QM_HOTFIX_VERSION='v0.5.52'").join("window.QM_HOTFIX_VERSION='v0.5.53'");
  if (s !== before) { fs.writeFileSync(p, s, 'utf8'); n++; }
}
console.log('client 戳了 ' + n + ' 份');
const B = JSON.parse(fs.readFileSync(W + 'BUILD_ID.json', 'utf8'));
B.build_id = 'v0.5.53'; B.hotfix_version = 'v0.5.53'; B.patch = 53;
B['版本提升记录'] = { 日期: '2026-12-15', 从: 'v0.5.52', 到: 'v0.5.53', 依据: '材料终检：补 百兽王眼珠 掉落，获取方式表 517/517 对齐' };
B['说明'] = 'v0.5.53 材料终检：①全量核查 517 味材料，无死料、无「有用途无来源」、无六转以上残留、无配方引用缺名；②唯一缺口「百兽王眼珠」原本既不上架也无怪掉，现挂到 狮子岭·狮王·金鬃（首领 · 35%），27 种兽王眼全部可获得；③材料获取方式表补齐到 517/517（原缺 194 条多档变体），全部写清掉落点或购买点，无「未知」；④顺带清掉改名残留键「九目兽王珠」。';
const btxt = JSON.stringify(B, null, 2) + '\n';
fs.writeFileSync(W + 'BUILD_ID.json', btxt, 'utf8');
for (const f of ['app/src/main/assets/BUILD_ID.json', 'runtime/BUILD_ID.json', 'runtime/android/app/src/main/assets/BUILD_ID.json'])
  fs.writeFileSync(W + f, btxt, 'utf8');
let bl = fs.readFileSync(W + 'tools/_基线重算.js', 'utf8');
bl = bl.split("v0.5.52';window.QM_HOTFIX_VERSION='v0.5.52'").join("v0.5.53';window.QM_HOTFIX_VERSION='v0.5.53'");
fs.writeFileSync(W + 'tools/_基线重算.js', bl, 'utf8');
let c = fs.readFileSync(W + '契约/check_contract.py', 'utf8');
c = c.split("window\\.QM_BUILD_ID='v0\\.5\\.52'").join("window\\.QM_BUILD_ID='v0\\.5\\.53'")
     .split("window\\.QM_HOTFIX_VERSION='v0\\.5\\.52'").join("window\\.QM_HOTFIX_VERSION='v0\\.5\\.53'")
     .split('v0.5.52').join('v0.5.53')
     .split('patch 52').join('patch 53')
     .split("_BIDR['patch']==52").join("_BIDR['patch']==53")
     .split("_BIDA['patch']==52").join("_BIDA['patch']==53");
fs.writeFileSync(W + '契约/check_contract.py', c, 'utf8');
console.log('BUILD_ID / 基线脚本 / 契约 → v0.5.53');