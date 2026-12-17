const fs = require('fs');
const j = JSON.parse(fs.readFileSync('E:/安卓工程/大地图.json', 'utf8'));
const g = j.grid, R = j.meta.rows, C = j.meta.cols;
const da = ['乔家', '巴家', '武家·武仪山', '罗家·天蓝山', '影宗', '翼家', '蟾鸣山·贾家', '池家', '柴家·人烟山', '夏家', '羊家·鬼手山', '侯家'];
let total = 0;
for (const k of da) {
  const a = j.PLACE_AREAS[k];
  if (!a) { console.log(k, 'MISSING area'); continue; }
  const edge = a.边缘, deep = a.深处;
  const inA = (r, c) => r >= 0 && r < R && c >= 0 && c < C && (g[r][c] === edge || g[r][c] === deep);
  let areaCnt = 0, wallCnt = 0, wallByTile = {};
  const cells = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    if (!inA(r, c)) continue; areaCnt++;
    const boundary = !inA(r - 1, c) || !inA(r + 1, c) || !inA(r, c - 1) || !inA(r, c + 1);
    if (boundary) { wallCnt++; cells.push([r, c]); wallByTile[g[r][c]] = (wallByTile[g[r][c]] || 0) + 1; }
  }
  total += wallCnt;
  console.log(k, 'edge', edge, 'deep', deep, 'area', areaCnt, 'boundary', wallCnt, 'byTile', JSON.stringify(wallByTile), 'bbox', cells.length ? [Math.min(...cells.map(x => x[0])), Math.max(...cells.map(x => x[0])), Math.min(...cells.map(x => x[1])), Math.max(...cells.map(x => x[1]))] : '');
}
console.log('TOTAL boundary', total);
// old snapshot check via exact same rule for comparison
const old = JSON.parse(fs.readFileSync('E:/安卓工程/契约/快照/大城贴图前_关键文件/大地图.json', 'utf8'));
let ot = 0;
for (const [k, a] of Object.entries(old.PLACE_AREAS)) {
  if (a.石墙外层格数) ot += a.石墙外层格数;
}
console.log('old 石墙外层格数 sum', ot);
// current 12大寨 categories
for (const k of da) console.log('cat', k, j.PLACES[k] && j.PLACES[k].类别);