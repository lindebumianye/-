const fs = require('fs');
const S = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const re = /PLACES/g; let m, n = 0;
while ((m = re.exec(S)) && n < 12) { console.log('[' + m.index + '] ...' + S.slice(Math.max(0, m.index - 120), m.index + 60).replace(/\n/g, '\\n') + '\n'); n++; }
console.log('---- 找 "青茅山": { 附近');
let i = S.indexOf('"青茅山": {');
console.log(i, i >= 0 ? S.slice(i - 300, i + 300).replace(/\n/g, '\\n') : '');