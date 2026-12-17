// P1-A：引用完整性 —— 任何被引用的名字必须在图鉴/材料集合里存在
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = 'E:/安卓工程';
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));
const norm = s => String(s == null ? '' : s).trim();

/* ---------- 引擎（取 GU_BATTLE / GU_EQUIP / REFINE_RECIPES） ---------- */
const box = { console, Math, JSON, Date, Set, Map, Object, Array, Number, String, Boolean, parseInt, parseFloat, isNaN, RegExp, Error };
box.window = box; box.globalThis = box; box.self = box; box.module = { exports: {} };
vm.createContext(box);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'engine.js'), 'utf8'), box, { timeout: 60000 });
const E = box.ENGINE;

/* ---------- 名单 ---------- */
const codex = rd('修订图鉴数据.json');
const CX = Array.isArray(codex.蛊虫) ? codex.蛊虫 : Object.values(codex.蛊虫);
const GU = new Set(CX.map(g => norm(g.名称)));
const GU_ARR = CX;

const mats = new Set();
(rd('材料图鉴.json').材料 || []).forEach(m => mats.add(norm(m.名称)));
Object.keys(rd('server/自创蛊_运行时.json').材料 || {}).forEach(n => mats.add(n));
Object.keys(rd('2r数据.json').基础材料商铺 || {}).forEach(n => mats.add(n));
const isMat = n => mats.has(norm(n));

const report = [];
function bad(tag, name, where) { report.push({ tag, name: norm(name), where }); }
function check(list, tag, where, allowMat) {
  const miss = [];
  for (const n of list) {
    const k = norm(n);
    if (!k) continue;
    if (GU.has(k)) continue;
    if (allowMat && isMat(k)) continue;
    miss.push(k);
  }
  miss.forEach(n => bad(tag, n, where));
  console.log('[' + tag + '] 引用 ' + list.length + ' 个名字，悬空 ' + miss.length + (miss.length ? ' → ' + miss.slice(0, 12).join('、') : ''));
}

/* ---------- A1 战斗表 ---------- */
const GB = Object.keys((E.GU_BATTLE && E.GU_BATTLE.gu) || {});
check(GB, 'A1 战斗表', 'GU_BATTLE');

/* ---------- A2 装备/空窍 hook 表 ---------- */
const GE = Object.keys(E.GU_EQUIP || {});
check(GE, 'A2 装备表', 'GU_EQUIP');

/* ---------- A3 加强表 ---------- */
const boost = rd('蛊虫加强表.json').蛊虫 || [];
check(boost.map(x => x.名称), 'A3 加强表', '蛊虫加强表');

/* ---------- A4 合炼配方 ---------- */
const R = rd('合炼配方表.json').配方 || {};
const inGu = [], inMat = [], outGu = [];
for (const [id, r] of Object.entries(R)) {
  (r.输入蛊虫解析 || []).forEach(x => { if (x && x.n && !x.泛称) inGu.push(x.n); });
  (r.输入材料 || []).forEach(m => inMat.push(m));
  if (r.输出蛊虫) outGu.push(r.输出蛊虫);
  // 输出蛊虫必须在图鉴；输入蛊也必须在图鉴；材料必须在材料集合
}
check(inGu, 'A4a 配方输入蛊', '合炼配方表');
check(outGu, 'A4b 配方输出蛊', '合炼配方表');
const matMiss = inMat.filter(m => !isMat(m) && !GU.has(norm(m)));
console.log('[A4c 配方输入材料] 引用 ' + inMat.length + ' 个，不在材料集合 ' + new Set(matMiss).size +
  (matMiss.length ? ' → ' + [...new Set(matMiss)].slice(0, 15).join('、') : ''));
[...new Set(matMiss)].forEach(n => bad('A4c 配方材料', n, '合炼配方表'));

/* ---------- A5 掉落 ---------- */
const D = rd('掉落表.json');
const dropGu = [];
(D.蛊虫掉落索引 || []).forEach(x => { if (typeof x === 'string') dropGu.push(x); else if (x && x.名称) dropGu.push(x.名称); else if (x && x.蛊名) dropGu.push(x.蛊名); });
(D.补录蛊 || []).forEach(x => dropGu.push(typeof x === 'string' ? x : (x.名称 || x.蛊名)));
check(dropGu, 'A5a 掉落蛊虫', '掉落表');
const dropMat = [];
(D.材料清单 || []).forEach(x => dropMat.push(typeof x === 'string' ? x : (x.名称 || x.材料)));
(D.基础材料_商铺常驻 || []).forEach(x => dropMat.push(typeof x === 'string' ? x : (x.名称 || x.材料)));
const dm = dropMat.filter(m => !isMat(m));
console.log('[A5b 掉落材料] 引用 ' + dropMat.length + ' 个，不在材料集合 ' + dm.length + (dm.length ? ' → ' + dm.slice(0, 12).join('、') : ''));
dm.forEach(n => bad('A5b 掉落材料', n, '掉落表'));

const D2 = rd('2r数据.json');
const drMap = [];
for (const [k, v] of Object.entries(D2.怪物掉落映射 || {})) {
  if (Array.isArray(v)) v.forEach(x => drMap.push(typeof x === 'string' ? x : (x.名称 || x.材料 || x.蛊名)));
  else if (v && typeof v === 'object') Object.keys(v).forEach(x => drMap.push(x));
}
for (const [k, v] of Object.entries(D2.点位掉落池 || {})) {
  if (Array.isArray(v)) v.forEach(x => drMap.push(typeof x === 'string' ? x : (x.名称 || x.材料)));
  else if (v && typeof v === 'object') Object.keys(v).forEach(x => drMap.push(x));
}
const drMiss = drMap.filter(n => n && !GU.has(norm(n)) && !isMat(n));
console.log('[A5c 2r 掉落] 引用 ' + drMap.length + ' 个，两者都没有 ' + new Set(drMiss).size +
  (drMiss.length ? ' → ' + [...new Set(drMiss)].slice(0, 15).join('、') : ''));
[...new Set(drMiss)].forEach(n => bad('A5c 2r 掉落', n, '2r数据'));

/* ---------- A6 冒险层效果 ---------- */
const adv = Object.keys(D2.冒险层效果 || {});
check(adv, 'A6 冒险层', '2r数据');

/* ---------- A7 怪表 ↔ 战斗表现 ---------- */
const MOB = rd('怪物战斗表现.json').怪物 || {};
const mobNames = new Set(Object.keys(MOB));
const lx = rd('历练点怪物表.json');
const need = [];
(lx.历练点 || []).forEach(p => {
  (p.普通怪 || []).forEach(m => need.push(m.名称));
  if (p.首领 && p.首领.名称) need.push(p.首领.名称);
});
const missMob = [...new Set(need.filter(n => n && !mobNames.has(norm(n))))];
console.log('[A7 怪表 ↔ 战斗表现] 怪表引用 ' + new Set(need).size + ' 只，缺表现 ' + missMob.length + (missMob.length ? ' → ' + missMob.join('、') : ''));
missMob.forEach(n => bad('A7 怪表', n, '历练点怪物表'));

/* ---------- A9 空窍效果表 / 不可使用表 ---------- */
check(Object.keys(rd('蛊虫空窍效果表.json').蛊虫 || {}), 'A9a 空窍效果表', '蛊虫空窍效果表');
check(Object.keys(rd('不可使用蛊虫表.json').蛊虫 || {}), 'A9b 不可使用表', '不可使用蛊虫表');

/* ---------- A10 材料获取方式 ---------- */
const src = Object.keys(rd('材料获取方式.json').获取方式 || {});
const srcMiss = src.filter(n => !isMat(n));
console.log('[A10 材料获取方式] 登记 ' + src.length + ' 条，不在材料集合 ' + srcMiss.length + (srcMiss.length ? ' → ' + srcMiss.slice(0, 12).join('、') : ''));

/* ---------- 已删除蛊是否仍被引用 ---------- */
const DEL = ['草人蛊', '火炉蛊', '冰刃蛊', '多胎蛊', '阴阳二云蛊', '僵尸蛊', '黑白豕蛊', '豕蛊', '五大飞僵蛊'];
console.log('\n=== 已删除/废弃蛊在代码与数据里的残留引用 ===');
const { execSync } = require('child_process');
for (const n of DEL) {
  const hits = [];
  const files = ['蛊虫战斗表.json', '蛊虫加强表.json', '合炼配方表.json', '掉落表.json', '2r数据.json',
    '蛊虫空窍效果表.json', '不可使用蛊虫表.json', 'server/自创蛊_运行时.json', '修订蛊虫收录表.json'];
  for (const f of files) {
    const txt = fs.readFileSync(path.join(ROOT, f), 'utf8');
    if (txt.includes('"' + n + '"')) hits.push(f);
  }
  console.log('· ' + n + '：' + (hits.length ? '命中 ' + hits.join('、') : '无'));
}

/* ---------- 汇总 ---------- */
console.log('\n=== 悬空引用汇总（按类型） ===');
const byTag = {};
report.forEach(r => { byTag[r.tag] = byTag[r.tag] || []; if (!byTag[r.tag].includes(r.name)) byTag[r.tag].push(r.name); });
let total = 0;
for (const [t, arr] of Object.entries(byTag)) { total += arr.length; console.log(t + '：' + arr.length + ' 个 → ' + arr.slice(0, 20).join('、')); }
console.log('合计悬空 ' + total + ' 个');