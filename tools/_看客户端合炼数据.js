// 看 client.html 里 GU_CRAFT_DATA 的顶层结构与条数
const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/server/client.html', 'utf8');
const MARK = 'window.GU_CRAFT_DATA = ';
const at = s.indexOf(MARK);
const st = s.indexOf('{', at + MARK.length);
let d = 0, end = -1, inStr = false, esc = false;
for (let i = st; i < s.length; i++) {
  const ch = s[i];
  if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
  if (ch === '"') inStr = true; else if (ch === '{') d++; else if (ch === '}') { d--; if (!d) { end = i; break; } }
}
const obj = JSON.parse(s.slice(st, end + 1));
console.log('顶层键：' + Object.keys(obj).join(','));
for (const k of Object.keys(obj)) console.log('  ' + k + '：' + (typeof obj[k] === 'object' ? Object.keys(obj[k] || {}).length + ' 项' : obj[k]));
console.log('字面量长度：' + (end - st + 1));