const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/server/client.html', 'utf8');
for (const kw of ['GuCreate', 'refineVectorCheck']) {
  let i = -1, n = 0;
  while ((i = s.indexOf(kw, i + 1)) >= 0 && n < 10) {
    n++;
    const a = Math.max(0, i - 90), b = Math.min(s.length, i + kw.length + 90);
    console.log('[' + kw + ' #' + n + '] …' + s.slice(a, b).replace(/\s+/g, ' ') + '…');
  }
  console.log('');
}