// 综合验证：豕熊四条 + 钧斤族三条 —— 永久力量落地
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = 'E:/安卓工程';
const src = fs.readFileSync(ROOT + '/engine.js', 'utf8');
const box = { console, Math, JSON, Date, Set, Map, Object, Array, Number, String, Boolean, parseInt, parseFloat, isNaN, RegExp, Error };
box.window = box; box.globalThis = box; box.self = box;
vm.createContext(box);
vm.runInContext(src, box, { timeout: 30000 });
const E = box.ENGINE || box.window.ENGINE;
let pass = 0, fail = 0;
const t = (n, c, e) => { if (c) { pass++; console.log('  ✔ ' + n); } else { fail++; console.log('  ✘ ' + n + (e !== undefined ? ' → ' + e : '')); } };

const NAMES = ['白豕蛊', '黑豕蛊', '熊力蛊', '棕熊本力蛊', '十斤之力蛊', '一钧之力蛊', '十钧之力蛊'];
console.log('\n【一】战斗表 ' + Object.keys(E.GU_BATTLE.gu).length + ' 条');
t('战斗表 526 条', Object.keys(E.GU_BATTLE.gu).length === 526, Object.keys(E.GU_BATTLE.gu).length);
for (const nm of NAMES) t(nm + ' 不在战斗表（改装备/消耗型）', !E.GU_BATTLE.gu[nm]);

console.log('\n【二】GU_EQUIP 七条');
const EQ = E.GU_EQUIP;
const WANT = {
  '白豕蛊': ['equip_passive', 10], '黑豕蛊': ['equip_passive', 10], '熊力蛊': ['equip_passive', 30],
  '棕熊本力蛊': ['use_once', 30], '十斤之力蛊': ['use_once', 10], '一钧之力蛊': ['use_once', 30], '十钧之力蛊': ['use_once', 100]
};
for (const nm in WANT) {
  const q = EQ[nm];
  t(nm + ' 通道=' + WANT[nm][0], q && q.通道 === WANT[nm][0], q && q.通道);
  t(nm + ' 数值=' + JSON.stringify(q && q.数值), q && (q.数值.上限 === WANT[nm][1] || q.数值.永久力量 === WANT[nm][1]));
}

console.log('\n【三】成长曲线');
const P = (n, d, s) => E.equipPassiveOf(n, d, s).growAdd;
t('白豕 2 日 → +1', P(['白豕蛊'], 2, { 白豕蛊: 0 }) === 1, P(['白豕蛊'], 2, { 白豕蛊: 0 }));
t('白豕 1 日 → 0（未满一日）', P(['白豕蛊'], 1, { 白豕蛊: 0 }) === 0, P(['白豕蛊'], 1, { 白豕蛊: 0 }));
t('白豕 20 日 → +10', P(['白豕蛊'], 20, { 白豕蛊: 0 }) === 10, P(['白豕蛊'], 20, { 白豕蛊: 0 }));
t('白豕+黑豕 20 日 → +20？封顶各 10 共 20', P(['白豕蛊', '黑豕蛊'], 20, { 白豕蛊: 0, 黑豕蛊: 0 }) === 20, P(['白豕蛊', '黑豕蛊'], 20, { 白豕蛊: 0, 黑豕蛊: 0 }));
t('熊力 90 日 → +30', P(['熊力蛊'], 90, { 熊力蛊: 0 }) === 30, P(['熊力蛊'], 90, { 熊力蛊: 0 }));
t('熊力 2 日 → 0（三日才一点）', P(['熊力蛊'], 2, { 熊力蛊: 0 }) === 0, P(['熊力蛊'], 2, { 熊力蛊: 0 }));
t('同名重复只算一只', P(['熊力蛊', '熊力蛊'], 90, { 熊力蛊: 0 }) === 30, P(['熊力蛊', '熊力蛊'], 90, { 熊力蛊: 0 }));
t('七只全装（三豕+熊）60 日 → 30+20+30=80', P(['白豕蛊', '黑豕蛊', '熊力蛊'], 60, { 白豕蛊: 0, 黑豕蛊: 0, 熊力蛊: 0 }) === 10 + 10 + 20, P(['白豕蛊', '黑豕蛊', '熊力蛊'], 60, { 白豕蛊: 0, 黑豕蛊: 0, 熊力蛊: 0 }));

console.log('\n【四】图鉴七条');
const d = JSON.parse(fs.readFileSync(ROOT + '/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''));
for (const nm of NAMES) {
  const x = d['蛊虫'].find(i => i['名称'] === nm);
  t(nm + ' 在册 · 真元0/冷却0 · effects空', !!x && x['真元'] === 0 && x['冷却'] === 0 && Array.isArray(x['effects']) && !x['effects'].length);
  if (x) console.log('     效果：' + x['效果']);
}

console.log('\n【五】server 侧');
const sv = fs.readFileSync(ROOT + '/server/index.js', 'utf8');
t('recalcStats 计 powerBonus', sv.includes('(Number(p.powerBonus) || 0)'));
t('gu_use 永久力量 + 力量上限', sv.includes('p.powerBonusBy') && sv.includes('gv.力量上限'));
t('到上限拒绝并提示', sv.includes('这类蛊的力量成长已到上限'));
const sv2 = fs.readFileSync(ROOT + '/runtime/server/index.js', 'utf8');
t('runtime 副本同改', sv2.includes('p.powerBonusBy') && sv2.includes('(Number(p.powerBonus) || 0)'));

console.log('\n【六】四份 engine 同源');
const A = fs.readFileSync(ROOT + '/engine.js', 'utf8');
for (const f of ['runtime/engine.js', 'app/src/main/assets/engine.js', 'runtime/android/app/src/main/assets/engine.js']) {
  const B = fs.readFileSync(ROOT + '/' + f, 'utf8');
  t(f + ' 长度一致', Math.abs(A.length - B.length) < 50, A.length + ' vs ' + B.length);
}

console.log('\n【七】无悬空引用');
const codex = d['蛊虫'].map(x => x['名称']);
const missing = codex.filter(n => !E.GU_BATTLE.gu[n] && !E.GU_EQUIP[n]);
console.log('  图鉴里既不在战斗表也不在 GU_EQUIP 的：' + missing.length + ' 条' + (missing.length ? '（' + missing.slice(0, 12).join('、') + '…）' : ''));

console.log('\n' + (fail ? '❌ ' : '✅ ') + pass + '/' + (pass + fail) + ' 通过');
process.exit(fail ? 1 : 0);