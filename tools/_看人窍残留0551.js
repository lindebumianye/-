const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/server/client.html', 'utf8');
let i = -1, n = 0;
while ((i = s.indexOf('人窍', i + 1)) >= 0) {
  n++;
  console.log('#' + n + ' @' + i + ' ' + s.slice(Math.max(0, i - 90), i + 60).replace(/\n/g, ' '));
}