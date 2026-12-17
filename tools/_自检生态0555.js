/* v0.5.55 生态自检：势力不刷怪 / 江滩首领平铺 / 青茅山非竹林不刷 */
const fs = require('fs');
const E = require('E:/安卓工程/engine.js');
const D = JSON.parse(fs.readFileSync('E:/安卓工程/历练点怪物表.json', 'utf8').replace(/^\uFEFF/, ''));
const WILD = ['资源', '危险', '禁地', '群山'];
const m = {};
for (const row of D.地点映射.filter(r => r.已挂载)) {
  const P = E.WORLD.PLACES[row.地图地点];
  if (P && P.类别 === '寨内建筑') continue;
  const a = E.WORLD.PLACE_AREAS[row.地图地点];
  if (a) { m[a.边缘] = row.怪表点位; if (a.深处) m[a.深处] = row.怪表点位; }
  else m[row.地图地点] = row.怪表点位;
}
const fb = D.地点映射.find(r => r.已挂载);
for (const [name, a] of Object.entries(E.WORLD.PLACE_AREAS)) {
  if (a.来源 === '原青茅山' || m[a.边缘]) continue;
  const P = E.WORLD.PLACES[name];
  if (!P || WILD.indexOf(P.类别) < 0) continue;
  m[a.边缘] = fb.怪表点位; if (a.深处) m[a.深处] = fb.怪表点位;
}
const flat = {};
for (const n of ['江口', '江湾', '深水', '碧口', '碧湾', '深潭', '黄湾', '深淤', '黄口']) {
  const a = E.WORLD.PLACE_AREAS[n];
  if (a) { flat[a.边缘] = 1; if (a.深处) flat[a.深处] = 1; }
}
const DEEP = E.WORLD.DEEP_TILES || {};
const t = (a, b) => E.encounter(a, b, {}, () => 0.5, m, DEEP, flat);

let fail = 0;
const chk = (label, ok, extra) => { console.log((ok ? '✓ ' : '✗ ') + label + (extra ? '  ' + extra : '')); if (!ok) fail++; };

// 1. 江滩：首领段放开
for (const n of ['江口', '江湾', '深水', '碧口', '碧湾', '深潭', '黄湾', '深淤', '黄口']) {
  const a = E.WORLD.PLACE_AREAS[n];
  const r = t(a.边缘, a.边缘);
  chk('江滩首领段 ' + n, r.rateBoss === 0.15 && r.mobPoint === n, JSON.stringify({ boss: r.rateBoss, point: r.mobPoint }));
}
// 2. 势力：不刷怪
for (const n of ['影宗', '商家·商家城', '武家·武仪山', '铁家·万程山', '池家', '夏家', '巴家', '侯家', '翼家', '柴家·人烟山', '乔家', '羊家·鬼手山', '五毒教', '姚家', '飞家', '罗家·天蓝山', '蟾鸣山·贾家']) {
  const P = E.WORLD.PLACES[n], a = E.WORLD.PLACE_AREAS[n];
  const tile = a ? a.边缘 : n;
  const r = t(tile, tile);
  chk('势力安全 ' + n, !m[tile] && r.rateNormal === 0, 'tile=' + tile);
}
// 3. 青茅山：自家地块不刷（竹林仍刷）
chk('青茅山 非竹林不刷', !m['青茅山'], '');
const bamboo = t('竹林', '竹林');
chk('竹林照旧刷野猪', bamboo.rateNormal > 0 && bamboo.mobPoint == null, JSON.stringify({ n: bamboo.rateNormal }));
const bambooDeep = t('竹林深处', '竹林深处');
chk('竹林深处首领段照旧', bambooDeep.rateBoss === 0.15, JSON.stringify({ b: bambooDeep.rateBoss }));
// 4. 新点抽检：直接点位 + 深处
for (const n of ['黄果山', '玄冥山', '百兽山', '紫幽山', '剑断山谷', '江心大漩涡·尸皇芋顶天']) {
  const a = E.WORLD.PLACE_AREAS[n];
  const r = t(a.边缘, a.边缘);
  const rd = t(a.深处, a.深处);
  chk('新点挂表 ' + n, r.mobPoint === n && (!a.深处 || (rd.mobPoint === n && rd.rateBoss === 0.15)),
    JSON.stringify({ point: r.mobPoint, 深处首领: rd.rateBoss }));
}
// 5. 覆盖率：野外类别点位必须都在 m 里
let miss = [];
for (const [name, P] of Object.entries(E.WORLD.PLACES)) {
  if (WILD.indexOf(P.类别) < 0) continue;
  const a = E.WORLD.PLACE_AREAS[name];
  const tile = a ? a.边缘 : name;
  if (!m[tile]) miss.push(name);
}
chk('野外点位全覆盖', miss.length === 0, miss.join('、'));
console.log(fail ? ('\n失败 ' + fail + ' 项') : '\n全部通过');
process.exit(fail ? 1 : 0);