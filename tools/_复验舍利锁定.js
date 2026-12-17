// 复验：按服务端现在的过滤口径，自由合炼还能不能出舍利
const fs = require('fs'), path = require('path');
const ROOT = 'E:/安卓工程';
const G = require(path.join(ROOT, '自创蛊_算法.js'));
const C = JSON.parse(fs.readFileSync(path.join(ROOT, 'server/自创蛊_运行时.json'), 'utf8').replace(/^\uFEFF/, ''));
const SARI = ['青铜舍利蛊', '赤铁舍利蛊', '白银舍利蛊', '黄金舍利蛊', '紫晶舍利蛊'];
const MATS = C.材料;
// 与服务端一致：可产出 !== false 且不在舍利名单
const P = Object.values(C.原型).filter(x => x && x['可产出'] !== false && SARI.indexOf(x['名称']) < 0);
const top = Object.values(MATS).filter(m => m && m.F != null)
  .map(m => ({ m, s: Number((m.E || {})['人'] || 0) + Number((m.E || {})['金'] || 0) }))
  .filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 14).map(x => x.m['名称']);
let hit = 0, total = 0;
for (let i = 0; i < top.length; i++) for (let j = i; j < top.length; j++) for (let k = j; k < top.length; k++) {
  const names = [top[i], top[j], top[k]];
  const items = names.map(n => ({ 名称: n, 数量: 1 }));
  const pool = {}; names.forEach(n => pool[n] = MATS[n]);
  let r; try { r = G.createGu(items, pool, P, null, { random: () => 0.5 }, true); } catch (e) { continue; }
  total++;
  const all = [String(r['产物'])].concat((r['候选TOP5'] || []).map(x => String(x[1])));
  if (all.some(n => /舍利/.test(n))) { hit++; if (hit <= 5) console.log('  仍出现舍利：' + names.join('+') + ' → ' + r['产物']); }
}
console.log('原口径候选 ' + Object.keys(C.原型).length + ' → 现在 ' + P.length + '（少 ' + (Object.keys(C.原型).length - P.length) + ' 条舍利原型）');
console.log('穷举 ' + total + ' 组，产物或 TOP5 出现舍利的组合：' + hit + ' 组');
// 赌石池同口径检查
const rev = (() => { try { return Object.values(JSON.parse(fs.readFileSync(path.join(ROOT, '修订图鉴数据.json'), 'utf8').replace(/^\uFEFF/, ''))['蛊虫']); } catch (e) { return []; } })();
const sariInCodex = rev.filter(g => /舍利/.test(String(g && g['名称']))).map(g => g['名称']);
console.log('图鉴里舍利条数：' + sariInCodex.length + '（' + sariInCodex.join('、') + '）→ 赌石/蛊铺池已按 SARI_NO_OUT 过滤');