/* 线上冒烟：江滩平铺首领 + 新点位挂表 + 客户端补丁 */
const fs = require('fs');
const E = require('/opt/qms/engine.js');
const T = JSON.parse(fs.readFileSync('/opt/qms/历练点怪物表.json', 'utf8'));
console.log('引擎导出:', Object.keys(E).slice(0, 8).join(','), '| WORLD?', !!E.WORLD);
const map = {};
for (const r of T.地点映射) if (r.已挂载) map[r.地图地点] = r.怪表点位;
console.log('映射条数', Object.keys(map).length);
for (const n of ['江口', '黄果山', '玄冥山', '剑断山谷', '悲风山脉']) {
  const a = E.WORLD.PLACE_AREAS[n];
  console.log(n, '| 边缘', a && a.边缘, '| 深处', JSON.stringify(a && a.深处), '| 挂表', map[a && a.边缘] || '-');
}
// 江口边缘格连打 200 次，统计首领率
const a = E.WORLD.PLACE_AREAS['江口'];
const flat = {}; flat[a.边缘] = 1;
let n = 0, boss = 0, hit = 0;
const rng = () => Math.random();
for (let i = 0; i < 400; i++) {
  const r = E.encounter('江口', a.边缘, { cd: 0, miss: 0 }, rng, map, E.WORLD.DEEP_TILES, flat);
  if (r.hit) { hit++; if (r.tier === 'boss') boss++; }
}
console.log('江口边缘 400 次：遇怪', hit, '首领', boss, '≈', (boss / 400 * 100).toFixed(1) + '%');
const c = fs.readFileSync('/opt/qms/server/client.html', 'utf8');
console.log('客户端 555?', /黄果老猿眼/.test(c), '| 黄果老猿眼', c.includes('黄果老猿眼'), '| 版本戳', (c.match(/QM_BUILD_ID='([^']+)'/) || [])[1]);
console.log('历练点字段', Object.keys(T.历练点[0]).join(','));
