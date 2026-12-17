/* 查遇敌覆盖：所有「可进入的危险地点」都必须挂上怪表，否则走过去永远不遇敌。
 * 复刻 server/index.js 里 MOB_TILES 的构造（阶段2b/2c/2d/2l 口径），
 * 逐点核对「边缘 / 深处」地形是否登记到 mobTiles。
 * 用法：node tools\查遇敌覆盖.js        （有缺口 → 退出码 1）
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const E = require(path.join(ROOT, 'engine.js'));
const T = JSON.parse(fs.readFileSync(path.join(ROOT, '历练点怪物表.json'), 'utf8'));

const W = E.WORLD;

/* ---------- 复刻服务端 MOB_TILES ---------- */
function buildMobTiles() {
  const m = {};
  for (const row of T.地点映射.filter(r => r.已挂载)) {
    const P = W.PLACES[row.地图地点];
    if (P && P.类别 === '寨内建筑') continue;       // 寨内不刷怪
    const a = W.PLACE_AREAS[row.地图地点];
    if (a) { m[a.边缘] = row.怪表点位; m[a.深处] = row.怪表点位; }
    else m[row.地图地点] = row.怪表点位;
  }
  const fb = T.地点映射.find(r => r.已挂载);
  if (fb) for (const [name, a] of Object.entries(W.PLACE_AREAS)) {
    if (a.来源 !== '原青茅山' && !m[a.边缘]) { m[a.边缘] = fb.怪表点位; m[a.深处] = fb.怪表点位; }
  }
  return m;
}
const MOB_TILES = buildMobTiles();
const MOB_BY_POINT = Object.fromEntries(T.历练点.map(p => [p.名称, p]));

/* ---------- 逐点核对 ---------- */
const rows = [];
for (const [name, P] of Object.entries(W.PLACES)) {
  const danger = P.类别 === '危险' || P.危险 === true;
  const enter = P.可进入 !== false;
  if (!danger) continue;
  const a = W.PLACE_AREAS[name];
  const edge = a ? a.边缘 : name;
  const deep = a ? a.深处 : null;
  const edgePoint = MOB_TILES[edge];
  const deepPoint = deep ? MOB_TILES[deep] : null;
  let state;
  if (!enter) state = '跳过（不可进入）';
  else if (P.类别 === '寨内建筑') state = '跳过（寨内建筑）';
  else if (edgePoint && (!deep || deepPoint)) state = 'OK';
  else state = '缺怪表';
  rows.push({ name, edge, deep, edgePoint, deepPoint, state, tier: P.推荐档位 || '' });
}

const bad = rows.filter(r => r.state === '缺怪表');
const ok = rows.filter(r => r.state === 'OK');
const skip = rows.filter(r => r.state.startsWith('跳过'));

console.log('危险地点合计 ' + rows.length + '：OK ' + ok.length + ' / 缺怪表 ' + bad.length + ' / 跳过 ' + skip.length);
for (const r of ok) {
  const P = MOB_BY_POINT[r.edgePoint];
  const pn = P ? ((P.普通怪 || []).length + ' 普通 + ' + (P.首领 ? '1 首领' : '无首领')) : '点位缺数据';
  console.log('  OK   ' + r.name + ' → ' + r.edgePoint + '（' + pn + '）');
}
for (const r of bad) console.log('  缺   ' + r.name + '（边缘 ' + r.edge + (r.deep ? ' / 深处 ' + r.deep : '') + '）');
for (const r of skip) console.log('  跳过 ' + r.name + '：' + r.state.replace('跳过', '').replace(/[（）]/g, ''));

/* ---------- 未挂清单一致性：清单里不该再出现「可进入的危险点」 ---------- */
const unwrappedKey = Object.keys(T).find(k => k.includes('地图未挂怪表'));
const stillBad = [];
if (unwrappedKey) {
  for (const n of T[unwrappedKey]) {
    const P = W.PLACES[n];
    if (P && (P.类别 === '危险' || P.危险 === true) && P.可进入 !== false) stillBad.push(n);
  }
}
if (stillBad.length) {
  console.log('\n未挂清单里仍有可进入的危险点：' + stillBad.join('、'));
}

/* ---------- 点位完整性：每个已挂载点位都得有普通怪和首领 ---------- */
const incomplete = [];
for (const row of T.地点映射.filter(r => r.已挂载)) {
  const p = MOB_BY_POINT[row.怪表点位];
  if (!p) { incomplete.push(row.怪表点位 + '（点位不存在）'); continue; }
  if (!(p.普通怪 || []).length) incomplete.push(row.怪表点位 + '（无普通怪）');
  if (!p.首领) incomplete.push(row.怪表点位 + '（无首领）');
}
if (incomplete.length) console.log('\n点位数据不完整：' + incomplete.join('、'));

const fail = bad.length + stillBad.length + incomplete.length;
if (fail) {
  console.log('\n结果：不通过，共 ' + fail + ' 处缺口');
  process.exit(1);
}
console.log('\n结果：通过（每个可进入的危险地点都能遇敌）');