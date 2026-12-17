// 深挖：加强表 runtime 那 6 个数字键是什么；收录表 667 条逐条字段差异
const fs = require('fs');
const load = p => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
const A = load('E:/安卓工程/蛊虫加强表.json');
const B = load('E:/安卓工程/runtime/蛊虫加强表.json');
console.log('=== 加强表 ===');
console.log('根 meta =', JSON.stringify(A.meta));
console.log('rt meta =', JSON.stringify(B.meta));
for (const k of ['245', '246', '247', '248', '249', '250']) {
  console.log('rt[' + k + '] =', JSON.stringify(B.蛊虫[k]).slice(0, 200));
}
const ka = new Set(Object.keys(A.蛊虫)), kb = new Set(Object.keys(B.蛊虫));
console.log('只在根:', [...ka].filter(x => !kb.has(x)).join('、') || '无');
console.log('只在rt:', [...kb].filter(x => !ka.has(x)).join('、') || '无');

console.log('\n=== 收录表逐条字段差异（前 20 处）===');
const C = load('E:/安卓工程/修订蛊虫收录表.json');
const D = load('E:/安卓工程/runtime/修订蛊虫收录表.json');
console.log('根 统计 =', JSON.stringify(C.统计), '| rt 统计 =', JSON.stringify(D.统计));
let n = 0;
for (const k of Object.keys(C.蛊虫)) {
  const a = JSON.stringify(C.蛊虫[k]), b = JSON.stringify(D.蛊虫?.[k] ?? null);
  if (a !== b) {
    n++;
    if (n <= 20) {
      console.log('  [' + k + ']');
      console.log('    根: ' + a.slice(0, 260));
      console.log('    rt: ' + b.slice(0, 260));
    }
  }
}
console.log('  共 ' + n + ' 条内容不同');