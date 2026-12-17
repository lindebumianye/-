const fs = require('fs');
const p = 'E:/安卓工程/tools/测底图wang.js';
let s = fs.readFileSync(p, 'utf8');
const a = "/setProperty\\('width',w\\+'px','important'\\)/.test(fit) &&";
const b = "/setProperty\\('width',(?:w\\+'px'|'100%'),'important'\\)/.test(fit) &&";
if (s.indexOf(a) < 0) { console.log('MISS'); process.exit(1); }
s = s.replace(a, b);
fs.writeFileSync(p, s, 'utf8');
console.log('patched');