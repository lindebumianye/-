const fs = require('fs');
const f = 'E:/安卓工程/server/index.js';
const s = fs.readFileSync(f, 'utf8');
let i = -1, n = 0;
while ((i = s.indexOf('蛊虫加强表', i + 1)) >= 0) {
  n++;
  const ln = s.slice(0, i).split('\n').length;
  console.log('\n#' + n + ' 行 ' + ln + ': ' + JSON.stringify(s.slice(Math.max(0, i - 260), i + 300)));
}
console.log('\n共 ' + n + ' 处');
// 也查 engine / client
for (const p of ['E:/安卓工程/engine.js']) {
  const t = fs.readFileSync(p, 'utf8');
  const c = t.split('蛊虫加强表').length - 1;
  console.log(p + ' → ' + c + ' 处');
}