const fs = require('fs');
const old = JSON.parse(fs.readFileSync('E:/安卓工程/契约/快照/大城贴图前_关键文件/大地图.json', 'utf8'));
const cur = JSON.parse(fs.readFileSync('E:/安卓工程/大地图.json', 'utf8'));
console.log('old PLACE_TILE_MAP sample', JSON.stringify(Object.entries(old.PLACE_TILE_MAP).slice(0, 8)));
console.log('old PTM 商家 keys', Object.keys(old.PLACE_TILE_MAP).filter(k => /商家|铁家|羊家|乔家/.test(k)).map(k => k + '=>' + JSON.stringify(old.PLACE_TILE_MAP[k]).slice(0, 90)).join('\n'));
console.log('cur PTM 商家 keys', Object.keys(cur.PLACE_TILE_MAP).filter(k => /商家|铁家|羊家·鬼手山/.test(k)).map(k => k + '=>' + JSON.stringify(cur.PLACE_TILE_MAP[k]).slice(0, 90)).join('\n'));
console.log('old DEEP_TILES 商家 value:', JSON.stringify(old.DEEP_TILES['商家·商家城·深处']), '铁家:', JSON.stringify(old.DEEP_TILES['铁家·万程山·深处']));
console.log('old DEEP_TILES type sample', typeof old.DEEP_TILES, Array.isArray(old.DEEP_TILES), Object.entries(old.DEEP_TILES).slice(0, 2));
console.log('cur DEEP_TILES type sample', Array.isArray(cur.DEEP_TILES), Object.entries(cur.DEEP_TILES).slice(0, 2));
console.log('cur meta keys', Object.keys(cur.meta).join(','));
console.log('old 石墙 in meta terrain:', old.meta['地形计数']['石墙']);
console.log('old 第8批:', JSON.stringify(old.meta['第8批地图调整']).slice(0, 3000));
// current engine usage of PLACE_TILE_MAP/DEEP_TILES
const eng = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const lines = eng.split('\n');
for (let i = 0; i < lines.length; i++) { if (/PLACE_TILE_MAP|DEEP_TILES|isDeepTile|placeOfTile|placeOf\(/.test(lines[i]) && lines[i].length < 300 && i > 34257) console.log('ENG L' + (i + 1) + ': ' + lines[i].trim().slice(0, 200)); }