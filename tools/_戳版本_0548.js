// 版本戳 v0.5.47 → v0.5.48（client 六份 / BUILD_ID 四份 / 契约正则与 patch）
const fs = require('fs');
const W = 'E:/安卓工程/';
const CLIENTS = ['server/client.html', 'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html', 'styles/base/client.html'];
let n = 0;
for (const f of CLIENTS) {
  const p = W + f;
  let s = fs.readFileSync(p, 'utf8');
  const before = s;
  s = s.split("window.QM_BUILD_ID='v0.5.47'").join("window.QM_BUILD_ID='v0.5.48'")
       .split("window.QM_HOTFIX_VERSION='v0.5.47'").join("window.QM_HOTFIX_VERSION='v0.5.48'");
  if (s !== before) { fs.writeFileSync(p, s, 'utf8'); n++; }
  console.log(f + ' ' + (s === before ? '未变' : '已戳') + ' ' + Buffer.byteLength(s, 'utf8'));
}
const B = JSON.parse(fs.readFileSync(W + 'BUILD_ID.json', 'utf8'));
B.build_id = 'v0.5.48'; B.hotfix_version = 'v0.5.48'; B.patch = 48;
B['版本提升记录'] = { 日期: '2026-12-15', 从: 'v0.5.47', 到: 'v0.5.48', 依据: '首领兽王眼体系 + 九眼酒虫改类别投料 + 材料名录' };
B['说明'] = 'v0.5.48 兽王眼体系：①25 个首领各出一只专属「XX兽王眼」材料，转数跟着首领转数走（一转 5 只／二转 13 只／三转 5 只／四转 2 只）；狼王眼、百兽王眼珠一并纳入兽王眼口径，共 27 只；②兽王眼只走首领掉落（35%），一律不上架，行商也不刷；③九眼酒虫固定配方 HL003 由「九目兽王珠」改为「任意九颗兽王眼」，服务端 refineDecision 新增输入类别判定，客户端用 QM 块包裹同名函数保证口径一致；④删除九目兽王珠（客户端 QM_MAT_DEL 抹除）；⑤材料 473→497 条（+25 眼 -1 旧珠）；⑥新增 材料名录.json / 材料名录.md，逐条标 原著/自拟 与依据。';
const btxt = JSON.stringify(B, null, 2) + '\n';
fs.writeFileSync(W + 'BUILD_ID.json', btxt, 'utf8');
for (const f of ['app/src/main/assets/BUILD_ID.json', 'runtime/BUILD_ID.json', 'runtime/android/app/src/main/assets/BUILD_ID.json'])
  fs.writeFileSync(W + f, btxt, 'utf8');
let c = fs.readFileSync(W + '契约/check_contract.py', 'utf8');
const before = c.length;
c = c.split("window\\.QM_BUILD_ID='v0\\.5\\.47'").join("window\\.QM_BUILD_ID='v0\\.5\\.48'")
     .split("window\\.QM_HOTFIX_VERSION='v0\\.5\\.47'").join("window\\.QM_HOTFIX_VERSION='v0\\.5\\.48'")
     .split("v0.5.47").join('v0.5.48')
     .split('patch 47').join('patch 48')
     .split("_BIDR['patch']==47").join("_BIDR['patch']==48")
     .split("_BIDA['patch']==47").join("_BIDA['patch']==48");
fs.writeFileSync(W + '契约/check_contract.py', c, 'utf8');
console.log('client 戳了 ' + n + ' 份；BUILD_ID / 契约已同步 v0.5.48（契约长度 ' + before + '→' + c.length + '）');