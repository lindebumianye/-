// r14 水岸格回归：引擎/地图/客户端静态断言
const fs = require('fs');
const E = require('E:/安卓工程/engine.js');
const W = E.WORLD, G = W.grid;
const data = JSON.parse(fs.readFileSync('E:/安卓工程/大地图.json', 'utf8'));
let pass = 0, fail = 0;
function ok(cond, name, extra) {
  if (cond) { pass++; console.log('PASS ' + name + (extra !== undefined ? '  ' + extra : '')); }
  else { fail++; console.log('FAIL ' + name + (extra !== undefined ? '  ' + extra : '')); }
}
const WATER_NAMES = new Set(['赤龙江','黄龙江','碧龙江','黄龙江入海口','江心大漩涡·尸皇芋顶天','江心大漩涡·尸皇芋顶天·深处','黄龙江入海口·深处','大瀑布','山溪瀑布','地下溶洞·灵泉','深潭·苦贝','寒潭','溪流分支','大瀑布·深处','山溪瀑布·深处','地下溶洞·灵泉·深处','深潭·苦贝·深处','寒潭·深处','溪流分支·深处','浅滩','毒水瀑布','毒水瀑布·深处','碧口','深水','碧湾','江湾','深潭','黄口','黄湾','深淤','江口','黄龙江支流','桥','渡口']);
const isWater = t => WATER_NAMES.has(t) || /荷塘/.test(t);
const R = G.length, C = G[0].length;
let shores = [], waterSurf = 0, badSurf = [], badPass = [], badAdj = [], badGround = [];
for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
  const t = G[r][c];
  if (W.surfaceOf(r, c) === 1) waterSurf++;
  if (t === '水岸') {
    shores.push([r, c]);
    if (W.surfaceOf(r, c) !== 0) badSurf.push([r, c, W.surfaceOf(r, c)]);
    if (!E.passableWorld(r, c, false)) badPass.push([r, c]);
    if (W.groundOf(r, c) !== 0) badGround.push([r, c]);
    let adj = false;
    if (r > 0 && isWater(G[r-1][c])) adj = true;
    if (r+1 < R && isWater(G[r+1][c])) adj = true;
    if (c > 0 && isWater(G[r][c-1])) adj = true;
    if (c+1 < C && isWater(G[r][c+1])) adj = true;
    if (!adj) badAdj.push([r, c]);
  }
}
ok(W.SHORE === '水岸', 'WORLD.SHORE=水岸');
ok(!W.RIVER_NAMES.includes('水岸') && W.WADE !== '水岸', '水岸不列入江名/浅滩');
ok(shores.length === 2864, '水岸格总数=2864', shores.length);
ok(JSON.stringify(data.SHORE_TILES) === JSON.stringify(shores), '大地图 SHORE_TILES 与引擎 grid 一致');
ok(badSurf.length === 0, '全部水岸 surfaceOf=0(草底)', 'bad=' + badSurf.length);
ok(badPass.length === 0, '全部水岸可通行', 'bad=' + badPass.length);
ok(badGround.length === 0, '全部水岸不属于道路层', 'bad=' + badGround.length);
ok(badAdj.length === 0, '全部水岸 4 邻接至少一格水域', 'bad=' + badAdj.length);
ok(waterSurf === 7596, '水面 surfaceOf=1 总数不变=7596', waterSurf);
let remainGrass = 0;
for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
  if (G[r][c] !== '草地') continue;
  let adj = false;
  if (r > 0 && isWater(G[r-1][c])) adj = true;
  if (r+1 < R && isWater(G[r+1][c])) adj = true;
  if (c > 0 && isWater(G[r][c-1])) adj = true;
  if (c+1 < C && isWater(G[r][c+1])) adj = true;
  if (adj) remainGrass++;
}
ok(remainGrass === 0, '岸边已无遗漏草地（4邻接水域）', remainGrass);
const mc = data.meta['地形计数'];
ok(mc['水岸'] === 2864 && mc['草地'] === 142380, 'meta 地形计数 水岸/草地 正确', JSON.stringify({水岸: mc['水岸'], 草地: mc['草地']}));
ok(data.meta['水岸格'] && data.meta['水岸格']['格数'] === 2864, 'meta 水岸格 已写入', JSON.stringify(data.meta['水岸格'].邻水来源分布).slice(0, 90));
// 建府口径保持与旧草地一致（未额外禁止）
ok(JSON.stringify(E.estateBuildable('水岸')) === JSON.stringify(E.estateBuildable('草地')), 'estateBuildable(水岸) 与草地一致', JSON.stringify(E.estateBuildable('水岸')));
// 寻路：取一格水岸及其相邻陆地（非水）做 findPathWorld，至少存在一条路径或同区
const [sr, sc] = shores.find(([r, c]) => {
  const t = G[r] && G[r][c];
  return t === '水岸';
});
ok(E.tileWorld(sr, sc) === '水岸', 'tileWorld 返回水岸', sr + ',' + sc);
let pathOk = false;
for (const [dr, dc] of [[0,0],[0,1],[0,-1],[1,0],[-1,0]]) {
  const tr = sr + dr, tc = sc + dc;
  if (tr < 0 || tc < 0 || tr >= R || tc >= C) continue;
  if (!E.passableWorld(tr, tc, false)) continue;
  const p = E.findPathWorld(sr, sc, tr, tc);
  if (p) { pathOk = true; break; }
}
ok(pathOk, '水岸参与 findPathWorld 寻路不报错', `from ${sr},${sc}`);
// 客户端静态：五份正式 + 测试服并行副本
const clients = [
  'E:/安卓工程/styles/base/client.html', 'E:/安卓工程/server/client.html',
  'E:/安卓工程/runtime/server/client.html', 'E:/安卓工程/app/src/main/assets/client.html',
  'E:/安卓工程/runtime/android/app/src/main/assets/client.html', 'E:/压测/服_新系统/server/client.html'
];
for (const p of clients) {
  const s = fs.readFileSync(p, 'utf8');
  const c1 = (s.match(/else if\(t==='水岸'\)cl\+='shore';/g) || []).length;
  const c2 = (s.match(/\(t==='水岸'\)\?'水岸 · 临水岸地/g) || []).length;
  const c3 = (s.match(/'水岸':'#b8a06a'/g) || []).length;
  const c4 = (s.match(/\.tile\.shore\{background:#2b2a20/g) || []).length;
  const c5 = (s.match(/--qm-tile-shore-bg,#2b2a20/g) || []).length;
  const c6 = (s.match(/"--qm-tile-shore-bg": "#e2d5b0"/g) || []).length;
  const c7 = (s.match(/"--qm-tile-shore-bg": "#2b2a20"/g) || []).length;
  const c8 = (s.match(/html\[data-qm-ground="1"\] #mapGrid \.tile\.shore\{/g) || []).length;
  ok(c1 === 2 && c2 === 1 && c3 === 1 && c4 === 1 && c5 === 1 && c6 === 1 && c7 === 1 && c8 === 1,
     'client 水岸补丁齐全 ' + p.split('/').slice(-2).join('/'), [c1,c2,c3,c4,c5,c6,c7,c8].join(','));
}
console.log(`SHORE_SUMMARY PASS ${pass} / FAIL ${fail}`);
process.exit(fail ? 1 : 0);