const fs = require('fs');
const f = process.argv[2] || 'E:/安卓工程/server/client.html';
const s = fs.readFileSync(f, 'utf8');
let idx = 0, k = 0;
while ((idx = s.indexOf('酸甜苦辣四味美酒', idx)) >= 0) {
  k++;
  const line = s.slice(0, idx).split('\n').length;
  console.log(`\n#${k} @${idx} 行${line}  前:` + s.slice(Math.max(0, idx - 120), idx).replace(/\n/g, '\\n') + ' ‖后:' + s.slice(idx, idx + 150).replace(/\n/g, '\\n'));
  idx += 3;
}
console.log('\n总命中', k);