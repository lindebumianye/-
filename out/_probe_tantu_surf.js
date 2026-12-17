const fs = require('fs');
const html = fs.readFileSync('E:/压测/服_新系统/server/client.html', 'utf8');
const m = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
const s = m.map(x => x[1]).find(t => t.includes('const WORLD') && t.includes('surfaceOf'));
console.log('block len', s ? s.length : null);
const W = new Function(s + ';return {surfaceOf};')();
for (const [n, r, c] of [['w02',100,409],['w04',161,246],['w05',192,270],['w07',209,403],['w08',229,222],['w10',289,392]]) {
  console.log(n, 'center', W.surfaceOf(r, c), 'edgeN', W.surfaceOf(r-4, c), 'edgeW', W.surfaceOf(r, c-4));
}
