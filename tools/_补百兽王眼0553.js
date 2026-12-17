// v0.5.53：百兽王眼珠补掉落（唯一无来源材料）+ 获取方式表补全
const fs = require('fs');
const W = 'E:/安卓工程/';
/* ① 历练点：狮子岭·狮王·金鬃 掉落 百兽王眼珠 */
const DP = W + '历练点怪物表.json';
const D = JSON.parse(fs.readFileSync(DP, 'utf8'));
let ok = 0;
for (const p of D['历练点']) {
  if (p['名称'] === '狮子岭' && p['首领'] && p['首领']['名称'] === '狮王·金鬃') {
    if (!p['首领']['掉落'].includes('百兽王眼珠')) { p['首领']['掉落'].push('百兽王眼珠'); ok++; }
    console.log('狮子岭首领掉落 → ' + p['首领']['掉落'].join('、'));
  }
}
if (!ok) console.log('⚠ 狮子岭未改到');
fs.writeFileSync(DP, JSON.stringify(D, null, 1), 'utf8');

/* ② 材料总表：百兽王眼珠 获取文案 */
const MP = W + '材料总表.json';
const M = JSON.parse(fs.readFileSync(MP, 'utf8'));
const eye = M['材料']['百兽王眼珠'];
eye['来源'] = ['狮子岭·狮王·金鬃（首领）'];
eye['获取文案'] = '【三转·精】掉落：狮子岭·狮王·金鬃（首领 · 35%）；购买：无（首领专属，不上架）';
eye['旧来源文案'] = eye['获取文案'];
fs.writeFileSync(MP, JSON.stringify(M, null, 1), 'utf8');

/* ③ 材料获取方式：全量对齐总表，去除空/未知 */
const HP = W + '材料获取方式.json';
const H = JSON.parse(fs.readFileSync(HP, 'utf8'));
let filled = 0, fixed = 0;
for (const n of Object.keys(M['材料'])) {
  const txt = M['材料'][n]['获取文案'] || '';
  if (!txt) continue;
  if (!H['获取方式'][n]) { filled++; }
  else if (H['获取方式'][n] !== txt) { fixed++; }
  H['获取方式'][n] = txt;
}
fs.writeFileSync(HP, JSON.stringify(H, null, 1), 'utf8');
console.log('获取方式 新增 ' + filled + ' / 修正 ' + fixed + ' / 总 ' + Object.keys(H['获取方式']).length);