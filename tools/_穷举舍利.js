// 穷举探针：舍利蛊在自由合炼(mode=create)里到底能不能被选中
const fs = require('fs'), path = require('path');
const ROOT = 'E:/安卓工程';
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));
const G = require(path.join(ROOT, '自创蛊_算法.js'));
const C = rd('server/自创蛊_运行时.json');
const MATS = C.材料, PROTOS = C.原型, RECIPES = C.配方 || {};
const P = Object.values(PROTOS);
const SARI = ['青铜舍利蛊', '赤铁舍利蛊', '白银舍利蛊', '黄金舍利蛊', '紫晶舍利蛊'];

console.log('=== 1. 配方表里有没有「输出=舍利」的配方 ===');
const rp = Object.keys(RECIPES).filter(k => /舍利/.test(String(RECIPES[k]['输出'] || RECIPES[k]['输出蛊虫'] || '')));
console.log('  命中 ' + rp.length + ' 条：' + rp.map(k => k + '[' + (RECIPES[k]['输出'] || RECIPES[k]['输出蛊虫']) + ' 可=' + RECIPES[k]['可'] + ' 停用=' + RECIPES[k]['停用'] + ']').join('、'));

console.log('\n=== 2. 自由合炼穷举：人道/金道料三三组合，看舍利能否进 TOP5 或被选中 ===');
const normE = e => String(e == null ? '' : e).replace(/道$/, '');
const cand = Object.values(MATS).filter(m => m && m.F != null && m['可作材料'] !== false);
const score = m => Number((m.E || {})['人'] || 0) + Number((m.E || {})['金'] || 0);
const top = cand.map(m => ({ m, s: score(m) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 14).map(x => x.m.名称);
const seen = {};
let chosen = 0;
for (let i = 0; i < top.length; i++) for (let j = i; j < top.length; j++) for (let k = j; k < top.length; k++) {
  const names = [top[i], top[j], top[k]];
  const items = names.map(n => ({ 名称: n, 数量: 1 }));
  const pool = {}; names.forEach(n => pool[n] = MATS[n]);
  let r; try { r = G.createGu(items, pool, P, null, { random: () => 0.5 }, true); } catch (e) { continue; }
  const list = (r['候选TOP5'] || []).map(x => x[1]);
  const hitTop = list.filter(n => /舍利/.test(n));
  if (hitTop.length) seen[names.join('+')] = 'TOP5:' + hitTop.join(',') + ' 产物=' + r['产物'];
  if (/舍利/.test(String(r['产物']))) { chosen++; console.log('  ★产物就是舍利：' + names.join('+') + ' → ' + r['产物'] + ' eff=' + r['有效匹配度']); }
}
const keys = Object.keys(seen);
console.log('  三料组合共试 ' + Math.round(top.length * (top.length + 1) * (top.length + 2) / 6) + ' 组；舍利进过 TOP5 的组合 ' + keys.length + ' 组；直接被选中 ' + chosen + ' 次');
keys.slice(0, 6).forEach(k => console.log('   · ' + k + ' → ' + seen[k]));

console.log('\n=== 3. 若给足人道料，舍利原型自身的匹配上限 ===');
for (const s of SARI) {
  const p = PROTOS[s]; if (!p) { console.log('  ' + s + '：无原型（不可产出）'); continue; }
  console.log('  ' + s + '：T' + p.T + ' 可产出=' + p['可产出'] + ' 必需=' + JSON.stringify(p['必需元素']) + ' E=' + JSON.stringify(p.E).slice(0, 80));
}