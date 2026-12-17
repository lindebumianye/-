const fs = require('fs');
const S = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
console.log('七参签名:', S.includes('deepTiles, flatBossTiles'));
console.log('平铺首领:', S.includes('flatBossTiles[toTile]'));
console.log('PLACE_TIER:', S.includes('const PLACE_TIER'));
const i = S.indexOf('const GU_BATTLE = {');
const j = S.indexOf('mob: {', i);
let d = 0, k = S.indexOf('{', j), e = -1, ins = false, esc = false;
for (let x = k; x < S.length; x++) {
  const c = S[x];
  if (ins) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') ins = false; continue; }
  if (c === '"') ins = true;
  else if (c === '{') d++;
  else if (c === '}') { d--; if (d === 0) { e = x + 1; break; } }
}
const o = JSON.parse(S.slice(k, e));
console.log('mob 数', Object.keys(o).length, '| 黄果老猿', !!o['黄果老猿'], '| 鼍龙', !!o['鼍龙']);
console.log('鼍龙 traits', JSON.stringify(o['鼍龙'] && o['鼍龙'].traits));