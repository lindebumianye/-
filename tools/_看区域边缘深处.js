const fs = require('fs');
const S = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const i = S.indexOf('PLACE_AREAS: {');
const j = S.indexOf('PLACE_TILE_MAP', i);
const t = S.slice(i, j);
const names = ['江口', '江湾', '深水', '碧口', '碧湾', '深潭', '黄湾', '深淤', '黄口', '青茅山', '黄果山', '紫幽山', '影宗'];
for (const n of names) {
  const k = t.indexOf('"' + n + '": {');
  if (k < 0) { console.log(n, '未找到'); continue; }
  const seg = t.slice(k, k + 320).replace(/\s+/g, ' ');
  console.log(n, seg.slice(0, 300));
}