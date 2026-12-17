const fs = require('fs');
const L = fs.readFileSync('E:/安卓工程/server/client.html', 'utf8').split('\n');
function block(a, b) { console.log('--- lines ' + a + '-' + b); for (let i = a - 1; i < b; i++) console.log((i + 1) + ': ' + L[i].slice(0, 220)); }
block(4576, 4622);
block(19030, 19062);
const s = L.join('\n');
for (const k of ['gate_enter', 'tbDesc', 'btnEnterGate', 'gateBtn']) {
  let i = -1, n = 0; const re = new RegExp(k, 'g'); let m;
  while ((m = re.exec(s)) && n < 5) { const l = s.slice(0, m.index).split('\n').length; console.log('[' + k + '] @' + l + ': ' + s.slice(m.index - 70, m.index + 90).replace(/\n/g, ' | ').slice(0, 200)); n++; }
}