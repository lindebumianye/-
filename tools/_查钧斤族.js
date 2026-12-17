const fs = require('fs');
const { loadGu } = require('E:/安卓工程/tools/_guReader.js');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const k = s.indexOf('GU_EQUIP = ');
const gs = s.indexOf('{', k + 11);
let d = 0, ge = -1;
for (let i = gs; i < s.length; i++) {
  const c = s[i];
  if (c === '"') { i++; while (i < s.length && !(s[i] === '"' && s[i - 1] !== '\\')) i++; continue; }
  if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { ge = i; break; } }
}
const EQ = JSON.parse(s.slice(gs, ge + 1));
const gu = loadGu('E:/安卓工程/engine.js');
for (const n of ['一钧之力蛊', '十斤之力蛊', '十钧之力蛊']) {
  console.log('\n【' + n + '】GU_EQUIP: ' + (EQ[n] ? JSON.stringify(EQ[n]) : '无'));
  console.log('  战斗表: ' + (gu[n] ? JSON.stringify({ 转: gu[n].转数, 真元: gu[n].真元, 冷却: gu[n].冷却, effects: gu[n].effects, 机制陈述: gu[n].机制陈述 }) : '无'));
}
const d2 = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''));
for (const n of ['一钧之力蛊', '十斤之力蛊', '十钧之力蛊']) {
  const x = d2['蛊虫'].find(i => i['名称'] === n);
  if (x) console.log('\n图鉴【' + n + '】' + x['转数'] + '转 效果: ' + x['效果'] + '\n  描述: ' + x['描述']);
}