// 验证：豕熊四条永久力量改造
const fs = require('fs');
const vm = require('vm');
const src = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const box = { console, Math, JSON, Date, Set, Map, Object, Array, Number, String, Boolean, parseInt, parseFloat, isNaN, RegExp, Error };
box.window = box; box.globalThis = box; box.self = box;
vm.createContext(box);
vm.runInContext(src, box, { timeout: 30000 });
const E = box.ENGINE || box.window.ENGINE;
let pass = 0, fail = 0;
const t = (name, cond, extra) => { if (cond) { pass++; console.log('  ✔ ' + name); } else { fail++; console.log('  ✘ ' + name + (extra ? ' → ' + extra : '')); } };

console.log('\n【一】战斗表');
t('GU_BATTLE 共 526 条', Object.keys(E.GU_BATTLE.gu).length === 526, Object.keys(E.GU_BATTLE.gu).length);
t('白豕蛊 已移出战斗表', !E.GU_BATTLE.gu['白豕蛊']);
t('熊力蛊 已移出战斗表', !E.GU_BATTLE.gu['熊力蛊']);
t('棕熊本力蛊 已移出战斗表', !E.GU_BATTLE.gu['棕熊本力蛊']);

console.log('\n【二】GU_EQUIP');
const EQ = E.GU_EQUIP;
for (const nm of ['白豕蛊', '黑豕蛊', '熊力蛊']) {
  const q = EQ[nm];
  t(nm + ' landed/equip_passive', q && q.状态 === 'landed' && q.通道 === 'equip_passive');
  t(nm + ' 数值=' + JSON.stringify(q && q.数值), q && q.数值.上限 === (nm === '熊力蛊' ? 30 : 10) && q.数值.间隔 === (nm === '熊力蛊' ? 3 : 2));
}
t('棕熊本力蛊 use_once / 永久力量 30', EQ['棕熊本力蛊'] && EQ['棕熊本力蛊'].通道 === 'use_once' && EQ['棕熊本力蛊'].数值.永久力量 === 30);

console.log('\n【三】equipPassiveOf 成长曲线');
const P = (names, days, since) => E.equipPassiveOf(names, days, since || { });
t('白豕 4 日 → +2', P(['白豕蛊'], 4, { 白豕蛊: 0 }).growAdd === 2, P(['白豕蛊'], 4, { 白豕蛊: 0 }).growAdd);
t('白豕+黑豕 4 日 → +4（可叠加）', P(['白豕蛊', '黑豕蛊'], 4, { 白豕蛊: 0, 黑豕蛊: 0 }).growAdd === 4, P(['白豕蛊', '黑豕蛊'], 4, { 白豕蛊: 0, 黑豕蛊: 0 }).growAdd);
t('白豕×2 同名 4 日 → +2（不叠加）', P(['白豕蛊', '白豕蛊'], 4, { 白豕蛊: 0 }).growAdd === 2, P(['白豕蛊', '白豕蛊'], 4, { 白豕蛊: 0 }).growAdd);
t('白豕 20 日 → +10（一猪之力封顶）', P(['白豕蛊'], 20, { 白豕蛊: 0 }).growAdd === 10, P(['白豕蛊'], 20, { 白豕蛊: 0 }).growAdd);
t('白豕 100 日 → 仍 +10（不越上限）', P(['白豕蛊'], 100, { 白豕蛊: 0 }).growAdd === 10, P(['白豕蛊'], 100, { 白豕蛊: 0 }).growAdd);
t('熊力 3 日 → +1', P(['熊力蛊'], 3, { 熊力蛊: 0 }).growAdd === 1, P(['熊力蛊'], 3, { 熊力蛊: 0 }).growAdd);
t('熊力 89 日 → +29', P(['熊力蛊'], 89, { 熊力蛊: 0 }).growAdd === 29, P(['熊力蛊'], 89, { 熊力蛊: 0 }).growAdd);
t('熊力 90 日 → +30（一熊之力封顶）', P(['熊力蛊'], 90, { 熊力蛊: 0 }).growAdd === 30, P(['熊力蛊'], 90, { 熊力蛊: 0 }).growAdd);
t('熊力 200 日 → 仍 +30', P(['熊力蛊'], 200, { 熊力蛊: 0 }).growAdd === 30, P(['熊力蛊'], 200, { 熊力蛊: 0 }).growAdd);
t('白豕+熊力 6 日 → 3+2=5', P(['白豕蛊', '熊力蛊'], 6, { 白豕蛊: 0, 熊力蛊: 0 }).growAdd === 5, P(['白豕蛊', '熊力蛊'], 6, { 白豕蛊: 0, 熊力蛊: 0 }).growAdd);
t('起始日不同各自算（白豕早 3 日）', P(['白豕蛊', '黑豕蛊'], 10, { 白豕蛊: 0, 黑豕蛊: 3 }).growAdd === 5 + 3, P(['白豕蛊', '黑豕蛊'], 10, { 白豕蛊: 0, 黑豕蛊: 3 }).growAdd);
t('无 equipSince 不计成长（防白拿）', P(['白豕蛊'], 50, {}).growAdd === 0, P(['白豕蛊'], 50, {}).growAdd);
t('棕熊本力 不进装备成长', P(['棕熊本力蛊'], 50, { 棕熊本力蛊: 0 }).growAdd === 0);

console.log('\n【四】图鉴四条');
const d = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''));
for (const nm of ['白豕蛊', '黑豕蛊', '熊力蛊', '棕熊本力蛊']) {
  const x = d['蛊虫'].find(i => i['名称'] === nm);
  t(nm + ' 在册', !!x);
  if (x) {
    t('  ' + nm + ' 效果栏：' + x['效果'], /游戏日|永久/.test(x['效果']));
    t('  ' + nm + ' 描述贴原著（成长/永久）', /每 \d 个游戏日|永久 \+30/.test(x['描述']));
    t('  ' + nm + ' effects 已清空（非战斗）', Array.isArray(x['effects']) && x['effects'].length === 0);
    t('  ' + nm + ' 真元=0 冷却=0', x['真元'] === 0 && x['冷却'] === 0);
  }
}

console.log('\n【五】server 侧');
const sv = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8');
t('recalcStats 计入 powerBonus', sv.includes('(Number(p.powerBonus) || 0)'));
t('gu_use 有永久力量分支', sv.includes('gv.永久力量') || sv.includes('gv[\'永久力量\']'));
t('gu_use 用后删包', sv.includes('p.bag = (p.bag || []).filter(x => x !== gn)'));

console.log('\n' + (fail ? '❌ ' : '✅ ') + pass + '/' + (pass + fail) + ' 通过');
process.exit(fail ? 1 : 0);