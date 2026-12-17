const fs = require('fs');
const S = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
function block(startKey, openIdxFrom) {
  const i = S.indexOf(startKey, openIdxFrom || 0);
  if (i < 0) return null;
  let k = S.indexOf('{', i), d = 0, e = -1, ins = false, esc = false;
  for (let x = k; x < S.length; x++) {
    const c = S[x];
    if (ins) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') ins = false; continue; }
    if (c === '"') ins = true; else if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { e = x + 1; break; } }
  }
  return { s: S.slice(k, e), i: k, e };
}
// PLACES 无引号键：转成 JSON
let P = null;
const pi = S.indexOf('PLACES: {');
if (pi >= 0) {
  const b = (() => { let k = S.indexOf('{', pi), d = 0, e = -1, ins = false, esc = false; for (let x = k; x < S.length; x++) { const c = S[x]; if (ins) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') ins = false; continue; } if (c === '"') ins = true; else if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { e = x + 1; break; } } } return S.slice(k, e); })();
  const norm = b.replace(/([{,]\s*)([\u4e00-\u9fa5A-Za-z0-9_·（）()\-]+)\s*:/g, '$1"$2":');
  try { P = JSON.parse(norm); } catch (err) { console.log('PLACES 解析失败', err.message.slice(0, 80)); }
}
const names = P ? Object.keys(P) : [];
console.log('地点数', names.length);
const KEY5 = ['东坡养鱼鳞盘', '熊家聚材坊', '熊家酒场', '白家聚材坊', '醉肆'];
for (const n of KEY5) console.log(n, P && P[n] ? JSON.stringify(P[n]) : '（不在 PLACES）');
// 地区表
const A = block('PLACE_AREAS: {');
const AR = A ? JSON.parse(A.s) : {};
console.log('PLACE_AREAS', Object.keys(AR).length);
for (const n of KEY5) if (AR[n]) console.log('  区域', n, AR[n].边缘, '|', JSON.stringify(AR[n].深处), '|', AR[n].类别, '|', AR[n].来源);
// 寨内建筑类别统计
if (P) {
  const c = {};
  for (const v of Object.values(P)) c[v.类别] = (c[v.类别] || 0) + 1;
  console.log('类别分布', JSON.stringify(c));
  const bld = names.filter(n => P[n].类别 === '寨内建筑');
  console.log('寨内建筑', bld.length);
}
// 历练点表里是否已挂
const T = JSON.parse(fs.readFileSync('E:/安卓工程/历练点怪物表.json', 'utf8'));
const pts = new Set(T.历练点.map(p => p.名称));
for (const n of KEY5) console.log('  历练点已挂?', n, pts.has(n));