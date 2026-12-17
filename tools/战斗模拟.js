/* 战斗模拟器（方向 C）
 *
 * 目的：不用人工读代码，直接拿 engine 的真实结算去跑战斗，量化每条 effect / trait
 *       对胜负与实际输出的影响，产出「写了等于没写」的清单。
 *
 * 做法：不复制任何战斗逻辑。用 vm 把 engine.js 原文跑起来，只在闭包 return 之前
 *       注入一小段过滤代码（删掉指定 type 的 effect），于是「屏蔽某类型」= 「该类型
 *       一行都没生效」。同一场景、同一 rng 种子跑两遍，结果完全一致即证明影响为 0。
 *
 * 跑法：node tools\战斗模拟.js
 * 产物：_战力量化.csv（按 effect 类型）、_战力量化_蛊.csv（按蛊）
 */
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC = fs.readFileSync(path.join(ROOT, 'engine.js'), 'utf8');
const INJECT_ANCHOR = '  return {\n    WORLD';
const INJECT_ANCHOR2 = '  return {';

function buildCode(block) {
  const snippet = block ? `
  if (typeof globalThis.__QM_BLOCK === 'string' && globalThis.__QM_BLOCK) {
    var _bt = globalThis.__QM_BLOCK;
    for (var _n in GU_SKILLS) {
      var _g = GU_SKILLS[_n];
      if (_g && Array.isArray(_g.effects)) {
        _g.effects = _g.effects.filter(function (e) { return !e || e.type !== _bt; });
      }
    }
  }
` : '';
  const i = SRC.lastIndexOf('\n' + INJECT_ANCHOR2);
  if (i < 0) throw new Error('未找到注入点 return {');
  return SRC.slice(0, i) + '\n' + snippet + SRC.slice(i);
}

const scriptCache = {};
function loadEngine(block) {
  const key = block || '';
  if (!scriptCache[key]) scriptCache[key] = buildCode(block);
  const code = scriptCache[key];
  const sandbox = { module: { exports: {} }, exports: {}, console,
    Math, Date, JSON, Number, String, Array, Object, Boolean, Set, Map, parseInt, parseFloat, isNaN, RegExp, Error };
  sandbox.globalThis = sandbox;
  sandbox.__QM_BLOCK = block || '';
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: 'engine.js' });
  return sandbox.ENGINE;
}

/* ---------- 固定种子的 rng：保证两次运行完全可比 ---------- */
function makeRng(seed) {
  let s = seed >>> 0;
  return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

/* ---------- 场景：三个难度档 + 四个"条件型"场景 ----------
 * 前三个是常规秘境守卫；后四个专门给条件型 effect 制造触发条件：
 *   高减伤 → pierce / flat_reduce     负面怪 → cleanse / immune_status
 *   低真元 → zy / 维持型              双敌   → swap / aoe / 多目标
 */
const SCENES = [
  { id: '一层', layer: 1, hpMax: 800, power: 60, hp: 900, seed: 10007 },
  { id: '六层', layer: 6, hpMax: 1600, power: 120, hp: 2200, seed: 20011 },
  { id: '十二层', layer: 12, hpMax: 3000, power: 240, hp: 4200, seed: 30013 },
  { id: '高减伤', layer: 6, hpMax: 1600, power: 120, hp: 2200, seed: 40017, set: { 减伤: 0.5 } },
  { id: '负面怪', layer: 6, hpMax: 1600, power: 120, hp: 2200, seed: 50021,
    set: { addTraits: [{ type: 'on_attack_status', name: '中毒', layers: 2 },
      { type: 'on_attack_status', name: '灼烧', layers: 1 }] } },
  { id: '低真元', layer: 6, hpMax: 1600, power: 120, hp: 2200, seed: 60029, set: { zhenyuan: 120 } },
  { id: '双敌', layer: 6, hpMax: 1600, power: 120, hp: 2200, seed: 70031, set: { dual: true } }
];

function castSeq(E, guNames, player) {
  const out = [];
  for (const n of guNames) {
    const sk = E.GU_SKILLS[n];
    if (!sk) continue;
    if ((player.cooldowns[n] || 0) > 0) continue;
    if ((player.zhenyuan || 0) < (sk.真元 || 0)) continue;
    out.push(n);
  }
  return out;
}

/* 一场战斗：玩家每回合先施放（按编队顺序），再普攻；然后敌方行动 */
function fight(E, sc, guNames) {
  const set = sc.set || {};
  const rng = makeRng(sc.seed);
  const profile = E.makeSecretProfile('花酒传承', sc.layer, sc.hpMax);
  const me = { id: 'me', me: true, name: '我', hp: sc.hp, max: sc.hp, atk: sc.power, speed: 14 };
  const zy = set.zhenyuan || 2000;
  const player = {
    equipped: guNames.slice(), zhenyuan: zy, zhenyuanMax: zy, power: sc.power,
    dmgMul: 1, hit: 0, cooldowns: {}, buffs: {}, hots: {}, wet: 0,
    wineUntilDays: 0, zyUpkeep: 0, gu: [], level: 3, zhuan: 2, xiao: 1
  };
  const enemy = E.makeEnemy('boss', sc.hpMax, profile, 'e1');
  if (set.减伤 != null) enemy.减伤 = set.减伤;
  if (set.addTraits) enemy.traits = (enemy.traits || []).concat(set.addTraits);
  const units = [me, enemy];
  let target = 'e1';
  if (set.dual) {                                  // 双敌：同档第二只，目标指向第二只
    const e2 = E.makeEnemy('boss', sc.hpMax, profile, 'e2');
    e2.name = profile.名称 + '·乙';
    units.push(e2); target = 'e2';
  }
  const ctx = { units, player, target, worldDays: 100, rng, logs: [] };
  const enemyMax = units.filter(u => !u.me).reduce((a, u) => a + u.max, 0);
  /* 真 ATB 出手：battleTick 按速度累积进度，满 100 才行动 —— 这样「速度」类 buff
   * 才真的影响出手次数（若强行玩家先手，所有速度相关效果都会被测成 0 影响） */
  const progress = {};
  let ticks = 0, acts = 0;
  while (ticks < 400) {
    ticks++;
    const ready = E.battleTick(units, progress);
    if (!ready.length) continue;
    for (const id of ready) {
      const u = units.find(x => x.id === id);
      if (!u || u.hp <= 0) { progress[id] = 0; continue; }
      progress[id] = (progress[id] || 0) - 100;
      acts++;
      if (E.battleOver(units).over) break;
      if (u.me) {
        const seq = castSeq(E, guNames, player);
        try { E.resolvePlayerAction(ctx, seq, true, false); } catch (e) { return { err: 'player:' + e.message, rounds: ticks }; }
      } else {
        try { E.enemyTurn(ctx, u, rng); } catch (e) { return { err: 'enemy:' + e.message, rounds: ticks }; }
      }
    }
    if (E.battleOver(units).over) break;
  }
  const bo = E.battleOver(units);
  const foeHp = units.filter(u => !u.me).reduce((a, u) => a + Math.max(0, Math.round(u.hp)), 0);
  return {
    rounds: ticks,
    acts,
    win: !!bo.win,
    dmg: enemyMax - foeHp,
    meHp: Math.max(0, Math.round(me.hp)),
    enemyHp: foeHp
  };
}

function runSet(E, guNames) {
  const out = [];
  for (const sc of SCENES) out.push(fight(E, sc, guNames));
  return out;
}

/* 两组结果是否等价（等价 = 该类型对战斗的影响为 0） */
function sameResult(a, b) {
  const acc = { same: true, why: '完全一致', dmgDelta: 0, roundDelta: 0, hpDelta: 0, winFlip: false };
  if (a.length !== b.length) { acc.same = false; acc.why = '长度不同'; return acc; }
  for (let i = 0; i < a.length; i++) {
    const x = a[i], y = b[i];
    if (x.err || y.err) { acc.same = false; acc.why = '异常'; return acc; }
    if (x.rounds !== y.rounds) {
      acc.same = false;
      acc.why = acc.why === '完全一致' ? ('回合 ' + x.rounds + '→' + y.rounds) : acc.why;
      acc.roundDelta += (x.rounds - y.rounds);
    }
    if (x.win !== y.win) { acc.same = false; acc.winFlip = true; acc.why = acc.why === '完全一致' ? '胜负翻转' : acc.why; }
    if (x.dmg !== y.dmg) {
      acc.same = false;
      acc.dmgDelta += (x.dmg - y.dmg);
      if (acc.why === '完全一致') acc.why = '伤害 ' + x.dmg + '→' + y.dmg;
    }
    if (x.meHp !== y.meHp) {
      acc.same = false;
      acc.hpDelta += (x.meHp - y.meHp);
      if (acc.why === '完全一致') acc.why = '我血 ' + x.meHp + '→' + y.meHp;
    }
  }
  return acc;
}

/* ============================ 主流程 ============================ */
const E0 = loadEngine('');
const allGu = Object.keys(E0.GU_SKILLS || {});

/* 1) 选编队：每只蛊单独上阵（这样能把影响精确归到它身上） */
const guWithEffects = allGu.filter(n => {
  const g = E0.GU_SKILLS[n];
  return g && Array.isArray(g.effects) && g.effects.length;
});

/* 2) 类型清单与"携带它的蛊" */
const typeMap = {};
for (const n of guWithEffects) {
  for (const e of E0.GU_SKILLS[n].effects) {
    if (!e || !e.type) continue;
    (typeMap[e.type] = typeMap[e.type] || []).push(n);
  }
}
const types = Object.keys(typeMap).sort((a, b) => (typeMap[b].length - typeMap[a].length));

/* 3) 每只蛊的贡献：单独上阵 vs 清空 effects（只普攻） */
const guRows = [];
const baseByGu = {};
for (const n of guWithEffects) {
  const base = runSet(E0, [n]);
  const bare = runSet(E0, []);
  baseByGu[n] = base;
  let dmgSum = 0, roundsSum = 0, winAdd = 0;
  for (let i = 0; i < SCENES.length; i++) {
    const a = base[i], b = bare[i];
    if (a.err) { dmgSum = null; break; }
    dmgSum += (a.dmg - b.dmg);
    roundsSum += (a.rounds - b.rounds);
    winAdd += (a.win ? 1 : 0) - (b.win ? 1 : 0);
  }
  guRows.push({ gu: n, dmg: dmgSum, rounds: roundsSum, win: winAdd, types: [...new Set((E0.GU_SKILLS[n].effects || []).map(e => e && e.type))].join('/') });
}

/* 4) 类型影响：屏蔽该类型后是否与基线完全一致（在携带它的每只蛊上各测一遍） */
const typeRows = [];
for (const t of types) {
  const ET = loadEngine(t);
  const owners = [...new Set(typeMap[t])];
  let sameCnt = 0, diffCnt = 0, maxDelta = 0, anyWinFlip = false, roundChg = 0, hpChg = 0, errCnt = 0;
  const diffs = [];
  for (const n of owners) {
    const base = baseByGu[n];
    const blk = runSet(ET, [n]);
    const r = sameResult(base, blk);
    if (r.same) sameCnt++;
    else {
      if (r.why === '异常') { errCnt++; continue; }
      diffCnt++;
      diffs.push({ gu: n, why: r.why });
      if (Math.abs(r.dmgDelta) > Math.abs(maxDelta)) maxDelta = r.dmgDelta;
      if (r.winFlip) anyWinFlip = true;
      roundChg += r.roundDelta;
      hpChg += r.hpDelta;
    }
  }
  typeRows.push({
    type: t, 数据条数: typeMap[t].length, 携带蛊数: owners.length,
    生效蛊数: diffCnt, 无影响蛊数: sameCnt, 异常: errCnt,
    最大伤害差: maxDelta, 回合少打: roundChg, 我血多留: hpChg, 有胜负翻转: anyWinFlip ? '是' : '否',
    样例: diffs.slice(0, 3).map(d => d.gu + '(' + d.why + ')').join(' ')
  });
}

/* 5) 输出 */
function csv(rows, cols) {
  const head = cols.join(',');
  const body = rows.map(r => cols.map(c => {
    const v = r[c] == null ? '' : String(r[c]);
    return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }).join(',')).join('\n');
  return '\ufeff' + head + '\n' + body + '\n';
}

fs.writeFileSync(path.join(ROOT, '_战力量化.csv'), csv(typeRows,
  ['type', '数据条数', '携带蛊数', '生效蛊数', '无影响蛊数', '异常', '最大伤害差', '回合少打', '我血多留', '有胜负翻转', '样例']), 'utf8');
fs.writeFileSync(path.join(ROOT, '_战力量化_蛊.csv'), csv(guRows, ['gu', 'dmg', 'rounds', 'win', 'types']), 'utf8');

/* 控制台摘要 */
const zero = typeRows.filter(r => r.生效蛊数 === 0 && r.异常 === 0);
console.log('== 战斗模拟器 ==');
console.log('蛊总数', allGu.length, '有 effects 的蛊', guWithEffects.length, 'effect 类型', types.length);
console.log('场景', SCENES.map(s => s.id).join(' / '));
console.log('');
console.log('【影响为 0】' + zero.length + ' 类：' + (zero.map(r => r.type + '(' + r.携带蛊数 + ')').join(' ') || '无'));
console.log('');
console.log('类型影响（按携带蛊数排序）：');
for (const r of typeRows) {
  console.log('  ' + r.type.padEnd(16) + ' 数据' + String(r.数据条数).padStart(3) +
    ' 携带' + String(r.携带蛊数).padStart(3) + ' 生效' + String(r.生效蛊数).padStart(3) +
    ' 无影响' + String(r.无影响蛊数).padStart(3) + ' 伤害差' + String(r.最大伤害差).padStart(6) +
    ' 回合少打' + String(r.回合少打).padStart(4) + ' 我血多留' + String(r.我血多留).padStart(6) +
    (r.有胜负翻转 === '是' ? ' [胜负翻转]' : ''));
}
const deadGu = guRows.filter(r => r.dmg === 0 && r.rounds === 0 && r.win === 0 && r.dmg !== null);
console.log('');
console.log('【对敌输出贡献为 0 的蛊】' + deadGu.length + ' 只：' + deadGu.slice(0, 30).map(r => r.gu).join(' '));