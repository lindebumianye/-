// P1-A2：引用完整性（精修版）——修掉上一版的解析误差，并加「名字形态异常」与「图鉴孤儿蛊」两项
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = 'E:/安卓工程';
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));
const norm = s => String(s == null ? '' : s).trim();
const SPLIT = /[,，、／\/＋+]/;

const box = { console, Math, JSON, Date, Set, Map, Object, Array, Number, String, Boolean, parseInt, parseFloat, isNaN, RegExp, Error };
box.window = box; box.globalThis = box; box.self = box; box.module = { exports: {} };
vm.createContext(box);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'engine.js'), 'utf8'), box, { timeout: 60000 });
const E = box.ENGINE;

const CX = (() => { const d = rd('修订图鉴数据.json'); return Array.isArray(d.蛊虫) ? d.蛊虫 : Object.values(d.蛊虫); })();
const GU = new Set(CX.map(g => norm(g.名称)));
const REC = rd('修订蛊虫收录表.json').蛊虫 || {};
const CRAFT = rd('server/自创蛊_运行时.json');
const D = rd('掉落表.json'), D2 = rd('2r数据.json');

/* ---------- 材料全集 ---------- */
const mats = new Set();
const addMat = n => {
  let s = norm(n);
  if (!s) return;
  SPLIT.test(s) ? s.split(SPLIT).forEach(x => { if (norm(x)) mats.add(norm(x)); }) : mats.add(s);
};
(rd('材料图鉴.json').材料 || []).forEach(m => addMat(m.名称));
Object.keys(CRAFT.材料 || {}).forEach(addMat);
Object.keys(D2.基础材料商铺 || {}).forEach(addMat);
Object.keys(rd('材料获取方式.json').获取方式 || {}).forEach(addMat);
(D.材料清单 || []).forEach(x => addMat(typeof x === 'string' ? x : (x.名称 || x.材料)));
(D.基础材料_商铺常驻 || []).forEach(x => addMat(typeof x === 'string' ? x : (x.名称 || x.材料)));
(D2.首领材料_不进商店 || []).forEach(addMat);
const isMat = n => mats.has(norm(n));

/* ---------- 1. 名字形态异常（带后缀 / 合并名 / 问号） ---------- */
console.log('=== 1. 名字形态异常 ===');
const weird = [];
for (const [f, obj, label] of [
  ['蛊虫战斗表.json', rd('蛊虫战斗表.json').蛊虫, '战斗表'],
  ['蛊虫加强表.json', (rd('蛊虫加强表.json').蛊虫 || []).reduce((a, x) => (a[x.名称] = x, a), {}), '加强表'],
  ['合炼配方表.json', rd('合炼配方表.json').配方, '配方'],
]) {
  for (const [k, v] of Object.entries(obj || {})) {
    const name = label === '加强表' ? k : (v && (v.名称 || v.输出蛊虫)) || k;
    if (/[（(].*档|[／\/]|\?\?\?|\[新增\]/.test(name) || (/[（(]/.test(name) && !GU.has(norm(name)))) {
      weird.push(label + '｜' + name);
    }
  }
}
[...new Set(weird)].slice(0, 40).forEach(x => console.log('  · ' + x));
console.log('  合计 ' + new Set(weird).size + ' 处');

/* ---------- 2. 配方闭环 ---------- */
console.log('\n=== 2. 配方闭环（输入/输出必须在图鉴或材料集合） ===');
const R = rd('合炼配方表.json').配方 || {};
let badOut = [], badIn = [], badMat = [];
for (const [id, r] of Object.entries(R)) {
  const out = norm(r.输出蛊虫);
  if (!GU.has(out)) badOut.push(id + '→' + out);
  for (const x of (r.输入蛊虫解析 || [])) {
    const n = norm(x && x.n);
    if (!n || x.泛称) continue;
    if (!GU.has(n)) badIn.push(id + '←' + n);
  }
  for (const m of (r.输入材料 || [])) {
    const s = norm(m);
    if (!s) continue;
    const okAny = isMat(s) || s.split(SPLIT).every(x => !norm(x) || isMat(norm(x)) || GU.has(norm(x)));
    if (!okAny) badMat.push(id + '←' + s);
  }
}
console.log('  输出不在图鉴：' + badOut.length + (badOut.length ? '\n    ' + badOut.join('\n    ') : ''));
console.log('  输入蛊不在图鉴：' + badIn.length + (badIn.length ? '\n    ' + badIn.join('\n    ') : ''));
console.log('  输入材料不在材料集合：' + badMat.length + (badMat.length ? '\n    ' + badMat.slice(0, 30).join('\n    ') : ''));

/* ---------- 3. 2r 掉落（只看 value） ---------- */
console.log('\n=== 3. 2r 掉落引用 ===');
const drItems = [];
for (const v of Object.values(D2.怪物掉落映射 || {})) {
  if (Array.isArray(v)) v.forEach(x => drItems.push(typeof x === 'string' ? x : (x.名称 || x.材料 || x.物品)));
  else if (v && typeof v === 'object') Object.keys(v).forEach(k => drItems.push(k));
}
for (const v of Object.values(D2.点位掉落池 || {})) {
  if (Array.isArray(v)) v.forEach(x => drItems.push(typeof x === 'string' ? x : (x.名称 || x.材料 || x.物品)));
  else if (v && typeof v === 'object') Object.keys(v).forEach(k => drItems.push(k));
}
const drMiss = [...new Set(drItems.filter(n => norm(n) && !GU.has(norm(n)) && !isMat(norm(n))))];
console.log('  掉落项 ' + drItems.length + ' 个，图鉴/材料都没有：' + drMiss.length + (drMiss.length ? ' → ' + drMiss.join('、') : ''));

/* ---------- 4. 掉落表蛊虫项 ---------- */
console.log('\n=== 4. 掉落表 蛊虫掉落索引 / 补录蛊 ===');
const dropGu = [];
(D.蛊虫掉落索引 || []).forEach(x => dropGu.push(typeof x === 'string' ? x : (x.名称 || x.蛊名)));
(D.补录蛊 || []).forEach(x => dropGu.push(typeof x === 'string' ? x : (x.名称 || x.蛊名)));
const dgMiss = [...new Set(dropGu.filter(n => norm(n) && !GU.has(norm(n))))];
console.log('  引用 ' + dropGu.length + '，不在图鉴：' + dgMiss.length + (dgMiss.length ? ' → ' + dgMiss.join('、') : ''));

/* ---------- 5. 图鉴孤儿蛊：既没有配方、也不在任何掉落/商店/冒险层 ---------- */
console.log('\n=== 5. 图鉴蛊的「可达通道」统计 ===');
const recipeOut = new Set(Object.values(R).map(r => norm(r.输出蛊虫)));
const proto = new Set(Object.keys(CRAFT.原型 || {}));
const feed = new Set(Object.keys(CRAFT.投料视图 || {}));
const adv = new Set(Object.keys(D2.冒险层效果 || {}));
const dropSet = new Set(dropGu.map(norm));
const boostSet = new Set((rd('蛊虫加强表.json').蛊虫 || []).map(x => x.名称));
const battle = new Set(Object.keys((E.GU_BATTLE && E.GU_BATTLE.gu) || {}));
let onlyProto = [], none = [], noRecipe = [];
for (const g of CX) {
  const n = norm(g.名称);
  const hasR = recipeOut.has(n), hasP = proto.has(n), hasF = feed.has(n);
  if (!hasR) noRecipe.push(n);
  if (!hasR && !hasP) onlyProto.push(n);      // 连原型都没有 → 炼都炼不出
  const anyCh = hasR || hasP || hasF || adv.has(n) || dropSet.has(n) || boostSet.has(n) || battle.has(n);
  if (!anyCh) none.push(n);
}
console.log('  图鉴 ' + CX.length + ' 只');
console.log('  有固定配方输出：' + recipeOut.size + '（配方 ' + Object.keys(R).length + ' 条）');
console.log('  有炼制原型：' + proto.size + '；可投料：' + feed.size);
console.log('  没有固定配方（需靠自由路径）：' + noRecipe.length);
console.log('  连炼制原型都没有（绝对炼不出）：' + onlyProto.length + (onlyProto.length ? ' → ' + onlyProto.slice(0, 30).join('、') : ''));
console.log('  任何通道都没有（孤儿蛊）：' + none.length + (none.length ? ' → ' + none.slice(0, 30).join('、') : ''));

/* ---------- 6. 跨文件重名/别名 ---------- */
console.log('\n=== 6. 图鉴 vs 收录表 名称差集 ===');
const recNames = new Set(Object.keys(REC));
const a1 = [...GU].filter(n => !recNames.has(n)), a2 = [...recNames].filter(n => !GU.has(n));
console.log('  图鉴有、收录表无：' + a1.length + (a1.length ? ' → ' + a1.slice(0, 20).join('、') : ''));
console.log('  收录表有、图鉴无：' + a2.length + (a2.length ? ' → ' + a2.slice(0, 20).join('、') : ''));