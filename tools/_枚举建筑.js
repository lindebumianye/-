// 枚举全图建筑类地块（去掉 一城·/外城·/编号 后归类），用于设计建筑注册表
const fs = require('fs');
const d = JSON.parse(fs.readFileSync('E:/安卓工程/大地图.json', 'utf8').replace(/^\uFEFF/, ''));
const PLACES = d.PLACES;
const norm = s => String(s)
  .replace(/^(一城|二城|三城|四城|五城|外城|内城)[·.]?/, '')
  .replace(/·\d+$/, '')
  .replace(/^(城主府|议事堂|顶级商铺|藏蛊楼|家主园林|贵客园林|园林客舍|演武场|演武报名处|演武报名接待处|美食区|赌石商铺|兵器铺|一转蛊虫商铺|二转蛊虫商铺|三转蛊虫商铺|高转蛊虫商铺|蛊材商铺|杂货商铺|凡人商铺|酒肆|客栈|商队货栈|商队棚户|通缉悬赏榜|城门税卡|低转蛊虫商铺|金道商铺|铁匠铺|内务堂|缉魔榜|治疗蛊师庐|蛊虫商铺)[·.]/, '');
const cnt = {}, raw = {};
for (const row of d.grid) for (const t of row) {
  if (!t || PLACES[t]) continue;
  if (!/商铺|客栈|酒肆|蛊室|学堂|演武|悬赏|缉魔|榜|库房|铁匠|内务堂|议事堂|家主阁|城主府|藏蛊楼|园林|客舍|棚户|货栈|税卡|城门|寨门|早点铺|治疗|兵器|传承|蜂箱|聚材坊|酒场|鱼鳞盘/.test(String(t))) continue;
  const k = norm(t);
  cnt[k] = (cnt[k] || 0) + 1;
  (raw[k] = raw[k] || new Set()).add(t);
}
const arr = Object.entries(cnt).sort((a, b) => b[1] - a[1]);
console.log('归类后建筑类型 ' + arr.length + ' 种，格数合计 ' + arr.reduce((a, x) => a + x[1], 0));
for (const [k, n] of arr) console.log(String(n).padStart(4) + '  ' + k + '   ← ' + [...raw[k]].slice(0, 3).join(' / '));