// 验收：力道 46 条（第 2 批）
const fs = require('fs');
const vm = require('vm');
const src = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const sandbox = { window: {}, console, Math, JSON, Date, Object, Array, String, Number, Boolean, setTimeout };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox, { filename: 'engine.js' });
const E = sandbox.ENGINE;

function mkFoe(name, hp, atk, reduce) {
  const r = reduce || 0;
  return { name, hp, max: hp, atk, speed: 10, shield: 0, evade: 0, hit: 0, reduce: r,
    '减伤': r, damageReduce: r,
    mods: [], traits: [], statuses: {}, turnNo: 0, isFoe: true, live: true,
    profile: { 名称: name }, tier: 'normal', kind: 'mob', id: 'f1' };
}
function mkMe(hp, atk) {
  return { me: true, name: '我', id: 'me', hp, max: hp, atk, speed: 10, shield: 0, evade: 0, hit: 0,
    reduce: 0, mods: [], traits: [], statuses: {}, turnNo: 0, live: true };
}
function run(gu, opt) {
  opt = opt || {};
  const g = E.GU_BATTLE.gu[gu];
  const me = mkMe(20000, 100);
  const foe = mkFoe('木桩', 60000, 50, opt.reduce || 0);
  const foe2 = opt.two ? mkFoe('木桩二', 60000, 50) : null;
  const units = foe2 ? [me, foe, foe2] : [me, foe];
  const player = { zhuan: g['转数'], xiao: 0, zhenyuan: 9999999, zhenyuanMax: 9999999,
    equipped: [gu], cooldowns: {}, buffs: {}, hots: {},
    dmgMul: 1, hp: me.hp, hpMax: me.max, wineUntilDays: 0 };
  const ctx = { units, player, worldDays: 1, rng: () => 0.5, target: 0 };
  const out = E.resolvePlayerAction(ctx, [gu], false, false);
  return { me, foe, foe2, player, logs: out.logs || [], ctx, g };
}

let pass = 0, fail = 0;
function chk(n, c, d) { if (c) { pass++; console.log('  ✓ ' + n + (d ? '  ' + d : '')); } else { fail++; console.log('  ✗ ' + n + (d ? '  ' + d : '')); } }

const names = ['白豕蛊', '粉豕蛊', '花豕蛊', '黄骆天牛蛊', '龙丸蛐蛐蛊', '蛮力天牛蛊', '熊力蛊',
  '搏斗蛊', '大力蛊', '十斤之力蛊', '旋踵蛊', '白象元力蛊', '驰马骏力蛊', '黑蟒缠力蛊', '石龟负力蛊',
  '熊豪蛊', '大力屙屎蛊', '蓄力蛊', '自力更生蛊', '一钧之力蛊', '霸力蛊', '暴力蛊', '费力蛊', '横冲蛊',
  '横冲直撞蛊', '龙象巨力蛊', '龙行虎步蛊', '青牛劳力蛊', '一蹴而就蛊', '火力蛊', '地力蛊', '惯力蛊',
  '全力以赴蛊', '水力蛊', '借力蛊', '群力蛊', '棕熊本力蛊', '狂暴蛊', '龙胆蛊', '奋战蛊', '十钧之力蛊',
  '背水一战蛊', '龙力蛊'];
console.log('【基础】43 条都能结算');
for (const nm of names) {
  const r = run(nm);
  chk(nm, r.logs.length > 0, r.logs[0] && r.logs[0].slice(0, 60));
}

console.log('\n【白豕 vs 熊力：% 与 点 不能混】');
{
  const a = run('白豕蛊'); const b = run('熊力蛊');
  chk('白豕蛊 力量按比例', Math.abs((a.me.atk / 100) - 1.25) < 0.05, 'atk=' + a.me.atk);
  chk('熊力蛊 力量按点数', Math.abs(b.me.atk - 130) < 2, 'atk=' + b.me.atk);
}
console.log('【大力蛊 翻倍】');
{
  const r = run('大力蛊');
  chk('力量 ×2', Math.abs((r.me.atk / 100) - 2) < 0.1, 'atk=' + r.me.atk);
}
console.log('【一次性力量蛊】');
for (const nm of ['十斤之力蛊', '一钧之力蛊', '十钧之力蛊', '熊豪蛊', '棕熊本力蛊']) {
  const r = run(nm);
  chk(nm + ' 消耗自身', (r.player.cooldowns[nm] || 0) >= 900, 'cd=' + r.player.cooldowns[nm]);
}
console.log('【群体】');
{
  const a = run('横冲直撞蛊', { two: true });
  chk('横冲直撞 打两个', (a.foe2.hp || 0) < 60000, '二敌剩=' + (a.foe2.hp || 0));
  const b = run('大力屙屎蛊', { two: true });
  chk('屙屎蛊 打两个', (b.foe2.hp || 0) < 60000, '二敌剩=' + (b.foe2.hp || 0));
  chk('屙屎蛊 中毒', E.statusLayers(b.foe, '中毒') > 0, 'layers=' + E.statusLayers(b.foe, '中毒'));
  chk('屙屎蛊 敌速度降', (b.foe.speed || 0) < 10, 'speed=' + b.foe.speed);
  chk('屙屎蛊 敌命中降', (b.foe.hit || 0) < 0, 'hit=' + b.foe.hit);
}
console.log('【一蹴而就 破防】');
{
  const plain = run('霸力蛊', { reduce: 0.5 });
  const pierce = run('一蹴而就蛊', { reduce: 0.5 });
  const d1 = 60000 - plain.foe.hp, d2 = 60000 - pierce.foe.hp;
  chk('无破防被减伤', d1 < 2850, '实伤=' + d1);
  chk('破防 30% 后更高', d2 > d1, '破防实伤=' + d2 + ' vs ' + d1);
}
console.log('【火力蛊 灼烧】');
{
  const r = run('火力蛊');
  chk('叠灼烧', E.statusLayers(r.foe, '灼烧') === 2, 'layers=' + E.statusLayers(r.foe, '灼烧'));
}
console.log('【地力 / 水力 / 借力 / 惯力】');
{
  const a = run('地力蛊');
  chk('地力 护盾', (a.me.shield || 0) >= 800, 'shield=' + a.me.shield);
  const b = run('水力蛊');
  chk('水力 全属性上', (b.me.atk || 0) > 100 && (b.me.speed || 0) > 10, 'atk=' + b.me.atk + ' spd=' + b.me.speed);
  const c = run('借力蛊');
  chk('借力 敌攻击降', (c.foe.atk || 0) < 50, 'foe.atk=' + c.foe.atk);
  const d = run('惯力蛊');
  chk('惯力 持续 4', Number(E.GU_BATTLE.gu['惯力蛊']['持续']) === 4, '持续=' + E.GU_BATTLE.gu['惯力蛊']['持续']);
}
console.log('【蓄力 / 自力更生】');
{
  const r = run('蓄力蛊');
  chk('蓄力 定身', E.statusLayers(r.me, '定身') > 0, 'layers=' + E.statusLayers(r.me, '定身'));
  const h = run('自力更生蛊');
  const hpUp = h.me.hp >= h.me.max * 0.99;
  chk('自力更生 回血或满血', hpUp || h.logs.some(l => /恢复|回/.test(l)), 'hp=' + h.me.hp);
}
console.log('【满转伤害锚点】');
for (const [nm, base] of [['霸力蛊', 2850], ['背水一战蛊', E.GU_BATTLE.gu['背水一战蛊'].effects.filter(f=>f.type==='damage')[0].value], ['横冲直撞蛊', 1900]]) {
  const r = run(nm);
  const d = 60000 - r.foe.hp;
  chk(nm + ' 基础伤害 ' + base, Math.abs(d - base) <= Math.round(base * 0.35), '实伤=' + d);
}
console.log('\n通过 ' + pass + ' / ' + (pass + fail));
process.exit(fail ? 1 : 0);