/* 魂道系统（2026-12-16 r8 口径）自测：
 *   魂形态蛊 = 一次性消耗 → 魂魄铭刻记录（player.soulForms，上限 9 条）
 *   每只 +1.5%；同一种满 9 只额外 +4.5% → 合计 +18%；混用无额外
 *   加成同时作用「对应流派蛊虫 / 以该流派蛊为核心的杀招」；龙魂→名带龙；狼/虎人魂→对狼/虎类野兽加伤 + 奴役成功率
 *   属类：马魂→速度、英魂→全蛊与杀招伤、气魂→真元上限、体魂→气血上限
 *   用法：node tools\_测魂道系统.js
 */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const E = require(path.join(ROOT, 'engine.js'));
let bad = 0;
const ok = (cond, msg) => { console.log((cond ? '✓ ' : '✗ ') + msg); if (!cond) bad++; };
const near = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 0.005 : tol);
const ratio = (x, base) => x / base;

/* 1) 魂形态表 & 记录规则 */
const SH = E.SOUL_SHAPES || {};
ok(Object.keys(SH).length === 12, 'SOUL_SHAPES 12 只：' + Object.keys(SH).join('、'));
ok(E.SOUL_FORM && E.SOUL_FORM.每只 === 0.015 && E.SOUL_FORM.上限 === 9 && E.SOUL_FORM.满额额外 === 0.045, 'SOUL_FORM 常量：每只 0.015 / 上限 9 / 满额额外 0.045（9 只合计 0.18）');
ok(E.soulShapeOf({ soulForms: [] }) === null && E.soulShapeOf({ equipped: ['冰魂蛊'] }) === null, '空窍装有魂形蛊不再生效（凡魂）');
ok(E.soulShapeOf({ soulForms: ['冰魂蛊'] }) && E.soulShapeOf({ soulForms: ['冰魂蛊'] }).蛊 === '冰魂蛊', 'soulShapeOf：取魂魄记录里的魂形态（冰魂蛊）');
const st1 = E.soulFormState({ soulForms: ['冰魂蛊'] });
const st2 = E.soulFormState({ soulForms: ['冰魂蛊', '冰魂蛊'] });
const st8 = E.soulFormState({ soulForms: Array(8).fill('冰魂蛊') });
const st9 = E.soulFormState({ soulForms: Array(9).fill('冰魂蛊') });
const st10 = E.soulFormState({ soulForms: Array(12).fill('冰魂蛊') });
ok(st1.已用 === 1 && near(st1.记录[0].加成, 0.015) && !st1.记录[0].满额, '1 只冰魂蛊 → +1.5%'); 
ok(st2.已用 === 2 && near(st2.记录[0].加成, 0.03), '2 只冰魂蛊 → +3%');
ok(st8.已用 === 8 && near(st8.记录[0].加成, 0.12) && !st8.记录[0].满额, '8 只冰魂蛊 → +12%（未满额）');
ok(st9.已用 === 9 && st9.记录[0].满额 && near(st9.记录[0].加成, 0.18), '9 只冰魂蛊 → 满额 13.5%+4.5% = +18%');
ok(st10.已用 === 9 && st10.记录原样.length === 9, '超过 9 条截断：只认前 9（已用 ' + st10.已用 + '）');
const stMix = E.soulFormState({ soulForms: ['冰魂蛊', '冰魂蛊', '冰魂蛊', '狼魂蛊', '狼魂蛊'] });
ok(stMix.已用 === 5 && near(stMix.记录.find(r => r.蛊 === '冰魂蛊').加成, 0.045) && near(stMix.记录.find(r => r.蛊 === '狼魂蛊').加成, 0.03) && !stMix.记录.some(r => r.满额), '混用 3 冰 + 2 狼 → 冰 4.5% / 狼 3%，无满额额外');
ok(Object.keys(stMix.频道.流派).includes('冰') && Object.keys(stMix.频道.兽).includes('狼'), 'soulFormState.频道：流派{冰} / 兽{狼}');
const stUnknown = E.soulFormState({ soulForms: ['不存在的蛊', '冰魂蛊'] });
ok(stUnknown.已用 === 1, '非魂形蛊名不计入记录（只收表内 12 只）');

/* 2) 伤害类蛊：找出可用的 冰道 / 龙字 伤害蛊 */
const G = (E.GU_BATTLE && E.GU_BATTLE.gu) || {};
const dmgGu = n => !!G[n] && (G[n].effects || []).some(e => e.type === 'damage');
const iceGu = Object.keys(G).find(n => /冰道/.test(String(G[n].流派 || '')) && dmgGu(n) && /冰/.test(String(G[n].流派 || '')));
const longGu = Object.keys(G).find(n => /龙/.test(n) && !/魂/.test(n) && dmgGu(n) && !/魂道/.test(String(G[n].流派 || '')));
console.log('  选用：冰道蛊=' + iceGu + '；龙字蛊=' + longGu);

function makeBattle(guName, playerExtra, foeName, foeExtra) {
  for (let k = 0; k < 40; k++) {
    const me = { id: 'me', name: '我', me: true, hp: 50000, max: 50000, atk: 50, speed: 10 };
    const foe = Object.assign({ id: 'e1', name: foeName || '靶', hp: 100000, max: 100000, atk: 10, speed: 1, 减伤: 0 }, foeExtra || {});
    const player = Object.assign({ soul: 1000, soulForms: [], equipped: [guName], zhenyuan: 999999, zhenyuanMax: 999999, cooldowns: {}, buffs: {}, hots: {}, wet: 0, worldDays: 0, dmgMul: 1, schoolMul: {}, zhuan: 5, xiao: 3 }, playerExtra || {});
    const r = E.resolvePlayerAction({ units: [me, foe], player, progress: { me: 0, e1: 0 }, target: 'e1', worldDays: 0, rng: () => 0.5 }, [guName], false, false);
    /* 固定随机源；只取主伤害那条日志（怪身上另有冻伤 2000 固定跳伤，不能拿总血量差） */
    const _ln = (r.logs || []).find(x => /→\s*\d+\s*(?:伤害|魂伤)/.test(String(x))) || '';
    const _m = String(_ln).match(/→\s*(\d+)\s*(?:伤害|魂伤)/);
    const dealt = _m ? Number(_m[1]) : 0;
    if (dealt > 0) return { dealt, notes: (r.logs || []).join('|'), player };
  }
  return { dealt: 0, notes: '', player: {} };
}
const A0 = makeBattle(iceGu, {});
const B1 = makeBattle(iceGu, { soulForms: ['冰魂蛊'] });
const B2 = makeBattle(iceGu, { soulForms: ['冰魂蛊', '冰魂蛊'] });
const B9 = makeBattle(iceGu, { soulForms: Array(9).fill('冰魂蛊') });
const BM = makeBattle(iceGu, { soulForms: ['冰魂蛊', '狼魂蛊'] });
const BX = makeBattle(iceGu, { equipped: [iceGu, '冰魂蛊'] });   // 空窍里装魂形蛊：不再生效
ok(A0.dealt > 0 && Math.abs(ratio(B1.dealt, A0.dealt) - 1.015) < 0.004, '1 只冰魂蛊 → 冰道蛊「' + iceGu + '」直伤 ×1.015（' + A0.dealt + ' → ' + B1.dealt + '）');
ok(Math.abs(ratio(B2.dealt, A0.dealt) - 1.03) < 0.004, '2 只冰魂蛊 → ×1.03（' + B2.dealt + '）');
ok(Math.abs(ratio(B9.dealt, A0.dealt) - 1.18) < 0.004, '9 只冰魂蛊 → ×1.18（满额；' + B9.dealt + '）');
ok(Math.abs(ratio(BM.dealt, A0.dealt) - 1.015) < 0.004, '混用 冰1+狼1 → 冰道只吃冰魂 1.5%（狼魂不给冰道加伤；' + BM.dealt + '）');
ok(BX.dealt === A0.dealt, '魂形蛊装在空窍（未使用）→ 无任何加成（' + BX.dealt + ' vs ' + A0.dealt + '）');
const L0 = makeBattle(longGu, {});
const L1 = makeBattle(longGu, { soulForms: ['龙魂蛊'] });
ok(L0.dealt > 0 && Math.abs(ratio(L1.dealt, L0.dealt) - 1.015) < 0.004, '龙魂蛊 → 龙字蛊「' + longGu + '」直伤 ×1.015（' + L0.dealt + ' → ' + L1.dealt + '）');
ok(E.soulShapeOf({ soulForms: ['龙魂蛊'] }).形 === '龙魂', '龙魂蛊 → 形态【龙魂】');

/* 3) 狼人魂 / 虎人魂：只对同类野兽加伤 */
const W0 = makeBattle(iceGu, {}, '青狼');
const W1 = makeBattle(iceGu, { soulForms: ['狼魂蛊'] }, '青狼');
const W2 = makeBattle(iceGu, { soulForms: ['狼魂蛊'] }, '山猪');
ok(W0.dealt > 0 && Math.abs(ratio(W1.dealt, W0.dealt) - 1.015) < 0.004, '狼魂蛊：对「青狼」直伤 ×1.015（' + W0.dealt + ' → ' + W1.dealt + '）');
ok(W2.dealt === W0.dealt, '狼魂蛊：对非狼野兽「山猪」不加伤（' + W2.dealt + '）');
const H1 = makeBattle(iceGu, { soulForms: ['虎魂蛊'] }, '斑斓虎');
const H2 = makeBattle(iceGu, { soulForms: ['虎魂蛊'] }, '青狼');
ok(Math.abs(ratio(H1.dealt, W0.dealt) - 1.015) < 0.004 && H2.dealt === W0.dealt, '虎魂蛊：只对「斑斓虎」×1.015（' + H1.dealt + '），对「青狼」无加成（' + H2.dealt + '）');

/* 4) 属类魂形态（马/英/气/体）走 recalcUnit */
function recalcWith(gu, n) {
  const me = { id: 'me', name: '我', me: true, hp: 1000, max: 1000, atk: 50, speed: 200 };
  const player = { equipped: [], soulForms: Array(n || 1).fill(gu), soul: 100, buffs: {}, zhenyuanMax: 1000, zhenyuan: 1000, zhuan: 4, xiao: 0 };
  const u = E.prepareBattleUnit ? E.prepareBattleUnit(me, player) : null;
  return { u: u || me, player };
}
if (E.prepareBattleUnit) {
  const A = recalcWith('马魂蛊'), B = recalcWith('气魂蛊'), C = recalcWith('体魂蛊'), D = recalcWith('英魂蛊');
  const A9 = recalcWith('马魂蛊', 9), D9 = recalcWith('英魂蛊', 9);
  ok(A.player.soulFormState && A.player.soulFormState.已用 === 1 && near(A.u.speed / 200, 1.015, 0.004), '马魂蛊：速度 +1.5%（speed ' + A.u.speed + '）');
  ok(near(A9.u.speed / 200, 1.18, 0.006), '马魂蛊 ×9：速度 +18%（speed ' + A9.u.speed + '）');
  ok(near(B.player.zhenyuanMax / 1000, 1.015, 0.004), '气魂蛊：真元上限 +1.5%（' + B.player.zhenyuanMax + '）');
  ok(near(C.u.max / 1000, 1.015, 0.004), '体魂蛊：气血上限 +1.5%（' + C.u.max + '）');
  ok((D.player.dmgMul || 1) > 1.01 && (D.player.dmgMul || 1) < 1.02 && near(D9.player.dmgMul, 1.18, 0.01), '英魂蛊：全蛊/杀招伤 +1.5%（dmgMul ' + D.player.dmgMul + '；×9 → ' + D9.player.dmgMul + '）');
} else console.log('  （prepareBattleUnit 未导出，跳过属类 recalc 断言）');

/* 5) 奴役：失败不扣魂魄 + 狼魂蛊对狼类奴役成功率 +1.5% */
function tameOnce(name, equipped, rngV, soulForms) {
  const meU = { id: 'me', name: '我', me: true, hp: 100, max: 100 };
  const tgt = { id: 'e1', name, hp: 50, max: 100, atk: 10, speed: 5, soul: 100, king: false };
  const player = { soul: 200, equipped, zhenyuan: 100, buffs: {}, pets: {}, beastGroups: 0, soulForms: soulForms || [] };
  const ctx = { units: [meU, tgt], rng: () => rngV, progress: {}, player };
  let res; try { res = E.tryTame(ctx, player, meU, tgt, { guName: '奴役蛊' }); } catch (e) { res = { err: String(e) }; }
  return { res, player, tgt };
}
if (typeof E.tryTame === 'function') {
  const f1 = tameOnce('青狼', ['驭兽蛊'], 0.99);
  ok(f1.res && f1.res.ok === false && f1.player.soul === 200 && f1.res.soulPenalty === 0 && !/反噬/.test(f1.res.msg || ''), '奴役失败不扣魂魄（soul 200→' + f1.player.soul + '）');
  const p0 = tameOnce('青狼', ['奴役蛊', '小魂蛊'], 0.99, []), p1 = tameOnce('青狼', ['奴役蛊', '小魂蛊'], 0.99, ['狼魂蛊']), p2 = tameOnce('山猪', ['奴役蛊', '小魂蛊'], 0.99, ['狼魂蛊']);
  ok(p1.res && p0.res && p1.res.chance > p0.res.chance && near(p1.res.chance - p0.res.chance, 0.015, 1e-6), '狼魂蛊：奴役青狼成功率 +1.5%（' + (p0.res && p0.res.chance).toFixed(3) + ' → ' + (p1.res && p1.res.chance).toFixed(3) + '）');
  ok(p2.res && p0.res && p2.res.chance === p0.res.chance, '狼魂蛊：奴役非狼野兽成功率不变（' + (p2.res && p2.res.chance).toFixed(3) + '）');
} else console.log('  （tryTame 未导出，跳过）');

/* 6) 杀招加成（核心蛊流派 / 龙 / 兽类）—— 若 castKillmove 未导出则做静态校验 */
function castOnce(km, playerExtra, foeName) {
  const me = { id: 'me', name: '我', me: true, hp: 50000, max: 50000, atk: 50, speed: 10 };
  const foe = { id: 'e1', name: foeName || '靶', hp: 500000, max: 500000, atk: 10, speed: 1, 减伤: 0 };
  const p = Object.assign({ soul: 1000, soulForms: [], equipped: [], zhenyuan: 999999, zhenyuanMax: 999999, cooldowns: {}, buffs: {}, hots: {}, wet: 0, worldDays: 0, dmgMul: 1, schoolMul: {}, zhuan: 5, xiao: 3, killmoves: [km] }, playerExtra || {});
  const r = E.resolvePlayerAction({ units: [me, foe], player: p, progress: { me: 0, e1: 0 }, target: 'e1', worldDays: 0, killmove: true, rng: () => 0.5 }, [null], false, false);
  return 500000 - foe.hp;
}
if (typeof E.castKillmove === 'function') {
  const kmIce = { id: 'k1', name: '试验·冰核心', core: iceGu, gu: [iceGu], value: 1000 };
  const k0 = castOnce(kmIce, {}, '靶');
  const k1 = castOnce(kmIce, { soulForms: ['冰魂蛊'] }, '靶');
  const k9 = castOnce(kmIce, { soulForms: Array(9).fill('冰魂蛊') }, '靶');
  const kMix = castOnce(kmIce, { soulForms: ['冰魂蛊', '狼魂蛊'] }, '靶');
  const kW = castOnce(kmIce, { soulForms: ['狼魂蛊'] }, '青狼');
  console.log('  杀招（冰核心）实测：' + [k0, k1, k9, kMix, kW].join(' / '));
  ok(k0 > 0 && Math.abs(ratio(k1, k0) - 1.015) < 0.004, '杀招核心=冰道蛊：冰魂蛊 1 只 → ×1.015（' + k0 + ' → ' + k1 + '）');
  ok(Math.abs(ratio(k9, k0) - 1.18) < 0.004, '杀招核心=冰道蛊：冰魂蛊 ×9 → ×1.18（' + k9 + '）');
  ok(Math.abs(ratio(kMix, k0) - 1.015) < 0.004, '杀招核心=冰道蛊：混用 冰1+狼1 → 只吃冰魂 1.5%（' + kMix + '）');
  ok(Math.abs(ratio(kW, k0) - 1.015) < 0.004, '杀招打「青狼」+ 狼魂蛊 → ×1.015（' + kW + '）');
} else console.log('  （castKillmove 未导出：由服务端冒烟覆盖）');

/* 7) 口径表与静态校验 */
const soulDoc = JSON.parse(fs.readFileSync(path.join(ROOT, '魂魄.json'), 'utf8'));
const ascDoc = JSON.parse(fs.readFileSync(path.join(ROOT, '升仙.json'), 'utf8'));
const bt = JSON.parse(fs.readFileSync(path.join(ROOT, '蛊虫战斗表.json'), 'utf8')).蛊虫;
ok(!soulDoc.杀招 && !soulDoc.杀招开放 && !soulDoc.荡魂山 && !soulDoc.落魄谷 && !soulDoc.炼蛊.失败扣魂魄比例 && !soulDoc.奴役.失败反噬比例, '魂魄.json：无 杀招 / 荡魂山 / 落魄谷 / 失败扣魂魄 / 失败反噬');
ok(soulDoc.魂形态 && Object.keys(soulDoc.魂形态.蛊).length === 12 && soulDoc.魂形态.上限 === 9 && soulDoc.魂形态.每只 === 0.015 && soulDoc.魂形态.满额额外 === 0.045, '魂魄.json：魂形态蛊 12 只 · 上限 9 · 每只 1.5% · 满额额外 4.5%');
ok(ascDoc.前置.魂魄 === 999, '升仙.json 前置：魂魄 ≥ 999（百人魂；荡魂山未实装，故不取 1000）');
ok(Object.keys(soulDoc.魂形态.蛊).every(n => bt[n] && bt[n].流派 === '魂道' && (bt[n].effects || []).some(e => e.type === 'soulshape')), '战斗表：12 只魂形蛊均为魂道 + soulshape 效果');
const srv = fs.readFileSync(path.join(ROOT, 'server', 'index.js'), 'utf8');
ok(!/soul_skill|soul_training|soulSpend|soulBurst/.test(srv), 'server：无 soul_skill / soul_training / soulSpend / soulBurst');
ok(/case 'soul_form_use'/.test(srv) && /INTENTS\.add\('soul_form_use'\)/.test(srv) && /soulForms: \[\]/.test(srv), 'server：有 soul_form_use 意图 + soulForms 默认字段');
ok(/school: _coreSchool \|\| undefined, word: _coreN \|\| undefined/.test(srv) && /const _soulCore = km\.soulCore/.test(srv), 'server：castKillmove 以核心蛊定 school（魂道→魂 / 冰道→冰 …）+ word（龙魂）');
const cli = fs.readFileSync(path.join(ROOT, 'tools', '新系统客户端块.js'), 'utf8');
ok(/renderAscend/.test(cli) && /renderSoul/.test(cli) && /NS\.open\('ascend'\)/.test(cli) && !/soul_skill|soul_training/.test(cli), '客户端块：魂魄面板与升仙面板分开（魂/仙/窍 三钮）');
ok(/data-form=/.test(cli) && /soul_form_use/.test(cli) && /s\.形态/.test(cli) === false, '客户端块：魂形态改用「使用按钮 data-form + soul_form_use」，不再读旧 s.形态');
const html = fs.readFileSync(path.join(ROOT, 'server', 'client.html'), 'utf8');
ok(/data-form="/.test(html) && /soul_form_use/.test(html), 'client.html 已重注入 r8 块');

console.log(bad ? ('❌ ' + bad + ' 项未过') : '✅ 魂道系统自测全过');
process.exit(bad ? 1 : 0);