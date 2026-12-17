const fs = require('fs');
const L = fs.readFileSync('E:/安卓工程/engine.js', 'utf8').split(/\r?\n/);
const a = Number(process.argv[2] || 30470), b = Number(process.argv[3] || 30560);
for (let i = a; i <= b && i <= L.length; i++) {
  const s = L[i - 1];
  console.log(i + ': ' + (s.length > 600 ? s.slice(0, 600) + ' …[截断 ' + s.length + '字]' : s));
}