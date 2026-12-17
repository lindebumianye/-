// P1-B：数值与状态一致性
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = 'E:/安卓工程';
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));
const box = { console, Math, JSON, Date, Set, Map, Object, Array, Number, String, Boolean, parseInt, parseFloat, isNaN, RegExp, Error };
box.window = box; box.globalThis = box; box.self = box; box.module = { exports: {} };
vm.createContext(box);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'engine.js'), 'utf8'), box, { timeout: 60000 });
const E = box.ENGINE;

const CX = (() => { const d = rd('修订图鉴数据.json'); return Array.isArray(d.蛊虫) ? d.蛊虫 : Object.values(d.蛊虫); })();
const codexOf = {}; CX.forEach(g => codexOf[g.名称] = g);
const GB = E.GU_BATTLE.gu || {};
const names = Object.keys(GB);

/* 锚点 */
const ANCHOR_SINGLE = [0, 124, 240, 950, 2850, 9500, 26000, 72000, 200000];
const ANCHOR_AOE = [0, 100, 240, 950, 1900, 8000, 22000, 61000, 170000];

/* 1. 基础字段 */
let noZy = [], noCd = [], noEff = [], zyDiff = [];
for (const n of names) {
  const g = GB[n], c = codexOf[n] || {};
  if (!(Number(g.真元) > 0)) noZy.push(n + '=' + g.真元);
  if (!(Number(g.冷却) >= 1)) noCd.push(n + '=' + g.冷却);
  if (!Array.isArray(g.effects) || !g.effects.length) noEff.push(n);
  if (c.真元 != null && Number(c.真元) !== Number(g.真元)) zyDiff.push(n + ' 图鉴' + c.真元 + '/表' + g.真元);
}
console.log('=== 1. 战斗表基础字段（' + names.length + ' 条）===');
console.log('  真元 ≤0：' + noZy.length + (noZy.length ? ' → ' + noZy.slice(0, 10).join('、') : ''));
console.log('  冷却 <1：' + noCd.length + (noCd.length ? ' → ' + noCd.slice(0, 10).join('、') : ''));
console.log('  effects 为空：' + noEff.length + (noEff.length ? ' → ' + noEff.slice(0, 10).join('、') : ''));
console.log('  图鉴真元与表不一致：' + zyDiff.length + (zyDiff.length ? ' → ' + zyDiff.slice(0, 10).join('；') : ''));

/* 2. 伤害锚点 */
let outliers = [];
for (const n of names) {
  const g = GB[n], T = Math.min(8, Math.max(1, Number(g.转数) || 1));
  const dmg = (g.effects || []).filter(e => e.type === 'damage');
  if (!dmg.length) continue;
  const aoe = dmg.some(e => Number(e.count) > 1 || e.target === 'all');
  const anchor = (aoe ? ANCHOR_AOE : ANCHOR_SINGLE)[T];
  const v = Math.max(...dmg.map(e => Number(e.value) || 0));
  const ratio = v / anchor;
  if (ratio > 2.5 || ratio < 0.35) outliers.push(n + '(' + T + '转' + (aoe ? '群' : '单') + ') ' + v + ' / 锚' + anchor + ' = ' + ratio.toFixed(2));
}
console.log('\n=== 2. 伤害偏离锚点（>2.5x 或 <0.35x）===');
console.log('  ' + outliers.length + ' 条');
outliers.slice(0, 25).forEach(x => console.log('   · ' + x));

/* 3. 状态合法性 */
const legal = new Set(['可用·战斗', '可用·非战斗', '已收录·未实装', '已收录·重复条目', '暂时不可使用']);
const badStatus = {}, conflict = [];
for (const g of CX) {
  const s = String(g.状态 || '');
  if (!legal.has(s)) badStatus[s] = (badStatus[s] || 0) + 1;
  const inBattle = !!GB[g.名称];
  if (/可用·战斗/.test(s) && !inBattle) conflict.push(g.名称 + '（状态可用·战斗，但不在战斗表）');
  if (/可用·非战斗/.test(s) && inBattle) conflict.push(g.名称 + '（状态可用·非战斗，却在战斗表）');
}
console.log('\n=== 3. 图鉴状态字段 ===');
console.log('  非法取值：' + JSON.stringify(badStatus));
console.log('  状态与落点矛盾：' + conflict.length + (conflict.length ? ' → ' + conflict.slice(0, 15).join('、') : ''));

/* 4. 跨转系列 */
const series = {};
CX.forEach(g => { const r = g.转数范围; if (r) (series[r] = series[r] || []).push(g.名称 + '/' + g.转数); });
console.log('\n=== 4. 跨转系列 ===');
Object.entries(series).forEach(([r, arr]) => console.log('  转数范围 ' + r + '：' + arr.length + ' 条 → ' + arr.join('、')));

/* 5. 空壳/未实装是否进掉落或商店 */
const D = rd('掉落表.json'), D2 = rd('2r数据.json');
const dropNames = new Set();
(D.蛊虫掉落索引 || []).forEach(x => dropNames.add(typeof x === 'string' ? x : (x.名称 || x.蛊名)));
(D.补录蛊 || []).forEach(x => dropNames.add(typeof x === 'string' ? x : (x.名称 || x.蛊名)));
const watch = ['白莲巨蚕蛊', '藤讯蛊', '饭袋草蛊', '酒囊花蛊', '灵光一闪蛊'];
console.log('\n=== 5. 未实装/重复条目是否仍可产出 ===');
watch.forEach(n => {
  const g = codexOf[n] || {};
  console.log('  · ' + n + '：状态=' + g.状态 + '｜在掉落表=' + (dropNames.has(n) ? '是' : '否') +
    '｜在原型=' + (!!rd('server/自创蛊_运行时.json').原型[n] ? '是' : '否'));
});

/* 6. 图鉴「效果」与战斗表 effects 的一致性 */
let mismatch = [];
for (const n of names) {
  const g = GB[n], c = codexOf[n] || {};
  const effTxt = JSON.stringify(g.effects || []);
  if (c.效果 && !c.效果.includes('未实装') && effTxt.length < 6) mismatch.push(n);
}
console.log('\n=== 6. 效果文本与 effects 空转 ===');
console.log('  ' + mismatch.length + ' 条');