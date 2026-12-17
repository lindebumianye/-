const fs = require('fs');
const S = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');

function braceMatch(src, j) {
  let depth = 0, inStr = false, esc = false;
  for (let k = j; k < src.length; k++) {
    const ch = src[k];
    if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true;
    else if (ch === '{') depth++;
    else if (ch === '}') { depth--; if (depth === 0) return k + 1; }
  }
  return -1;
}
function grab(label, keyLiteral) {
  const i = S.indexOf(keyLiteral);
  if (i < 0) { console.log(label, '未找到'); return null; }
  const j = S.indexOf('{', i);
  const end = braceMatch(S, j);
  const text = S.slice(j, end);
  try { const o = JSON.parse(text); console.log(label, 'OK 顶层键', Object.keys(o).length); return o; }
  catch (e) { console.log(label, 'JSON失败', e.message, text.slice(0, 100)); return null; }
}
const PLACES = grab('PLACES', 'PLACES: {');
if (!PLACES) process.exit(0);
fs.writeFileSync('E:/安卓工程/tools/_引擎PLACES.json', JSON.stringify(PLACES), 'utf8');
for (const k of Object.keys(PLACES)) {
  const v = PLACES[k];
  console.log(k, '| 键:', Object.keys(v).join(','), '| 可进入:', v.可进入, '| 状态:', String(v.状态).slice(0, 30));
}