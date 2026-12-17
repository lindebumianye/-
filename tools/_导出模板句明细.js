const fs = require('fs');
const { loadGu } = require('E:/安卓工程/tools/_guReader.js');
const gu = loadGu('E:/安卓工程/engine.js');
const doc = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''));
const cx = {}; doc['蛊虫'].forEach(x => cx[x['名称']] = x);
const TPL = /^(对敌方(单体|全体)?造成|造成)\s*[\d,]+\s*点伤害/;

const rows = [];
for (const nm in gu) {
  const g = gu[nm]; if (!g || typeof g !== 'object') continue;
  const c = cx[nm]; if (!c) continue;
  if (!TPL.test(String(c['机制陈述'] || ''))) continue;
  rows.push({ nm, z: g['转数'], zy: g['真元'], cd: g['冷却'], cs: g['持续'],
    p: c['流派'], fx: (g.effects || []).map(e => e.type + (e.stat ? ':' + e.stat + (e.delta > 0 ? '+' : '') + e.delta : '') + (e.value != null ? ':' + e.value : '')).join(' '),
    d: String(c['机制陈述'] || '').slice(0, 56) });
}
rows.sort((a, b) => a.p.localeCompare(b.p, 'zh') || a.z - b.z);
for (const r of rows) {
  console.log(r.p.padEnd(7) + r.nm.padEnd(9) + r.z + '转 zy=' + String(r.zy).padStart(6) + ' cd=' + String(r.cd).padStart(2) + ' cs=' + String(r.cs).padStart(4) + ' | ' + r.fx.padEnd(40) + ' | ' + r.d);
}
console.log('\n共 ' + rows.length + ' 条');