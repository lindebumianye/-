/* 新系统纯函数自测：魂魄公式 / 奴役门槛 / 兽群溃散 / 六转数值 / 魂伤不吃护甲
 * 用法：node tools\_测新系统.js
 */
const path = require('path');
const E = require(path.join(__dirname, '..', 'engine.js'));
let bad = 0;
const ok = (cond, msg) => { console.log((cond ? '✓ ' : '✗ ') + msg); if (!cond) bad++; };
const near = (a, b) => Math.abs(a - b) < 1e-9;

// 1) 魂档
ok(E.soulTier(1) === 0 && E.soulTier(99) === 1 && E.soulTier(100) === 2 && E.soulTier(999) === 2, '魂档 floor(log10)：1→0 / 99→1 / 100→2 / 999→2');
ok(E.soulTier(1240) === 3 && E.soulTier(1e8) === 8 && E.soulTier(1e9) === 9, '魂档：1240→3(千人魂) / 1e8→8(亿人魂) / 1e9→9(荒魂)');
ok(E.soulTextOf(1240) === '千人魂（1,240）', '魂显示文本 = 千人魂（1,240）');
// 2) 倍率单调 & 夹逼
ok(near(E.soulMul(3, 2), 1.12) && near(E.soulMul(3, 0), 1.36), '千人魂(3)打百人魂(2) ×1.12；打单人魂(0) ×1.36');
ok(E.soulMul(2, 8) === 0.4, '百人魂(2)打亿人魂(8)：1-0.72=0.28 → 夹到 0.4');
ok(E.soulMul(9, 0) === 2.08 && E.soulMul(0, 9) === 0.4, '两端封顶：荒魂打单人魂 ×2.08（≤2.2），反向 0.4');
ok(E.soulMul(3, 3) === 1, '同档 ×1');
ok(E.soulReduce(2, 8) === 0.5 && E.soulReduce(3, 0) === 1 && E.soulReduce(0, 9) === 0.5, '受魂伤减伤：封顶 50%，守方魂低不减伤');
// 3) 奴役门槛
let t = E.tameSoulCheck(1, 1, false); ok(t.可驭 && t.门槛 === 1, '野兽(1)：单人魂 1 可驭，门槛 1');
t = E.tameSoulCheck(1, 100, false); ok(!t.可驭 && t.门槛 === 150, '百兽王(100)：门槛 150，1 不可驭');
t = E.tameSoulCheck(125, 100, true); ok(t.可驭 && t.门槛 === 125, '奴道/魂道：百兽王门槛 100×1.5÷1.2=125');
t = E.tameSoulCheck(150, 100, false); ok(near(t.成功率, 0.5), '刚好过线：成功率 50%');
t = E.tameSoulCheck(1500, 100, false); ok(t.成功率 === 0.95, '远超门槛：成功率封顶 95%');
// 4) 六转数值
const a5 = E.levelStats(5, 3), a6 = E.levelStats(6, 0);
ok(a6.hpMax === Math.ceil(a5.hpMax * 2.2) && a6.power === Math.ceil(a5.power * 2.4), '六转初阶 HP=五转巅峰×2.2、攻×2.4');
// 5) 兽群溃散
const units = [
  { id: 'me', name: '我', me: true, hp: 500, max: 500, atk: 50, speed: 10, _b: { speed: 10, atk: 50, max: 500, evade: 0, hit: 0, reduce: 0 } },
  { id: 'e1', name: '狮王·金鬃', hp: 0, max: 100, atk: 30, speed: 12, king: true, _b: { speed: 12, atk: 30, max: 100, evade: 0, hit: 0, reduce: 0 } },
  { id: 'e2', name: '山狮', hp: 80, max: 80, atk: 20, speed: 8, _b: { speed: 8, atk: 20, max: 80, evade: 0, hit: 0, reduce: 0 } }
];
const bctx = { units, beast: { 王名: '狮王·金鬃', 溃散: false, 回合: 0, 溃散回合: 3, 溃散攻系数: 0.6, 溃散防系数: 0.6, 逃跑概率: 0.35 } };
let lg = E.beastTick(bctx, () => 0.99);
ok(/兽群溃散/.test(lg.join('')) && units[2].atk === 12 && bctx.beast.溃散 === true, '王死 → 兽群溃散：小怪攻 20→12（−40%）');
lg = E.beastTick(bctx, () => 0.99); ok(bctx.beast.回合 === 2 && units[2].hp === 80, '不逃时：溃散回合 3→2');
lg = E.beastTick(bctx, () => 0.01); ok(units[2].hp === 0 && /逃窜/.test(lg.join('')), '掷中逃跑概率 → 小怪血 0（逃窜）');
// 6) 魂伤不吃护甲 + 魂档差
const me = { id: 'me', name: '我', me: true, hp: 5000, max: 5000, atk: 50, speed: 10 };
const foe = { id: 'e1', name: '靶', hp: 5000, max: 5000, atk: 10, speed: 1, 减伤: 0.5 };
const fu = { units: [me, foe], progress: { me: 0, e1: 0 }, target: 'e1' };
const player = { soul: 1000, equipped: ['小魂蛊'], zhenyuan: 999, zhenyuanMax: 999, cooldowns: {}, buffs: {}, hots: {}, wet: 0, worldDays: 0, dmgMul: 1, schoolMul: {} };
// 命中/闪避带随机：打空（实扣 0）时重试，取命中的那一次结果，避免偶发假失败
let dealt = 0, soulNote = '';
for (let k = 0; k < 12 && dealt === 0; k++) {
  foe.hp = 5000;
  const r = E.resolvePlayerAction({ units: fu.units, player, progress: fu.progress, target: 'e1', worldDays: 0 }, ['小魂蛊'], false, false);
  dealt = 5000 - foe.hp;
  if (dealt > 0) soulNote = r.logs.join('');
}
// 小魂蛊 113 基础；魂道(3档)打靶(soul 默认 1→0档)：×1.36；不吃 50% 减伤
ok(/魂档差/.test(soulNote) && dealt > 150 && dealt < 160, '魂伤：113×1.36≈154，忽略 50% 护甲（实扣 ' + dealt + '）');
let dealt2 = 0;
for (let k = 0; k < 12 && dealt2 === 0; k++) { foe.hp = 5000; foe.soul = 1e8; E.resolvePlayerAction({ units: fu.units, player, progress: fu.progress, target: 'e1', worldDays: 0 }, ['小魂蛊'], false, false); dealt2 = 5000 - foe.hp; }
ok(dealt2 === 23, '高魂守方（亿人魂）：113×0.4×0.5=22.6→23（夹逼后 0.2 倍，实扣 ' + dealt2 + '）');
console.log(bad ? ('❌ ' + bad + ' 项未过') : '✅ 新系统自测全过');
process.exit(bad ? 1 : 0);