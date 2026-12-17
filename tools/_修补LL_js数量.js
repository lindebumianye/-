const fs = require('fs');
const file = 'E:/安卓工程/runtime/修订图鉴数据.js';
const src = fs.readFileSync(file, 'utf8');
const i = src.indexOf('window.GU_REV_CODEX = ');
const gs = src.indexOf('{', i);
let d = 0, ge = -1;
for (let k = gs; k < src.length; k++) {
  const c = src[k];
  if (c === '"') { k++; while (k < src.length && !(src[k] === '"' && src[k - 1] !== '\\')) k++; continue; }
  if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { ge = k; break; } }
}
const obj = JSON.parse(src.slice(gs, ge + 1));
const n = obj['蛊虫'].length;
const old = obj['数量'];
obj['数量'] = n;
fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(obj) + src.slice(ge + 1), 'utf8');
console.log('runtime/修订图鉴数据.js 数量 ' + old + ' → ' + n + ' | 蛊虫 ' + n);