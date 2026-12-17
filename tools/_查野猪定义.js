const fs = require('fs');
const W = 'E:/安卓工程/';
const S = fs.readFileSync(W + 'engine.js', 'utf8');
for (const key of ['野猪王', 'boarKing', '野猪']) {
  let i = 0, n = 0;
  console.log('===== ' + key + ' （engine）');
  while ((i = S.indexOf(key, i)) >= 0 && n < 14) {
    console.log('  @' + i + '  ' + S.slice(Math.max(0, i - 110), i + 90).replace(/\r?\n/g, ' '));
    i += key.length; n++;
  }
  console.log('  共 ' + (S.split(key).length - 1));
}
const J = fs.readFileSync(W + 'server/index.js', 'utf8');
console.log('===== server 野猪/boar');
let i = 0, n = 0;
while ((i = J.indexOf('野猪', i)) >= 0 && n < 20) {
  console.log('  @' + i + '  ' + J.slice(Math.max(0, i - 90), i + 80).replace(/\r?\n/g, ' '));
  i += 2; n++;
}
console.log('  共 ' + (J.split('野猪').length - 1));