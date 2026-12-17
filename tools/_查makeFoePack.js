const fs = require('fs');
const sv = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');
const en = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const i = sv.indexOf('function makeFoePack');
console.log('=== makeFoePack ===');
console.log(i > 0 ? sv.slice(i, i + 1800) : '（无）');
console.log('\n=== 调用 makeEnemy 的地方 ===');
let j = -1, n = 0;
while ((j = sv.indexOf('makeEnemy(', j + 1)) >= 0 && n < 8) {
  n++;
  console.log('  行 ' + sv.slice(0, j).split('\n').length + ': ' + sv.slice(Math.max(0, j - 150), j + 160).replace(/\r?\n/g, ' ⏎ '));
}
console.log('\n=== 历练点怪物表 首领 字段是否带标记 ===');
const d = JSON.parse(fs.readFileSync('E:/安卓工程/历练点怪物表.json', 'utf8').replace(/^\uFEFF/, ''));
const pt = d['历练点'] && (Array.isArray(d['历练点']) ? d['历练点'][0] : Object.values(d['历练点'])[0]);
console.log(pt ? JSON.stringify(pt).slice(0, 900) : '—');