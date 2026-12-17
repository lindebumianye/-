const fs = require('fs');
const d = JSON.parse(fs.readFileSync('E:/安卓工程/2r数据.json', 'utf8').replace(/^\uFEFF/, ''));
console.log('顶层键:', Object.keys(d).slice(0, 20));
console.log('类型:', Array.isArray(d) ? 'array' : typeof d);
const s = JSON.stringify(d);
for (const n of ['白豕蛊', '黑豕蛊']) {
  const key = '"' + n + '"';
  const i = s.indexOf(key);
  console.log('\n' + n + ' 位置 ' + i);
  if (i > 0) console.log('  上下文: ' + s.slice(Math.max(0, i - 300), i + 300));
}