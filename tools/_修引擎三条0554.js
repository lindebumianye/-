// v0.5.54：按运行时把 HL025/HL026/HL030 的「输入/材料」同步进引擎内嵌表
const fs = require('fs');
const W = 'E:/安卓工程/';
const RT = JSON.parse(fs.readFileSync(W + 'server/自创蛊_运行时.json', 'utf8'));
let s = fs.readFileSync(W + 'engine.js', 'utf8');
function entryRange(src, id) {
  const key = '"' + id + '":{"编号"';
  const i = src.indexOf(key);
  if (i < 0) return null;
  const j = src.indexOf('{', i);
  let depth = 0, inStr = false, esc = false;
  for (let k = j; k < src.length; k++) {
    const ch = src[k];
    if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') { inStr = true; continue; }
    if (ch === '{') depth++; else if (ch === '}') { depth--; if (depth === 0) return [j, k + 1]; }
  }
  return null;
}
for (const id of ['HL025', 'HL026', 'HL030']) {
  const r = RT['配方'][id];
  const rg = entryRange(s, id);
  if (!rg) { console.log('✗ 找不到 ' + id); continue; }
  const obj = JSON.parse(s.slice(rg[0], rg[1]));
  obj['输入'] = (r['输入蛊虫解析'] || []).map(x => ({ n: x.n, q: x.q, g: x['泛称'] ? 1 : 0 }));
  obj['材料'] = r['输入材料'] || [];
  s = s.slice(0, rg[0]) + JSON.stringify(obj) + s.slice(rg[1]);
  console.log('✓ ' + id + ' 输入=' + JSON.stringify(obj['输入']) + ' 材料=' + JSON.stringify(obj['材料']));
}
fs.writeFileSync(W + 'engine.js', s, 'utf8');
console.log('engine.js ' + Buffer.byteLength(s, 'utf8') + ' 字节');