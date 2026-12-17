const fs = require('fs');
const dir = 'E:/压测/备份_地图回植_1216/';
const A = fs.readFileSync(dir + 'ngine.js', 'utf8');
const B = fs.readFileSync(dir + 'untime_engine.js', 'utf8');
const C = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
for (const [n, s] of [['rootBak', A], ['runtimeBak', B], ['curRoot', C]]) {
  console.log(n, '月兰坡', (s.match(/月兰坡/g) || []).length);
  const i = s.indexOf('const MAT_SOURCES = ');
  const seg = s.slice(i, i + 200000);
  const k = seg.indexOf('"月兰花瓣"');
  console.log('  ', seg.slice(k, k + 220));
}
// exact diff regions between A and B
let i = 0; const diffs = [];
while (i < Math.min(A.length, B.length)) {
  if (A[i] !== B[i]) { let j = i; while (j < Math.min(A.length, B.length) && A[j] !== B[j]) j++; diffs.push([i, j, A.slice(i, j), B.slice(i, j)]); i = j; } else i++;
}
console.log('diffs count', diffs.length, 'total diff bytes', diffs.reduce((s, d) => s + (d[2].length + d[3].length), 0));
for (const d of diffs.slice(0, 20)) console.log('diff @', d[0], 'A:', d[2].slice(0, 80), '|| B:', d[3].slice(0, 80));