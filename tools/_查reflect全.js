const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const out = [];
let idx = -1;
while ((idx = s.indexOf('reflect', idx + 1)) > 0) {
  out.push('@' + idx + '  ' + s.slice(Math.max(0, idx - 90), idx + 90).replace(/\n/g, ' '));
}
console.log(out.join('\n\n'));