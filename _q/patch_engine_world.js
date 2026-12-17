// Patch engine.js WORLD data fields from 大地图.json, then sync 4 copies
const fs = require('fs');
const path = require('path');
const ROOT = 'E:/安卓工程';
const j = JSON.parse(fs.readFileSync(path.join(ROOT, '大地图.json'), 'utf8'));
const engPath = path.join(ROOT, 'engine.js');
let s = fs.readFileSync(engPath, 'utf8');
const bi = s.indexOf('/* === WORLD_GRID_BEGIN');
const bj = s.indexOf('/* === WORLD_GRID_END === */');
if (bi < 0 || bj < 0) throw new Error('WORLD_GRID markers missing');
let seg = s.slice(bi, bj);

function replaceField(seg, field, nextField, value) {
  const a = seg.indexOf('    ' + field + ':');
  if (a < 0) throw new Error('field start not found: ' + field);
  const b = seg.indexOf('    ' + nextField + ':', a + 1);
  if (b < 0) throw new Error('next field not found: ' + nextField);
  const vt = JSON.stringify(value);
  return seg.slice(0, a) + '    ' + field + ': ' + vt + ',\n' + seg.slice(b);
}

seg = replaceField(seg, 'grid', 'REGIONS', j.grid);
seg = replaceField(seg, 'PLACES', 'PLACE_AREAS', j.PLACES);
seg = replaceField(seg, 'PLACE_AREAS', 'PLACE_TILE_MAP', j.PLACE_AREAS);
seg = replaceField(seg, 'PLACE_TILE_MAP', 'DEEP_TILES', j.PLACE_TILE_MAP);
seg = replaceField(seg, 'DEEP_TILES', 'RIVER_NAMES', j.DEEP_TILES);

const out = s.slice(0, bi) + seg + s.slice(bj);
fs.writeFileSync(engPath, out, 'utf8');
console.log('patched engine.js bytes', Buffer.byteLength(out), 'lines', out.split('\n').length);
// sync to 3 copies
const copies = [
  path.join(ROOT, 'runtime', 'engine.js'),
  path.join(ROOT, 'app', 'src', 'main', 'assets', 'engine.js'),
  path.join(ROOT, 'runtime', 'android', 'app', 'src', 'main', 'assets', 'engine.js'),
];
for (const p of copies) { fs.copyFileSync(engPath, p); console.log('synced', p); }