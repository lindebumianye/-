const fs = require('fs');
const e = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
let idx = 0, k = 0;
while ((idx = e.indexOf('酸甜苦辣四味美酒', idx)) >= 0) {
  k++;
  const line = e.slice(0, idx).split('\n').length;
  console.log(`\n[engine] #${k} 行${line} 前:` + e.slice(Math.max(0, idx - 140), idx) + ' ‖后:' + e.slice(idx, idx + 160));
  idx += 3;
}
// 检查 engine 中 MAT_SOURCES 是否包含四种独立美酒
const line30600 = e.split('\n')[30599];
for (const n of ['酸味美酒', '甜味美酒', '苦味美酒', '辣味美酒', '浊酒', '瀑心水珠', '狮王心']) {
  const i = line30600.indexOf('"' + n + '":');
  console.log('MAT_SOURCES', n, i >= 0 ? line30600.slice(i, i + 160) : '无');
}
// MAT_DROPS 行中 四味美酒 上下文 & 浊酒等
const line30476 = e.split('\n')[30475];
{
  const i = line30476.indexOf('酸甜苦辣四味美酒');
  console.log('\nMAT_DROPS 开头 200:', line30476.slice(0, 200));
  console.log('MAT_DROPS 四味美酒 idx', i, i >= 0 ? line30476.slice(Math.max(0, i - 500), i + 500) : '');
}
// 检查 runtime 旧副本是否还带 人窍/三皇五帝酒
for (const f of ['runtime/server/自创蛊_运行时.json', 'runtime/client.html', 'runtime/engine.js', 'styles/dark/client.html', 'styles/square/client.html']) {
  try {
    const s = fs.readFileSync('E:/安卓工程/' + f, 'utf8');
    console.log(f, '人窍:', s.includes('人窍'), '三皇五帝酒:', s.includes('三皇五帝酒'), '酸甜苦辣四味美酒:', s.includes('酸甜苦辣四味美酒'));
  } catch (err) { console.log(f, '读取失败'); }
}
// 材料获取方式 & 新增材料掉落明细 & 材料名录 条目
for (const f of ['材料获取方式.json', '新增材料掉落明细.json']) {
  const j = JSON.parse(fs.readFileSync('E:/安卓工程/' + f, 'utf8').replace(/^\uFEFF/, ''));
  const s = JSON.stringify(j);
  console.log('\n==', f, 'keys', Object.keys(j).slice(0, 8), '含四味美酒次数', s.split('酸甜苦辣四味美酒').length - 1);
  for (const [kk, vv] of Object.entries(j)) {
    if (JSON.stringify(vv).includes('酸甜苦辣四味美酒')) console.log('  顶层键', kk, ':', JSON.stringify(vv).slice(0, 600));
  }
}
const ml = JSON.parse(fs.readFileSync('E:/安卓工程/材料名录.json', 'utf8').replace(/^\uFEFF/, ''));
console.log('\n== 材料名录 keys', Object.keys(ml), Array.isArray(ml) ? ml.length : '');
const mls = JSON.stringify(ml);
console.log('条含四味美酒数目待查');
if (Array.isArray(ml)) console.log(ml.filter(x => JSON.stringify(x).includes('酸甜苦辣四味美酒')).map(x => JSON.stringify(x)).join('\n'));
else for (const [kk, vv] of Object.entries(ml)) { if (JSON.stringify(vv).includes('酸甜苦辣四味美酒')) console.log(kk, JSON.stringify(vv).slice(0, 900)); }
const hc = JSON.parse(fs.readFileSync('E:/安卓工程/合炼配方表.json', 'utf8').replace(/^\uFEFF/, ''));
console.log('\n== 合炼配方表 typeof', Array.isArray(hc) ? 'array' + hc.length : Object.keys(hc).slice(0, 10));
for (const [kk, vv] of Object.entries(hc)) { if (JSON.stringify(vv).includes('酸甜苦辣四味美酒')) { if (Array.isArray(vv)) vv.forEach((x, i) => { if (JSON.stringify(x).includes('酸甜苦辣四味美酒')) console.log(kk + '[' + i + ']', JSON.stringify(x).slice(0, 800)); }); else console.log(kk, JSON.stringify(vv).slice(0, 800)); } }