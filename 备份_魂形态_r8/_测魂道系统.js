/* 魂道系统（2026-12-16 口径）自测：魂形态蛊 / 奴役失败不扣魂 / 狼人魂驭兽 / 魂魄json口径 / 杀招魂道核心静态校验
 * 用法：node tools\_测魂道系统.js
 */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const E = require(path.join(ROOT, 'engine.js'));
let bad = 0;
const ok = (cond, msg) => { console.log((cond ? '✓ ' : '✗ ') + msg); if (!cond) bad++; };

/* 1) 魂形态表 */
const SH = E.SOUL_SHAPES || {};
ok(Object.keys(SH).length === 12, 'SOUL_SHAPES 12 只：' + Object.keys(SH).join('、'));
ok(typeof E.soulShapeOf === 'function' && E.soulShapeOf({ equipped: ['驭兽蛊', '冰魂蛊', '狼魂蛊'] }).蛊 === '冰魂蛊', 'soulShapeOf：取空窍顺序第一只魂形蛊（冰魂蛊）');
ok(E.soulShapeOf({ equipped: ['驭兽蛊'] }) === null, '空窍无魂形蛊 → null（凡魂）');

/* 2) 伤害类蛊：找出可用的 冰道 / 龙字 伤害蛊 */
const G = (E.GU_BATTLE && E.GU_BATTLE.gu) || {};
const dmgGu = n => !!G[n] && (G[n].effects || []).some(e => e.type === 'damage');
const iceGu = Object.keys(G).find(n => /冰道/.test(String(G[n].流派 || '')) && dmgGu(n) && /冰/.test(String(G[n].流派 || '')));
const longGu = Object.keys(G).find(n => /龙/.test(n) && !/魂/.test(n) && dmgGu(n) && !/魂道/.test(String(G[n].流派 || '')));
console.log('  选用：冰道蛊=' + iceGu + '；龙字蛊=' + longGu);

/* 每次用全新敌我 + 只取「直伤」那一条（避免冻伤 DOT / 状态累加污染倍率比较） */
function makeBattle(guName, playerExtra, foeName, foeExtra) {
  for (let k = 0; k < 40; k++) {
    const me = { id: 'me', name: '我', me: true, hp: 50000, max: 50000, atk: 50, speed: 10 };
    const foe = Object.assign({ id: 'e1', name: foeName || '靶', hp: 100000, max: 100000, atk: 10, speed: 1, 减伤: 0 }, foeExtra || {});
    const player = Object.assign({ soul: 1000, equipped: [guName], zhenyuan: 999999, zhenyuanMax: 999999, cooldowns: {}, buffs: {}, hots: {}, wet: 0, worldDays: 0, dmgMul: 1, schoolMul: {}, zhuan: 5, xiao: 3 }, playerExtra || {});
    const r = E.resolvePlayerAction({ units: [me, foe], player, progress: { me: 0, e1: 0 }, target: 'e1', worldDays: 0 }, [guName], false, false);
    const m0 = String((r.logs || [])[0] || '').match(/→\s*(\d+)\s*(?:伤害|魂伤)/);
    const dealt = m0 ? Number(m0[1]) : (100000 - foe.hp);
    if (dealt > 0) return { dealt, notes: (r.logs || []).join('|'), player };
  }
  return { dealt: 0, notes: '', player: {} };
}
const A0 = makeBattle(iceGu, { equipped: [iceGu] });
const B0 = makeBattle(iceGu, { equipped: [iceGu, '冰魂蛊'] });
const C0 = makeBattle(iceGu, { equipped: ['狼魂蛊', '冰魂蛊', iceGu] });
ok(A0.dealt > 0 && Math.abs(B0.dealt / A0.dealt - 1.25) < 0.01, '冰魂蛊入空窍：冰道蛊「' + iceGu + '」直伤 ×1.25（' + A0.dealt + ' → ' + B0.dealt + '）');
ok(C0.dealt === A0.dealt, '同时带 狼魂蛊+冰魂蛊：只呈第一只魂形态（狼人魂）→ 无冰魂加成（' + C0.dealt + ' vs ' + A0.dealt + '）');
const L1 = makeBattle(longGu, { equipped: [longGu] });
const L2 = makeBattle(longGu, { equipped: [longGu, '龙魂蛊'] });
ok(L1.dealt > 0 && Math.abs(L2.dealt / L1.dealt - 1.25) < 0.01, '龙魂蛊：龙字蛊「' + longGu + '」直伤 ×1.25（' + L1.dealt + ' → ' + L2.dealt + '）');
ok(/龙魂/.test(JSON.stringify(E.soulShapeOf({ equipped: ['龙魂蛊'] }))), '龙魂蛊 → 形态【龙魂】');

/* 3) 狼人魂 / 虎人魂：只对同类野兽加伤 */
const W0 = makeBattle(iceGu, { equipped: [iceGu] }, '青狼');
const W1 = makeBattle(iceGu, { equipped: [iceGu, '狼魂蛊'] }, '青狼');
const W2 = makeBattle(iceGu, { equipped: [iceGu, '狼魂蛊'] }, '山猪');
ok(W0.dealt > 0 && Math.abs(W1.dealt / W0.dealt - 1.25) < 0.01, '狼人魂：对「青狼」直伤 ×1.25（' + W0.dealt + ' → ' + W1.dealt + '）');
ok(W2.dealt === W0.dealt, '狼人魂：对非狼野兽「山猪」不加伤（' + W2.dealt + '）');
const H1 = makeBattle(iceGu, { equipped: [iceGu, '虎魂蛊'] }, '斑斓虎');
const H2 = makeBattle(iceGu, { equipped: [iceGu, '虎魂蛊'] }, '青狼');
ok(Math.abs(H1.dealt / W0.dealt - 1.25) < 0.01 && H2.dealt === W0.dealt, '虎人魂：只对「斑斓虎」×1.25（' + H1.dealt + '），对「青狼」无加成（' + H2.dealt + '）');

/* 4) 通用魂形态（马/英/气/体）走 recalcUnit */
function recalcWith(gu) {
  const me = { id: 'me', name: '我', me: true, hp: 1000, max: 1000, atk: 50, speed: 10 };
  const player = { equipped: [gu], soul: 100, buffs: {}, zhenyuanMax: 1000, zhenyuan: 1000, zhuan: 4, xiao: 0 };
  const u = E.prepareBattleUnit ? E.prepareBattleUnit(me, player) : null;
  return { u: u || me, player };
}
if (E.prepareBattleUnit) {
  const A = recalcWith('马魂蛊'), B = recalcWith('气魂蛊'), C = recalcWith('体魂蛊'), D = recalcWith('英魂蛊');
  ok(A.player.soulShape && A.player.soulShape.形 === '马魂' && A.u.speed > 10, '马魂蛊 → 形态【马魂】+ 速度提升（speed ' + A.u.speed + '）');
  ok(B.player.zhenyuanMax > 1000, '气魂蛊：真元上限 +15%（' + B.player.zhenyuanMax + '）');
  ok(C.u.max > 1000 && C.player.soulShape.形 === '体魂', '体魂蛊：气血上限 +15%（' + C.u.max + '）');
  ok(D.player.soulShape.形 === '英魂' && (D.player.dmgMul || 1) > 1.05, '英魂蛊：全蛊伤 +8%（dmgMul ' + D.player.dmgMul + '）');
} else console.log('  （prepareBattleUnit 未导出，跳过通用形态 recalc 断言）');

/* 5) 奴役：失败不扣魂魄 + 狼人魂驭兽 +15% */
function tameOnce(name, equipped, rngV) {
  const meU = { id: 'me', name: '我', me: true, hp: 100, max: 100 };
  const tgt = { id: 'e1', name, hp: 50, max: 100, atk: 10, speed: 5, soul: 100, king: false };
  const player = { soul: 200, equipped, zhenyuan: 100, buffs: {}, pets: {}, beastGroups: 0 };
  const ctx = { units: [meU, tgt], rng: () => rngV, progress: {}, player };
  let res; try { res = E.tryTame(ctx, player, meU, tgt, { guName: '奴役蛊' }); } catch (e) { res = { err: String(e) }; }
  return { res, player, tgt };
}
if (typeof E.tryTame === 'function') {
  const f1 = tameOnce('青狼', ['驭兽蛊'], 0.99);
  ok(f1.res && f1.res.ok === false && f1.player.soul === 200 && f1.res.soulPenalty === 0 && !/反噬/.test(f1.res.msg || ''), '奴役失败不扣魂魄（soul 200→' + f1.player.soul + '，msg: ' + (f1.res.msg || f1.res.err) + '）');
  const p0 = tameOnce('青狼', ['奴役蛊', '小魂蛊'], 0.99), p1 = tameOnce('青狼', ['奴役蛊', '狼魂蛊'], 0.99), p2 = tameOnce('山猪', ['奴役蛊', '狼魂蛊'], 0.99);
  ok(p1.res && p0.res && p1.res.chance > p0.res.chance && Math.abs(p1.res.chance - Math.min(0.95, p0.res.chance + 0.15)) < 1e-6, '狼人魂：奴役青狼成功率 +15%（' + (p0.res && p0.res.chance).toFixed(2) + ' → ' + (p1.res && p1.res.chance).toFixed(2) + '，基线同带魂道蛊）');
  ok(p2.res && p0.res && p2.res.chance === p0.res.chance, '狼人魂：奴役非狼野兽成功率不变（' + (p2.res && p2.res.chance).toFixed(2) + '）');
} else console.log('  （tryTame 未导出，跳过）');

/* 6) 口径表与静态校验 */
const soulDoc = JSON.parse(fs.readFileSync(path.join(ROOT, '魂魄.json'), 'utf8'));
const ascDoc = JSON.parse(fs.readFileSync(path.join(ROOT, '升仙.json'), 'utf8'));
const bt = JSON.parse(fs.readFileSync(path.join(ROOT, '蛊虫战斗表.json'), 'utf8')).蛊虫;
ok(!soulDoc.杀招 && !soulDoc.杀招开放 && !soulDoc.荡魂山 && !soulDoc.落魄谷 && !soulDoc.炼蛊.失败扣魂魄比例 && !soulDoc.奴役.失败反噬比例, '魂魄.json：无 杀招 / 荡魂山 / 落魄谷 / 失败扣魂魄 / 失败反噬');
ok(soulDoc.魂形态 && Object.keys(soulDoc.魂形态.蛊).length === 12, '魂魄.json：魂形态蛊 12 只');
ok(ascDoc.前置.魂魄 === 999, '升仙.json 前置：魂魄 ≥ 999（百人魂；荡魂山未实装，故不取 1000）');
ok(Object.keys(soulDoc.魂形态.蛊).every(n => bt[n] && bt[n].流派 === '魂道' && (bt[n].effects || []).some(e => e.type === 'soulshape')), '战斗表：12 只魂形蛊均为魂道 + soulshape 效果');
const srv = fs.readFileSync(path.join(ROOT, 'server', 'index.js'), 'utf8');
ok(!/soul_skill|soul_training|soulSpend|soulBurst/.test(srv), 'server：无 soul_skill / soul_training / soulSpend / soulBurst');
ok(/school: _soulCore \? '魂' : undefined/.test(srv) && /const soulCore = !!\(_coreSk && \/魂道\/\.test/.test(srv), 'server：castKillmove 按核心蛊流派 /魂道/ 打 school:\'魂\'（组合杀招魂道赋能）');
const cli = fs.readFileSync(path.join(ROOT, 'tools', '新系统客户端块.js'), 'utf8');
ok(/renderAscend/.test(cli) && /renderSoul/.test(cli) && /NS\.open\('ascend'\)/.test(cli) && !/soul_skill|soul_training/.test(cli), '客户端块：魂魄面板与升仙面板分开（魂/仙/窍 三钮）');

console.log(bad ? ('❌ ' + bad + ' 项未过') : '✅ 魂道系统自测全过');
process.exit(bad ? 1 : 0);