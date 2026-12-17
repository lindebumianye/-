const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');
let i = -1, n = 0;
while ((i = s.indexOf('GU_BOOST', i + 1)) >= 0) {
  n++;
  const ln = s.slice(0, i).split('\n').length;
  const ctx = s.slice(Math.max(0, i - 160), i + 260).replace(/\r?\n/g, ' ⏎ ');
  console.log('\n#' + n + ' 行 ' + ln + ': ' + JSON.stringify(ctx));
}
console.log('\n共 ' + n + ' 处');