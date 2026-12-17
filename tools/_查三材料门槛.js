const fs = require('fs');
const sv = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');
const ch = fs.readFileSync('E:/安卓工程/server/client.html', 'utf8');
const en = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');

console.log('=== client 里 gu_use 发送点 ===');
let i = -1, n = 0;
while ((i = ch.indexOf("'gu_use'", i + 1)) >= 0 && n < 5) {
  n++;
  console.log('\n行 ' + ch.slice(0, i).split('\n').length + ': ' + ch.slice(Math.max(0, i - 300), i + 220).replace(/\r?\n/g, ' ⏎ '));
}
console.log('\n=== 最少 3 种 / 种类数 校验 ===');
for (const kw of ['种类', 'used.length', 'items.length']) {
  let k = -1, m = 0;
  while ((k = sv.indexOf(kw, k + 1)) >= 0 && m < 4) {
    m++;
    const line = sv.slice(0, k).split('\n').length;
    if (line > 2700 && line < 3200) console.log('[' + kw + '] 行 ' + line + ': ' + sv.slice(Math.max(0, k - 140), k + 140).replace(/\r?\n/g, ' ⏎ '));
  }
}
console.log('\n=== engine GuCreate.refineDecision 入口 ===');
const j = en.indexOf('refineDecision');
console.log('首次 ' + j);
const k2 = en.indexOf('refineDecision = function') > 0 ? en.indexOf('refineDecision = function') : en.indexOf('refineDecision:');
console.log(en.slice(k2, k2 + 900));