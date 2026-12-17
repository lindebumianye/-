// 版本戳 v0.5.49 → v0.5.50
const fs = require('fs');
const W = 'E:/安卓工程/';
const CLIENTS = ['server/client.html', 'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html', 'styles/base/client.html'];
let n = 0;
for (const f of CLIENTS) {
  const p = W + f;
  let s = fs.readFileSync(p, 'utf8');
  const before = s;
  s = s.split("window.QM_BUILD_ID='v0.5.49'").join("window.QM_BUILD_ID='v0.5.50'")
       .split("window.QM_HOTFIX_VERSION='v0.5.49'").join("window.QM_HOTFIX_VERSION='v0.5.50'");
  if (s !== before) { fs.writeFileSync(p, s, 'utf8'); n++; }
  console.log(f + ' ' + (s === before ? '未变' : '已戳') + ' ' + Buffer.byteLength(s, 'utf8'));
}
const B = JSON.parse(fs.readFileSync(W + 'BUILD_ID.json', 'utf8'));
B.build_id = 'v0.5.50'; B.hotfix_version = 'v0.5.50'; B.patch = 50;
B['版本提升记录'] = { 日期: '2026-12-15', 从: 'v0.5.49', 到: 'v0.5.50', 依据: '固定配方全面补齐：输入串规整 + 元素调料 + 六维定档' };
B['说明'] = 'v0.5.50 固定配方补齐：①145 条配方的输入材料从「月兰花粉＋月魄砂」这类整串文本拆成独立材料名，此前 103 条配方因为名字对不上库存永远炼不了；②97 条 T≤5 配方补上元素调料并把目标蛊六维按投料定档，匹配全部 ≥0.85、成功率 95/95/93/91/90；③新增 柳石黄／幽影牙／天然元泉／人窍 四味材料（含首领掉落与城内常驻），补 饭袋草蛊 原型；④九眼酒虫因玉盘只有 8 格，改为「七香酒虫＋任意七颗兽王眼」＝8 份；⑤42 条配方名去掉与实际转数不符的「Tn·」前缀；⑥原型转数按图鉴校正 8 条（棕熊本力蛊回到 2 转）。';
const btxt = JSON.stringify(B, null, 2) + '\n';
fs.writeFileSync(W + 'BUILD_ID.json', btxt, 'utf8');
for (const f of ['app/src/main/assets/BUILD_ID.json', 'runtime/BUILD_ID.json', 'runtime/android/app/src/main/assets/BUILD_ID.json'])
  fs.writeFileSync(W + f, btxt, 'utf8');
let c = fs.readFileSync(W + '契约/check_contract.py', 'utf8');
const before = c.length;
c = c.split("window\\.QM_BUILD_ID='v0\\.5\\.49'").join("window\\.QM_BUILD_ID='v0\\.5\\.50'")
     .split("window\\.QM_HOTFIX_VERSION='v0\\.5\\.49'").join("window\\.QM_HOTFIX_VERSION='v0\\.5\\.50'")
     .split('v0.5.49').join('v0.5.50')
     .split('patch 49').join('patch 50')
     .split("_BIDR['patch']==49").join("_BIDR['patch']==50")
     .split("_BIDA['patch']==49").join("_BIDA['patch']==50");
fs.writeFileSync(W + '契约/check_contract.py', c, 'utf8');
console.log('client 戳了 ' + n + ' 份；BUILD_ID / 契约已同步 v0.5.50（契约长度 ' + before + '→' + c.length + '）');