// 战斗特性缺口审计：meta(蛊虫战斗表) 的 effect 类型 + mob(怪物) 的 trait 类型，
// 逐个统计它在 engine.js 里作为字符串字面量出现的次数，作为「有没有结算分支」的粗筛。
// 用法：node tools\审战斗.js
const fs = require('fs');
const path = require('path');
const ROOT = 'E:\\安卓工程';
const E = require(path.join(ROOT, 'engine.js'));
const meta = E.GU_BATTLE.meta;
const src = fs.readFileSync(path.join(ROOT, 'engine.js'), 'utf8');

function countOf(t) {
  const esc = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp('[\'"]' + esc + '[\'"]', 'g');
  return (src.match(re) || []).length;
}

console.log('=== effect 类型（次数少/0 = 可能只有数据、没结算分支） ===');
const eff = meta.统计.effect类型;
const rows = Object.keys(eff).map(t => [t, eff[t], countOf(t)]);
rows.sort((a, b) => a[2] - b[2] || a[0].localeCompare(b[0]));
for (const [t, c, n] of rows) console.log(String(n).padStart(4), String(c).padStart(5), t);

console.log('\n=== trait 类型 ===');
const tm = {};
for (const k of Object.keys(E.GU_BATTLE.mob || {})) {
  for (const tr of (E.GU_BATTLE.mob[k].traits || [])) tm[tr.type] = (tm[tr.type] || 0) + 1;
}
const trows = Object.keys(tm).map(t => [t, tm[t], countOf(t)]);
trows.sort((a, b) => a[2] - b[2] || a[0].localeCompare(b[0]));
for (const [t, c, n] of trows) console.log(String(n).padStart(4), String(c).padStart(5), t);