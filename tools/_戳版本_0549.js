// 版本戳 v0.5.48 → v0.5.49
const fs = require('fs');
const W = 'E:/安卓工程/';
const CLIENTS = ['server/client.html', 'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html', 'styles/base/client.html'];
let n = 0;
for (const f of CLIENTS) {
  const p = W + f;
  let s = fs.readFileSync(p, 'utf8');
  const before = s;
  s = s.split("window.QM_BUILD_ID='v0.5.48'").join("window.QM_BUILD_ID='v0.5.49'")
       .split("window.QM_HOTFIX_VERSION='v0.5.48'").join("window.QM_HOTFIX_VERSION='v0.5.49'");
  if (s !== before) { fs.writeFileSync(p, s, 'utf8'); n++; }
  console.log(f + ' ' + (s === before ? '未变' : '已戳') + ' ' + Buffer.byteLength(s, 'utf8'));
}
const B = JSON.parse(fs.readFileSync(W + 'BUILD_ID.json', 'utf8'));
B.build_id = 'v0.5.49'; B.hotfix_version = 'v0.5.49'; B.patch = 49;
B['版本提升记录'] = { 日期: '2026-12-15', 从: 'v0.5.48', 到: 'v0.5.49', 依据: '兽王眼带流派 + 固定配方基数契合 + 直撞蛊/横冲直撞' };
B['说明'] = 'v0.5.49 固定配方体系：①27 只兽王眼从「通用」改成单流派元素（蜂王眼毒、玄水蟒王眼水、雷冠兽王眼雷…），转数照旧跟首领；②新增固定配方「基数契合」档——配方挂了 基数校验 就把投料六维与目标蛊比对，精配(≥0.85)走基准成功率、0.70~0.85 原值、<0.70 打六折，服务端与客户端同一口径；③16 条原著链的目标蛊六维按投料重定档，成功率 1~2 转 95% / 3 转 93% / 4 转 91% / 5 转 90%（酒虫→四味→七香、血月、月痕/月旋/月影、火炉五步、金杯银盏、水迹浪迹、石皮钢皮、星蛊）；④九眼酒虫固定 90%，其余未对齐的配方暂不动；⑤新建 直撞蛊（三转·力道，图鉴+原型），校正 横冲蛊 原型 4→3 转，新增 HL145 横冲蛊＋直撞蛊＋狼筋＋猿王臂骨＋龙爪 → 横冲直撞蛊（匹配 0.913，91%）。';
const btxt = JSON.stringify(B, null, 2) + '\n';
fs.writeFileSync(W + 'BUILD_ID.json', btxt, 'utf8');
for (const f of ['app/src/main/assets/BUILD_ID.json', 'runtime/BUILD_ID.json', 'runtime/android/app/src/main/assets/BUILD_ID.json'])
  fs.writeFileSync(W + f, btxt, 'utf8');
let c = fs.readFileSync(W + '契约/check_contract.py', 'utf8');
const before = c.length;
c = c.split("window\\.QM_BUILD_ID='v0\\.5\\.48'").join("window\\.QM_BUILD_ID='v0\\.5\\.49'")
     .split("window\\.QM_HOTFIX_VERSION='v0\\.5\\.48'").join("window\\.QM_HOTFIX_VERSION='v0\\.5\\.49'")
     .split("v0.5.48").join('v0.5.49')
     .split('patch 48').join('patch 49')
     .split("_BIDR['patch']==48").join("_BIDR['patch']==49")
     .split("_BIDA['patch']==48").join("_BIDA['patch']==49");
fs.writeFileSync(W + '契约/check_contract.py', c, 'utf8');
console.log('client 戳了 ' + n + ' 份；BUILD_ID / 契约已同步 v0.5.49（契约长度 ' + before + '→' + c.length + '）');