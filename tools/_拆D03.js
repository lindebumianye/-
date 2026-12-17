const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const key = 'const D03_2V = ';
const i = s.indexOf(key);
if (i < 0) { console.log('未找到'); process.exit(0); }
const gs = s.indexOf('{', i + key.length);
let d = 0, ge = -1;
for (let k = gs; k < s.length; k++) {
  const c = s[k];
  if (c === '"') { k++; while (k < s.length && !(s[k] === '"' && s[k - 1] !== '\\')) k++; continue; }
  if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { ge = k; break; } }
}
const obj = JSON.parse(s.slice(gs, ge + 1));
const keys = Object.keys(obj);
console.log('D03_2V 共 ' + keys.length + ' 条：' + keys.join('、'));
console.log('\n起止字符: ' + i + ' → ' + (ge + 1) + '（长度 ' + (ge + 1 - i) + '）');
console.log('\n尾部上下文: ' + JSON.stringify(s.slice(ge + 1, ge + 260)));
// 与 GU_BATTLE 是否重名
const { loadGu } = require('E:/安卓工程/tools/_guReader.js');
const gu = loadGu('E:/安卓工程/engine.js');
const dup = keys.filter(k => gu[k]), only = keys.filter(k => !gu[k]);
console.log('\n与 GU_BATTLE 重名 ' + dup.length + ' 条：' + dup.join('、'));
console.log('仅 D03_2V 独有 ' + only.length + ' 条：' + only.join('、'));