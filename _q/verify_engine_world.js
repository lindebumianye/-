const fs = require('fs');
const j = JSON.parse(fs.readFileSync('E:/安卓工程/大地图.json', 'utf8'));
const E = require('E:/安卓工程/engine.js');
const W = E.WORLD;
function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
const checks = {
  grid: eq(W.grid, j.grid),
  rows: W.rows === 360 && W.cols === 480,
  places: eq(W.PLACES, j.PLACES),
  areas: eq(W.PLACE_AREAS, j.PLACE_AREAS),
  tilemap: eq(W.PLACE_TILE_MAP, j.PLACE_TILE_MAP),
  deep: eq(W.DEEP_TILES, j.DEEP_TILES),
  ferryFn: typeof E.ferryOf === 'function' && typeof E.ferryTarget === 'function',
  bridgeRoan: W.ROAD_NAMES.has('石路') && W.ROAD_NAMES.has('桥') && !W.ROAD_NAMES.has('渡口'),
  cityShop: W.grid[229][356] === '城墙',
  tieWall: W.grid[49][384 + 7] !== undefined,
  stoneSurface: W.surfaceOf(229, 356) === 8,
  // sample 石墙 from 乔家 boundary top cell
  stoneWall: (() => { for (let r = 0; r < 360; r++) for (let c = 0; c < 480; c++) if (W.grid[r][c] === '石墙') { return W.surfaceOf(r, c) === 8 && E.passableWorld(r, c); } return false; })(),
  stoneCount: W.grid.flat().filter(x => x === '石墙').length === 528,
  bridgeCount: W.grid.flat().filter(x => x === '桥').length === 50,
  ferryCount: W.grid.flat().filter(x => x === '渡口').length === 14,
  ferryPairs: W.FERRY_PAIRS.length === 7,
};
console.log(JSON.stringify(checks));
const bad = Object.entries(checks).filter(([, v]) => !v);
if (bad.length) { console.log('FAIL', bad); process.exit(1); }
console.log('ENGINE_WORLD_OK');
// sample city tile names and skin slots count (basic)
const city = new Set(); for (let r = 229; r < 261; r++) for (let c = 356; c < 388; c++) city.add(W.grid[r][c]);
const tie = new Set(); for (let r = 49; r < 64; r++) for (let c = 384; c < 399; c++) tie.add(W.grid[r][c]);
console.log('商家', city.size, '铁家', tie.size, '石墙', W.grid.flat().filter(x => x === '石墙').length);