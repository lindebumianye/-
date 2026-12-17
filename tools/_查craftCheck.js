const fs = require('fs');
const sv = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');
const en = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
for (const f of ['function craftCheckItems', 'function craftPool', 'function craftSplit', 'function craftDeduct']) {
  const i = sv.indexOf(f);
  console.log('\n=== ' + f + ' ===');
  console.log(i > 0 ? sv.slice(i, i + 1200) : '（无）');
}
console.log('\n=== 最少 3 种 校验 ===');
for (const kw of ['至少 3', '最少 3', '三种', '长度 < 3', 'length < 3']) {
  let i = -1, n = 0;
  while ((i = sv.indexOf(kw, i + 1)) >= 0 && n < 3) { n++; console.log('[' + kw + '] 行 ' + sv.slice(0, i).split('\n').length + ': ' + sv.slice(Math.max(0, i - 120), i + 120).replace(/\r?\n/g, ' ⏎ ')); }
}
console.log('\n=== engine: refineDecision 里的种类门槛 ===');
const j = en.indexOf('function refineDecision');
console.log(j > 0 ? en.slice(j, j + 1500) : '（无）');