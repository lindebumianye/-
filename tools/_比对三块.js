// 对比 baseline 与图鉴版 engine 的 REFINE_RECIPES / GU_EQUIP / GU_BATTLE 规模与差集
const fs = require('fs');
function load(p) {
  const src = fs.readFileSync(p, 'utf8');
  const box = { console, Math, JSON, Date, Set, Map, Object, Array, Number, String, Boolean, parseInt, parseFloat, isNaN, RegExp, Error };
  box.window = box; box.globalThis = box; box.self = box; box.module = { exports: {} };
  const vm = require('vm');
  vm.createContext(box);
  vm.runInContext(src, box, { timeout: 60000 });
  return box.ENGINE || box.module.exports || box;
}
const A = load('E:/安卓工程/tools/_rollback/engine.live.js');
const B = load('E:/安卓工程/.backup_v0534_图鉴引擎/engine.v0534.js');
const ra = Object.values(A.REFINE_RECIPES || {}), rb = Object.values(B.REFINE_RECIPES || {});
console.log('REFINE_RECIPES: 线上 ' + ra.length + ' / 图鉴版 ' + rb.length);
const ka = new Set(ra.map(r => r.编号 || r.配方名)), kb = new Set(rb.map(r => r.编号 || r.配方名));
const onlyB = rb.filter(r => !ka.has(r.编号 || r.配方名)).map(r => (r.编号 || '') + ':' + (r.配方名 || r.输出));
console.log('  只在图鉴版: ' + (onlyB.join('、') || '无'));
const onlyA = ra.filter(r => !kb.has(r.编号 || r.配方名)).map(r => (r.编号 || '') + ':' + (r.配方名 || r.输出));
console.log('  只在线上: ' + (onlyA.join('、') || '无'));
const ga = Object.keys(A.GU_EQUIP || {}), gb = Object.keys(B.GU_EQUIP || {});
console.log('GU_EQUIP: 线上 ' + ga.length + ' / 图鉴版 ' + gb.length);
console.log('  只在图鉴版: ' + gb.filter(x => !ga.includes(x)).join('、'));
console.log('  只在线上: ' + ga.filter(x => !gb.includes(x)).join('、'));
console.log('GU_BATTLE: 线上 ' + Object.keys(A.GU_BATTLE.gu).length + ' / 图鉴版 ' + Object.keys(B.GU_BATTLE.gu).length);
const ba = new Set(Object.keys(A.GU_BATTLE.gu)), bb = new Set(Object.keys(B.GU_BATTLE.gu));
console.log('  只在图鉴版: ' + [...bb].filter(x => !ba.has(x)).join('、'));
console.log('  只在线上: ' + [...ba].filter(x => !bb.has(x)).join('、'));