const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
for (const id of ['HL025', 'HL030']) {
  const key = '"' + id + '":{"编号"';
  const i = s.indexOf(key);
  console.log('=== ' + id + ' @' + i);
  console.log(s.slice(i, i + 300).replace(/\n/g, ' '));
}