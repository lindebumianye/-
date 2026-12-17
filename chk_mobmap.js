const fs = require('fs');
const E = require('E:/安卓工程/runtime/engine.js');
const MT = JSON.parse(fs.readFileSync('E:/安卓工程/历练点怪物表.json', 'utf8'));
// 复刻 server/index.js 的 MOB_TILES 构建逻辑
const m = {};
for (const row of MT.地点映射.filter(r => r.已挂载)) {
  const P = E.WORLD.PLACES[row.地图地点];
  if (P && P.类别 === '寨内建筑') continue;
  const a = E.WORLD.PLACE_AREAS[row.地图地点];
  if (a) { m[a.边缘] = row.怪表点位; m[a.深处] = row.怪表点位; }
  else m[row.地图地点] = row.怪表点位;
}
const fb = MT.地点映射.find(r => r.已挂载);
for (const [name, a] of Object.entries(E.WORLD.PLACE_AREAS)) {
  if (a.来源 !== '原青茅山' && !m[a.边缘]) { m[a.边缘] = fb.怪表点位; m[a.深处] = fb.怪表点位; }
}
const beach = ['江口', '江湾', '深水', '碧口', '碧湾', '深潭', '黄口', '黄湾', '深淤'];
const by = Object.fromEntries(MT.历练点.map(p => [p.名称, p]));
let bad = 0;
for (const k of beach) {
  const edge = E.WORLD.PLACE_AREAS[k].边缘;
  const pt = m[edge] || '×无';
  const row = by[pt];
  const ok = pt === k;
  if (!ok) bad++;
  console.log((ok ? 'OK ' : '!! ') + k + ' → 怪表点位 ' + pt +
    (row ? '  普通 ' + row.普通怪.map(x => x.名称).join('/') + ' 首领 ' + (row.首领 ? row.首领.名称 : '-') : ''));
}
console.log('兜底点位是:', fb.怪表点位, '| 未命中数', bad);
console.log('全部映射条数', Object.keys(m).length);