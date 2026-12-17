const fs = require('fs');
const j = JSON.parse(fs.readFileSync('E:/安卓工程/大地图.json', 'utf8'));
const m = j.meta, g = j.grid;
console.log('PLACES keys count', Object.keys(j.PLACES || {}).length, 'PLACE_AREAS count', Object.keys(j.PLACE_AREAS || {}).length);
for (const k of ['商家·商家城', '铁家·万程山', '羊家', '乔家']) {
  console.log('PLACE', k, JSON.stringify(j.PLACES[k] || null).slice(0, 500));
  console.log('AREA ', k, JSON.stringify(j.PLACE_AREAS[k] || null).slice(0, 400));
}
console.log('meta 片区:', JSON.stringify(m.片区).slice(0, 500));
console.log('meta 地点总数/区域', m.地点总数, m.地点区域数, '地形计数 keys', Object.keys(m.地形计数 || {}).length, JSON.stringify(m.地形计数).slice(0, 400));
console.log('meta 青茅山核心区', JSON.stringify(m.青茅山核心区).slice(0, 400));
console.log('meta 大江', JSON.stringify(m.大江).slice(0, 300));
// count special names
const cnt = {}; for (const row of g) for (const x of row) if (/商家城|万程山|羊家|石墙/.test(x)) cnt[x] = (cnt[x] || 0) + 1;
console.log('special names top:', Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 15));
// grid sample around expected 商家城 166,74
for (const [r, c] of [[166, 74], [106, 145], [210, 60], [187, 60], [0, 0], [180, 240]]) console.log('cell', r, c, g[r] && g[r][c]);
console.log('keys of meta', Object.keys(m).join(','));
console.log('REGIONS', Object.keys(j.REGIONS || {}).slice(0, 20), 'RIVER_TILES keys', Object.keys(j.RIVER_TILES || {}));
// check 渡口 / 桥 in 大地图 meta or elsewhere
console.log('top-level key lens', Object.keys(j).map(k => k + ':' + (Array.isArray(j[k]) ? j[k].length : typeof j[k])).join(' '));