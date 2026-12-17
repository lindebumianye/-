const E = require('E:/安卓工程/runtime/engine.js');
const it = E.ITEM_FIXED || {};
const keys = Object.keys(it);
console.log('材料条数', keys.length);
const want = ['蛟珠', '蛟筋', '鼍龙骨', '淤心泥', '鱼龙鳞', '赤鳞', '江口蚌珠', '鳄甲', '蟒皮', '龟甲', '碧甲片', '鼍龙皮', '元石'];
for (const w of want) console.log(' ', w, w in it ? '有 ' + JSON.stringify(it[w]).slice(0, 90) : '× 无');
// 江滩生态里列的材料是否都在表里
const W = E.WORLD;
for (const k of ['江口', '江湾', '深水', '碧口', '碧湾', '深潭', '黄口', '黄湾', '深淤']) {
  const eco = (W.PLACES[k] || {}).生态 || {};
  console.log(k, '生物', (eco.生物 || []).join('/'), '| 掉落', (eco.掉落材料 || []).map(m => m + (m in it ? '✓' : '✗')).join('/'));
}