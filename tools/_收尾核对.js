const fs = require('fs');
const ROOT = 'E:/安卓工程';
const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const NAMES = ['白豕蛊', '黑豕蛊', '熊力蛊', '棕熊本力蛊', '十斤之力蛊', '一钧之力蛊', '十钧之力蛊'];

const bt = readJSON(ROOT + '/蛊虫战斗表.json');
console.log('战斗表 meta.统计.条目 = ' + (bt.meta && bt.meta.统计 && bt.meta.统计.条目) + ' | 实际 ' + Object.keys(bt['蛊虫']).length);
const cx = readJSON(ROOT + '/修订图鉴数据.json');
console.log('图鉴 数量 = ' + cx['数量'] + ' | 实际 ' + cx['蛊虫'].length);
const sl = readJSON(ROOT + '/修订蛊虫收录表.json');
const sla = Array.isArray(sl) ? sl : (sl['蛊虫'] || sl['条目'] || []);
console.log('收录表 条数 = ' + (Array.isArray(sla) ? sla.length : Object.keys(sla).length));

console.log('\n=== 这 7 条在其他数据文件里 ===');
for (const f of ['2r数据.json', '不可使用蛊虫表.json', '四至五转蛊虫表.json', '修订蛊虫收录表.json', '历练点怪物表.json']) {
  const p = ROOT + '/' + f;
  if (!fs.existsSync(p)) continue;
  const s = fs.readFileSync(p, 'utf8');
  const hit = NAMES.filter(n => s.includes('"' + n + '"'));
  console.log('  ' + f.padEnd(24) + (hit.length ? hit.join('、') : '—'));
}

console.log('\n=== 图鉴字段完整性 ===');
let noFx = 0, noZy = 0, noCd = 0;
for (const x of cx['蛊虫']) {
  if (!x['效果'] || !String(x['效果']).trim()) noFx++;
  if (x['真元'] == null) noZy++;
  if (x['冷却'] == null) noCd++;
}
console.log('  效果空 ' + noFx + ' | 真元缺 ' + noZy + ' | 冷却缺 ' + noCd);

console.log('\n=== 战斗表/图鉴 effects 对齐 ===');
const tool = require(ROOT + '/tools/_guReader.js');
const gu = tool.loadGu(ROOT + '/engine.js');
let mis = 0;
for (const x of cx['蛊虫']) {
  const e = gu[x['名称']]; if (!e) continue;
  const a = JSON.stringify(e.effects || []), b = JSON.stringify(x['effects'] || []);
  if (a !== b) { mis++; if (mis <= 5) console.log('  ✘ ' + x['名称']); }
}
console.log('  effects 不一致 ' + mis + ' 条（战斗表中有的条目）');