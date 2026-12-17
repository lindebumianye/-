const fs = require('fs');
const S = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');

function extractObj(src, key) {
  const pat = '"' + key + '"';
  let i = src.indexOf(pat);
  while (i >= 0) {
    let j = src.indexOf('{', i);
    if (j >= 0 && j - i < 6) {
      // 括号配平（忽略字符串内）
      let depth = 0, k = j, inStr = false, esc = false;
      for (; k < src.length; k++) {
        const ch = src[k];
        if (inStr) {
          if (esc) esc = false;
          else if (ch === '\\') esc = true;
          else if (ch === '"') inStr = false;
          continue;
        }
        if (ch === '"') inStr = true;
        else if (ch === '{') depth++;
        else if (ch === '}') { depth--; if (depth === 0) { k++; break; } }
      }
      const text = src.slice(j, k);
      try { return { obj: JSON.parse(text), at: i }; } catch (e) { return { err: e.message, at: i, head: text.slice(0, 120) }; }
    }
    i = src.indexOf(pat, i + 1);
  }
  return { err: 'not found' };
}

const r = extractObj(S, 'PLACES');
if (r.err) { console.log('解析失败', r.err, r.head || ''); process.exit(0); }
const PLACES = r.obj;
console.log('engine PLACES 顶层数量', Object.keys(PLACES).length);
const pts = [];
function walk(o, path) {
  if (!o || typeof o !== 'object') return;
  if (o.名称 && (o.r !== undefined || o.遇怪)) {
    pts.push({ path, o });
  }
  for (const k of Object.keys(o)) {
    const v = o[k];
    if (v && typeof v === 'object') walk(v, path + '/' + k);
  }
}
for (const k of Object.keys(PLACES)) walk(PLACES[k], k);
console.log('识别到点位', pts.length);
fs.writeFileSync('E:/安卓工程/tools/_点位清单.json', JSON.stringify(pts.map(p => ({ path: p.path, 名称: p.o.名称, 类别: p.o.类别, 可进入: p.o.可进入, 状态: p.o.状态, 遇怪: p.o.遇怪, 归属山寨: p.o.归属山寨 })), null, 1), 'utf8');
// 打印有遇怪的
const withMob = pts.filter(p => p.o.可进入 !== false && p.o.遇怪);
console.log('可进入且有遇怪字段', withMob.length);
for (const p of withMob.slice(0, 400)) {
  const y = p.o.遇怪 || {};
  console.log([p.o.名称, p.o.类别 || '', String(p.o.可进入), (y.状态 || y.概率 || '').slice(0, 40), (y.怪物 || '').slice(0, 40)].join(' | '));
}