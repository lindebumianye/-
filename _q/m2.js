const fs = require('fs');
const oldJ = JSON.parse(fs.readFileSync('E:/安卓工程/契约/快照/大城贴图前_关键文件/大地图.json', 'utf8'));
const curJ = JSON.parse(fs.readFileSync('E:/安卓工程/大地图.json', 'utf8'));
console.log('OLD meta keys', Object.keys(oldJ.meta).join(','));
for (const k of ['2w地块迁移', '第6批后地块迁移', '第7批后地图改动', '铁家城替换记录', '第8批地图调整']) {
  console.log('--- OLD meta.' + k + ':', JSON.stringify(oldJ.meta[k]).slice(0, 700));
}
console.log('--- OLD PLACE_AREAS with special fields');
for (const [k, v] of Object.entries(oldJ.PLACE_AREAS)) {
  const sp = Object.keys(v).filter(x => /形状|建筑|历史|石墙|矩形|迁移|替换/.test(x));
  if (sp.length) console.log(k, 'total', v.总格数, 'r,c', v.r, v.c, 'shape', v.形状, 'keys', sp.join(','));
}
console.log('--- OLD PLACES categories', Object.values(oldJ.PLACES).reduce((m, p) => { m[p.类别] = (m[p.类别] || 0) + 1; return m; }, {}));
console.log('--- CUR PLACES categories', Object.values(curJ.PLACES).reduce((m, p) => { m[p.类别] = (m[p.类别] || 0) + 1; return m; }, {}));
const OLD_DAZHAI = ['乔家','巴家','武家·武仪山','夏家','羊家','侯家','蟾鸣山·贾家','池家','柴家·人烟山','白家','熊家','古月家'];
console.log('--- CUR 12 大寨 lookups');
for (const k of OLD_DAZHAI) {
  const p = curJ.PLACES[k] || curJ.PLACE_AREAS[k];
  console.log(k, 'place?', !!curJ.PLACES[k], 'area?', !!curJ.PLACE_AREAS[k], p ? `${p.类别 || ''} r${p.r} c${p.c} 总${p.总格数 || (p.区域 && p.区域.总格数)}` : '');
}
// current 12大寨 boundary calc
const cats = Object.values(curJ.PLACES).reduce((m, p) => { m[p.类别] = (m[p.类别] || 0) + 1; return m; }, {});
console.log('all cur place names with 家/寨/城:', Object.keys(curJ.PLACES).filter(x => /家|寨|城|山/.test(x)).join(' | '));