const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
['hitE =', 'hitE(', 'const hitE', 'function hitE', '0.85', '0.9, 1.1', 'variance', '浮动'].forEach(k => {
  const n = s.split(k).length - 1;
  console.log(k + ' → ' + n + ' 处');
});
const i = s.indexOf('hitE =');
if (i > 0) console.log('\n=== hitE 定义附近 ===\n' + s.slice(Math.max(0, i - 700), i + 1400));