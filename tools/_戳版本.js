// 通用版本戳：node tools\_戳版本.js v0.5.54 说明文字
const fs = require('fs');
const W = 'E:/安卓工程/';
const VER = process.argv[2];
const NOTE = process.argv[3] || '';
const OLD = 'v0.5.53';
const PATCH = Number(VER.split('.')[2]);
const CLIENTS = ['server/client.html', 'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html', 'styles/base/client.html'];
let n = 0;
for (const f of CLIENTS) {
  const p = W + f;
  let s = fs.readFileSync(p, 'utf8');
  const before = s;
  s = s.split("window.QM_BUILD_ID='" + OLD + "'").join("window.QM_BUILD_ID='" + VER + "'")
       .split("window.QM_HOTFIX_VERSION='" + OLD + "'").join("window.QM_HOTFIX_VERSION='" + VER + "'");
  if (s !== before) { fs.writeFileSync(p, s, 'utf8'); n++; }
}
const B = JSON.parse(fs.readFileSync(W + 'BUILD_ID.json', 'utf8'));
B.build_id = VER; B.hotfix_version = VER; B.patch = PATCH;
B['版本提升记录'] = { 日期: '2026-12-15', 从: OLD, 到: VER, 依据: NOTE };
B['说明'] = VER + ' ' + NOTE;
const btxt = JSON.stringify(B, null, 2) + '\n';
fs.writeFileSync(W + 'BUILD_ID.json', btxt, 'utf8');
for (const f of ['app/src/main/assets/BUILD_ID.json', 'runtime/BUILD_ID.json', 'runtime/android/app/src/main/assets/BUILD_ID.json'])
  fs.writeFileSync(W + f, btxt, 'utf8');
let bl = fs.readFileSync(W + 'tools/_基线重算.js', 'utf8');
bl = bl.split(OLD + "';window.QM_HOTFIX_VERSION='" + OLD + "'").join(VER + "';window.QM_HOTFIX_VERSION='" + VER + "'");
fs.writeFileSync(W + 'tools/_基线重算.js', bl, 'utf8');
let c = fs.readFileSync(W + '契约/check_contract.py', 'utf8');
c = c.split("window\\.QM_BUILD_ID='" + OLD + "'").join("window\\.QM_BUILD_ID='" + VER + "'")
     .split("window\\.QM_HOTFIX_VERSION='" + OLD + "'").join("window\\.QM_HOTFIX_VERSION='" + VER + "'")
     .split(OLD).join(VER)
     .split('patch ' + (PATCH - 1)).join('patch ' + PATCH)
     .split("_BIDR['patch']==" + (PATCH - 1)).join("_BIDR['patch']==" + PATCH)
     .split("_BIDA['patch']==" + (PATCH - 1)).join("_BIDA['patch']==" + PATCH);
fs.writeFileSync(W + '契约/check_contract.py', c, 'utf8');
console.log('client 戳 ' + n + ' 份；BUILD_ID/基线/契约 → ' + VER);