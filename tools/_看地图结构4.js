const fs = require('fs');
const M = JSON.parse(fs.readFileSync('E:/安卓工程/大地图.json', 'utf8'));
const p = M.PLACES['青茅山'];
console.log('区域 keys =', Object.keys(p.区域));
for (const k of Object.keys(p.区域)) {
  const v = p.区域[k];
  console.log(' --', k, Array.isArray(v) ? '数组 ' + v.length : typeof v);
  if (Array.isArray(v) && v.length) console.log(JSON.stringify(v[0], null, 1).slice(0, 500));
}
console.log('==== PLACE_TILE_MAP 青茅山 数量', Array.isArray(M.PLACE_TILE_MAP['青茅山']) ? M.PLACE_TILE_MAP['青茅山'].length : typeof M.PLACE_TILE_MAP['青茅山']);
const t = M.PLACE_TILE_MAP['青茅山'];
if (Array.isArray(t)) console.log(JSON.stringify(t.slice(0, 5)));  else console.log(JSON.stringify(t).slice(0, 500));