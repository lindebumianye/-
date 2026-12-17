const fs = require('fs');
const en = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const k = en.indexOf('GU_REFINE');
console.log('GU_REFINE 首次位置 ' + k);
for (const key of ['REFINE_RECIPES', 'GU_REFINE =', 'function refineOf', 'REFINE_LIST']) {
  const i = en.indexOf(key);
  if (i > 0) console.log('\n[' + key + '] 行 ' + en.slice(0, i).split('\n').length + '\n' + en.slice(i, i + 700));
}
// 取 REFINE_RECIPES 第一条样例
const i2 = en.indexOf('REFINE_RECIPES');
let gs = en.indexOf('{', en.indexOf('=', i2));
let d = 0, ge = -1;
for (let i = gs; i < en.length; i++) {
  const c = en[i];
  if (c === '"') { i++; while (i < en.length && !(en[i] === '"' && en[i - 1] !== '\\')) i++; continue; }
  if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { ge = i; break; } }
}
const R = JSON.parse(en.slice(gs, ge + 1));
const keys = Object.keys(R);
console.log('\n配方条数 ' + keys.length);
console.log('\n样例三条:');
for (const kk of keys.slice(0, 3)) console.log(' ' + kk + ' → ' + JSON.stringify(R[kk]));
console.log('\n含幡然/浪子的配方:');
for (const kk of keys) if (/幡然|浪子/.test(JSON.stringify(R[kk]))) console.log(' ' + kk + ' → ' + JSON.stringify(R[kk]));
// 前端有没有自由合炼
const ch = fs.readFileSync('E:/安卓工程/server/client.html', 'utf8');
console.log('\nclient.html 里 自由合炼 / 合炼 出现次数: ' + (ch.split('自由合炼').length - 1) + ' / ' + (ch.split('合炼').length - 1));
const ii = ch.indexOf('自由合炼');
if (ii > 0) console.log(ch.slice(Math.max(0, ii - 300), ii + 400));