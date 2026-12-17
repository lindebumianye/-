const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const key = 'const D03_2V = ';
const i = s.indexOf(key);
const gs = s.indexOf('{', i + key.length);
let d = 0, ge = -1;
for (let k = gs; k < s.length; k++) {
  const c = s[k];
  if (c === '"') { k++; while (k < s.length && !(s[k] === '"' && s[k - 1] !== '\\')) k++; continue; }
  if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { ge = k; break; } }
}
const D = JSON.parse(s.slice(gs, ge + 1));
const { loadGu } = require('E:/安卓工程/tools/_guReader.js');
const G = loadGu('E:/安卓工程/engine.js');
for (const nm of Object.keys(D)) {
  console.log('\n【' + nm + '】');
  console.log('  D03: ' + JSON.stringify(D[nm]).slice(0, 460));
  const g = G[nm] || {};
  console.log('  GUB: 转' + g['转数'] + ' 真元' + g['真元'] + ' 冷却' + g['冷却'] + ' ' + JSON.stringify(g.effects || []).slice(0, 380));
}