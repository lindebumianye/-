#!/usr/bin/env node
/* 查战斗表现.js —— 野怪「战斗表现（traits）」覆盖护栏
 *
 * 背景：v0.4.18 给青茅山补了 6 个历练点（+17 只怪），但没重跑
 *   runtime/建蛊虫战斗表.py 的怪物段，于是 engine.js 的 GU_BATTLE.mob
 *   仍是旧 57 只 —— 新怪只有数值，特点/首领特性/附带一条都不结算。
 *   这是典型「修一处漏一处」，所以判定收敛成这一份脚本 + 白名单。
 *
 * 三条断言：
 *   1) 怪表里的每只怪，在 怪物战斗表现.json 里都有条目（白名单除外）；
 *   2) engine.js 内嵌 GU_BATTLE.mob 的键集合 == 怪物战斗表现.json 的键集合
 *      （防止「改了 json 忘了重建 engine」再次发生）；
 *   3) 白名单里不允许留已经落地的条目（白名单只能缩，不能烂）。
 *
 * 用法：node tools/查战斗表现.js        → 0 通过 / 1 有缺口
 *      node tools/查战斗表现.js --list → 打印全部缺口明细
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const P = {
  mob: [path.join(ROOT, '历练点怪物表.json'), path.join(ROOT, 'runtime', '历练点怪物表.json')],
  show: [path.join(ROOT, '怪物战斗表现.json'), path.join(ROOT, 'runtime', '怪物战斗表现.json')],
  engine: [path.join(ROOT, 'engine.js'), path.join(ROOT, 'runtime', 'engine.js')],
  white: path.join(ROOT, '契约', '已知缺口_战斗表现.json')
};
const pick = arr => arr.find(p => fs.existsSync(p)) || null;
const L = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const uniq = a => [...new Set(a)];

const mobP = pick(P.mob), showP = pick(P.show), engP = pick(P.engine);
if (!mobP || !showP || !engP) {
  console.log('FAIL 缺少输入文件：' + [!mobP && '历练点怪物表.json', !showP && '怪物战斗表现.json', !engP && 'engine.js'].filter(Boolean).join('、'));
  process.exit(1);
}

const table = L(mobP);
const show = (L(showP).怪物) || {};
const wants = [];
for (const pt of table.历练点 || []) {
  for (const m of pt.普通怪 || []) wants.push({ 名: m.名称, 点: pt.名称, 类: '普通怪' });
  if (pt.首领) wants.push({ 名: pt.首领.名称, 点: pt.名称, 类: '首领' });
}
const uniqWants = new Map();
for (const w of wants) if (!uniqWants.has(w.名)) uniqWants.set(w.名, w);

/* engine 内嵌 mob 键集合（GU_BATTLE.mob = 一行 JSON） */
let engineMob = null;
try {
  const eng = fs.readFileSync(engP, 'utf8');
  const m = eng.match(/mob:\s*(\{.*?\}),\s*\n\s*tiers:/s) || eng.match(/mob:\s*(\{[\s\S]*?\}),\s*\n\s*tiers:/);
  if (m) engineMob = new Set(Object.keys(JSON.parse(m[1])));
} catch (e) {
  console.log('FAIL engine.js 的 GU_BATTLE.mob 解析失败：' + String(e.message).slice(0, 80));
  process.exit(1);
}

const white = fs.existsSync(P.white) ? (L(P.white).待落地 || []) : [];
const whiteSet = new Set(white);

const missing = [...uniqWants.keys()].filter(n => !show[n]);
const newGap = missing.filter(n => !whiteSet.has(n));
const stale = white.filter(n => !missing.includes(n));
const noTrait = [...uniqWants.keys()].filter(n => show[n] && !(show[n].traits || []).length);

const engMissing = engineMob ? [...Object.keys(show)].filter(n => !engineMob.has(n)) : [];
const engExtra = engineMob ? [...engineMob].filter(n => !show[n]) : [];

const bad = [];
if (newGap.length) bad.push('新增无战斗表现的怪 ' + newGap.length + ' 只');
if (stale.length) bad.push('白名单已落地但未删 ' + stale.length + ' 条');
if (engMissing.length || engExtra.length) bad.push('engine 与 json 不一致（engine 缺 ' + engMissing.length + ' / 多 ' + engExtra.length + '）');

console.log('怪表怪 ' + uniqWants.size + ' 只 | 战斗表现 ' + Object.keys(show).length +
  ' 只 | 缺口 ' + missing.length + ' | 白名单 ' + whiteSet.size + ' | 新增缺口 ' + newGap.length);
if (engineMob) console.log('engine GU_BATTLE.mob ' + engineMob.size + ' 只（与 json 一致：' + (!engMissing.length && !engExtra.length) + '）');

if (process.argv.includes('--list')) {
  if (missing.length) {
    console.log('\n缺口明细（点／怪／类型）：');
    for (const n of missing) {
      const w = uniqWants.get(n);
      console.log('  - ' + w.点 + '／' + n + '（' + w.类 + '）' + (whiteSet.has(n) ? '〔白名单·待实现机制〕' : '〔未登记白名单〕'));
    }
  }
  if (noTrait.length) console.log('\n已登记但 traits 为空 ' + noTrait.length + ' 只：' + noTrait.join('、'));
}

if (bad.length) {
  console.log('FAIL ' + bad.join('；'));
  if (newGap.length) console.log('     新增缺口：' + newGap.slice(0, 12).join('、'));
  if (stale.length) console.log('     过期白名单：' + stale.slice(0, 12).join('、'));
  if (engMissing.length) console.log('     engine 缺：' + engMissing.slice(0, 12).join('、'));
  if (engExtra.length) console.log('     engine 多：' + engExtra.slice(0, 12).join('、'));
  process.exit(1);
}
console.log('PASS 战斗表现覆盖与白名单一致（白名单 ' + whiteSet.size + ' 条待下一轮落地）');