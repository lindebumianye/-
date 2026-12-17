// 校验建筑总表对全图建筑格的覆盖率（长键优先），并列出未覆盖格
const fs = require('fs');
const d = JSON.parse(fs.readFileSync('E:/安卓工程/大地图.json', 'utf8').replace(/^\uFEFF/, ''));
const T = JSON.parse(fs.readFileSync('E:/安卓工程/建筑总表.json', 'utf8').replace(/^\uFEFF/, ''));
const PLACES = d.PLACES;
const rules = [];
T['建筑'].forEach(b => (b['匹配'] || []).forEach(k => rules.push({ k, b })));
rules.sort((a, b) => b.k.length - a.k.length);
function find(name) {
  for (const r of rules) if (String(name).indexOf(r.k) >= 0) return r.b;
  return null;
}
const tiles = new Set();
for (const row of d.grid) for (const t of row) if (t && !PLACES[t]) tiles.add(t);
const isBld = t => find(t) || /商铺|客栈|酒肆|蛊室|学堂|演武|悬赏|缉魔|库房|铁匠|内务堂|议事堂|家主阁|城主府|藏蛊楼|园林|客舍|棚户|货栈|税卡|城门|寨门|早点铺|治疗|兵器|传承|蜂箱|聚材坊|酒场|鱼鳞盘|赌石|解石/.test(t);
const hit = {}, miss = [];
for (const t of tiles) {
  if (!isBld(t)) continue;
  const b = find(t);
  if (b) hit[b['键']] = (hit[b['键']] || 0) + 1; else miss.push(t);
}
console.log('=== 覆盖统计 ===');
Object.entries(hit).sort((a, b) => b[1] - a[1]).forEach(([k, n]) => {
  const b = T['建筑'].find(x => x['键'] === k);
  console.log('  ' + String(n).padStart(4) + '  ' + k + '（' + b['标签'] + '）');
});
const total = Object.values(hit).reduce((a, b) => a + b, 0);
console.log('已覆盖建筑格 ' + total + '，未覆盖 ' + miss.length);
if (miss.length) console.log('未覆盖：' + miss.slice(0, 40).join('、'));
// 台词/功能自检
console.log('\n=== 条目自检 ===');
let bad = 0;
for (const b of T['建筑']) {
  const L = b['台词'] || {};
  const n = (L['冷'] || []).length + (L['常'] || []).length + (L['熟'] || []).length;
  if (!n || !(b['情报'] || []).length || !(b['功能'] || []).length) { console.log('  ✗ ' + b['键'] + ' 台词' + n + ' 情报' + (b['情报'] || []).length + ' 功能' + (b['功能'] || []).length); bad++; }
}
console.log(bad ? '有 ' + bad + ' 条不合格' : '21 条全部有台词 / 情报 / 功能');
const funcs = {};
T['建筑'].forEach(b => (b['功能'] || []).forEach(f => funcs[f.id] = (funcs[f.id] || 0) + 1));
console.log('功能 id：' + Object.keys(funcs).join('、'));