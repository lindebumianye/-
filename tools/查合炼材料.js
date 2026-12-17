/* tools/查合炼材料.js —— v0.4.19 合炼配方的「材料未入册」护栏
 *
 * 背景：合炼配方表里有 48 条明确 不可合炼，但另有一批标着「可合炼」，
 * 输入材料却不在 材料图鉴 / 材料获取方式 / 新增材料表 里，玩家拿不到 → 死配方。
 * 这些材料在 掉落表 / 新增材料掉落明细 / 2r数据 里也查不到任何来源，
 * 所以不能靠「补个获取方式」糊过去（那等于编数据）。
 * 这里把现状固化成清单：白名单内 = 已知待补，白名单外新增 = FAIL。
 *
 * 用法：node tools\查合炼材料.js [--list]
 * 退出码 1 = 出现白名单外的新缺口，或白名单条目已被补上却没删。
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const R = path.join(ROOT, 'runtime');
const J = f => JSON.parse(fs.readFileSync(path.join(R, f), 'utf8'));

const recipe = J('合炼配方表.json').配方;
const guNames = new Set([
  ...J('蛊虫图鉴.json').蛊虫.map(g => g.名称),
  ...Object.keys(J('修订蛊虫收录表.json').蛊虫 || {}),
]);
const matNames = new Set([
  ...J('材料图鉴.json').材料.map(m => m.名称),
  ...Object.keys(J('材料获取方式.json').获取方式),
  ...Object.keys(J('新增材料表.json').材料 || {}),
]);
const WL = JSON.parse(fs.readFileSync(path.join(ROOT, '契约', '已知缺口_合炼材料.json'), 'utf8'));
const known = new Set(WL.待补材料 || []);

const split = s => String(s || '').split(/[＋+、／/]/)
  .map(x => x.replace(/\[新增\]/g, '').trim()).filter(Boolean);

const missing = {};   // 材料名 → 用它的配方编号
let dead = 0, live = 0;
for (const id of Object.keys(recipe)) {
  const r = recipe[id];
  if (!r.可合炼) continue;
  let names = [];
  for (const m of (r.输入材料 || [])) names = names.concat(typeof m === 'string' ? split(m) : [m.名称 || m.n]);
  for (const m of (r.新增材料 || [])) names = names.concat(typeof m === 'string' ? split(m) : [m.名称 || m.n]);
  const bad = [...new Set(names)].filter(n => n && !matNames.has(n) && !guNames.has(n));
  if (bad.length) { dead++; for (const b of bad) (missing[b] = missing[b] || []).push(id); }
  else live++;
}

const missNames = Object.keys(missing).sort();
const fresh = missNames.filter(n => !known.has(n));            // 白名单外新增
const healed = [...known].filter(n => !missing[n]);             // 已补上但没删白名单

console.log('配方 ' + Object.keys(recipe).length + ' 条（可合炼 ' + (dead + live) + '）'
  + ' | 材料齐全 ' + live + ' | 材料未入册 ' + dead + ' 条配方 / ' + missNames.length + ' 种材料');
console.log('白名单 ' + known.size + ' 种 | 白名单外新增 ' + fresh.length + ' | 已补未删 ' + healed.length);
if (process.argv.includes('--list')) {
  for (const n of missNames) console.log('  ' + (known.has(n) ? '·' : '!') + ' ' + n + '  ← ' + missing[n].join(','));
}
if (fresh.length) console.log('新增缺口：' + fresh.join('、'));
if (healed.length) console.log('已补上但仍挂在白名单：' + healed.join('、'));
const ok = fresh.length === 0 && healed.length === 0;
console.log((ok ? 'PASS' : 'FAIL') + ' 合炼材料缺口与白名单一致');
process.exit(ok ? 0 : 1);